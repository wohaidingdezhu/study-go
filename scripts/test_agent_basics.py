"""在本机回放图解中的 MCP 消息和跨会话偏好，无需模型或网络。"""
import json
from pathlib import Path
import subprocess
import sys
import unittest


ROOT = Path(__file__).resolve().parents[1]
DEMO = ROOT / "labs" / "agent-basics"
CALLS = json.loads((ROOT / "web/src/topics/stock-calls.json").read_text(encoding="utf-8"))


def exchange(*messages):
    # 通知和普通请求共用同一个连接，才能验证握手前后服务端确实改变了状态。
    lines = [json.dumps(msg) if isinstance(msg, dict) else msg for msg in messages]
    output = subprocess.check_output([sys.executable, DEMO / "stock_mcp.py"],
                                     input="\n".join(lines) + "\n", text=True)
    return [json.loads(line) for line in output.splitlines()]


def request(key, method, **params):
    return {"jsonrpc": "2.0", "id": key, "method": method, "params": params}


INIT = request(10, "initialize", protocolVersion="2025-11-25", capabilities={},
               clientInfo={"name": "test", "version": "1"})
READY = {"jsonrpc": "2.0", "method": "notifications/initialized"}


class AgentBasicsTest(unittest.TestCase):
    def test_discovery_and_stock_examples(self):
        listing = request(11, "tools/list")
        before, hello, waiting, tools, *answers = exchange(
            listing, INIT, listing, READY, listing, *(call for call, _ in CALLS))
        for reply in (before, waiting):
            self.assertEqual(reply["error"]["code"], -32002)
        self.assertEqual(hello["result"]["protocolVersion"], "2025-11-25")
        self.assertEqual(tools["result"]["tools"][0]["name"], "get_stock")
        self.assertEqual([call["params"]["arguments"]["id"] for call, _ in CALLS], [1, 2, 999, "abc"])
        self.assertEqual(answers, [reply for _, reply in CALLS])

    def test_invalid_inputs_do_not_reach_the_stock_lookup(self):
        # Python 的 True 在数值比较里等于 1，商品号校验必须区分两种类型。
        invalid = [request(i, "tools/call", name="get_stock", arguments={"id": value})
                   for i, value in enumerate([True, None, -1, 0, "1"])]
        other = request(20, "tools/call", name="write_stock", arguments={"id": 1})
        broken, empty, _, *errors = exchange("{", "null", INIT, READY, other, *invalid)
        self.assertEqual(broken["error"]["code"], -32700)
        self.assertEqual(empty["error"]["code"], -32600)
        self.assertEqual([msg["error"]["code"] for msg in errors], [-32602] * 6)

    def test_memory_keeps_preferences_separate_and_refreshes_stock(self):
        lines = subprocess.check_output([sys.executable, DEMO / "memory.py"], text=True).splitlines()
        self.assertEqual(lines, ["甲 | 简短 | 还有几本？ | 库存 5", "甲 | 简短 | 现在呢？ | 库存未知",
                                 "甲 | 简短 | 现在呢？ | 库存 4", "乙 | 默认 | 还有几本？ | 库存 0"])
