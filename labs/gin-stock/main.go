// 在 labs/gin-stock 下运行 go run .，打开 http://127.0.0.1:8093/products/1。
// 独立示例使用内存中的两种商品，不需要数据库，也不会改变订单服务的库存。
package main

import (
	"log"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
)

func router() *gin.Engine {
	// Engine 根据请求方法和路径选择处理函数。Recovery 在处理函数异常退出时返回 500。
	r := gin.New()
	r.Use(gin.Recovery())
	stock := map[int]int{1: 5, 2: 0}

	// :id 是路径里会变化的部分。这里的 c 代表本次 HTTP 请求的处理环境。
	r.GET("/products/:id", func(c *gin.Context) {
		id, err := strconv.Atoi(c.Param("id"))
		if err != nil || id <= 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid_id"})
			return // 写完错误响应就停止，避免再写一次。
		}
		count, found := stock[id]
		if !found {
			c.JSON(http.StatusNotFound, gin.H{"error": "not_found"})
			return
		}
		// count 等于 0 也表示成功查到了商品。
		c.JSON(http.StatusOK, gin.H{"id": id, "stock": count})
	})
	return r
}

func main() {
	// 只在本机监听，关闭终端前用 Ctrl+C 停止。
	if err := router().Run("127.0.0.1:8093"); err != nil {
		log.Fatal(err)
	}
}
