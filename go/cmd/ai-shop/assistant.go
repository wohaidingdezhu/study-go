package main

import (
	"context"
	"errors"
	"fmt"
	"regexp"
	"strconv"
	"strings"

	"study-go/order"
)

type emit func(kind, text string) error

// 这堂课只开放两个只读动作。参数用正整数，缺失、负数和小数都不能当商品号。
type function struct {
	Name      string `json:"name"`
	Arguments struct {
		ID int64 `json:"id,omitempty"`
	} `json:"arguments"`
}
type call struct {
	Function function `json:"function"`
}
type message struct {
	Role      string `json:"role"`
	Content   string `json:"content"`
	ToolCalls []call `json:"tool_calls,omitempty"`
	ToolName  string `json:"tool_name,omitempty"`
}

// 演示模式只认识明确的关键词。用户没有给商品号时绝不猜一个默认编号。
var number = regexp.MustCompile(`(?:库存\s*|商品\s*)([0-9]+)$|([0-9]+)\s*号`)

func example(q string) message {
	var c call
	c.Function.Name = "manual"
	if strings.Contains(q, "库存") || strings.Contains(q, "还剩") {
		matches := number.FindStringSubmatch(q)
		if matches == nil {
			return message{}
		}
		c.Function.Name = "stock"
		id, err := strconv.ParseInt(matches[1]+matches[2], 10, 64)
		if err != nil {
			return message{}
		}
		c.Function.Arguments.ID = id
	}
	return message{Role: "assistant", ToolCalls: []call{c}}
}

// 一个问题最多一次工具调用和两轮模型请求。第一轮选动作，第二轮读证据并组织答案。
func (a assistant) run(ctx context.Context, q string, send emit) error {
	mode := "演示模式 · 固定规则选工具"
	if a.model != "" {
		mode = "本机模型 · " + a.model
	}
	if err := send("mode", mode); err != nil {
		return err
	}
	messages := []message{
		{Role: "system", Content: "你是文具店助手。每个问题只用一个工具。库存用 stock，缺商品号就追问。规则用 manual。不执行写操作。拿到工具结果后仅据此用中文回答，不编造数字。"},
		{Role: "user", Content: q},
	}
	var decision message
	if a.model == "" {
		decision = example(q)
	} else {
		var err error
		decision, err = a.choose(ctx, messages)
		if err != nil {
			return err
		}
	}
	if len(decision.ToolCalls) == 0 {
		// 没查到证据时只展示澄清提示，避免把模型直接给出的库存数字当作事实。
		return send("delta", "请说明要查的商品编号或手册主题，例如“库存 1”或“如何退货”。")
	}
	if len(decision.ToolCalls) != 1 {
		return errors.New("本次出现多个工具请求，请一次只问一个问题")
	}
	action := decision.ToolCalls[0].Function
	label := action.Name
	if label == "stock" {
		label += fmt.Sprintf(" · 商品号 %d", action.Arguments.ID)
	}
	if err := send("tool", label); err != nil {
		return err
	}
	source, content, err := a.execute(ctx, action, q)
	if err != nil {
		return err
	}
	if source == "" {
		// 没有记录和工具出错分别处理，也不交给模型补写一个不存在的答案。
		if err := send("empty", content); err != nil {
			return err
		}
		return send("delta", content)
	}
	if err := send("source", source+" · "+content); err != nil {
		return err
	}
	if a.model == "" {
		// 教学用两段发送，只演示事件协议，不模拟模型耗时。
		if err := send("delta", "查询结果："); err != nil {
			return err
		}
		return send("delta", content)
	}
	messages = append(messages, decision, message{Role: "tool", ToolName: action.Name, Content: content})
	return a.generate(ctx, messages, send)
}

// 模型只能提出建议。switch 枚举允许的动作，程序决定实际读哪份数据。
func (a assistant) execute(ctx context.Context, action function, q string) (string, string, error) {
	switch action.Name {
	case "stock":
		id := action.Arguments.ID
		if id < 1 {
			return "", "", errors.New("商品号必须是正整数")
		}
		product, err := a.store.Product(ctx, id)
		if errors.Is(err, order.ErrNotFound) {
			return "", "没有这件商品，请核对编号。", nil
		}
		if err != nil {
			return "", "", err
		}
		return fmt.Sprintf("商品 %d", id), fmt.Sprintf("%s 库存 %d 本。", product.Name, product.Stock), nil
	case "manual":
		return a.retrieve(ctx, q)
	default:
		return "", "", errors.New("拒绝执行未开放的工具")
	}
}
