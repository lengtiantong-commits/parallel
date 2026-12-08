# PARALLEL｜平行世界生成器（MVP）

输入一个"如果……？"的世界假设，由 DeepSeek 推演出一份结构化的平行世界档案（概述、历史时间线、文明与社会、日常生活、新闻、未来预测），支持在已有世界上叠加新条件继续推演，并把历史档案保存在浏览器本地。

## 1. 启动

环境要求：Node.js 18+（开发环境为 Node 22）、一个 DeepSeek API Key。

```bash
# 在项目根目录 parallel/
npm run install:all          # 安装根目录、client、server 三处依赖
```

填写密钥：

```bash
cp server/.env.example server/.env     # Windows: copy server\.env.example server\.env
# 编辑 server/.env，把 DEEPSEEK_API_KEY= 后面填上你的密钥
```

同时启动前后端：

```bash
npm run dev
```

也可分开启动：`cd server && npm start`（后端，默认 3001）；`cd client && npm run dev`（前端，固定 5173）。

Windows 用户也可直接双击项目根目录的 `start-parallel.cmd`（首次使用仍需先完成上面的依赖安装与 `.env` 配置）：它会同时启动前后端，约 8 秒后自动打开 http://localhost:5173；关闭该窗口即停止服务。本机另在桌面放了内容相同的 `启动PARALLEL.cmd` 快捷副本。

访问地址：

- 前端：http://localhost:5173
- 后端健康检查：http://localhost:3001/api/health → `{"ok":true}`

注意：前端 API 地址写在 `client/src/api.ts`（`http://localhost:3001`），后端 CORS 只放行 `http://localhost:5173`。改端口需同步修改这两处。

## 2. 环境变量（`server/.env`）

| 变量 | 必填 | 说明 |
|---|---|---|
| `DEEPSEEK_API_KEY` | 是 | DeepSeek 密钥。只存在于后端，前端代码与打包产物中不含。未填写时接口返回 503"引擎未配置"。 |
| `PORT` | 否 | 后端端口，默认 3001。 |
| `LLM_TIMEOUT_MS` | 否 | 单次模型请求超时（毫秒），默认 120000。超时返回 504。 |

`server/.env` 已在 `.gitignore` 中；`server/.env.example` 是不含密钥的模板。

## 3. 项目结构

```
parallel/
├─ package.json            根脚本：install:all / dev / build
├─ client/                 前端（React 18 + TypeScript + Vite）
│  └─ src/
│     ├─ App.tsx           视图切换、生成/续推流程、防重复提交
│     ├─ api.ts            调后端 /api/generate、/api/continue
│     ├─ history.ts        localStorage 历史（key: parallel.history.v1，上限 20 条）
│     ├─ pages/            Terminal（主终端）/ Simulation（模拟过程）/ Archive（世界档案）
│     └─ styles.css        终端风格样式
├─ server/                 后端（Express + TypeScript，tsx 运行）
│  └─ src/
│     ├─ index.ts          路由、输入校验（空/超 200 字 → 400）、错误映射
│     ├─ llm.ts            DeepSeek 调用、超时、一次自动修正重试
│     ├─ prompt.ts         系统提示词（生成版与续推版）
│     ├─ validate.ts       模型输出 JSON 校验
│     └─ test/unit.ts      校验与重试兜底的单元测试
├─ output/                 各阶段测试产物（截图、原始 JSON、日志）
└─ P1…P4-REPORT.md         各阶段报告
```

API：

- `POST /api/generate` `{hypothesis}` → `{ok, data}`（假设 1–200 字）
- `POST /api/continue` `{world, condition}` → `{ok, data}`（旧时间线原文保留，新节点追加在后）

## 3.1 数据与安全

- 档案只存在浏览器 localStorage，无账号、无云端数据库。清除浏览器数据即清除历史。
- 密钥仅由后端从 `.env` 读取；`server/logs/debug.log` 只记录被截断的模型响应，不含密钥与请求头。

## 4. 测试方法

```bash
cd server && npm test            # 14 项单元测试：JSON 校验、超时、坏输出一次修正重试
cd server && npm run typecheck   # 后端类型检查
cd client && npx tsc --noEmit    # 前端类型检查
cd client && npm run build       # 前端构建
```

