package main

import (
	"context"
	_ "embed"
	"encoding/json"
	"errors"
	"strings"
)

//go:embed manual.md
var manual string

// 从三段很短的 Markdown 手册入门。标题用来标明出处，正文用来核对回答。
func (a assistant) retrieve(ctx context.Context, q string) (string, string, error) {
	chunks := strings.Split(strings.TrimSpace(manual), "## ")[1:]
	best := -1
	strategy := "标题匹配"
	for i, chunk := range chunks {
		title, _, _ := strings.Cut(chunk, "\n")
		if strings.Contains(q, title) {
			best = i
			break
		}
	}
	// 标题没命中时可以选用语义检索。小样例每次现算，真实大文档应在入库时建索引。
	if best < 0 && a.embed != "" {
		strategy = "向量检索"
		body, err := a.post(ctx, "/api/embed", map[string]any{"model": a.embed, "input": append([]string{q}, chunks...)})
		if err != nil {
			return "", "", err
		}
		defer body.Close()
		var result struct{ Embeddings [][]float64 }
		if json.NewDecoder(body).Decode(&result) != nil || len(result.Embeddings) != len(chunks)+1 {
			return "", "", errors.New("向量数量与输入段落不符")
		}
		best, err = nearest(result.Embeddings)
		if err != nil {
			return "", "", err
		}
	}
	if best < 0 {
		return "", "手册没有足够依据，请向店员确认。", nil
	}
	title, content, _ := strings.Cut(chunks[best], "\n")
	return "手册 / " + title + " / " + strategy, strings.TrimSpace(content), nil
}

// 第一行是问题，后面每行是一段手册。Ollama 返回单位向量，点积就是余弦相似度。
// 0.65 仅作教学起点，换语料或模型后需要用已知答案的样例重新校准。
func nearest(vectors [][]float64) (int, error) {
	best, threshold := -1, 0.65
	query := vectors[0]
	for i, doc := range vectors[1:] {
		if len(doc) == 0 || len(doc) != len(query) {
			return -1, errors.New("向量维度不匹配")
		}
		score := 0.0
		for j, weight := range doc {
			score += query[j] * weight
		}
		if score > threshold {
			best, threshold = i, score
		}
	}
	return best, nil
}
