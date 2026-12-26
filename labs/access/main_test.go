package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

// 每次直接把请求交给真实路由。浏览器能否读取响应还要看 CORS 响应头。
func request(s *shop, method, path, from, body string, cookie *http.Cookie, token string) *httptest.ResponseRecorder {
	req := httptest.NewRequest(method, "http://"+apiAddr+path, strings.NewReader(body))
	req.Header.Set("Origin", from)
	if cookie != nil {
		req.AddCookie(cookie)
	}
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	res := httptest.NewRecorder()
	s.api().ServeHTTP(res, req)
	return res
}

func login(t *testing.T, s *shop, name string) (*http.Cookie, string) {
	t.Helper()
	body, _ := json.Marshal(map[string]string{"user": name, "code": s.users[name].code})
	res := request(s, "POST", "/login", origin, string(body), nil, "")
	var data struct{ Token string }
	cookies := res.Result().Cookies()
	if res.Code != 200 || json.Unmarshal(res.Body.Bytes(), &data) != nil || data.Token == "" || len(cookies) != 1 || !cookies[0].HttpOnly {
		t.Fatal("登录凭据不完整")
	}
	return cookies[0], data.Token
}

func TestReadOrder(t *testing.T) {
	s := newShop()
	read := func(c *http.Cookie, token string) int {
		return request(s, "GET", "/orders/101", origin, "", c, token).Code
	}
	if read(nil, "") != 401 {
		t.Fatal("应先登录")
	}
	if request(s, "POST", "/login", origin, `{"user":"alice","code":"wrong"}`, nil, "").Code != 401 {
		t.Fatal("错误练习码")
	}
	for name, want := range map[string]int{"alice": 200, "bob": 403, "clerk": 200} {
		c, token := login(t, s, name)
		if read(c, "") != want || read(nil, token) != want {
			t.Errorf("%s 两条路径应返回 %d", name, want)
		}
		if read(c, "invalid") != 401 {
			t.Error("不能回退到 Cookie")
		}
		out := request(s, "POST", "/logout", origin, "", c, "")
		if out.Code != 200 || read(c, "") != 401 {
			t.Error("退出后旧 Cookie 应失效")
		}
		// 删除会话不会撤销已经签发的短期 JWT。
		if read(nil, token) != want {
			t.Error("两种凭据的生命周期不同")
		}
	}
}

func TestExpiry(t *testing.T) {
	s := newShop()
	c, _ := login(t, s, "alice")
	s.sessions[c.Value] = session{user: "alice", expires: time.Now().Add(-time.Minute)}
	if request(s, "GET", "/orders/101", origin, "", c, "").Code != 401 {
		t.Fatal("会话过期")
	}
}

func TestExpiredToken(t *testing.T) {
	s := newShop()
	// 用更早的签发时刻复现过期，无需让测试真正等待两分钟。
	token, err := s.issue("alice", time.Now().Add(-3*time.Minute))
	if err != nil {
		t.Fatal(err)
	}
	if request(s, "GET", "/orders/101", origin, "", nil, token).Code != 401 {
		t.Fatal("令牌过期后应重新登录")
	}
}

func TestCORS(t *testing.T) {
	s := newShop()
	pre := request(s, "OPTIONS", "/orders/101", origin, "", nil, "")
	if pre.Code != 204 || pre.Header().Get("Access-Control-Allow-Origin") != origin || !strings.Contains(pre.Header().Get("Access-Control-Allow-Headers"), "Authorization") {
		t.Error("预检响应不完整")
	}
	for _, method := range []string{"GET", "OPTIONS"} {
		bad := request(s, method, "/orders/101", "http://127.0.0.1:9000", "", nil, "")
		if bad.Code != 403 || bad.Header().Get("Access-Control-Allow-Origin") != "" {
			t.Error("不应允许其他来源")
		}
	}
	res := request(s, "GET", "/orders/101", origin, "", nil, "")
	if res.Code != 401 || res.Header().Get("Access-Control-Allow-Credentials") != "true" || res.Header().Get("Access-Control-Allow-Origin") != origin {
		t.Fatal("允许的网页也应能读到 401")
	}
}
