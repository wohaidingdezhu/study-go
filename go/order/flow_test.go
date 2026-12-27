package order_test

import (
	"encoding/json"
	"os"
	"reflect"
	"testing"

	"study-go/order"
)

// 与 Java 测试和网页共用有序样例。只在开头建立一次内存存储，后面的步骤沿用同一笔订单。
func TestOrderFlow(t *testing.T) {
	data, err := os.ReadFile("../../contracts/order-flow.json")
	if err != nil {
		t.Fatal(err)
	}
	var steps []struct {
		ID, RequestID, Method, Path, Key, Location string
		Body                                       json.RawMessage
		Status, Stock, Orders                      int
		Response                                   map[string]any
	}
	if err := json.Unmarshal(data, &steps); err != nil || len(steps) == 0 {
		t.Fatalf("invalid order flow: %v", err)
	}
	handler := order.HTTPServer("", order.NewMemoryStore()).Handler
	for _, step := range steps {
		contentType := ""
		if step.Body != nil {
			contentType = "application/json"
		}
		reply := callHTTPWithID(t, handler, step.Method, step.Path, step.Key, contentType, string(step.Body), step.RequestID)
		got := responseJSON[map[string]any](t, reply, step.Status)
		if !reflect.DeepEqual(got, step.Response) || reply.Header().Get("Location") != step.Location {
			t.Fatalf("%s: unexpected response %v, location %s", step.ID, got, reply.Header().Get("Location"))
		}
		// 接口说成功还不够。独立读取商品和订单列表，确认没有重复扣减或多建订单。
		product := responseJSON[order.Product](t, callHTTP(t, handler, "GET", "/products/1", "", "", ""), 200)
		page := responseJSON[struct{ Items []order.Order }](t, callHTTP(t, handler, "GET", "/orders", "", "", ""), 200)
		if product.Stock != step.Stock || len(page.Items) != step.Orders {
			t.Fatalf("%s: stock=%d orders=%d", step.ID, product.Stock, len(page.Items))
		}
		t.Logf("%s · %s → %d · 库存 %d · 订单 %d 笔", step.RequestID, step.ID, reply.Code, product.Stock, len(page.Items))
	}
}
