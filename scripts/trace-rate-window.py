"""用练习栈 Redis 核对固定窗口的配额、到期时间和恢复。"""
from pathlib import Path
import subprocess
import sys
from time import sleep
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]
WINDOW_MS = 5000
LIMIT = 3


def redis(*args):
    # 每次连接同一个练习栈。-e 让 Redis 返回的命令错误也成为失败退出。
    result = subprocess.run(
        ["bash", str(ROOT / "scripts/practice-stack.sh"), "exec", "-T", "redis",
         "redis-cli", "--raw", "-e", *args],
        text=True, stdout=subprocess.PIPE, check=True, timeout=10,
    )
    return result.stdout.strip()


def main():
    lua = (ROOT / "labs/redis/fixed-window.lua").read_text(encoding="utf-8")
    # 一次运行用一组新键。A 和 B 模拟两个调用方，各自拥有一个窗口。
    prefix = f"rate:study:{uuid4().hex}"
    key_a, key_b = prefix + ":A", prefix + ":B"

    def attempt(key, expect_allowed, expect_count):
        reply = redis("EVAL", lua, "1", key, str(LIMIT), str(WINDOW_MS))
        allowed, count, ttl = map(int, reply.splitlines())
        print(f"{key[-1]}  放行={allowed}  计数={count}  剩余={ttl}ms")
        if (allowed, count) != (expect_allowed, expect_count) or not 0 <= ttl <= WINDOW_MS:
            raise ValueError(f"预期放行={expect_allowed}、计数={expect_count}，请检查 Lua 或本机执行是否跨过窗口")
        return ttl

    attempt(key_a, 1, 1)
    # PEXPIRETIME 返回绝对到期时间。PTTL 会随时间减少，不能用来判断两个截止时刻相等。
    deadline = int(redis("PEXPIRETIME", key_a))
    if deadline <= 0:
        raise ValueError("首次请求后未查到有效的到期时间")
    attempt(key_a, 1, 2)
    attempt(key_a, 1, 3)
    attempt(key_a, 0, 4)
    if int(redis("PEXPIRETIME", key_a)) != deadline:
        raise ValueError("A 的窗口到期时间已改变，请检查 PEXPIRE 是否只在首次计数时执行")
    print("A 首次与第四次请求后的到期时间相同")
    attempt(key_b, 1, 1)

    # 按 A 此刻的剩余时间等待。PTTL 为 -2 表示等待前键就已经过期。
    remaining = int(redis("PTTL", key_a))
    if remaining == -1:
        raise ValueError("限流键缺少过期时间")
    if remaining >= 0:
        sleep(remaining / 1000 + 0.05)
    if redis("PTTL", key_a) != "-2":
        raise ValueError("A 的键仍然存在，请检查实际到期时间")
    print("A 已过期，使用同一个键再请求一次")
    attempt(key_a, 1, 1)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        sys.exit(f"实验未完成（{error}）。请用 bash scripts/practice-stack.sh ps 检查 Redis。")
