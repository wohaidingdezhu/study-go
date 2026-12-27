# React 学习工作台

初次使用先读[后端基础](https://wohaidingdezhu.github.io/study-go/)。本页说明怎样在电脑上运行和修改工作台。以下命令均从仓库根目录执行。

## 本机模式

准备 Node.js 18+、npm 和 Python 3.9+。先检查版本，首次下载依赖需要联网。

```bash
bash scripts/study-doctor.sh --profile web
npm --prefix web ci
npm --prefix web run build
npm --prefix web start
```

打开 [本机首页](http://127.0.0.1:4173/)。首页打开图解教材。选择「今日学习」后，新进度从 Agent Day 1 开始。保存记录后，另开终端运行 `python3 scripts/study.py today --agent`，应看到最早未记录的课。按 Ctrl+C 停止。

- 若 4173 被占用，改用 `npm --prefix web start -- --port 4174`，打开 [4174](http://127.0.0.1:4174/)。
- 修改 React 后重新运行构建命令并刷新。修改题库后重启本机服务。
- 笔记和复习进度与终端共享 `.study/progress.sqlite3`。概念课位置和判断题标记保存在浏览器。
- 本机「Agent 实验」通过 Python 服务连接 18084。需要提交任务时再启动 [Agent Runtime](../labs/agent-runtime/README.md#运行和查看)。日常课程不依赖这个端口。

## 预览静态发布版

完成依赖安装后，还需要 Go 1.26+ 生成固定回放。首次构建可能需要联网下载 Go 模块。

```bash
npm --prefix web test
npm --prefix web run build:pages
python3 -m http.server 4176 --bind 127.0.0.1 --directory web/dist-pages
```

打开 [静态预览](http://127.0.0.1:4176/)，检查当天材料、答题反馈和笔记保存。这个地址和公网版各自使用浏览器本地存储，与 4173 的 SQLite 进度独立。这里的「Agent 实验」展示构建时录制的结果。预览完成按 Ctrl+C。

## 页面架构

```text
entry.jsx  监听地址变化，保留练习草稿
└── StudyShell  全站共用的侧栏、页头与当前栏目
    ├── BackendBook  直接打开图解教材
    │   ├── BookDiagram  章节首图
    │   ├── LanguageLesson  Go 和 Java 共用示例，按语言切换源码
    │   ├── SqlLesson  每次运行在独立线程内使用临时 SQLite
    │   ├── TopicPage  按专题展示步骤、源码和本机实验
    │   └── BookDictionary  打开查名词时加载
    └── Workbench  进入每日课、练习、复习、实验或讲义时加载
        ├── 本机版  Python 服务与本机进度库
        └── Pages 版  浏览器进度与构建时生成的 Agent 回放
```

桌面和平板显示左侧课程入口，宽度不超过 730 像素时移动到顶部。教材和工作台切换时保留外层导航。教材不依赖练习进度接口。源码和讲义使用工作台的材料阅读器，返回链接携带原章节、小节和来源练习。

## 阅读和练习怎样分开

根地址打开阅读页，按英文章节标识保存本浏览器的书签。直接打开 `#/basics/go` 可以跳到 Go 入门。`#/basics/java?at=lookup` 指向 Java 按编号查找，切换到 Go 时保留 `lookup`。固定地址优先于本地书签。点「查名词」第一次才加载词典，关闭时留在原段落。`#/today` 继续使用原来的练习入口。

两种构建都输出多个 JS 文件。构建日志会打印阅读首屏的 gzip 大小，检查题库和 Markdown 解析器是否意外进入首屏。首次打开练习或讲义需要下载相应模块。视频清单在当前页面内复用，刷新后重新读取。重新发布后，如果旧标签页提示课程文件已更新，刷新获取新入口。

## 改课程时从哪里读

| 关注点 | 文件 |
| --- | --- |
| 阅读入口、路由和草稿 | [entry.jsx](src/entry.jsx) · [navigation.jsx](src/navigation.jsx) |
| 侧边栏、手机入口和学习方式 | [StudyShell.jsx](src/StudyShell.jsx) |
| 教材与小节导航 | [BackendBook.jsx](src/BackendBook.jsx) · [backend-book.js](src/backend-book.js) |
| Go 和 Java 的图解与逐行注释 | [LanguageLesson.jsx](src/LanguageLesson.jsx) · [language-lessons.js](src/language-lessons.js) |
| 专题目录、正文与源码定位 | [目录](src/topics/catalog.js) · [正文与词典](src/topics/content.js) · [图解](src/topics/TopicPage.jsx) · [源码阅读](src/SourceGuide.jsx) |
| 登录与权限模拟 | [概念与源码](src/topics/access.js) · [身份切换](src/topics/AccessLab.jsx) · [请求结果](src/topics/access-result.js) · [真实浏览器实验](../labs/access/README.md) |
| MCP 库存示例 | [四组请求与回复](src/topics/stock-calls.json) · [回放组件](src/topics/StockReplay.jsx) · [与本机服务比对](../scripts/test_agent_basics.py) |
| SQL 示例与执行 | [SqlLesson.jsx](src/SqlLesson.jsx) · [sql-worker.js](src/sql-worker.js) |
| HTTP 入门和七次请求回放 | [共用样例](../contracts/order-flow.json) · [请求格式](src/order-messages.js) · [三步入门](src/HttpOrderLesson.jsx) · [完整回放](src/topics/OrderFlow.jsx) |
| 教材目录、正文和词典 | [backend-book.js](src/backend-book.js) · [backend-text.js](src/backend-text.js) · [glossary.js](src/glossary.js) |
| 交互图解 | [图解组件](src/BookDiagram.jsx) · [消息方向和示例状态](src/diagram-data.js) · [窄屏样式](src/diagrams.css) |
| 章首定义和练习开场 | [章首术语](src/chapter-terms.js)与词典共用定义和例子。[练习概念](src/practice-concepts.js)按任务编号查词，相关章节在教材目录里配置。 |
| 练习记录和复习 | [main.jsx](src/main.jsx) |
| 每天顺序、标题与验收目标 | [agent-path.js](src/agent-path.js) |
| 课程选择和笔记提示 | [AgentTask.jsx](src/AgentTask.jsx) |
| 任务、复习卡、选看视频 | [题库](../docs/study-deck.json) · [视频清单](../docs/agent-video-guide.md) |
| 本机接口与静态进度 | [study_web.py](../scripts/study_web.py) · [pages.js](src/pages.js) |
| 构建和回归检查 | [build.mjs](build.mjs) · [pages.test.mjs](pages.test.mjs) |

专题组通过稳定的 id 供词典查找，调换组内小节顺序时无需修改词典。小节编号同时用于书签、源码返回和课程链接。例如 `#/basics/advanced?at=order-flow&case=conflict` 会打开第 5 步。阅读书签保存请求标识，从讲义转到源码时也保留原来的练习入口。[源码定位](src/http-order-traces.js)按连续代码匹配，单纯增删前面的注释不会影响高亮。修改订单回放要同时运行[两种语言的接口测试](../docs/order-architecture.md#自己验证)，确保显示的结果仍能由后端复现。

任务编号关联已有笔记，复习卡编号关联复习时间。调整课程时保留原编号。修改后运行网页测试和两种构建，按[提交后发布](../docs/study-system.md#提交后发布)检查上线结果。

## 维护 Go 跟学对照

[分集数据](../contracts/go-course.json)中的 change 记录要替换的片段、改法、输出和解释。[页面](src/GoVideoLesson.jsx)和[编译检查](check-go-variants.mjs)共用同一套片段匹配规则，要求每集内只匹配一处。[AI 项目链接](src/go-project-links.js)使用源码文本定位，网页测试会检查目标行是否唯一。

运行 `node web/check-go-variants.mjs` 可单独核对全部改动。它使用 Go overlay 在临时目录里构建一份程序，再逐集读取结果。新增示例时保持各集改动互相独立，避免修改别集依赖的公共函数。第 32 集需要本机回环通信，第 33 集会先检查请求日志里的路径和状态。Pages 构建自动运行这项检查，本地普通网页构建不需要 Go。
