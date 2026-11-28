"""用独立队列观察：业务事件相同，RabbitMQ 的重投标记也可能不同。"""
import argparse
import base64
import json
from urllib.error import URLError
from urllib.request import Request, urlopen
from uuid import uuid4


def run(port):
    base = f"http://127.0.0.1:{port}/api"
    # 每次实验只操作自己创建的队列。中断后，无人使用的队列也会自动过期。
    queue = f"study.delivery.{uuid4().hex}"
    path = f"/queues/%2F/{queue}"
    auth = base64.b64encode(b"study:study").decode()

    def request(method, endpoint, body=None):
        data = json.dumps(body).encode() if body is not None else None
        req = Request(base + endpoint, method=method, data=data, headers={
            "Authorization": f"Basic {auth}", "Content-Type": "application/json",
        })
        with urlopen(req, timeout=8) as response:
            raw = response.read()
            return json.loads(raw) if raw else None

    def publish():
        # relay 重试时沿用同一业务 eventId；这里也刻意保持消息体和 message_id 一致。
        result = request("POST", "/exchanges/%2F/amq.default/publish", {
            "properties": {"message_id": "41", "content_type": "application/json"},
            "routing_key": queue, "payload_encoding": "string",
            "payload": json.dumps({"eventId": 41, "orderId": 7, "type": "order.created.v1"}),
        })
        if not result["routed"]:
            raise RuntimeError("消息未进入实验队列")

    def receive(label, requeue, expected):
        deliveries = request("POST", path + "/get", {
            "count": 1, "encoding": "auto", "truncate": 2000,
            "ackmode": "reject_requeue_true" if requeue else "ack_requeue_false",
        })
        if not deliveries:
            raise RuntimeError("没有读到刚发送的消息")
        delivery = deliveries[0]
        event_id = json.loads(delivery["payload"])["eventId"]
        redelivered = delivery["redelivered"]
        print(f"{label}  eventId={event_id}  redelivered={str(redelivered).lower()}")
        if event_id != 41 or redelivered is not expected:
            raise RuntimeError("实测的事件编号或重投标记与预期不一致")

    request("PUT", path, {"durable": True, "auto_delete": False, "arguments": {"x-expires": 300000}})
    try:
        publish()
        receive("第一次发布", requeue=False, expected=False)
        publish()
        # 第二次发布产生新的队列消息。读到后放回该队列，再观察同一条消息的下一次投递。
        receive("同事件再发布", requeue=True, expected=False)
        receive("队列再次投递", requeue=False, expected=True)
    finally:
        request("DELETE", path)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=15672, help="本机 RabbitMQ 管理端口")
    try:
        run(parser.parse_args().port)
    except (URLError, TimeoutError, RuntimeError) as error:
        raise SystemExit(f"实验未完成：{error}。请核对 RabbitMQ 状态和管理端口。")
