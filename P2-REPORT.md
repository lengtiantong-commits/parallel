# P2 报告 · PARALLEL 第二期：AI 引擎

## 密钥状态
`server/.env`：**未配置**（文件不存在，仅有 `.env.example`）。因此 **live 实测（T01–T04、continue）未跑**，待发起人填入 `DEEPSEEK_API_KEY` 后补测。

## 提示词设计要点（`server/src/prompt.ts`）
- 生成版 `GENERATE_PROMPT`、续推版 `CONTINUE_PROMPT` 各一份，共用角色 / 原则 / 格式三段。
- 角色：平行世界研究所推演引擎，全部中文。
- 四原则逐条写入：现实逻辑优先（以“无电世界不得出现现代电网”为例）；因果链可追溯到分歧点；允许合理虚构；事实/推演/虚构三分，type 限定 fact/inference/fiction，每条时间线至少 1 个 fact 和 1 个 inference，fact 只能写真实事件，虚构新闻/事件/数据不得伪装为真实历史。
- 输出：只输出一个 JSON 对象（无围栏、无解释），字段按规划书 3.3；overview 150–250 字，timeline 4–5 条，news 恰好 3 条且用该世界纪年，并明确不要输出 world_id / generated_at / hypothesis。
- 续推版：原样保留 world_name 与 divergence_point；既有 timeline 节点原文、原序保留，末尾追加 1–3 个新节点（总数 ≤8）；其余模块更新为新条件后的状态；输出完整档案。

## 接口与兜底
- `server/src/llm.ts`：`callLLM` 调用 `POST https://api.deepseek.com/chat/completions`，`deepseek-chat`、`response_format: json_object`、temperature 0.8；超时默认 120s，`LLM_TIMEOUT_MS` 可覆盖（AbortController + Promise.race，即使 fetch 永不返回也会超时）。Authorization 仅用于请求头，不出现在任何日志。
- `server/src/validate.ts`：剥围栏 → JSON.parse → 结构校验（必填字段、类型、timeline 4–5 条且 type 合法、至少 1 fact + 1 inference、news 恰好 3 条、overview 100–400 字宽容）。
- `runEngine`：校验失败则把错误摘要连同坏响应附给模型重试一次；仍失败抛 `BadOutputError` → 502 `模型返回内容异常，请重试`。坏响应截断至 4000 字写入 `server/logs/debug.log`（已加入 .gitignore，不含密钥）。
- `POST /api/generate`：保留一期校验（400）；密钥缺失 503 `引擎未配置：请在 server/.env 中填入 DEEPSEEK_API_KEY`；成功 `{ok:true,data}`，`world_id`、`hypothesis`、`generated_at` 服务端生成。
- `POST /api/continue`：入参 `{world, condition}`，校验档案有效性及条件非空/≤200 字；除常规校验外，额外检查 world_name、divergence_point 未被改动、既有 timeline 节点逐条未被改写且至少新增 1 条（不满足即触发重试）；world_id、hypothesis 沿用，generated_at 更新。前端接线留第三期。
- 其他错误码（我自行补充）：超时 504 `模型响应超时，请重试`；上游非 2xx/断网 502 `模型服务暂时不可用，请重试`。
- 前端：未改动。`api.ts` 已直接展示 `json.error`，与服务端 503 文案对接。

## 测试结果
**Stubbed / 单测**（`npm test` in server，`src/test/unit.ts`）：14 项全部通过——合法 JSON、带围栏、字段缺失、civilization 子字段缺失、type 非法、news 2 条、timeline 3 条、缺 fact、overview 过短、截断 JSON、非对象均得到预期接受/拒绝；永不 resolve 的 stub fetch 在 `LLM_TIMEOUT_MS=300` 后抛 `LLMTimeoutError`（耗时约 300ms）；`runEngine` 首次坏/重试好 → retries=1，两次坏 → `BadOutputError`。`tsc --noEmit` 0 错误。

**无密钥实测（真实服务进程，端口 3055）**：因 .env 本就不存在且 shell 无该变量，无需改名。`/api/generate` → 503，文案正确；`/api/continue` → 503，文案正确；空假设仍 400 `假设不能为空`。前端显示该错误：仅代码核对（`api.ts` 抛出 `json.error`，模拟页错误区展示），**未做截图**。

**Live 实测：未跑**（无密钥）。T01–T04、continue（T01 档案 + “如果人类与恐龙建立了文明？”）均待补测；`output/p2/` 未生成档案。补测时需逐份记录：是否一次通过/重试次数、overview 字数、timeline 条数与 type 分布、news 条数、硬伤自查，以及续推是否保留原名/分歧点与旧节点。

## 安全复查
- 全仓 grep `sk-[A-Za-z0-9]{8,}`（排除 node_modules/dist/.env）：无匹配。
- `.gitignore` 含 `.env` 与 `logs`。
- server 代码中 `DEEPSEEK_API_KEY` 仅用于读取与判空，Authorization 头只在请求中构造，不被打印；上游错误仅记录状态码。

## 遗留问题
- live 质量（硬伤、事实标签的真实性、overview 字数合规率）未验证，提示词可能需根据实测微调。
- overview 校验区间 100–400 比提示词 150–250 宽，为刻意的宽容。
- 续推时 timeline 上限为 max(8, 旧条数+3)；若旧档案已很长，模型可能难以全文复刻，需 live 观察重试率。
- `mock.ts` 已不再被引用，暂留，可在后续期清理。
