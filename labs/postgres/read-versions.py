"""从项目根目录运行 python3 labs/postgres/read-versions.py。需要 Docker 和 postgres:16。
临时数据库不映射端口、不挂载本机目录，结束后只停止这次创建的容器。
"""
from pathlib import Path
import subprocess
import time


def docker(*args, sql=None, timeout=30):
    return subprocess.run(["docker", *args], input=sql, text=True, check=True,
                          stdout=subprocess.PIPE, timeout=timeout).stdout.strip()


def compare(container):
    command = ["exec", "-i", container, "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres"]

    # 甲保持同一连接，乙每次以独立连接执行一次并自动提交。
    def other(sql):
        return docker(*command, sql=sql)

    def verify(actual, expected):
        if actual != expected:
            raise RuntimeError(f"预期 {expected}，实际 {actual}")

    other("CREATE TABLE goods(id int PRIMARY KEY, stock int NOT NULL CHECK(stock >= 0));")
    other("INSERT INTO goods VALUES (1, 5);")
    read = "SELECT stock FROM goods WHERE id = 1;"
    with subprocess.Popen(["docker", *command], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          text=True, bufsize=1) as first:
        def query(sql):
            # 标志行用来确认甲的语句已执行完，不能靠猜测 sleep 时长安排并发顺序。
            first.stdin.write(sql + "\n\\echo done\n")
            first.stdin.flush()
            lines = []
            for line in first.stdout:
                if line.strip() == "done":
                    return "\n".join(lines)
                lines.append(line.strip())
            raise RuntimeError("甲连接意外关闭")

        try:
            for level, expected in [("READ COMMITTED", "4"), ("REPEATABLE READ", "5")]:
                other("UPDATE goods SET stock = 5 WHERE id = 1;")
                query("BEGIN ISOLATION LEVEL " + level + ";")
                before = query(read)
                other("UPDATE goods SET stock = 4 WHERE id = 1;")
                after = query(read)
                query("COMMIT;")
                fresh = query(read)
                verify((before, after, fresh), ("5", expected, "4"))
                print(f"{level} | 甲先读 {before} | 乙提交后甲读 {after} | 甲另开事务读 {fresh}")

            other("UPDATE goods SET stock = 1 WHERE id = 1;")
            query("BEGIN;")
            sale = "UPDATE goods SET stock = stock - 1 WHERE id = 1 AND stock >= 1 RETURNING stock;"
            verify(query(sale), "0")
            # 甲尚未提交。乙的普通读取可见旧版本，但抢同一行的写锁会遇到冲突。
            verify(other(read), "1")
            locked = other("""DO $$
                BEGIN
                    PERFORM id FROM goods WHERE id = 1 FOR UPDATE NOWAIT;
                    RAISE EXCEPTION '应该发生行锁冲突';
                EXCEPTION WHEN lock_not_available THEN
                    NULL;
                END $$;
                SELECT 'locked';""")
            verify(locked, "locked")
            query("COMMIT;")
            verify(other(sale), "")
            verify(other(read), "0")
            print("行锁 | 甲未提交时乙普通读为 1 | 乙立即加锁失败 | 甲提交后乙再扣，更新 0 行")
        finally:
            first.stdin.close()

    # 复用现有 5 万笔订单脚本。不同机器的计划和耗时可以不同，只摘出真实的扫描节点。
    script = Path(__file__).with_name("query-plans.sql").read_text(encoding="utf8")
    plan = other(script)
    for line in plan.splitlines():
        if "Scan" in line:
            print(line.strip())


def main():
    container = docker("run", "--rm", "-d", "--network", "none", "--tmpfs", "/var/lib/postgresql/data",
                       "-e", "POSTGRES_HOST_AUTH_METHOD=trust", "postgres:16", timeout=180)
    try:
        for _ in range(45):
            # 初始化临时进程只用 Unix socket。等正式监听回环地址后再建表。
            try:
                docker("exec", container, "pg_isready", "-q", "-U", "postgres", "-h", "127.0.0.1")
                break
            except subprocess.CalledProcessError:
                time.sleep(1)
        else:
            raise RuntimeError("临时数据库未能启动")
        compare(container)
    finally:
        docker("stop", container)


if __name__ == "__main__":
    main()
