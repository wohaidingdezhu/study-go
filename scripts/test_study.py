"""检查课程补题时，原有练习证据和复习日期仍然保留。"""

from datetime import date
from pathlib import Path
import sqlite3
import subprocess
import sys
from tempfile import TemporaryDirectory
from types import SimpleNamespace
import unittest

from study import ROOT, init_progress, load_deck, record_practice, sync_review_cards
from study_web import RequestError, StudyHandler


class ReviewSyncTests(unittest.TestCase):
    def setUp(self):
        self.directory = TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.path = Path(self.directory.name) / "progress.sqlite3"
        init_progress(self.path)
        self.db = sqlite3.connect(self.path)
        self.addCleanup(self.db.close)
        self.task = {"id": "cache", "cards": [{"id": "existing"}, {"id": "added"}]}

    def seed_previous_progress(self):
        record_practice(self.db, {**self.task, "cards": self.task["cards"][:1]}, "已经验证缓存回源")
        with self.db:
            self.db.execute("UPDATE review SET streak=3, due='2099-01-01' WHERE card_id='existing'")

    def test_adds_new_cards_to_completed_tasks_and_keeps_schedule(self):
        self.seed_previous_progress()
        with self.db:
            sync_review_cards(self.db, {"cache": self.task})
        self.assertEqual(self.db.execute("SELECT streak, due FROM review WHERE card_id='existing'").fetchone(),
                         (3, "2099-01-01"))
        self.assertEqual(self.db.execute("SELECT streak, due FROM review WHERE card_id='added'").fetchone(),
                         (0, date.today().isoformat()))
        self.assertEqual(self.db.execute("SELECT evidence FROM practice WHERE task_id='cache'").fetchone(),
                         ("已经验证缓存回源",))

    def test_repeated_sync_keeps_existing_rows(self):
        self.seed_previous_progress()
        with self.db:
            sync_review_cards(self.db, {"cache": self.task})
        previous_changes = self.db.total_changes
        with self.db:
            sync_review_cards(self.db, {"cache": self.task})
        self.assertEqual(self.db.total_changes, previous_changes)
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM review").fetchone()[0], 2)

    def test_unfinished_tasks_do_not_get_review_cards(self):
        with self.db:
            sync_review_cards(self.db, {"cache": self.task})
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM review").fetchone()[0], 0)

    def test_removed_tasks_and_cards_remain_preserved(self):
        with self.db:
            self.db.execute("INSERT INTO practice (task_id, evidence) VALUES ('retired', '旧练习证据')")
            self.db.execute("INSERT INTO review VALUES ('retired-card', 2, '2099-01-02')")
            sync_review_cards(self.db, {"cache": self.task})
        self.assertEqual(self.db.execute("SELECT * FROM review").fetchall(),
                         [("retired-card", 2, "2099-01-02")])
        self.assertEqual(self.db.execute("SELECT evidence FROM practice WHERE task_id='retired'").fetchone(),
                         ("旧练习证据",))

    def test_saving_evidence_also_queues_new_cards_without_resetting_old(self):
        self.seed_previous_progress()
        record_practice(self.db, self.task, "第二次验证结果", expected_revision=1)
        self.assertEqual(self.db.execute("SELECT streak, due FROM review WHERE card_id='existing'").fetchone(),
                         (3, "2099-01-01"))
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM review").fetchone()[0], 2)
        self.assertEqual(self.db.execute("SELECT evidence FROM practice WHERE task_id='cache'").fetchone(),
                         ("第二次验证结果",))

    def test_agent_today_skips_early_work_and_stops_after_last_lesson(self):
        tasks, _ = load_deck()
        lessons = [task for key, task in tasks.items() if key.startswith("agent-")]

        def today():
            return subprocess.run([sys.executable, str(ROOT / "scripts/study.py"), "--db",
                                   str(self.path), "today", "--agent"],
                                  capture_output=True, text=True, check=True).stdout

        self.assertIn("agent-loop ·", today())
        for task in lessons[:7] + [lessons[8]]:
            record_practice(self.db, task, "提前学过")
        self.assertIn("agent-tool-policy ·", today())
        record_practice(self.db, lessons[7], "补上第八天")
        self.assertIn("Agent Day 10 /", today())
        for task in lessons[9:]:
            record_practice(self.db, task, "已练习")
        self.assertIn("Agent 课程已记录完毕", today())

    def test_cli_today_syncs_existing_progress(self):
        tasks, _ = load_deck()
        task = tasks["cache"]
        record_practice(self.db, {**task, "cards": task["cards"][:1]}, "已完成缓存练习")
        result = subprocess.run([sys.executable, str(ROOT / "scripts/study.py"),
                                 "--db", str(self.path), "today"],
                                capture_output=True, text=True, check=True)
        self.assertIn(f"到期复习 {len(task['cards'])} 张", result.stdout)
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM review").fetchone()[0], len(task["cards"]))

    def test_workbench_snapshot_syncs_existing_progress(self):
        tasks, cards = load_deck()
        task = tasks["cache"]
        record_practice(self.db, {**task, "cards": task["cards"][:1]}, "已完成缓存练习")
        handler = object.__new__(StudyHandler)
        handler.command = "GET"
        handler.server = SimpleNamespace(db_path=self.path, deck=(tasks, cards))
        snapshot = handler.study_data("/api/study", {})
        self.assertEqual({card["id"] for card in snapshot["due"]}, {card["id"] for card in task["cards"]})
        self.assertEqual({card["taskId"] for card in snapshot["due"]}, {"cache"})
        self.assertEqual(next(row for row in snapshot["tasks"] if row["id"] == "cache")["note"], "已完成缓存练习")

    def test_repair_lookup_preserves_the_failed_cards_schedule(self):
        tasks, cards = load_deck()
        task = tasks["read-product"]
        card = task["cards"][0]
        record_practice(self.db, task, "比较过两次商品查询")
        handler = object.__new__(StudyHandler)
        handler.server = SimpleNamespace(db_path=self.path, deck=(tasks, cards))
        path = "/api/review/" + card["id"]
        handler.command = "POST"
        handler.read_json = lambda: {"date": date.today().isoformat(), "streak": 0, "correct": False}
        schedule = handler.study_data(path, {})
        handler.command = "GET"
        result = handler.study_data(path, {})
        self.assertEqual(result, {**schedule, "question": card["question"], "answer": card["answer"],
                                  "repair": card["repair"], "taskId": task["id"], "task": task["title"]})
        snapshot = handler.study_data("/api/study", {})
        self.assertEqual(snapshot["due"], [])
        self.assertEqual(snapshot["upcoming"], {"date": schedule["nextDue"], "count": 1})

    def test_next_review_counts_only_active_cards_on_the_first_date(self):
        tasks, cards = load_deck()
        task = tasks["product-table"]
        handler = object.__new__(StudyHandler)
        handler.server = SimpleNamespace(db_path=self.path, deck=(tasks, cards))
        handler.command = "GET"
        self.assertIsNone(handler.study_data("/api/study", {})["upcoming"])
        record_practice(self.db, task, "已比较两种库存查询")
        with self.db:
            self.db.execute("UPDATE review SET due='2099-01-03'")
            self.db.execute("INSERT INTO review VALUES ('retired-card', 0, '2099-01-02')")
        self.assertEqual(handler.study_data("/api/study", {})["upcoming"],
                         {"date": "2099-01-03", "count": len(task["cards"])})

    def test_agent_checks_and_next_review_are_scoped_to_one_lesson(self):
        tasks, cards = load_deck()
        handler = object.__new__(StudyHandler)
        handler.server = SimpleNamespace(db_path=self.path, deck=(tasks, cards))
        handler.command = "GET"
        for task_id in ("agent-loop", "agent-context", "read-product"):
            record_practice(self.db, tasks[task_id], "练习证据")
        snapshot = handler.study_data("/api/study", {})
        for row in snapshot["due"]:
            self.assertNotIn("checks", row)
            self.assertNotIn("answer", row)
            if row["taskId"].startswith("agent-"):
                solution = handler.study_data("/api/review/" + row["id"], {})
                self.assertEqual(solution["checks"], cards[row["id"]][1]["checks"])
        with self.db:
            self.db.execute("UPDATE review SET due='2099-03-04'")
            self.db.execute("UPDATE review SET due='2099-03-06' WHERE card_id='agent-loop-status'")
        snapshot = handler.study_data("/api/study", {})
        plans = {row["id"]: row["upcoming"] for row in snapshot["tasks"]}
        self.assertEqual(plans["agent-loop"], {"date": "2099-03-04", "count": 1})
        self.assertEqual(plans["agent-context"], {"date": "2099-03-04", "count": 2})
        self.assertIsNone(plans["agent-evaluation"])
        self.assertEqual(snapshot["upcoming"], {"date": "2099-03-04", "count": 4})

    def test_old_progress_and_two_editors(self):
        # 从升级前真实的表结构开始，分别用网页和 CLI 共用的写入函数保存。
        old = Path(self.directory.name) / "old.sqlite3"
        with sqlite3.connect(old) as db:
            db.execute("CREATE TABLE practice (task_id TEXT PRIMARY KEY, evidence TEXT NOT NULL)")
            db.execute("INSERT INTO practice VALUES ('cache', '第一版')")
        init_progress(old)
        handler = object.__new__(StudyHandler)
        handler.command = "POST"
        handler.server = SimpleNamespace(db_path=old, deck=load_deck())
        payload = {"expectedRevision": 1, "evidence": "网页草稿"}
        handler.read_json = lambda: payload
        with sqlite3.connect(old) as db:
            self.assertEqual(record_practice(db, self.task, "CLI 新版", 1), 2)
            with self.assertRaises(RequestError) as conflict:
                handler.study_data("/api/practice/cache", {})
            self.assertEqual(conflict.exception.status, 409)
            self.assertEqual(db.execute("SELECT evidence, revision FROM practice").fetchone(), ("CLI 新版", 2))
            payload["expectedRevision"] = 2
            self.assertEqual(handler.study_data("/api/practice/cache", {})["revision"], 3)
            # 回包丢失时重试同一正文，版本也应保持不变。
            self.assertEqual(handler.study_data("/api/practice/cache", {})["revision"], 3)


if __name__ == "__main__":
    unittest.main()
