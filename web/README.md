# React 学习工作台

只想上课可以直接打开 [Agent 第 1 天](https://wohaidingdezhu.github.io/study-go/#/tasks/agent-loop)。本页说明怎样在电脑上运行和修改工作台。以下命令均从仓库根目录执行。

## 本机模式

准备 Node.js 18+、npm 和 Python 3.9+。先检查版本，首次下载依赖需要联网。

```bash
bash scripts/study-doctor.sh --profile web
npm --prefix web ci
npm --prefix web run build
npm --prefix web start
```

打开 [本机首页](http://127.0.0.1:4173/)。新进度从 Day 1 开始。保存记录后，另开终端运行 `python3 scripts/study.py today --agent`，应看到最早未记录的课。按 Ctrl+C 停止。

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

## 改课程时从哪里读

| 关注点 | 文件 |
| --- | --- |
| 路由、练习记录和复习 | [main.jsx](src/main.jsx) |
| 每天顺序、标题与验收目标 | [agent-path.js](src/agent-path.js) |
| 课程选择和笔记提示 | [AgentTask.jsx](src/AgentTask.jsx) |
| 任务、复习卡、选看视频 | [题库](../docs/study-deck.json) · [视频清单](../docs/agent-video-guide.md) |
| 本机接口与静态进度 | [study_web.py](../scripts/study_web.py) · [pages.js](src/pages.js) |
| 构建和回归检查 | [build.mjs](build.mjs) · [pages.test.mjs](pages.test.mjs) |

任务编号关联已有笔记，复习卡编号关联复习时间。调整课程时保留原编号。修改后运行网页测试和两种构建，按[提交后发布](../docs/study-system.md#提交后发布)检查上线结果。
