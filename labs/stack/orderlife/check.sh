#!/usr/bin/env bash
# 从任意目录运行。仅创建和清理自己的临时容器，不读取现有服务的连接设置。
set -euo pipefail
cd "$(dirname "$0")/.."
id=$(docker run --rm -d -e POSTGRES_PASSWORD=lesson -p 127.0.0.1::5432 postgres:16)
trap 'docker stop "$id" >/dev/null' EXIT

# 等正式服务开始监听 TCP 后再跑测试。随机端口避免占用本机已有数据库的端口。
port=$(docker port "$id" 5432/tcp | cut -d: -f2)
for attempt in {1..30}; do
  if docker exec "$id" pg_isready -h 127.0.0.1 -U postgres >/dev/null; then
    export ORDER_LAB_DATABASE_URL="postgres://postgres:lesson@127.0.0.1:$port/postgres?sslmode=disable"
    go test -v -count=1 ./orderlife
    exit 0
  fi
  sleep 1
done
echo "临时 PostgreSQL 在 30 秒内未就绪，请检查 Docker 资源后重试。" >&2
exit 1
