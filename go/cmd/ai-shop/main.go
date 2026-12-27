// 文具店助手。默认使用固定规则，设置 SHOP_MODEL 或 SHOP_EMBED 才会访问本机的 Ollama。
package main

import (
	"context"
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"mime"
	"net/http"
	"os"
	"strings"
	"time"

	"study-go/order"
)

// 网页和手册随程序一起编译。把可执行文件放到另一目录也能运行。
//
//go:embed index.html
var page string

//go:embed app.js
var appJS string

type assistant struct {
	store    order.Store
	model    string
	embed    string
	endpoint string
}

func main() {
	a := assistant{store: order.NewMemoryStore(), endpoint: "http://127.0.0.1:11434", model: os.Getenv("SHOP_MODEL"), embed: os.Getenv("SHOP_EMBED")}
	log.Println("在浏览器打开 http://127.0.0.1:8096 ，按 Ctrl+C 停止")
	server := &http.Server{Addr: "127.0.0.1:8096", Handler: a.routes(), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second, WriteTimeout: 100 * time.Second}
	log.Fatal(server.ListenAndServe())
}

func (a assistant) routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /{$}", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		fmt.Fprint(w, page)
	})
	mux.HandleFunc("GET /app.js", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/javascript; charset=utf-8")
		fmt.Fprint(w, appJS)
	})
	mux.HandleFunc("POST /ask", a.ask)
	return mux
}

// 一次 POST 只问一件事。浏览器停止读取后，取消信号也会传给下游模型请求。
func (a assistant) ask(w http.ResponseWriter, r *http.Request) {
	var in struct{ Question string }
	// 允许带 charset 的 JSON，同时要求请求里只有一个完整对象。
	contentType, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type"))
	decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096))
	if contentType != "application/json" || decoder.Decode(&in) != nil || decoder.Decode(&struct{}{}) != io.EOF || strings.TrimSpace(in.Question) == "" {
		http.Error(w, "请发送非空的 JSON 问题（请求最多 4 KiB）", 400)
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 90*time.Second)
	defer cancel()
	w.Header().Set("Content-Type", "text/event-stream; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	// SSE 用空行分隔事件。JSON 编码会转义正文里的换行，避免一句话被拆成两条事件。
	send := func(kind, text string) error {
		data, _ := json.Marshal(map[string]string{"kind": kind, "text": text})
		if _, err := fmt.Fprintf(w, "data: %s\n\n", data); err != nil {
			return err
		}
		return http.NewResponseController(w).Flush()
	}
	if err := a.run(ctx, strings.TrimSpace(in.Question), send); err != nil {
		if errors.Is(ctx.Err(), context.DeadlineExceeded) {
			err = errors.New("等待超过 90 秒，请检查模型服务")
		}
		send("error", err.Error())
		return
	}
	send("done", "回答结束")
}
