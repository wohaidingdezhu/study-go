#!/usr/bin/env python3
"""从本机提供 React、学习进度和可选的 Agent 实验接口。"""

import argparse
from collections import Counter, defaultdict
from contextlib import closing
from datetime import date
import http.client
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import re
import sqlite3
from urllib.parse import parse_qs, urlsplit

from study import DEFAULT_DB, INTERVALS, ROOT, due_cards, grade_card, init_progress, load_deck, record_practice, sync_review_cards


DIST = ROOT / "web/dist"
ASSETS = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/assets/app.css": ("assets/app.css", "text/css; charset=utf-8"),
    "/assets/app.js": ("assets/app.js", "text/javascript; charset=utf-8"),
}
AGENT_PATHS = {
    "GET": re.compile(r"/(?:releases|readyz|runtime/overview|runs(?:/[1-9][0-9]*(?:/events)?)?)\Z"),
    "POST": re.compile(r"/runs(?:/[1-9][0-9]*/(?:cancel|retry))?\Z"),
}
GUIDE_DIRS = {"docs", "exercises", "go", "java", "labs", "scripts"}
GUIDE_TYPES = {".md", ".go", ".java", ".py", ".sh", ".sql", ".lua", ".yaml", ".xml", ".cjs", ".js"}


def next_review(counts):
    """只返回最近一次的日期和当天张数，后续日期不计入本次。"""
    first = min(counts, default=None)
    return {"date": first, "count": counts[first]} if first else None


class RequestError(Exception):
    def __init__(self, status, message):
        self.status = status
        self.message = message


class StudyHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.handle_request()

    def do_POST(self):
        self.handle_request()

    def handle_request(self):
        port = self.server.server_port
        hosts = {f"127.0.0.1:{port}", f"localhost:{port}"}
        origin = self.headers.get("Origin")
        try:
            if self.headers.get("Host") not in hosts or (origin and origin not in {f"http://{host}" for host in hosts}):
                raise RequestError(403, "请通过本机地址访问学习工作台。")
            url = urlsplit(self.path)
            if url.path.startswith("/api/agent/"):
                self.proxy_agent(url.path.removeprefix("/api/agent"), url.query)
            elif url.path.startswith("/api/"):
                self.send_json(self.study_data(url.path, parse_qs(url.query)))
            elif self.command == "GET" and re.fullmatch(r"/assets/chunk-[A-Z0-9]{8}\.js", url.path):
                # 仅允许构建器生成的模块名。重新构建后，旧标签页可能还在请求已删除的模块。
                module = DIST / url.path[1:]
                if not module.is_file() or module.is_symlink():
                    raise RequestError(404, "课程模块已更新，请刷新页面。")
                self.send_body(200, "text/javascript; charset=utf-8", module.read_bytes())
            elif self.command == "GET" and url.path in ASSETS:
                name, content_type = ASSETS[url.path]
                self.send_body(200, content_type, (DIST / name).read_bytes())
            else:
                raise RequestError(404, "没有找到这个页面。")
        except RequestError as error:
            self.send_json({"error": error.message}, error.status)
        except (BrokenPipeError, ConnectionResetError):
            # 页面切换时浏览器可以主动取消轮询，无需再次尝试写响应。
            pass
        except (OSError, sqlite3.Error, http.client.HTTPException) as error:
            self.log_error("%s", error)
            self.send_json({"error": "本机服务暂时无法处理，请重试。"}, 500)

    def read_body(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError as error:
            raise RequestError(400, "请求长度不正确。") from error
        if not 0 < length <= 16_384:
            raise RequestError(400, "请提交内容，最多 16 KB。")
        return self.rfile.read(length)

    def read_json(self):
        if self.headers.get_content_type() != "application/json":
            raise RequestError(415, "请提交 JSON 内容。")
        try:
            payload = json.loads(self.read_body())
        except (ValueError, UnicodeError) as error:
            raise RequestError(400, "请求内容格式不正确。") from error
        if not isinstance(payload, dict):
            raise RequestError(400, "请提交 JSON 对象。")
        return payload

    def study_data(self, path, query):
        if path == "/api/guide" and self.command == "GET":
            return self.read_guide(query.get("path", [""])[0])

        # 每个请求使用自己的 SQLite 连接，命令行和浏览器使用同一套事务方法。
        with closing(sqlite3.connect(self.server.db_path)) as db:
            tasks, cards = self.server.deck
            if path == "/api/study" and self.command == "GET":
                with db:
                    db.execute("BEGIN")
                    sync_review_cards(db, tasks)
                    evidence = {key: (note, revision) for key, note, revision in
                                db.execute("SELECT task_id, evidence, revision FROM practice")}
                    queue = due_cards(db, cards)
                    # 只统计现有课程里的卡片。已下架的题仍可保留历史进度。
                    counts = Counter()
                    by_task = defaultdict(Counter)
                    for card_id, due in db.execute(
                        "SELECT card_id, due FROM review WHERE due > ?", (date.today().isoformat(),)
                    ):
                        if card_id in cards:
                            counts[due] += 1
                            by_task[cards[card_id][0]["id"]][due] += 1
                return {
                    "tasks": [{**{key: task[key] for key in ("id", "title", "guide", "practice", "evidence")},
                               "note": evidence.get(task["id"], (None, 0))[0],
                               "upcoming": next_review(by_task[task["id"]]),
                               "revision": evidence.get(task["id"], (None, 0))[1]} for task in tasks.values()],
                    "due": [{"id": card_id, "taskId": cards[card_id][0]["id"], "task": cards[card_id][0]["title"],
                             "question": cards[card_id][1]["question"], "date": due, "streak": streak}
                            for card_id, streak, due in queue],
                    "upcoming": next_review(counts),
                }
            if path.startswith("/api/practice/") and self.command == "POST":
                task_id = path.removeprefix("/api/practice/")
                if task_id not in tasks:
                    raise RequestError(404, "找不到这项练习。")
                payload = self.read_json()
                note = payload.get("evidence")
                previous = payload.get("expectedRevision", 0)
                if type(previous) is not int or previous < 0:
                    raise RequestError(400, "笔记版本无效，请重新读取。")
                if not isinstance(note, str) or not 0 < len(note.strip()) <= 2000:
                    raise RequestError(400, "请写一条实际结果，最多 2000 字。")
                revision = record_practice(db, tasks[task_id], note.strip(), previous)
                if revision is None:
                    raise RequestError(409, "这条笔记已有新版本，请对照后再保存。")
                return {"saved": True, "revision": revision}
            if path.startswith("/api/review/"):
                card_id = path.removeprefix("/api/review/")
                if card_id not in cards:
                    raise RequestError(404, "找不到这张卡片。")
                task, card = cards[card_id]
                if self.command == "GET":
                    # 重新作答只读取已安排的日期，正式评分仍走下面的版本检查。
                    schedule = db.execute("SELECT due FROM review WHERE card_id = ?", (card_id,)).fetchone()
                    return {"answer": card["answer"], "repair": card["repair"], "question": card["question"],
                            **({"checks": card["checks"]} if "checks" in card else {}),
                            "task": task["title"], "taskId": task["id"], "nextDue": schedule[0] if schedule else None}
                payload = self.read_json()
                streak, due, correct = payload.get("streak"), payload.get("date"), payload.get("correct")
                if type(streak) is not int or not 0 <= streak < len(INTERVALS) or not isinstance(due, str) or type(correct) is not bool:
                    raise RequestError(400, "复习记录格式不正确。")
                next_due = grade_card(db, card_id, streak, due, correct)
                if next_due is None:
                    raise RequestError(409, "这张卡的复习进度已经更新，请刷新后继续。")
                return {"nextDue": next_due}
        raise RequestError(404, "没有找到这个接口。")

    def read_guide(self, name):
        # 只开放教学文件类型。相对链接解析结束后再次检查根目录及允许的目录。
        if not name or "\x00" in name:
            raise RequestError(404, "找不到这份材料。")
        path = (ROOT / name).resolve()
        try:
            relative = path.relative_to(ROOT)
        except ValueError as error:
            raise RequestError(404, "找不到这份材料。") from error
        if relative.as_posix() != "README.md":
            private_path = any(part.startswith(".") or part == "node_modules" for part in relative.parts)
            if not relative.parts or relative.parts[0] not in GUIDE_DIRS or path.suffix not in GUIDE_TYPES or private_path:
                raise RequestError(404, "找不到这份材料。")
        if not path.is_file():
            raise RequestError(404, "找不到这份材料。")
        return {"path": relative.as_posix(), "type": path.suffix, "text": path.read_text(encoding="utf-8")}

    def proxy_agent(self, path, query):
        if not AGENT_PATHS[self.command].fullmatch(path):
            raise RequestError(404, "没有找到这个 Agent 接口。")
        # 创建任务需要请求体。取消和重试只需要路径里的任务 ID，可发送空 POST。
        data = self.read_body() if self.command == "POST" and path == "/runs" else None
        headers = {"Content-Type": "application/json", "Idempotency-Key": self.headers.get("Idempotency-Key", "")}
        # 同源代理只调用本机的实验服务。Agent 停机时学习功能仍独立运行。
        with closing(http.client.HTTPConnection("127.0.0.1", self.server.agent_port, timeout=5)) as agent:
            try:
                agent.request(self.command, path + (f"?{query}" if query else ""), data, headers)
                response = agent.getresponse()
                content = response.read()
            except (OSError, http.client.HTTPException) as error:
                raise RequestError(503, "Agent 服务暂不可用。启动实验容器后再重试。") from error
        self.send_body(response.status, response.getheader("Content-Type", "application/json"), content,
                       location=response.getheader("Location"))

    def send_json(self, payload, status=200):
        self.send_body(status, "application/json; charset=utf-8", json.dumps(payload, ensure_ascii=False).encode())

    def send_body(self, status, content_type, content, *, location=None):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        if location:
            self.send_header("Location", location)
        self.end_headers()
        self.wfile.write(content)


def main():
    parser = argparse.ArgumentParser(description="Go × Java 本地学习工作台")
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--agent-port", type=int, default=18084)
    parser.add_argument("--db", type=type(DEFAULT_DB), default=DEFAULT_DB)
    args = parser.parse_args()
    if not (DIST / "index.html").exists():
        parser.error("请先执行 npm --prefix web run build")
    init_progress(args.db)
    with ThreadingHTTPServer(("127.0.0.1", args.port), StudyHandler) as server:
        server.db_path, server.agent_port, server.deck = args.db, args.agent_port, load_deck()
        print(f"学习工作台 http://127.0.0.1:{server.server_port}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
