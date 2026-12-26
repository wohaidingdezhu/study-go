package main

import (
	"encoding/json"
	"net/http/httptest"
	"testing"
)

// 不占用端口，直接把模拟请求交给真实 Gin 路由，检查状态码和库存是否都正确。
func TestStock(t *testing.T) {
	r := router()
	for _, tc := range []struct {
		id            string
		status, stock int
	}{{"1", 200, 5}, {"2", 200, 0}, {"999", 404, 0}, {"abc", 400, 0}, {"0", 400, 0}} {
		rec := httptest.NewRecorder()
		r.ServeHTTP(rec, httptest.NewRequest("GET", "/products/"+tc.id, nil))
		var data struct{ Stock *int }
		if rec.Code != tc.status || json.Unmarshal(rec.Body.Bytes(), &data) != nil ||
			(tc.status == 200 && (data.Stock == nil || *data.Stock != tc.stock)) ||
			(tc.status != 200 && data.Stock != nil) {
			t.Errorf("id=%s status=%d response=%s", tc.id, rec.Code, rec.Body.String())
		}
	}
}
