# P1 报告 · PARALLEL 第一期

## 目录结构
```
parallel/
├─ package.json            根脚本：install:all / dev / build（concurrently）
├─ .gitignore              含 .env、node_modules、dist
├─ client/                 React + Vite + TS，手写 CSS，lucide-react，@fontsource/jetbrains-mono（本地打包）
│  └─ src/ App.tsx（状态机）、api.ts、types.ts、styles.css、pages/{Terminal,Simulation,Archive}.tsx
├─ server/                 Express + TS（tsx 运行）
│  ├─ .env.example         DEEPSEEK_API_KEY=（空）、PORT=3001
│  └─ src/ index.ts（路由、校验、CORS 仅 localhost:5173）、mock.ts（mock 世界档案）
└─ output/p1/              三张验收截图
```

## 启动方式
先把 `D:\Claude\tools\node` 加入 PATH，然后在项目根目录执行：
- `npm run install:all`（首次）
- `npm run dev`：前端 http://localhost:5173，后端 http://localhost:3001
- `npm run build`：构建前端（先 tsc 再 vite build）

## 三页实现情况
1. **主终端**：PARALLEL 标志、研究所名、系统状态行、打字机欢迎文案（规划书 2.3 原文）加闪烁光标、假设输入框（200 字计数，超限禁用提交；Enter 提交，Shift+Enter 换行）、「开始模拟」、「随机假设」（从五条示例池随机填入）、可点击填入的示例列表。
2. **模拟过程**：四阶段文案每 1.8 秒推进，带 [OK]/[..] 标记、进度条动画和 STATUS 行；用 ref 锁防重复提交；请求失败显示红色错误区，含「重试」和「返回终端」。
3. **世界档案**：机密盖章、FILE NO.、世界名称、编号、生成时间、完成状态、初始假设、分歧点；A–F 六个独立区块带角标边框；时间线节点带 FACT/INFERENCE/FICTION 标签（绿/旧纸/红）；文明模块分科技/社会/文化/经济四格；新闻三条；底部是「继续推演」输入区（**已禁用占位，第三期开放**）和「返回终端」按钮（**已可用**，仅切回终端页）。

视觉：色板按规范；扫描线（alpha 0.12）、文字辉光、闪烁光标均克制；支持 `prefers-reduced-motion`。

## 接口实测（后端已启动）
- `GET /api/health` → `{"ok":true}`
- `POST /api/generate`，输入 `{"hypothesis":"如果恐龙没有灭绝？"}` → 约 1.2 秒后返回 `{"ok":true,"data":{...}}`，关键字段：world_id（如 UNI-4124）、hypothesis、generated_at、world_name「恐龙纪元：鳞甲之地」、divergence_point、overview、timeline（5 条，含 fact/inference/fiction 三种）、civilization（四项）、daily_life、news（3 条）、future。
- 空输入（全空格）→ HTTP 400 `{"ok":false,"error":"假设不能为空"}`；201 字输入 → HTTP 400 `{"ok":false,"error":"假设不能超过 200 字"}`。
- 备注：Git Bash 的 curl 直接传中文命令行参数时，Windows 控制台编码会让 hypothesis 乱码。改用 UTF-8 文件（`--data-binary @file`）后回显正确，与服务端无关。浏览器端实测也正常。

## 验证结果
- `npm install`（根、client、server）成功。
- client `npx tsc --noEmit`：0 错误。server `tsc --noEmit`：0 错误。
- `npm run build`：成功，JS 约 155 kB，字体已打包进 dist。
- 密钥自查：全仓（排除 node_modules、dist）grep `sk-[A-Za-z0-9]{8,}`，无匹配。`.env.example` 仅有空占位。

## 截图验收（1920×1080，chrome-headless-shell + playwright-core 走真实点击流程，脚本在仓库外 `D:\Claude\tools\shot\shot.mjs`）
- `output/p1/01-terminal.png`：标志、研究所名、状态行、欢迎文案（光标在末行）、输入框、按钮、示例列表齐全，居中，无错位、无溢出，色板和等宽字体正确。通过。
- `output/p1/02-simulation.png`：截于等待中，第 1 阶段高亮，其余阶段变暗，进度条和 STATUS 行可见，布局正常。通过。
- `output/p1/03-archive.png`：整页长截图（1920×2677），头部、A–F 六个区块、三种类型标签、新闻、底部操作区完整。角标与区块边框对齐，无横向滚动（脚本检测 hscroll=false，页面无控制台错误）。通过。

## 未做事项
- 第二期：真实模型调用（DeepSeek）、系统提示词、JSON 解析与校验、超时处理、`.env` 读取密钥（dotenv 已接入，未使用密钥）。
- 第三期：LocalStorage 历史、连续推演（含上下文提交）、重新生成、世界档案刷新后保留；「继续推演」区目前只是禁用占位。
- 第四期：README、完整测试矩阵（T01–T05、非法 JSON、超时等）。

## 已知问题
- JetBrains Mono 不含中文字形，中文回退到系统字体，档案标题在本机显示为衬线体，观感与等宽英文略有不协调。后续可考虑打包一款中文等宽字体（如 Noto Sans Mono CJK）。
- 模拟阶段文案是按时间推进的假进度，与请求状态不挂钩；若请求耗时超过 4 步，会停在第 4 步等待。
- 根目录 `npm install` 时 npm 提示 esbuild 的 postinstall 脚本需要批准（npm install-scripts），但 vite 构建和 dev 均运行正常，未受影响。
- 后端 API 地址在前端硬编码为 `http://localhost:3001`（api.ts），部署时需要改成环境变量。
