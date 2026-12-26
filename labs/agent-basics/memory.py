"""仅用虚构顾客演示跨会话偏好与本轮库存。临时文件随演示结束清除。"""
import sqlite3
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory


def receive(db, user, question, fresh_stock):
    # 演示由调用方传入已确认的用户编号。真实服务应从登录态确定身份。
    row = db.execute("SELECT style FROM preferences WHERE user_id = ?", (user,)).fetchone()
    style = row[0] if row else "默认"
    # 只把本次查询结果拼进输入。库存不写入长期偏好表，0 也属于有效结果。
    fact = "库存未知" if fresh_stock is None else f"库存 {fresh_stock}"
    return f"{user} | {style} | {question} | {fact}"


def demo():
    with TemporaryDirectory() as folder:
        path = Path(folder) / "demo.db"
        with closing(sqlite3.connect(path)) as db:
            db.execute("CREATE TABLE preferences(user_id TEXT PRIMARY KEY, style TEXT NOT NULL)")
            # 甲明确选择了简短回复，演示只保存这一项。
            db.execute("INSERT INTO preferences VALUES (?, ?)", ("甲", "简短"))
            db.commit()
            print(receive(db, "甲", "还有几本？", 5))
        # 重开连接，模拟新会话。甲能读回偏好，乙不能读到甲的偏好。
        with closing(sqlite3.connect(path)) as db:
            print(receive(db, "甲", "现在呢？", None))
            print(receive(db, "甲", "现在呢？", 4))
            print(receive(db, "乙", "还有几本？", 0))


if __name__ == "__main__":
    demo()
