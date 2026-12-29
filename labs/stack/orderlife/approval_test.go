package orderlife

import (
	"context"
	"fmt"
	"sync"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"
)

// 重新读库核对，避免只验证函数返回的字符串。
func evidence(t *testing.T, ctx context.Context, pool *pgxpool.Pool, want string) {
	t.Helper()
	var decision string
	var executed int
	if err := pool.QueryRow(ctx, "SELECT decision, executed FROM lesson_cancellations WHERE id = 7").Scan(&decision, &executed); err != nil {
		t.Fatal(err)
	}
	got := fmt.Sprintf("%s/%d/%s", decision, executed, snapshot(t, ctx, pool))
	t.Logf("提议 7 · 决定/是否执行/订单/库存 = %s", got)
	if got != want {
		t.Fatalf("期望 %s，实际 %s", want, got)
	}
}

func TestApproval(t *testing.T) {
	t.Run("拒绝后不能再执行", func(t *testing.T) {
		ctx, pool := fixture(t)
		for _, step := range []struct {
			user, proposal int
			decision, want string
		}{
			{202, 7, "approved", "ignored"},
			{101, 8, "approved", "ignored"},
			{101, 7, "declined", "declined"},
			{101, 7, "approved", "ignored"},
		} {
			result, err := DecideCancellation(ctx, pool, step.user, step.proposal, step.decision)
			if result != step.want || err != nil {
				t.Fatalf("步骤 %+v 得到 %q %v", step, result, err)
			}
		}
		evidence(t, ctx, pool, "declined/0/pending/3")
	})
	t.Run("等待时已经付款", func(t *testing.T) {
		ctx, pool := fixture(t)
		if changed, err := Transition(ctx, pool, 101, 1, "pay"); !changed || err != nil {
			t.Fatal("付款失败", err)
		}
		if result, err := DecideCancellation(ctx, pool, 101, 7, "approved"); result != "stale" || err != nil {
			t.Fatalf("期望提议已失效，得到 %q %v", result, err)
		}
		evidence(t, ctx, pool, "approved/0/paid/3")
	})
	t.Run("并发确认只执行一次", func(t *testing.T) {
		ctx, pool := fixture(t)
		var wg sync.WaitGroup
		results := make(chan string, 2)
		for range 2 {
			wg.Go(func() {
				result, err := DecideCancellation(ctx, pool, 101, 7, "approved")
				if err != nil {
					t.Error(err)
				}
				results <- result
			})
		}
		wg.Wait()
		counts := map[string]int{}
		counts[<-results]++
		counts[<-results]++
		if counts["executed"] != 1 || counts["ignored"] != 1 {
			t.Fatalf("应只执行一次，得到 %v", counts)
		}
		evidence(t, ctx, pool, "approved/1/cancelled/5")
	})
	t.Run("回补失败一起回滚", func(t *testing.T) {
		ctx, pool := fixture(t)
		if _, err := pool.Exec(ctx, "ALTER TABLE lesson_products ADD CHECK (stock <= 4)"); err != nil {
			t.Fatal(err)
		}
		if result, err := DecideCancellation(ctx, pool, 101, 7, "approved"); result != "" || err == nil {
			t.Fatalf("期望写入失败，得到 %q %v", result, err)
		}
		evidence(t, ctx, pool, "waiting/0/pending/3")
	})
}
