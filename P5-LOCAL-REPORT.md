# P5 报告：本地版收尾（一键启动 + GitHub 上传）

日期：2026-12-08

结论先行：**上一轮遗留的密码门与生产化半截改动已回退到 P4 基线**；本地 `npm run dev` 与一键脚本均实测可用（健康检查、页面、真实生成、关窗释放端口）；本地 Git 已完成首次提交 `PARALLEL MVP`，暂存区与提交树的密钥精确扫描均为 0 命中。**GitHub 上传未完成**：本机没有安装 `gh`，也没有可用的登录状态，需要用户补一步（见第 4 节）。

## 1. 体检：发现并回退半截改动

项目此前没有 `.git`，无法用 diff 对比。根据文件修改时间（P4 基线在 12-08 12:25–12:26，半截改动集中在 14:13–14:14）与 P4 报告/README 的描述，确认下列改动属于被叫停的“生产化 + 密码门”，已逐项回退：

| 文件 | 上一轮留下的状态 | 处理 |
|---|---|---|
| `client/src/api.ts` | `API_BASE = ''`，加入访问令牌读写、`AccessLockedError`、`unlockSite`、`x-access-token` 请求头 | 恢复 `API_BASE = 'http://localhost:3001'`，删除全部密码门逻辑 |
| `client/src/App.tsx` | 引入 `Lock` 页与 `AccessLockedError`，增加 `locked` 状态和上锁分支 | 删除上锁分支，恢复 P4 的视图切换 |
| `client/src/pages/Lock.tsx` | 新增的密码输入页 | 删除 |
| `client/vite.config.ts` | 增加 `proxy: { '/api': 'http://localhost:3001' }` | 删除代理（P4 为前端直连 3001） |
| `server/src/index.ts` | 引入 `crypto`/`fs`/`path`/`url`，加入 `SITE_PASSWORD`、令牌集合、`/api/unlock`、`requireAccess`，并托管 `client/dist` | 删除密码门、解锁路由与静态托管，路由恢复为无门 |
| 根 `package.json` | 增加 `start`，`build` 同时构建前后端 | 删除 `start`，`build` 恢复为仅构建前端（P1 基线） |
| `server/package.json` | 增加 `build`（tsconfig.build.json）与 `start:tsx`，`start` 改为 `node dist/index.js` | 删除 `build`/`start:tsx`，`start` 恢复为 `tsx src/index.ts` |
| `server/tsconfig.build.json` | 新增的生产构建配置 | 删除 |
| `server/dist/` | 上一轮生成的生产构建产物 | 删除（已被 `.gitignore` 忽略） |
| `client/dist/` | 上一轮用半截代码生成 | 用回退后的源码重新构建（已被 `.gitignore` 忽略） |

没有发现生成逻辑、提示词、校验口径（`server/src/prompt.ts`、`validate.ts`、`llm.ts`）被改动。`client/src/pages` 下的 `Terminal/Simulation/Archive`、`history.ts`、样式等也未被动过。

### 1.1 基线实测

回退后执行：

- `server` 类型检查：0 错误；`client` `tsc --noEmit`：0 错误。
- 后端单元测试：**14/14 通过**。
- `npm run dev`：3001 `/api/health` 返回 `{"ok":true}`，5173 返回 200。
- 真实生成（「如果恐龙没有灭绝？」）：**成功**。世界编号 `UNI-6352`，名称「龙裔纪元」，概述 186 字，时间线 5 条，新闻 3 条，服务端日志 `[generate] ok retries=0`，接口 HTTP 200。
  - 说明：第一次用 Windows 命令行 `curl` 发中文时，终端编码把假设传成了替换字符（接口仍返回 200，但 `hypothesis` 回显不匹配，不能算有效验收）；改用 UTF-8 的 Node `fetch` 脚本重测后，`hypothesis` 与输入逐字一致。应用本身没有编码问题。
- 第一次启动开发服务时，3001 曾被上一会话遗留的监听占用，出现 `EADDRINUSE`；定位并清理该遗留进程树后重启，上述测试在干净状态下完成。

## 2. 一键启动脚本

### 2.1 项目根 `start-parallel.cmd`（已入库）

```bat
@echo off
title PARALLEL
cd /d "%~dp0"
echo [PARALLEL] starting server + client...
echo [PARALLEL] http://localhost:5173 will open in about 8 seconds.
echo [PARALLEL] Close this window to stop the servers.
start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 8; Start-Process 'http://localhost:5173'"
call npm run dev
```

### 2.2 桌面 `启动PARALLEL.cmd`（仓库外，内容相同，仅路径不同）

```bat
@echo off
title PARALLEL
cd /d "D:\Claude\parallel"
echo [PARALLEL] starting server + client...
echo [PARALLEL] http://localhost:5173 will open in about 8 seconds.
echo [PARALLEL] Close this window to stop the servers.
start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 8; Start-Process 'http://localhost:5173'"
call npm run dev
```