真实生成与界面测试用 Playwright 脚本（位于 `e2e/`；依赖 `D:\Claude\tools\shot` 中的 playwright-core，路径为本机绝对路径，换机器需自行修改）：`matrix.mjs`（T01–T05 真生成）、`ui-boundary.mjs`（边界与异常）、`ui-regen.mjs`（重新生成/清空）、`ui-visual.mjs`（逐页截图与溢出检测）、`secscan.mjs`（密钥扫描）。完整结果见 `P4-REPORT.md`，产物在 `output/p4/`。

## 5. 演示用假设（仅作演示，可直接粘贴）

1. `如果恐龙没有灭绝？`（生物与历史推演；档案生成后可续推"如果这个世界里出现了第一批人类，并开始与当地文明接触？"）
2. `如果人类可以永生？`（社会与经济推演）

主终端另有推荐示例：无月球、无电力、互联网从未诞生。每次生成结果都不同，世界编号随机。

## 6. 已知问题清单（本期未修复，照实记录）

以下均来自 P4 的真实测试（详见 `P4-REPORT.md`），本期按任务书约束不改提示词、不改校验口径。

**A. 引擎与稳定性**

1. **首次输出校验失败率偏高**：P4 全程 11 次真实模型调用中，4 次首次未通过校验（3 次"timeline 至少需要 1 个 fact 节点"，1 次 overview 407 字），靠一次自动修正重试通过；另有 1 次（"重新生成"，假设"如果地球没有月亮？"）两次都缺 fact 节点，用户看到"模型返回内容异常，请重试"（502），点重试可恢复。影响：偶发需要重试，最长一次生成约 32 秒。
2. **概述偶超字数**：目标 150–250 字，校验上限为 400 字。P4 五份中 T01 277、T04 282、T05 279 字超目标但被放行。
3. **BadOutputError 无服务端日志行**：模型两次输出都不合格时只写 `logs/debug.log`，控制台没有 `[generate]` 失败行，排查需看 debug.log。

**B. 内容质量（模型逻辑硬伤，仍存在）**

4. **分歧点节点标签偶尔标成 FACT**：T01–T04 中 2/4 正确（T03、T04 标 INFERENCE；T01、T02 的分歧点节点标 FACT）。影响：用户会把反事实节点误当作史实。
5. **虚构纪年换算仍可能自相矛盾**：T01 写"龙历元年为公元300万年前"，却把龙历 4821 年对应公元 1821 年。
6. **设定与科技水平不一致**：T01 概述称"约 20 世纪中叶科技水平"，新闻、未来却对应 19 世纪蒸汽时代；T04 称昼夜仍为 24 小时，同时又说自转减速率改变，且"缺少月球作中转站影响火星任务"物理上不成立；T03 日常生活中"永生 100 周年"与 2050 年起点（2125 年只有 75 年）不符。
7. **续推的新物种来源交代薄弱**：T05 人类于"龙历 4800 年从冰封陆桥南迁"，与公元 1800 年对应的时代不符，人类的演化来源未说明。
8. 个别史实性小错误（如 T03 把端粒酶与癌症的关联写为 2012 年发现、T02"纽科门和瓦特独立发展蒸汽机"），未被任何校验捕捉。

**C. 未验证项**

9. **"无火 + 冶金"规则（P2.5 规则 A）仍未验证**：T01 本轮的龙裔使用天然火，该场景未被触发，不算修好。
10. localStorage 配额写满的行为未实测（写入有 try/catch，只会 console.warn）。
11. 仅在 1920×1080 的 Chromium（headless）下做过布局检查；移动端与其他浏览器未测。
12. 每个场景只跑一次，模型有随机性，质量结论为单样本。

**D. 设计取舍**

13. 空输入与超 200 字在前端被直接拦截（按钮禁用、Enter 无效），不会发出请求；400 只能由直接调用 API 触发。
14. 续推失败后"返回"回到原档案而非终端（有意设计）。
15. 无生产部署方案：仅提供开发模式运行（`npm run dev`），`client/dist` 需自行托管并调整 CORS 与 API 地址。
