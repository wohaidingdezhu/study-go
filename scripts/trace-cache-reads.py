"""用独立练习栈的真实响应和日志验证四次商品读取。"""
import json
from pathlib import Path
import subprocess
import sys
import time
from urllib.request import Request, urlopen
from uuid import uuid4

STACK = Path(__file__).resolve().with_name("practice-stack.sh")
BASE = "http://127.0.0.1:18082"
KEY = "product:1"


def compose(*args):
    return subprocess.run(["bash", str(STACK), *args], check=True, text=True,
                          stdout=subprocess.PIPE, timeout=15).stdout


def redis(*args):
    return compose("exec", "-T", "redis", "redis-cli", "--raw", *args).strip()


def main():
    # 先确认服务就绪，再操作这个练习项目的单个缓存键。
    with urlopen(BASE + "/readyz", timeout=5) as response:
        if json.load(response).get("status") != "ready":
            raise ValueError("练习栈尚未就绪")
    run_id = uuid4().hex[:12]
    reads = []
    for step, expected in enumerate(("MISS", "HIT", "BYPASS", "HIT"), 1):
        if step == 1:
            redis("DEL", KEY)
        elif step == 3:
            # 一个暂时无法解析的缓存值，触发回源分支。成功回填后，下一次应命中。
            if redis("SET", KEY, "invalid-json", "EX", "20") != "OK":
                raise ValueError("未能准备第三步的缓存内容")
        request_id = f"cache-{run_id}-{step}"
        request = Request(BASE + "/products/1", headers={"X-Request-ID": request_id})
        with urlopen(request, timeout=5) as response:
            product = json.load(response)
            if response.headers.get("X-Request-ID") != request_id or product.get("id") != 1:
                raise ValueError(f"响应与请求不匹配 {request_id}")
            reads.append((request_id, response.status, product["stock"], expected))

    # 访问日志在处理结束时写出。短暂重读日志，避免把输出延迟误判成回源失败。
    for attempt in range(5):
        logs = compose("logs", "--no-color", "--no-log-prefix", "--since=5m", "api").splitlines()
        matched = []
        for request_id, status, stock, expected in reads:
            cache_line = next((line for line in logs if line.endswith(f"cache {expected} {KEY} request_id={request_id}")), None)
            if cache_line:
                matched.append((request_id, status, stock, cache_line))
        if len(matched) == len(reads):
            for request_id, status, stock, line in matched:
                print(f"{request_id}  HTTP {status}  stock={stock}\n  {line}")
            return
        if attempt < 4:
            time.sleep(0.2)
    for request_id, _, _, expected in reads:
        observed = [line for line in logs if request_id in line]
        print(f"预期 {expected}，请求 {request_id} 的日志：", *observed, sep="\n", file=sys.stderr)
    raise ValueError("缓存路径与预期不同，请查看对应请求的日志")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, subprocess.SubprocessError) as error:
        sys.exit(f"练习未完成（{error}）。可先用 bash scripts/practice-stack.sh ps 检查 api、postgres、redis。")
