# 登录与查订单实验

**先在网页看图**　[登录](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=login) → [会话](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=session) → [权限](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=permissions) → [JWT](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=jwt) → [跨域](https://wohaidingdezhu.github.io/study-go/#/basics/advanced?at=cors)。网页模拟查单，不会要求你填写任何账号。

**再在电脑上跑一次**　需要 Go 1.22 或更高版本。第一次要联网获取 JWT 库。无需 Docker、数据库、API 密钥，也不需要启动主项目。请在仓库根目录运行以下命令。

```sh
cd labs/access
go run .
```

终端会显示三个虚构账号各自的临时练习码。保持终端开启，在同一台电脑打开 <http://127.0.0.1:8094/>。只用本次启动时打印的练习码。结束后按 Ctrl+C。重启后练习码、会话和签名密钥均会变化。

## 第一次只做这三步

1. **先不登录。** 点「用 Cookie 查」，得到 401。服务无法确认身份。
2. **以小林 alice 登录。** 复制终端中 alice 后面的练习码，点登录，再查。200 表示成功，响应给出订单 101 的商品和数量。
3. **换成小周 bob 并重新登录。** 登录本身成功，查订单却得到 403。服务认识小周，但 101 属于小林。只切换下拉框并不会更换已经登录的身份。

| 情况 | 请求携带什么 | 预期结果 | 说明 |
| --- | --- | --- | --- |
| 不带凭据查 | 无 | 401 | 登录后也可以单独发一次匿名请求 |
| 小林 | 有效会话或 JWT | 200 | 订单归属匹配 |
| 小周 | 有效会话或 JWT | 403 | 归属和角色均不满足条件 |
| 店员 clerk | 有效会话或 JWT | 200 | 本例允许店员查看 |
| 小林登录后两分半钟 | JWT | 401 | 令牌已到期 |
| 同一时间 | Cookie | 200 | 会话仍在五分钟有效期内 |
| 退出后 | 用 Cookie 查 | 401 | 服务端已删除会话 |

## 用 Java 对照权限判断

只想观察业务规则时，在仓库根目录用 JDK 21 运行 `java java/src/main/java/study/OrderAccess.java`。这个例子直接给出四种身份，不用启动网络服务。对照 [Java 判断](../../java/src/main/java/study/OrderAccess.java) 和 [Go 处理函数](main.go)里先检查身份、再比较归属和角色的顺序。

## 前后端联调时用什么工具

| 你想弄明白什么 | 先打开哪个工具 | 只看哪里 |
| --- | --- | --- |
| 按钮有没有发请求 | 浏览器开发者工具 → 网络（Network） | 清空列表，点一次查询，找 orders/101 |
| 失败在哪一步 | Network → 请求详情 | 对照 Method、Status、Response。先分清 OPTIONS 和 GET |
| 有没有会话 | Chrome 开发者工具 → 应用（Application）→ Cookies | 看名称、到期时间和 HttpOnly 标记。不要复制或分享实际值 |
| 为什么跨域读不到 | Network 和控制台（Console） | 对照 Origin、Access-Control-Allow-Origin 和预检允许的请求头 |
| 后端到底做了哪个判断 | 编辑器打开 [main.go](main.go) | 顺着 api → order → identity → order 的归属判断阅读 |
| 怎么重复核对后端行为 | 终端 | 在本目录运行 `go test -v ./...`，看会话、JWT、角色和来源检查 |

### 用一次真实请求读懂跨域

网页运行在 8094，接口运行在 8095。它们的协议和主机相同，端口不同，属于同站、跨源。请使用启动时给出的地址，避免把 127.0.0.1 改为 localhost。实验只允许指定的网页来源。

1. 打开开发者工具的网络面板，选择「全部」，再用 alice 登录。登录使用 JSON，请求前通常有 OPTIONS。预检可能被浏览器缓存。
2. 点「用 JWT 查」。页面在请求头加上 Authorization。预检获准后浏览器发出 GET，后端校验令牌和订单权限。204 是预检成功，最终以 GET 的结果为准。
3. 点「用 Cookie 查」。[网页代码](https://github.com/wohaidingdezhu/study-go/blob/main/labs/access/client.html)通过 credentials 选项让浏览器携带 Cookie。这条 GET 没有额外的非简单请求头，一般直接发出。
4. 如果读到 401 或 403 的响应正文，说明这次页面读到了后端的拒绝原因。如果脚本只收到网络错误，先看进程是否运行、端口是否匹配，再查控制台的跨域提示。

### 为什么刷新和退出不同

为了能对照，登录成功时这里同时签发两种凭据，每次查询只选其中一种。页面把 JWT 存在内存中，刷新后就没有它了。浏览器仍可发送尚未过期的 Cookie。退出时删除服务端会话并清空页面令牌。已经签发的 JWT 副本在过期前仍可能有效。店员能查订单，也不代表交给他的 Agent 自动获得了修改订单权限。

### 实验边界

本实验只监听本机回环地址，使用 HTTP、内存账号和一笔固定订单。仅用于学习，请勿填入真实密码或对公网开放。正式系统还需 HTTPS、Secure Cookie、可靠的身份提供方或密码管理机制、防伪请求措施、限速、会话与令牌撤销、审计等。这里的临时练习码不是正式的密码登录方案。

延伸阅读可查 [OWASP 会话管理](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)、[OWASP 授权检查](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)、[JWT 声明](https://www.rfc-editor.org/rfc/rfc7519.html)、[JWT 验证建议](https://www.rfc-editor.org/rfc/rfc8725.html)和 [MDN 跨域指南](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Guides/CORS)。
