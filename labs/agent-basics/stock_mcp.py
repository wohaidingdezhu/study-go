"""只读 MCP 教学子集。默认按行收发 JSON，--demo 用固定请求展示握手、发现和调用。"""
import json
import sys

VERSION = "2025-11-25"
STOCK = {1: 5, 2: 0}
TOOL = {
    "name": "get_stock", "description": "按正整数商品编号查库存",
    "inputSchema": {"type": "object", "properties": {"id": {"type": "integer", "minimum": 1}},
                    "required": ["id"], "additionalProperties": False},
}


class Store:
    def __init__(self):
        self.phase = "new"

    def handle(self, request):
        # 外层 id 配对请求和响应。arguments 里的 id 才是商品编号。
        key = request.get("id") if isinstance(request, dict) else None
        response = {"jsonrpc": "2.0", "id": key}

        def error(code, message):
            return {**response, "error": {"code": code, "message": message}}

        if (not isinstance(request, dict) or request.get("jsonrpc") != "2.0"
                or not isinstance(request.get("method"), str)):
            return error(-32600, "请求格式不对")
        method = request["method"]
        params = request.get("params", {})
        if "id" not in request:
            # 通知没有请求编号，不能给它写一条多余响应。
            if method == "notifications/initialized" and self.phase == "waiting":
                self.phase = "ready"
            return None
        if type(key) not in (int, str) or not isinstance(params, dict):
            return error(-32600, "检查请求编号和参数")
        if method == "ping":
            return {**response, "result": {}}
        if method == "initialize" and self.phase == "new":
            self.phase = "waiting"
            result = {"protocolVersion": VERSION, "serverInfo": {"name": "study-stock", "version": "1.0"},
                      "capabilities": {"tools": {}}}
        elif self.phase != "ready":
            return error(-32002, "请先完成初始化")
        elif method == "tools/list":
            result = {"tools": [TOOL]}
        elif method == "tools/call":
            args = params.get("arguments")
            # 工具描述给客户端读，服务端仍然要自己逐项校验，不执行任意名称的函数。
            if params.get("name") != TOOL["name"]:
                return error(-32602, "未注册的工具")
            if not isinstance(args, dict) or set(args) != {"id"} or type(args["id"]) is not int or args["id"] <= 0:
                return error(-32602, "需要一个正整数商品号")
            count = STOCK.get(args["id"])
            text = "没有这件商品" if count is None else f"库存 {count}"
            result = {"content": [{"type": "text", "text": text}]}
        else:
            return error(-32601, "不支持的方法")
        return {**response, "result": result}


def demo():
    store = Store()
    messages = [
        {"id": 10, "method": "initialize", "params": {"protocolVersion": VERSION,
         "clientInfo": {"name": "demo", "version": "1"}, "capabilities": {}}},
        {"method": "notifications/initialized"}, {"id": 11, "method": "tools/list"},
    ]
    for i, product in enumerate([1, 2, 999, "abc"], 12):
        messages.append({"id": i, "method": "tools/call",
                         "params": {"name": "get_stock", "arguments": {"id": product}}})
    for message in messages:
        request = {"jsonrpc": "2.0", **message}
        print("客户端 →", json.dumps(request, ensure_ascii=False))
        answer = store.handle(request)
        if answer is not None:
            print("服务端 ←", json.dumps(answer, ensure_ascii=False))


if __name__ == "__main__":
    if sys.argv[1:] == ["--demo"]:
        demo()
    else:
        # 标准输出只写协议消息，供本地 stdio 客户端使用。
        server = Store()
        for line in sys.stdin:
            try:
                reply = server.handle(json.loads(line))
            except json.JSONDecodeError:
                reply = {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "无效 JSON"}}
            if reply is not None:
                print(json.dumps(reply, ensure_ascii=False), flush=True)
