// 五节课共用订单 101。网页只模拟判断过程，本机实验才会发送真实请求。
const source = 'labs/access/main.go';
const practice = action => [
  '需要 Go 1.22+，首次下载依赖需要联网。已启动实验时直接回到实验页即可。',
  '(cd labs/access && go run .)',
  '在同一台电脑打开 http://127.0.0.1:8094/ 。登录只用终端打印的对应练习码。' + action + ' 结束时在终端按 Ctrl+C。',
];
const sessionRef = ['OWASP 会话管理指南', 'https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html'];
const nodes = [['browser', '浏览器'], ['server', '订单服务'], ['database', '服务端记录']];

export const access = {
  login: {
    title: '点了登录，后端怎么知道我是谁？',
    meaning: '认证是核对你声称的身份。输入账号只是告诉系统“我说我是谁”，还要出示能证明这一点的凭据。凭据可以是密码、一次性验证码等。本机实验用随程序生成的练习码。',
    example: '小林的账号是 alice，订单 101 属于她。小周知道这两个编号，也不能据此证明自己是小林。先看小林怎样登录，再看她如何发起第二次请求。',
    caption: '从没有登录的新页面开始', nodes,
    frames: [
      ['先查订单', 0, 1, 'GET 查 101', '没有有效凭据', '还没查订单', '服务返回 401。先确认身份，才能决定能否显示订单。'],
      ['提交登录', 0, 1, 'POST 登录', '接收账号和练习码', '保存练习账号', '登录表单把数据放在请求正文里。真实网站还需要 HTTPS 保护传输，POST 本身不提供加密。'],
      ['核对身份', 1, 2, '等待', '核对 alice', '匹配练习码', '账号不存在或练习码错误都会得到相同的失败提示。练习码只供本地使用，真实项目还要使用成熟的身份管理方案。'],
      ['再次查询', 0, 1, '带回凭据', '识别出小林', '检查订单归属', '登录和查订单是两次不同的请求。实验给浏览器一枚会话 Cookie 和一个短期 JWT，下一次请求选一种即可。'],
    ],
    source, demo: 'login',
    code: [
      ['user, ok := s.users[input.User]', '在服务端账号表中按账号查找。ok 表示是否存在。'],
      ['if !ok || user.code != input.Code {', '账号不存在或练习码不匹配，就在这里拒绝。'],
      ['setSession(w, id, 300)', '通过响应头让浏览器保存会话编号，有效期 300 秒。'],
    ],
    boundary: '前端显示头像只是界面状态。即使页面没刷新，服务端也可能已经让凭据失效。遇到 401，先看请求有没有带凭据、凭据有没有过期。',
    practice: practice('先点「用 Cookie 查」看到 401，用 alice 登录后再查应为 200。'),
    base: 'http', ref: sessionRef,
  },
  session: {
    title: '刷新网页后，为什么还认识我？',
    meaning: 'Cookie 是浏览器按规则保存并随请求发送的小段数据。Session 是服务端为一次登录保留的会话记录。在本例中，Cookie 只装一个随机编号，服务端用它找到账号和到期时间。',
    example: '小林登录后，服务端记下“编号 A 对应 alice”。浏览器只需要带回编号 A。图中用 A 代替真实的随机值，不能靠猜账号来决定身份。',
    caption: '一次登录、一次刷新、一次退出', nodes,
    frames: [
      ['保存会话', 1, 2, '等待登录', '生成编号 A', 'A → alice', '实验把会话保存在进程内存里，重启程序会清空这些记录。多台服务要考虑如何共享会话。'],
      ['写入浏览器', 1, 0, '保存编号 A', 'Set-Cookie', '有效 5 分钟', 'Set-Cookie 是响应头。HttpOnly 限制页面脚本读取 Cookie。Secure 限制传输协议，SameSite 控制跨站发送条件。这里是本机 HTTP 演示。'],
      ['刷新再查', 0, 1, 'Cookie 带回 A', '查会话并检查时间', '仍有效', '刷新会清空页面内的临时变量，符合规则的 Cookie 仍可发送。本例跨端口请求还要在 fetch 中指定 credentials 为 include。'],
      ['退出', 1, 2, '清除 Cookie', '删除 A', '已无记录', '退出时清掉两边。即使带回旧编号，服务端也找不到有效会话。再次查单会得到 401。'],
    ],
    source, demo: 'session',
    code: [
      ['cookie, err := r.Cookie(cookieName)', '从这次请求中取指定的 Cookie。缺失时无法靠会话确认身份。'],
      ['record, ok := s.sessions[cookie.Value]', '拿编号查服务端记录。'],
      ['if !ok || !time.Now().Before(record.expires) {', '记录缺失、到期或过期都不能继续使用。'],
      ['return record.user', '核对完成后取出用户身份，下一步再查权限。'],
    ],
    boundary: 'Cookie 也能保存主题等偏好，并不等于登录。HttpOnly 仍允许浏览器自动携带 Cookie。真实网站还要防范跨站请求伪造（CSRF），即别的网站诱导浏览器带着已有身份发起操作。',
    practice: practice('登录后刷新。用 Cookie 仍能查单，用 JWT 则会提示页面内没有令牌。再退出，Cookie 查询变为 401。'),
    base: 'http', ref: sessionRef,
  },
  permissions: {
    title: '小周也登录了，为什么看不到小林的订单？',
    meaning: '授权是判断某个身份能否对某个资源执行某种操作。基于角色的访问控制（RBAC）按职责分配权限，例如允许店员查单。对象级权限还要核对当前操作的具体对象，例如顾客只能查看属于自己的订单。',
    example: '三个人请求同一个 GET /orders/101。订单始终属于小林，变化的只有请求者。下面的店员只获得本实验的订单读取权限。',
    caption: '同一个接口，换四种身份', nodes: [['person', '请求者'], ['server', '订单服务'], ['file', '订单 101']],
    frames: [
      ['未登录', 0, 1, '没有凭据', '401', '不返回详情', '先确认身份。没有有效凭据时，还不能按顾客或店员规则放行。'],
      ['小林', 1, 2, 'alice', '200', '本人订单', '服务端确认订单归属与当前用户一致，返回两本笔记本的记录。'],
      ['小周', 1, 0, 'bob', '403', '不返回详情', '身份有效，但小周既不是所有者，也没有店员权限。再次以小周身份登录也不能解决。'],
      ['店员', 1, 2, 'clerk', '200', '允许读取', '店员按角色获准查看。这不代表他也能改价、退款或删除订单，每种动作都需要独立判断。'],
    ],
    source, demo: 'permissions',
    java: {
      label: '对照 Java 的权限判断',
      run: '用 JDK 21 在项目根目录运行，依次看到 401、200、403、200。',
      path: 'java/src/main/java/study/OrderAccess.java',
      start: 'static int readStatus(User user, Order order) {',
      note: '只看身份核对之后的判断。user 为 null 时没有有效身份。Java 用 equals 比较账号内容，再用枚举 Role.STAFF 判断店员角色。',
    },
    code: [
      ['name := s.identity(r)', '从已验证的会话或 JWT 中取得账号。'],
      ['user, ok := s.users[name]', '从服务端读取当前账号和角色。'],
      ['const owner = "alice"', '这个实验固定一笔订单。实际项目应从数据库读取该订单的所有者。'],
      ['if name != owner && user.role != "staff" {', '既不是本人又不是店员时拒绝。默认不给其他人读取权限。'],
    ],
    boundary: '隐藏按钮只能改变页面。所有读取路径都要在服务端检查权限，包括 Agent 代用户调用的查单工具。某些系统会用 404 隐藏资源是否存在，本例用 403 演示明确拒绝。',
    practice: practice('分别用 bob 和 clerk 重新登录后查单。前者得到 403，后者得到 200。切换下拉框本身不会改变身份。'),
    base: 'http', ref: ['OWASP 授权指南', 'https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html'],
  },
  jwt: {
    title: 'JWT 里写着 alice，服务端什么时候能相信它？',
    meaning: 'JWT 是一种携带声明的令牌格式。声明是关于身份、用途和时间等信息的字段。本例用带签名的 JWT，服务端用约定的算法和密钥验证来源与完整性，再检查声明是否适用于这次请求。',
    example: '小林登录后得到一个仅供订单服务使用的短期令牌。页面在请求头 Authorization 中写入 Bearer 和令牌。Bearer 表示持有者凭它访问，拿到令牌的人可能在有效期内使用它，所以不要把真实令牌粘进公开工具。',
    caption: '看懂三段内容，再看验证顺序', nodes: [['file', '令牌'], ['server', '验证程序'], ['database', '订单服务']],
    frames: [
      ['头部', 0, 1, 'Header', '固定允许算法', '尚未放行', '三段之间用点分隔。头部描述令牌使用的算法等信息。服务端自己决定允许哪些算法，不照单接受头部声明。'],
      ['载荷', 0, 1, 'Payload', '先读，待验证', '尚未放行', 'sub 表示主体 alice，iss 表示签发方 study-shop，aud 表示接收方 orders，exp 表示到期时刻。这里的内容只做了编码，不能放密码。'],
      ['签名', 0, 1, 'Signature', '库核对签名和声明', '仍需查权限', '本例通过库验证签名，要求签发方和接收方匹配，并检查到期时间。任一条件失败就拒绝，不能只解码就相信字段。'],
      ['查权限', 1, 2, '有效身份', '确认 alice', '核对所有者', '即使令牌有效，也要检查资源权限。小周的有效令牌访问订单 101，结果仍是 403。'],
    ],
    source, demo: 'jwt',
    code: [
      ['raw, found := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")', '取出请求头中的令牌。这里约定使用 Bearer 前缀。'],
      ['}, jwt.WithValidMethods([]string{"HS256"}), jwt.WithExpirationRequired(),', '只允许项目指定的方法，且令牌必须有过期时间。'],
      ['jwt.WithIssuer("study-shop"), jwt.WithAudience("orders"))', '限制签发方和接收方，避免把其他服务的令牌误用在这里。'],
      ['if err != nil || !token.Valid {', '解析或校验失败就停止，不继续使用其中的身份。'],
    ],
    boundary: 'JWT 描述数据格式，Cookie 描述浏览器保存和发送数据的机制，两者可以组合。实验特意把 JWT 只放在页面内存里。退出会丢弃它并删除会话，已签发的 JWT 副本仍可能用到过期，提前撤销需要额外机制。',
    practice: practice('用 alice 登录后，立即用 JWT 查一次。保持页面不刷新，过 2 分钟再查，JWT 会返回 401，而 5 分钟内的会话仍可用。'),
    base: 'json', ref: ['JWT 使用指南 · RFC 8725', 'https://www.rfc-editor.org/rfc/rfc8725.html'],
  },
  cors: {
    title: '后端明明收到了请求，网页为什么读不到结果？',
    meaning: '浏览器把协议、主机、端口相同的网页和接口视为同源。跨源资源共享（CORS）是服务器通过响应头告诉浏览器，哪些其他来源的网页脚本可以读取响应的机制。',
    example: '网页在 http://127.0.0.1:8094，接口在 http://127.0.0.1:8095。虽然都在这台电脑，端口不同就跨源。只改 /orders/101 这样的路径则不会改变源。',
    caption: '第一次用 JWT 跨端口查单', nodes: [['browser', '网页 8094'], ['server', '浏览器'], ['port', '接口 8095']],
    frames: [
      ['提出请求', 0, 1, '要查订单', '发现跨源', '尚未查单', '网页通过 fetch 发请求。自定义的 Authorization 请求头通常会触发预检，浏览器也可能复用之前的预检许可。'],
      ['预检', 1, 2, '等待', 'OPTIONS', '204 允许', '浏览器先问能不能用 GET 和 Authorization 头。预检本身不携带登录凭据，服务端返回允许的源、方法和请求头。'],
      ['查订单', 1, 2, '等待', 'GET 带令牌', '核对权限', '预检通过才会发出这次带令牌的查询。若改用 Cookie，跨源请求要设置 credentials 为 include，服务端要允许凭据并明确列出来源。'],
      ['读响应', 1, 0, '显示结果', '检查响应头', '200 或 403 等', '来源获准时，页面能读到真实状态。403 表明接口拒绝了操作。若跨源检查失败，脚本可能只能收到网络错误，看不到响应正文。'],
    ],
    source, demo: 'cors',
    code: [
      ['w.Header().Set("Access-Control-Allow-Origin", origin)', '明确允许 8094 这个网页来源。带凭据时不能把允许来源写成星号。'],
      ['w.Header().Set("Access-Control-Allow-Credentials", "true")', '允许网页在带凭据的跨源请求中读取响应。'],
      ['if r.Method == http.MethodOptions {', '单独处理预检。正式查单仍由另一个接口验证身份。'],
      ['w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")', '明确允许 JSON 登录和带令牌的请求所需的头。'],
    ],
    boundary: '跨源检查由浏览器执行，不能替代服务端授权。有些简单请求会直接发出，即使网页无法读到响应，服务端也可能已经处理。排查时先看网络面板里有没有 OPTIONS，再看实际请求和响应头。',
    practice: practice('先打开开发者工具的网络面板，再登录并用 JWT 查单。查看 OPTIONS 和 GET 的状态，别把预检的 204 当作查单成功。'),
    base: 'address', ref: ['MDN 跨源资源共享', 'https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Guides/CORS'],
  },
};
