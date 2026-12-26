// 仅供本机学习。网页和 API 分开监听，浏览器会实际执行跨域检查。
// 每次启动都重新生成练习码和签名密钥。仅有三位虚构用户及一笔只读订单。
package main

import (
	"crypto/rand"
	_ "embed"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

//go:embed client.html
var page []byte

const (
	uiAddr     = "127.0.0.1:8094"
	apiAddr    = "127.0.0.1:8095"
	origin     = "http://" + uiAddr
	cookieName = "study_order_session"
)

type account struct{ code, role string }
type session struct {
	user    string
	expires time.Time
}
type shop struct {
	users    map[string]account
	key      []byte
	mu       sync.Mutex // 不同请求可能同时操作会话表。
	sessions map[string]session
}

func randomBytes(n int) []byte {
	data := make([]byte, n)
	if _, err := rand.Read(data); err != nil {
		panic(err)
	}
	return data
}

func newShop() *shop {
	s := &shop{key: randomBytes(32), users: make(map[string]account), sessions: make(map[string]session)}
	for name, role := range map[string]string{"alice": "customer", "bob": "customer", "clerk": "staff"} {
		// 仅在本次进程中有效的练习码，避免让学习者填写真实密码。
		s.users[name] = account{code: base64.RawURLEncoding.EncodeToString(randomBytes(9)), role: role}
	}
	return s
}

func reply(w http.ResponseWriter, status int, message string) {
	w.Header().Set("Content-Type", "application/json")
	if status == http.StatusUnauthorized {
		w.Header().Set("WWW-Authenticate", `Bearer realm="study-orders"`)
	}
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(map[string]string{"message": message})
}

// 先判断浏览器来源，再交给具体接口。非浏览器程序也能发请求，身份与权限仍要单独判断。
func (s *shop) api() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /login", s.login)
	mux.HandleFunc("POST /logout", s.logout)
	mux.HandleFunc("GET /orders/101", s.order)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Vary", "Origin")
		if r.Host != apiAddr || r.Header.Get("Origin") != origin {
			reply(w, 403, "只接受本机练习页的来源")
			return
		}
		w.Header().Set("Access-Control-Allow-Origin", origin)
		w.Header().Set("Access-Control-Allow-Credentials", "true")
		if r.Method == http.MethodOptions {
			// 浏览器预检不携带会话。先告诉它允许的方法和请求头，实际请求再验证身份。
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
			w.WriteHeader(http.StatusNoContent)
			return
		}
		mux.ServeHTTP(w, r)
	})
}

func (s *shop) login(w http.ResponseWriter, r *http.Request) {
	var input struct{ User, Code string }
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&input); err != nil {
		reply(w, 400, "请发送账号和练习码")
		return
	}
	user, ok := s.users[input.User]
	if !ok || user.code != input.Code {
		reply(w, 401, "账号或练习码不匹配")
		return
	}

	// 为了对照，两种凭据同时发放。后续每次查询只使用其中一种。
	token, err := s.issue(input.User, time.Now())
	if err != nil {
		reply(w, 500, "无法签发令牌")
		return
	}
	id := base64.RawURLEncoding.EncodeToString(randomBytes(32))
	s.mu.Lock()
	// 一个账号只保留最新会话。切换账号时也作废此浏览器原来的会话。
	if previous, err := r.Cookie(cookieName); err == nil {
		delete(s.sessions, previous.Value)
	}
	for key, item := range s.sessions {
		if item.user == input.User {
			delete(s.sessions, key)
		}
	}
	s.sessions[id] = session{user: input.User, expires: time.Now().Add(5 * time.Minute)}
	s.mu.Unlock()
	setSession(w, id, 300)
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"message": "登录成功，当前账号 " + input.User, "token": token})
}

// 本机回环地址使用 HTTP。部署到真实网站应使用 HTTPS 和 Secure，并设计完整的 CSRF 防护。
func setSession(w http.ResponseWriter, id string, age int) {
	http.SetCookie(w, &http.Cookie{
		Name: cookieName, Value: id, Path: "/", MaxAge: age,
		HttpOnly: true, SameSite: http.SameSiteStrictMode,
	})
}

func (s *shop) logout(w http.ResponseWriter, r *http.Request) {
	if cookie, err := r.Cookie(cookieName); err == nil {
		s.mu.Lock()
		delete(s.sessions, cookie.Value)
		s.mu.Unlock()
	}
	setSession(w, "", -1)
	reply(w, 200, "会话已删除。网页也会丢弃手中的 JWT。")
}

// 服务器保存签名密钥。令牌只写入必要声明，不写练习码或订单详情。
func (s *shop) issue(name string, now time.Time) (string, error) {
	claims := jwt.RegisteredClaims{
		Issuer: "study-shop", Audience: jwt.ClaimStrings{"orders"}, Subject: name,
		ExpiresAt: jwt.NewNumericDate(now.Add(2 * time.Minute)),
	}
	return jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(s.key)
}

func (s *shop) identity(r *http.Request) string {
	if r.Header.Get("Authorization") != "" {
		// 显式提交了 Bearer 时只走令牌分支。验证失败不能退回 Cookie。
		raw, found := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
		if !found {
			return ""
		}
		var claims jwt.RegisteredClaims
		token, err := jwt.ParseWithClaims(raw, &claims, func(*jwt.Token) (any, error) {
			return s.key, nil
		}, jwt.WithValidMethods([]string{"HS256"}), jwt.WithExpirationRequired(),
			jwt.WithIssuer("study-shop"), jwt.WithAudience("orders"))
		if err != nil || !token.Valid {
			return ""
		}
		return claims.Subject
	}
	cookie, err := r.Cookie(cookieName)
	if err != nil {
		return ""
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	record, ok := s.sessions[cookie.Value]
	if !ok || !time.Now().Before(record.expires) {
		return ""
	}
	return record.user
}

func (s *shop) order(w http.ResponseWriter, r *http.Request) {
	name := s.identity(r)
	user, ok := s.users[name]
	if !ok {
		reply(w, 401, "没有有效凭据，请登录")
		return
	}
	// 订单归属、员工角色都取自服务端。前端是否显示按钮不影响这里的决定。
	const owner = "alice"
	if name != owner && user.role != "staff" {
		reply(w, 403, "身份已确认，但无权查看这笔订单")
		return
	}
	reply(w, 200, "订单 101 · 笔记本 2 本")
}

func main() {
	s := newShop()
	for _, name := range []string{"alice", "bob", "clerk"} {
		fmt.Printf("%s 练习码 %s\n", name, s.users[name].code)
	}
	fmt.Println("打开", origin, "，停止请按 Ctrl+C")
	api := http.Server{Addr: apiAddr, Handler: s.api(), ReadHeaderTimeout: 5 * time.Second}
	go func() { log.Fatal(api.ListenAndServe()) }()
	ui := http.Server{Addr: uiAddr, ReadHeaderTimeout: 5 * time.Second, Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != uiAddr || r.URL.Path != "/" {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Content-Security-Policy", "frame-ancestors 'none'")
		w.Write(page)
	})}
	log.Fatal(ui.ListenAndServe())
}