实现说明：`title PARALLEL` 设置窗口标题；`npm run dev` 在前台运行（同时起前后端），关闭窗口即结束控制台进程树；延迟由同控制台的 PowerShell 子进程完成，约 8 秒后调用默认浏览器打开 `http://localhost:5173`。没有守护进程、没有后台常驻服务。

### 2.3 实测结果（桌面脚本）

- 用与双击等价的 `cmd /c start "" "...\启动PARALLEL.cmd"` 启动桌面脚本；12 秒后 `3001`、`5173` 均在监听，`/api/health` 返回 `{"ok":true}`，5173 返回 200，页面标题为 `PARALLEL｜平行世界生成器`。
- 在该脚本启动的服务上真实生成一题：「如果恐龙没有灭绝？」→ `UNI-2154`，名称「龙裔世界」，概述 226 字，时间线 5 条，新闻 3 条，HTTP 200，`hypothesis` 回显逐字一致。
- 关闭：本次自动化会话没有可观察的桌面窗口（所有控制台进程的 `MainWindowTitle`/`MainWindowHandle` 均为空，无法模拟点击窗口右上角），因此用 `taskkill /PID <脚本控制台 PID> /T /F` 终止了整个脚本进程树。终止后 **4 秒内 3001、5173 均释放，未残留 PARALLEL 的 node/cmd 进程**。脚本本身的窗口标题与“关闭窗口即停服务”由 `title` + 前台 `npm run dev` 保证；在真实桌面上关闭窗口会触发控制台关闭事件，效果只会比强制终止更干净。
- 浏览器自动打开：脚本中的 8 秒延迟命令已按设计执行；由于本次是无可观察桌面的自动化会话，无法目视确认浏览器弹窗，页面已用 HTTP 200 与标题验证。真实用户双击时由默认浏览器打开同一 URL。
- README 启动说明已补一句：Windows 可双击根目录 `start-parallel.cmd`（或桌面 `启动PARALLEL.cmd`），约 8 秒后自动打开 5173，关闭窗口即停服务。

## 3. Git 本地提交

- 项目根已 `git init`，当前分支 `master`。
- `.gitignore` 原有内容已覆盖 `.env`、`node_modules`、`dist`、`logs`，无需补充：
  ```
  .env
  node_modules
  dist
  logs
  ```
- `git add -A` 后暂存 **96 个文件**；暂存区中没有 `server/.env`、没有 `node_modules`、没有 `dist`/`logs`。
- 使用 `server/.env` 中的真实 `DEEPSEEK_API_KEY`（仅核对存在与长度：**存在，长度 35**，未输出任何字符）对全部 96 个暂存文件做精确匹配：**0 命中**；同时扫描 `sk-` 样式：**0 命中**。
- 首次提交已完成：提交信息 `PARALLEL MVP`（按提交规范附 `Co-Authored-By: Claude Code <noreply@anthropic.com>`）。本报告也已加入该提交，最终为 97 个文件。
- 提交后又对 `HEAD` 的 97 个文件做同样复核：精确匹配 **0 命中**，`sk-` 样式 **0 命中**；提交中不含 `.env`、`node_modules`。
- 本机没有全局 Git 身份，提交前按仓库本地配置了 `user.name=HUAWEI`、`user.email=HUAWEI@localhost`；用户可在推送前按自己的 GitHub 账号修改（`git config user.name ...` / `git config user.email ...`，或 `git commit --amend --reset-author`）。

## 4. GitHub：未完成，需用户补一步

检查结果：

- `gh --version`：Git Bash 中 `command not found`；`gh auth status`：同样 `command not found`。PowerShell `Get-Command gh` 无结果；`C:\Program Files`、`%LOCALAPPDATA%` 等常见位置也未找到 `gh.exe`。**GitHub CLI 未安装。**
- 本轮没有替用户安装或登录。
- 没有配置任何 Git remote，所以**没有仓库 URL 可报告**。

用户补完以下步骤即可上传（任选一种）：

**方式 A：安装 gh（推荐，一条命令建私有仓库并推送）**

```bat
winget install --id GitHub.cli
:: 重新打开一个终端，然后：
gh auth login
cd /d D:\Claude\parallel
gh repo create parallel --private --source=. --push
```

若 `parallel` 名称已被占用，把仓库名换成别的即可。完成后 `gh repo view --json url` 可查看仓库地址。

**方式 B：在 github.com 手动新建空仓库后推送**

```bat
cd /d D:\Claude\parallel
git remote add origin https://github.com/<你的账号>/parallel.git
git push -u origin master
```

注意：本地分支是 `master`；若希望用 `main`，推送前执行 `git branch -M main`，再把上面的 `master` 换成 `main`。

## 5. 收尾状态

- 本地开发服务与一键脚本启动的服务均已关闭：`3001`、`5173` 端口无监听，无 PARALLEL 相关 node/cmd 残留进程。
- `server/.env` 未被提交、未被修改；密钥只核对了存在与长度（35），未输出任何字符。
- 工作区在提交后保持干净（`client/dist`、`server/.env` 等均在忽略范围内）。
