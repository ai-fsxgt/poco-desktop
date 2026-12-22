# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概况

Poco Desktop 是面向办公人员的 Windows / macOS 桌面 Agent（类似 Claude Cowork）。当前只完成了基础工程：一个启动页（品牌、版本信息）和双平台安装包。账号、Agent 执行和数据存储都还没有接入。

功能开发以 `docs/Poco-Desktop-产品需求与技术设计.md` 为准（第 05 节是架构，第 08 节是数据，第 09 节是双平台兼容，第 10 节是安全，第 11 节是验收清单）。开发和发版流程见 `docs/开发与发布指南.md`。新文档统一放在 `docs/`。

## 产品边界（已确认）

- 这是独立仓库，不是 Poco 平台的一部分。只有在用户登录 Poco 账号后，才通过 Poco 用户级 HTTPS 接口和 SSE 获取账号、云端任务、附件、进度和备份数据。不连接 Poco 的数据库或内部执行器，也不复制 Poco 前后端代码。对接接口时可以只读参考 `/Users/wyf/PythonProject/poco-ai-agent`。
- 启动时有两个同级入口，形成三条使用路径：
  - Poco 账号 + 本机执行
  - Poco 账号 + 云端执行（由 Poco 管理，桌面端不在本机重复执行）
  - 独立模式（自定义密钥，只能本机执行）
- 会话一旦创建，执行位置就固定，不能跨环境迁移。
- 独立模式不向 Poco 或任何未指定的服务发请求，只连接用户填写的模型服务。这个模型服务必须兼容 Anthropic Messages 协议（包括流式和工具调用）。独立模式下不初始化 Poco 客户端、更新检查、遥测或错误上报。

## 已定技术选型（尚未安装，接入对应功能时再添加依赖）

| 用途 | 选型 | 约束 |
|---|---|---|
| 本机 Agent 执行 | TypeScript 版 `@anthropic-ai/claude-agent-sdk`，运行在独立工作进程中 | 执行程序随安装包交付，用户电脑上无需预装 Node、Python、Git 或 Claude Code |
| 标题、摘要等轻量调用 | `ai` + `@ai-sdk/anthropic`，从主进程直接请求模型 | 不为这类调用启动 Agent 会话。云端会话的标题和摘要使用 Poco 已有接口 |
| 对话界面 | assistant-ui 的 `ExternalStoreRuntime` | 会话状态由桌面端维护，组件不自行发起模型请求，也不自建历史记录 |
| 本地存储 | 应用级 `app.db` 和每个身份的 `data.db`（SQLite），凭证用 Electron `safeStorage` | 只有主进程读写数据库 |

明确不引入：Next.js、FastAPI 或本地 Web 服务、Python Agent 服务、Vercel AI SDK 的 `useChat` 或模型网关。Python 只作为办公文件处理工具的运行时。

Craft Agents 只做选择性参考（会话导航、工具步骤、审批卡片、办公脚本），不整体移植。引用其源码时，需要登记来源版本，并保留 Apache 2.0 许可和 NOTICE 声明。

## 数据与安全硬性约束

- 本机会话使用每个身份独立的 `CLAUDE_CONFIG_DIR` 和稳定的 `cwd`，不得读写用户自己的 `~/.claude`。
- 历史记录通过 SDK 的 `getSessionMessages` 读取，续聊通过 `resume` 恢复。SQLite 只保存索引和元数据，不保存对话正文，也不要自己写 JSONL 解析器。
- 密钥、令牌和签名链接不得写入日志、命令行、明文配置或云端备份。备份只包含允许的偏好字段，且只对 Poco 账号开放。

## 常用命令

使用 Node.js 24（与 CI 一致），并通过 Corepack 调用固定版本的 pnpm：

| 命令 | 作用 |
|---|---|
| `corepack pnpm install --frozen-lockfile` | 安装依赖 |
| `corepack pnpm dev` | 开发模式，支持热更新；首次运行会下载 Electron |
| `corepack pnpm typecheck` | 分别检查 `tsconfig.node.json`（主进程、预加载）和 `tsconfig.web.json`（界面）的类型 |
| `corepack pnpm build` | 先做类型检查，再把三个入口编译到 `out/` |
| `corepack pnpm build:mac` / `build:win` | 打包 macOS arm64 DMG / Windows x64 NSIS 安装包，输出到 `dist/` |

项目没有 lint 和测试脚本，`typecheck` 是唯一的静态检查（已开启 `strict`、`noUnusedLocals` 和 `noUnusedParameters`）。`.npmrc` 设置了 `save-exact=true`（依赖版本写死）和 `node-linker=hoisted`。目前所有依赖都放在 `devDependencies`，由构建工具打包进产物。

## 当前代码架构

由 electron-vite 分别构建三个入口（`electron.vite.config.ts`）：

- `src/main/index.ts`（主进程）：负责窗口生命周期，禁止弹出新窗口和页面跳转。开发模式加载 `ELECTRON_RENDERER_URL`，打包后加载本地 HTML。
- `src/preload/index.ts`（预加载脚本）：通过 `contextBridge` 在 `window.poco` 上暴露只读的 `version`、`platform`、`arch`。类型声明在 `src/preload/index.d.ts`，修改接口时必须同时更新。
- `src/renderer/`（界面）：React 19 + Tailwind CSS v4 + shadcn/ui（new-york 风格，见 `components.json`）。`@/` 指向 `src/renderer/src`。主题写在 `styles.css` 的 `@theme` 中，没有 `tailwind.config`。

窗口开启了 `contextIsolation`、`sandbox`，并关闭了 `nodeIntegration`。新增能力时，由主进程提供具体的业务操作，再经预加载脚本暴露，不要暴露通用的 `ipcRenderer` 或 `invoke`。生产构建会注入 CSP `connect-src 'none'`，所以网络请求只能放在主进程或工作进程中。

`build/icon.png` 同时用作启动页 logo、开发模式图标和打包图标，由 electron-builder 生成 ICO 和 ICNS。蓝环几乎贴着图片边缘，不要裁剪。

## 发布

`.github/workflows/release.yml`：手动触发时只构建并上传产物。推送标签时，先校验标签格式（只允许 `v1.2.3`、`v1.2.3-rc.N`、`v1.2.3-dev.N`）以及标签与 `package.json` 中的 `version` 一致，两端都构建成功后：`-dev` 不发布；`-rc` 直接公开为预发布；不带后缀的公开为正式版。更新内容由两个版本之间的提交说明生成（正式版对比上一个正式版，rc 对比上一个 rc 或正式版），所以提交说明要写成能直接给用户看的内容。目前 Windows 包没有签名，macOS 包只是临时签名、未公证。
