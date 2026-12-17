# Java 入门 · 用同一个例子对照 Go

准备 JDK 21+。运行订单服务和测试还需要 Maven，首次运行可能需要联网获取依赖。本页命令都从仓库根目录执行。

## 用 Java 算购物车

```bash
java java/src/main/java/study/Basics.java
```

第一行应为 `total: 2700 cents`。打开 [Basics.java](src/main/java/study/Basics.java)，找到 total 方法，再看它调用的 subtotal。与 [Go 版本](../go/README.md) 对照，找出数量不合法时两门语言各怎样通知调用方。

## 开一个订单服务

```bash
mvn -q -f java/pom.xml compile exec:java -Dexec.mainClass=study.OrderServer
```

看到启动地址后，保持终端运行。打开 [1 号商品](http://127.0.0.1:8081/products/1)，应看到 Notebook，初始库存为 5。Go 用 8080，Java 用 8081，两边库存各自独立。按 Ctrl+C 可停止，重启后恢复初始数据。

| 要追的问题 | 打开这里 |
| --- | --- |
| 怎样把 HTTP 请求交给处理方法 | [OrderServer.java](src/main/java/study/OrderServer.java) |
| 怎么分辨重复下单和库存不足 | [MemoryStore.java](src/main/java/study/MemoryStore.java) |
| 怎样验证状态码和库存变化 | [OrderHttpTest.java](src/test/java/study/OrderHttpTest.java) |

从新终端运行测试，测试会自行启动临时服务。

```bash
mvn -f java/pom.xml -Dtest=OrderHttpTest test
```

看到 BUILD SUCCESS 后，做[双语言接口对照](../docs/08-tests.md#自动验证-http-契约)。想看 Java 如何消费订单通知，继续读[消息队列](../docs/05-messaging.md)和 [NotificationWorker.java](src/main/java/study/NotificationWorker.java)。[Spring Boot 与 MySQL 实验](../labs/spring-orders/README.md)使用独立服务和数据库。
