package orderlife

import (
	"context"
	_ "embed"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

//go:embed decide.sql
var decideSQL string

//go:embed executed.sql
var executedSQL string

// DecideCancellation 处理一条已经展示给本人的取消提议。实验从提议已保存开始。
// userID 由调用方从已核实的会话取得。模型不能替用户点击确认，也不能另传订单号。
// 返回值表示本次处理结果。若返回错误，调用方应核对已保存的记录再答复用户。
func DecideCancellation(ctx context.Context, pool *pgxpool.Pool, userID, proposalID int, decision string) (string, error) {
	if decision != "approved" && decision != "declined" {
		return "", errors.New("请选择确认或拒绝")
	}
	tx, err := pool.BeginTx(ctx, pgx.TxOptions{IsoLevel: pgx.ReadCommitted})
	if err != nil {
		return "", err
	}
	defer tx.Rollback(ctx)

	// 先核实这条提议的主人，并读取提议绑定的订单。没有命中时不给出他人的订单信息。
	var orderID int
	err = tx.QueryRow(ctx, decideSQL, decision, proposalID, userID).Scan(&orderID)
	if errors.Is(err, pgx.ErrNoRows) {
		return "ignored", nil
	}
	if err != nil {
		return "", err
	}

	// 拒绝只记录选择。本人同意后，也要重新检查订单归属和是否依旧待付款。
	result := "declined"
	if decision == "approved" {
		changed, err := transitionInTx(ctx, tx, userID, orderID, "cancel")
		if err != nil {
			return "", err
		}
		result = "stale"
		if changed {
			// 只有本次实际取消并回补了库存，才把 executed 从 0 改成 1。
			tag, err := tx.Exec(ctx, executedSQL, proposalID)
			if err != nil {
				return "", err
			}
			if tag.RowsAffected() != 1 {
				return "", errors.New("执行凭据写入失败")
			}
			result = "executed"
		}
	}
	// 一个事务提交提议、订单和库存。中途发生错误时，前面的 defer 负责回滚。
	if err := tx.Commit(ctx); err != nil {
		return "", err
	}
	return result, nil
}
