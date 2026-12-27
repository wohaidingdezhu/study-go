package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
)

// Ollama 用工具描述告诉模型有哪些函数。描述只是说明书，真正的权限和查询在 execute 中。
var tools = json.RawMessage(`[
  {"type":"function","function":{"name":"stock","description":"按商品编号查当前库存","parameters":{"type":"object","properties":{"id":{"type":"integer","minimum":1,"description":"用户明确提供的商品编号"}},"required":["id"]}}},
  {"type":"function","function":{"name":"manual","description":"按用户原问题检索商店手册，如退货、配送或发票","parameters":{"type":"object","properties":{}}}}
]`)

// 两轮都用 POST。请求取消或超时时，Go 会同时停止等待模型。
func (a assistant) post(ctx context.Context, path string, payload any) (io.ReadCloser, error) {
	data, err := json.Marshal(payload)
	if err != nil {
		return nil, err
	}
	req, err := http.NewRequestWithContext(ctx, "POST", a.endpoint+path, bytes.NewReader(data))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		return nil, errors.New("未能连接本机模型，请确认 Ollama 已启动")
	}
	if res.StatusCode != 200 {
		res.Body.Close()
		return nil, fmt.Errorf("模型服务返回 HTTP %d，请核对模型名称和工具支持", res.StatusCode)
	}
	return res.Body, nil
}

// 第一轮要拿到完整参数，关闭流式输出。不要拿半段 JSON 去执行工具。
func (a assistant) choose(ctx context.Context, messages []message) (message, error) {
	body, err := a.post(ctx, "/api/chat", map[string]any{
		"model": a.model, "messages": messages, "tools": tools, "stream": false, "think": false,
	})
	if err != nil {
		return message{}, err
	}
	defer body.Close()
	var result struct {
		Message message
		Done    bool
	}
	if json.NewDecoder(body).Decode(&result) != nil || !result.Done || result.Message.Role != "assistant" {
		return message{}, errors.New("没有收到完整的模型决策，请检查工具参数")
	}
	return result.Message, nil
}

// 第二轮不再传工具清单，只接收文字。上游连续发送 JSON 对象，Go 将它们转成页面的 SSE 事件。
func (a assistant) generate(ctx context.Context, messages []message, send emit) error {
	body, err := a.post(ctx, "/api/chat", map[string]any{
		"model": a.model, "messages": messages, "stream": true, "think": false,
	})
	if err != nil {
		return err
	}
	defer body.Close()
	decoder := json.NewDecoder(body)
	hasText := false
	for {
		var part struct {
			Message    message
			Done       bool
			Error      string
			DoneReason string `json:"done_reason"`
		}
		if decoder.Decode(&part) != nil || part.Error != "" || part.DoneReason == "length" {
			return errors.New("回答未完成，请检查模型输出或重试")
		}
		if text := part.Message.Content; text != "" {
			hasText = hasText || strings.TrimSpace(text) != ""
			if err := send("delta", text); err != nil {
				return err
			}
		}
		if part.Done {
			if !hasText {
				return errors.New("模型没有返回正文")
			}
			return nil
		}
	}
}
