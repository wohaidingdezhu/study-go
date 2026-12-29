// Package orderlife 演示单商品订单的状态变化，和入门服务的订单表彼此独立。
package orderlife

import (
	"context"
	_ "embed"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// 网页 SQLite 和 Go 的 PostgreSQL 测试直接使用同一份 SQL。
//
//go:embed change.sql
var changeSQL string

//go:embed restore.sql
var restoreSQL string

// Transition 只接收业务动作。调用方负责核实身份和操作权限。
// pay 代表模拟的付款确认。真实支付还要验证支付方的通知并处理对账。
func Transition(ctx context.Context, pool *pgxpool.Pool, ownerID, orderID int, action string) (bool, error) {
	tx, err := pool.BeginTx(ctx, pgx.TxOptions{IsoLevel: pgx.ReadCommitted})
	if err != nil {
		return false, err
	}
	// 提前返回就撤销未提交的改动。提交后再调用 Rollback 不会撤销已提交的事务。
	defer tx.Rollback(ctx)
	changed, err := transitionInTx(ctx, tx, ownerID, orderID, action)
	if err != nil || !changed {
		return false, err
	}
	// 提交出错时不能直接宣告成功。真实服务还需按订单号核实最终状态。
	if err := tx.Commit(ctx); err != nil {
		return false, err
	}
	return true, nil
}

// 普通取消和助手提议共用这里的规则。提交权留给调用者，避免确认记录和库存分开提交。
func transitionInTx(ctx context.Context, tx pgx.Tx, ownerID, orderID int, action string) (bool, error) {
	var target string
	switch action {
	case "cancel":
		target = "cancelled"
	case "pay":
		target = "paid"
	default:
		return false, errors.New("不支持的订单动作")
	}

	var productID, quantity int
	err := tx.QueryRow(ctx, changeSQL, target, orderID, ownerID).Scan(&productID, &quantity)
	if errors.Is(err, pgx.ErrNoRows) {
		// 订单不存在、归属不符或已离开待付款，统一表示这次没有发生变化。
		return false, nil
	}
	if err != nil {
		return false, err
	}
	if action == "cancel" {
		// 已扣过库存，只有成功取消的那一次才加回去。付款确认不再扣库存。
		tag, err := tx.Exec(ctx, restoreSQL, quantity, productID)
		if err != nil {
			return false, err
		}
		if tag.RowsAffected() != 1 {
			return false, errors.New("未更新对应商品")
		}
	}
	return true, nil
}
