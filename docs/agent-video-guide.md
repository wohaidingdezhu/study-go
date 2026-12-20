# AI Agent 开发视频与 18 天练习

第一天留 25 分钟。先看一段中文讲解，再关掉视频，自己走一遍商店助手查手册的过程。每天只选一段，能回答当天的问题就可以直接做练习。**重复出现的课程只需回看相关片段。**

- **还没写过后端代码**，先做 Day 1～3。只用浏览器，不需要模型密钥。
- **想用 Go 开发**，先做 Day 4 的小函数，再到 Day 10 看 Eino 的接口调用。学过 Spring Boot 的同学可以选 Day 4 的 Java 对照。
- **想理解长任务和故障**，选 Day 6、7、13、15。英文课有 Python 示例，可以只看执行顺序。课程可能需要登录。

以下根据课程目录和章节介绍选配。标有“建议”的时间是练习预算。合集链接打开后按小节名选择。视频里的框架和本项目做法会有差别。网页使用教学样例，Day 11～14 的 Go 实验使用本机模拟模型接口，能重复观察程序行为，不能据此判断真实模型的回答质量。

## Day 1 · 谁真的去查了手册

[李宏毅《一堂课搞懂 AI Agent 的原理》](https://www.youtube.com/watch?v=M2Yg1kwPpts) · 中文 · [B 站同课](https://www.bilibili.com/video/BV1z3ZFYUE6K/) · 建议先看 15 分钟。时间少可选 [微软入门第 1 集](https://learn.microsoft.com/en-us/shows/ai-agents-for-beginners/what-are-ai-agents)（英文，5 分 56 秒）。

**带着问题看**　如果模型只写了一句“我去查手册”，手册里的信息会自动出现在回答里吗？

**合上视频试一试**　把“模型提出查询 → 程序执行工具 → 模型读结果”画出来。先问缓存故障，再问如何烤面包。找出哪一步最早能确认有没有查到资料。

[动手练习 · 跟着助手查一次手册](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-loop)

## Day 2 · 为什么漏了一份手册

[IBM Technology《什么是检索增强生成》中文音频版](https://www.bilibili.com/video/BV1UH7A6iEFZ/) · 中文 · 看到外部资料如何进入回答就暂停。

**带着问题看**　RAG 是检索增强生成。程序先从资料库里找相关内容，再把选中的内容交给模型参考。资料库里有某份手册，模型这次就一定读过它吗？

**合上视频试一试**　保持问题不变，把检索上限从两条调到三条。先比工具返回的手册名，再比最终引用。如果通知队列手册在第一步就缺了，优先查哪里的设置？

[动手练习 · 比较两次检索](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-context)

## Day 3 · 有引用就一定答对了吗

[回看 IBM 的 RAG 讲解](https://www.bilibili.com/video/BV1UH7A6iEFZ/) · 中文 · 只回想资料来源的作用，能解释就跳过。

**带着问题看**　引用告诉你去哪里核对。要验证一句回答，还得检查原文有没有说过相同条件、数字和结论。

**合上视频试一试**　对照手册，分别判断“数据库可用时可以回源”“一定失败”“100 毫秒内完成”。回源指缓存不可用时改去数据库读取。找出哪句和手册冲突，哪句缺少计时证据。

[动手练习 · 逐句核对依据](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-evaluation)

## Day 4 · 工具背后是一个函数

[微软 Tool Use](https://learn.microsoft.com/en-us/shows/ai-agents-for-beginners/what-is-the-agent-tool-use-design-pattern) · 英文，6 分 14 秒，02:22 起看代码。学过 Spring Boot 可选 [黑马程序员 Spring AI 实战](https://www.bilibili.com/video/BV1MtZnYtEB3/) 第 18 节「智能客服-编写Tools」。

**带着问题看**　写函数前先约定输入和输出。输入是商品编号，输出除了剩余数量，还需要什么信息才能分清卖光和查无商品？

**合上视频试一试**　预测 2 号和 999 号的结果，再补全 Go 的 `lookupStock`。运行四个用例，解释为什么库存为零的商品仍然可以引用商品记录。

[动手练习 · 写 Go 库存工具](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-stock-tool)

## Day 5 · 给助手补知识

[微软 Agentic RAG](https://learn.microsoft.com/en-us/shows/ai-agents-for-beginners/what-is-agentic-rag) · 英文，7 分 17 秒。只关注谁决定去找资料。中文可回看 [IBM 的检索示意](https://www.bilibili.com/video/BV1UH7A6iEFZ/)。

**带着问题看**　有些助手可以决定何时检索。本项目用固定规则和关键词，适合先把“更新资料后怎样检验”做扎实。

**合上视频试一试**　给手册加“打印机”一个词。先猜设备全名、店内简称“蓝标机”、蓝色收银打印机和烤面包这四题的结果。再到网页核对，解释为什么最后一题通过了也不能证明检索准确。

[动手练习 · 加一条打印机手册](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-runbook-edit)

## Day 6 · 程序停了，进度怎么留下来

[DeepLearning.AI《AI Agents in LangGraph》](https://www.deeplearning.ai/courses/ai-agents-in-langgraph) · 英文，Python 进阶 · 只选 Persistence and Streaming（9 分钟），先看状态保存。

**带着问题看**　检查点是程序保存的中间进度。屏幕逐字显示回答时，如果机器突然断电，接手的程序能从哪里读回进度？

**合上视频试一试**　在恢复实验里找同一个任务编号。对比新旧执行者的租约代次，也就是每次领取工作时更新的编号。解释旧执行者迟到的结果为什么不能覆盖新结果。

[动手练习 · 观察任务恢复](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-runtime)

## Day 7 · 换版本会影响谁

[微软 How to deploy AI agents into production](https://learn.microsoft.com/en-us/shows/ai-agents-for-beginners/how-to-deploy-ai-agents-into-production) · 英文，5 分 54 秒 · 关注部署后的风险。

**带着问题看**　上线前用固定问题检查新版本能否达到最低要求。若把默认版本切回旧版，之前接收、还没开始执行的任务会怎样？

**合上视频试一试**　画出“接收甲 → 发布 v2 → 接收乙 → 回滚 → 开始执行”。给甲乙标上各自的版本，用通知队列手册的引用核对预测。

[动手练习 · 检验一次回滚](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-release)

## Day 8 · 模型提出请求，程序可以拒绝吗

[微软 Tool Use 的代码段](https://learn.microsoft.com/en-us/shows/ai-agents-for-beginners/what-is-the-agent-tool-use-design-pattern) · 英文，回看 02:22 起的示例。Java 对照可选 [黑马 Spring AI](https://www.bilibili.com/video/BV1MtZnYtEB3/) 第 19 节「智能客服-FunctionCalling」。

**带着问题看**　找到准备调用函数的位置。如果这个助手只允许读库存，权限检查应该放在调用之前还是之后？

**合上视频试一试**　在 Go 测试中找工具函数内部的计数器。预测“权限拒绝”和“进入函数后报错”的计数，再运行测试。两次都没有正常答案，怎样证明执行过程不同？

[动手练习 · 数工具实际执行次数](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-tool-policy)

## Day 9 · 窗口只放得下两份手册

[Go Eino 实战合集](https://www.bilibili.com/video/BV1VxfDByET2/) · 中文 · 选「RAG流程与向量数据库」，建议先看流程图。暂时跳过数据库安装。

**带着问题看**　上下文是模型这次能读到的内容。向量检索用一组数字表示文本，再据此寻找相近的内容。我们的练习简化成选两份手册，专门练习取舍。

**合上视频试一试**　先选两份，写出被丢弃的信息。把问题改成“通知一直没收到”，替换其中一份，说明为什么这样换。真实系统还要考虑每段文字的长度。

[动手练习 · 选择下一轮的资料](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-context-lab)

## Day 10 · 接模型前先留下对照

[纯 Go 实现大模型应用 · Eino](https://www.bilibili.com/video/BV1VxfDByET2/) · 中文 · 选「基本概念与API调用」（25 分 49 秒）。能认出输入和返回值就先停下。

**带着问题看**　换模型后，回答措辞可能变。你希望哪些行为保持不变？先看模型接收的消息和返回的内容。

**合上视频试一试**　用同一版助手分别问故障和烤面包。各写一行“问题 → 工具名 → 返回条数 → 最终引用”。区分查询完成但零条命中、根本没有完成查询两种情况。

[动手练习 · 保存两份对照样例](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-model-baseline)

## Day 11 · 问一次为什么要请求两轮

[DeepLearning.AI《AI Agents in LangGraph》](https://www.deeplearning.ai/courses/ai-agents-in-langgraph) · 英文，选 Build an Agent from Scratch（12 分钟）。中文可回看 [Eino 的 API 调用](https://www.bilibili.com/video/BV1VxfDByET2/)。

**带着问题看**　一次循环里，模型可以请求工具，也可以给出最终回答。先找控制程序在哪一步决定继续或停止。

**合上视频试一试**　在本机模拟的正常查询里，给两次 HTTP 请求编号，把一次本地工具执行画在中间。圈出第二轮才出现的手册编号。

[动手练习 · 读两轮模型请求](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-http-request)

## Day 12 · 怎么告诉模型已经查过

[回看微软 Tool Use](https://learn.microsoft.com/en-us/shows/ai-agents-for-beginners/what-is-the-agent-tool-use-design-pattern) · 英文 · 只追踪工具返回值接下来被送到了哪里。

**带着问题看**　想象你托店员查一本书。“没有收到店员的消息”和“店员回复查过了，没找到”会让你采取一样的下一步吗？

**合上视频试一试**　比较第二轮的 `results` 为 `null` 和其中有一条记录但 `evidence` 为空数组。观察漏传记录时重复查询几次，找出终止循环的限制，再恢复代码。

[动手练习 · 去掉并补回结果](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-http-results)

## Day 13 · 接口回复了，任务为什么还会失败

[Go Eino 实战合集](https://www.bilibili.com/video/BV1VxfDByET2/) · 中文 · 选「链路追踪与性能检测」（19 分 41 秒），观察如何定位先出错的步骤。

**带着问题看**　链路追踪把同一次任务里的步骤按调用关系连起来。定位失败时，先判断程序有没有收到可用的回复，再检查回复里的指令是否符合约定。

**合上视频试一试**　对照 `busy` 和 `conflict`。一个收到 503，一个收到 200 却同时要求调用工具和结束。为每个例子写下第一处异常和工具完成次数。

[动手练习 · 对比两类错误](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-http-failures)

## Day 14 · 怎么知道改动有没有弄坏原来的功能

[回看微软的部署短课](https://learn.microsoft.com/en-us/shows/ai-agents-for-beginners/how-to-deploy-ai-agents-into-production) · 英文 · 选一项你准备在发布前发现的问题。

**带着问题看**　回归测试是改完代码后重复检查原先能做到的事。只检查助手最后说了“没找到”，能排除程序根本没去查吗？

**合上视频试一试**　为无匹配样例加一条 Go 断言，也就是让测试自动核对一个预期。故意把预期写错，确认测试能报错，再按第二轮真实的查询记录修复。

[动手练习 · 写一条可验证的断言](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-http-check)

## Day 15 · 独立排查助手的五次运行

[Go Eino 的链路追踪课](https://www.bilibili.com/video/BV1VxfDByET2/) · 中文 · 这次先闭卷做题，卡住再选「链路追踪与性能检测」回看。

**带着问题看**　如果同一个问题被重复查询，你需要看到哪些记录，才能区分手册确实没有匹配内容和程序忘记把查询结果传回去？

**合上视频试一试**　逐份记录写下“工具完成次数、判断依据、下一步”。只重练错题。第二天再找一份记录，尝试用一分钟讲给别人听。

[动手练习 · 独立诊断五个场景](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-diagnosis)

## Day 16 · 同一个工具返回两份结果

[微软 Tool Use](https://learn.microsoft.com/en-us/shows/ai-agents-for-beginners/what-is-the-agent-tool-use-design-pattern) · 英文 · 从 02:22 的代码演示找工具调用的位置。下面的双查询是项目加练。

**带着问题看**　如果同一个工具在一轮里查两次，只有工具名能看出哪份结果属于哪个问题吗？想想取餐时为什么还需要取餐号。

**合上视频试一试**　分别给两个问题标上 A 和 B。先让 B 返回空列表，再把 B 整份拿掉。写下两次能确定的事情有什么区别。

[动手练习 · 用调用编号核对四批结果](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-call-id)

## Day 17 · 在执行工具前读懂模型回复

[回看微软 Tool Use](https://learn.microsoft.com/en-us/shows/ai-agents-for-beginners/what-is-the-agent-tool-use-design-pattern) · 英文 · 从 02:22 的代码示例找出工具调用前后的分界。下面的回复校验是本项目加练。

**带着问题看**　模型接口已经返回 200，程序还要检查什么才能放心执行工具？

**合上视频试一试**　比较两份对象连在一起和一份对象同时带两个指令。分别找出适配器和执行器留下的记录。再把字段名拼错，观察失败的位置。

[动手练习 · 检查模型回复](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-http-decode)

## Day 18 · 等待模型回复时发生了什么

[Go Eino 实战合集](https://www.bilibili.com/video/BV1VxfDByET2/) · 中文 · 选「链路追踪与性能检测」，关注一次请求的各个阶段。下面的超时实验使用本项目的 Go 模拟接口。

**带着问题看**　只记录最终任务失败，能分清是没有收到状态码，还是收到了 200 却没读完正文吗？

**合上视频试一试**　把等待上限从 100 毫秒调到 400 毫秒。写出客户端多收到了什么，再用 800 毫秒确认什么时候能检查模型回复。

[动手练习 · 调整等待上限](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-http-timeout)

## 下一步选一条方向

- **继续 Go**。看 [CloudWeGo 的 DeerFlow 与 Eino 分享](https://www.bilibili.com/video/BV1mqutzPE8U/) 里的「EINO-DeerGO 的实现」。试着把复杂任务拆成查资料、整合、核对三步，指出每一步失败后从哪里继续。
- **想接真实模型**。先读[模型接入验收单](agent-app-roadmap.md#真实模型接入的验收单)，再拿 Day 10 的两份样例核对。保留本机模拟测试，让排错时始终有一个结果稳定的参照。
