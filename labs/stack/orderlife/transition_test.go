package orderlife

import (
	"context"
	_ "embed"
	"errors"
	"fmt"
	"os"
	"sync"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

//go:embed setup.sql
var setupSQL string

// 每组测试只操作自己创建的空命名空间，多个数据库连接可以同时看到其中的订单。
func fixture(t *testing.T) (context.Context, *pgxpool.Pool) {
	t.Helper()
	url := os.Getenv("ORDER_LAB_DATABASE_URL")
	if url == "" {
		t.Skip("需要专用测试库，启动方法见 orderlife/README.md")
	}
	ctx, cancel := context.WithTimeout(t.Context(), 15*time.Second)
	t.Cleanup(cancel)
	admin, err := pgx.Connect(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { admin.Close(context.Background()) })
	name := fmt.Sprintf("order_lab_%d", time.Now().UnixNano())
	if _, err := admin.Exec(ctx, "CREATE SCHEMA "+name); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		cleanup, stop := context.WithTimeout(context.Background(), 5*time.Second)
		defer stop()
		if _, err := admin.Exec(cleanup, "DROP SCHEMA "+name+" CASCADE"); err != nil {
			t.Error(err)
		}
	})

	cfg, err := pgxpool.ParseConfig(url)
	if err != nil {
		t.Fatal(err)
	}
	cfg.ConnConfig.RuntimeParams["search_path"] = name
	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(pool.Close)
	if _, err := pool.Exec(ctx, setupSQL); err != nil {
		t.Fatal(err)
	}
	return ctx, pool
}

// 断言直接读提交后的两张表，不能只相信业务函数的返回值。
func snapshot(t *testing.T, ctx context.Context, pool *pgxpool.Pool) string {
	t.Helper()
	var status string
	var stock int
	err := pool.QueryRow(ctx, `SELECT status, stock FROM lesson_orders o
		JOIN lesson_products p ON p.id = o.product_id WHERE o.id = 1`).Scan(&status, &stock)
	if err != nil {
		t.Fatal(err)
	}
	t.Logf("订单 %s，库存 %d 本", status, stock)
	return fmt.Sprintf("%s/%d", status, stock)
}

func TestCancel(t *testing.T) {
	ctx, pool := fixture(t)
	for _, step := range []struct {
		owner, id int
		action    string
		changed   bool
		want      string
	}{
		{202, 1, "cancel", false, "pending/3"},
		{101, 2, "cancel", false, "pending/3"},
		{101, 1, "cancel", true, "cancelled/5"},
		{101, 1, "cancel", false, "cancelled/5"},
		{101, 1, "pay", false, "cancelled/5"},
	} {
		t.Logf("用户 %d 对订单 %d 尝试 %s", step.owner, step.id, step.action)
		changed, err := Transition(ctx, pool, step.owner, step.id, step.action)
		if err != nil || changed != step.changed || snapshot(t, ctx, pool) != step.want {
			t.Fatalf("步骤 %+v，实际发生变化 %t，错误 %v", step, changed, err)
		}
	}
}

func TestPaid(t *testing.T) {
	ctx, pool := fixture(t)
	// 固定让付款先成功，确保即使并发测试每次都是取消先到，也覆盖已付款分支。
	for i, action := range []string{"pay", "cancel", "pay"} {
		changed, err := Transition(ctx, pool, 101, 1, action)
		if err != nil || changed != (i == 0) || snapshot(t, ctx, pool) != "paid/3" {
			t.Fatalf("第 %d 次操作 %s，实际发生变化 %t，错误 %v", i+1, action, changed, err)
		}
	}
}

func TestRollback(t *testing.T) {
	ctx, pool := fixture(t)
	// 临时规定货架最多放 4 本，让第二条 UPDATE 真正失败。
	if _, err := pool.Exec(ctx, "ALTER TABLE lesson_products ADD CHECK (stock <= 4)"); err != nil {
		t.Fatal(err)
	}
	changed, err := Transition(ctx, pool, 101, 1, "cancel")
	var constraint *pgconn.PgError
	if changed || !errors.As(err, &constraint) || constraint.Code != "23514" {
		t.Fatalf("预期违反库存约束，得到 %v", err)
	}
	if snapshot(t, ctx, pool) != "pending/3" {
		t.Fatal("订单状态没有回滚")
	}
}

func TestRace(t *testing.T) {
	for _, pair := range [][2]string{{"cancel", "cancel"}, {"pay", "cancel"}, {"pay", "pay"}} {
		t.Run(pair[0]+"-"+pair[1], func(t *testing.T) {
			ctx, pool := fixture(t)
			// 同时放行。测试不假定谁先写，只核对恰好一个动作成功及最终库存。
			start := make(chan struct{})
			winners := make(chan string, len(pair))
			var wg sync.WaitGroup
			for _, action := range pair {
				wg.Go(func() {
					<-start
					changed, err := Transition(ctx, pool, 101, 1, action)
					if err != nil {
						t.Error(err)
					} else if changed {
						winners <- action
					}
				})
			}
			close(start)
			wg.Wait()
			if len(winners) != 1 {
				t.Fatalf("预期恰好改动一次，实际 %d 次", len(winners))
			}
			want := map[string]string{"pay": "paid/3", "cancel": "cancelled/5"}[<-winners]
			if snapshot(t, ctx, pool) != want {
				t.Fatalf("预期 %s", want)
			}
		})
	}
}
