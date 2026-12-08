# Minimalist Web (Jie-Hub)

基于 **Vue 3 (Vite)** 与 **Bun + Hono + Drizzle ORM** 的全栈导航与互动社区项目，包含**前台门户 (`frontend/`)**、**管理后台 (`admin/`)** 与**边缘后端 (`backend/`)**，原生适配 **Cloudflare 全生态**（Pages + Workers + D1 + KV）。

---

## 架构拓扑

```mermaid
flowchart TD
    User([访客 / 管理员]) --> CF_Edge[Cloudflare 边缘网络]

    subgraph Pages[Cloudflare Pages 静态托管]
        CF_Edge -->|前台页面| Frontend[frontend / jie-hub]
        CF_Edge -->|后台管理| Admin[admin / jie-hub-admin]
    end

    subgraph EdgeAPI[Cloudflare Workers 边缘计算]
        CF_Edge -->|/api/*| Backend[backend / Hono API]
    end

    subgraph Storage[边缘数据与缓存]
        Backend --> D1[(Cloudflare D1 / 本地 SQLite)]
        Backend --> KV[(Cloudflare Workers KV)]
    end
```

- **前台门户 (`frontend/`)**：Vue 3 + Vite 6 + Element Plus + UnoCSS + SCSS，构建产物托管于 Cloudflare Pages（`minimalist-web-frontend`）。
- **管理后台 (`admin/`)**：Vue 3 + TypeScript + Vite 6 + Element Plus + UnoCSS，构建产物托管于 Cloudflare Pages（`minimalist-web-admin`）。
- **边缘后端 (`backend/`)**：Bun + Hono + Drizzle ORM，部署至 Cloudflare Workers（路由 `du1.ccwu.cc/api/*`），绑定 D1 数据库与 KV 命名空间；本地使用 Bun 直接运行时自动降级为 `data/local.db`（SQLite）。

---

## 技术栈

| 模块 | 核心技术 |
| --- | --- |
| **前台 (`frontend/`)** | Vue 3.4（`<script setup>` + JS）、Vite 6、Vue Router 4、Element Plus、UnoCSS、SCSS、unplugin 自动导入 |
| **后台 (`admin/`)** | Vue 3.5（TypeScript）、Vite 6、Vue Router 4、Element Plus、UnoCSS、SCSS |
| **后端 (`backend/`)** | Bun / Cloudflare Workers、Hono 4、Drizzle ORM（D1 / SQLite）、Workers KV、Nodemailer |

---

## 核心功能

### 前台门户 (`frontend/`)
- **导航与书签**（`/`、`/system`、`/tools`、`/bookmarks`）：系统导航、常用工具导航、本地个人书签及导入/导出。
- **留言板**（`/guestbook`）：游客免登录（浏览器 UUID 同步身份），支持多级留言与回复。
- **探索好站**（`/explore`）：展示已审核通过的友情链接，支持在线提交友链申请。
- **体验特性**：深浅色主题切换、网格聚光灯效、实时搜索、回到顶部。

### 管理后台 (`admin/`)
- **鉴权与控制台**（`/login`、`/dashboard`）：图形验证码登录、Token 鉴权拦截、数据概览。
- **留言板管理**（`/guestbook`、`/visitor`）：留言审核（通过/拒绝/隐藏/删除/批量删除）、管理员回复与编辑、审核操作日志查询、访客列表与批量清理。
- **友链管理**（`/friend-link`）：友链新增、编辑、排序、审核状态变更与删除。
- **导航管理**（`/nav`）：导航分类与条目 CRUD、批量删除、批量迁移分类、批量导入。

### 边缘后端 (`backend/`)
- **分层结构**：`routes -> controllers -> services -> db`，统一响应封装。
- **安全与防护**：CORS 白名单校验、请求体大小限制（默认 64KB，导航批量导入 1MB）、关键接口限流、敏感词过滤、后台接口统一鉴权中间件。
- **核心数据表**（定义于 `backend/src/db/schema.ts`）：`users`、`guestbook_comment`、`guestbook_audit_log`、`guestbook_visitor`、`friend_link`、`nav_category`、`nav_item`。

---

## 目录结构

```text
minimalist-web/
├── frontend/                     # 前台门户 (Vue 3 + JS + Vite)
│   ├── public/                   # 静态资源与 _redirects (SPA 路由)
│   ├── src/
│   │   ├── api/                  # 前台接口封装 (nav / guestbook / friendLink / user)
│   │   ├── assets/               # 样式变量与静态资源
│   │   ├── components/           # 通用业务组件 (NavCard / SearchBar / ThemeToggle 等)
│   │   ├── composables/          # 组合式逻辑 (书签 / 主题 / 访客 / 聚光灯)
│   │   ├── layout/               # 页面布局
│   │   ├── router/               # 前台路由
│   │   ├── utils/                # 请求封装与书签导入导出工具
│   │   └── views/                # index / guestbook / explore / error
│   └── vite.config.js            # 默认端口 5173
├── admin/                        # 管理后台 (Vue 3 + TS + Vite)
│   ├── src/
│   │   ├── api/                  # 后台接口封装 (auth / nav / guestbook / visitor / friendLink)
│   │   ├── constants/            # 审核状态等常量
│   │   ├── hooks/                # 分页等通用 hooks
│   │   ├── layout/               # 后台布局 (侧边栏 / 顶栏 / 标签栏)
│   │   ├── router/               # 后台路由
│   │   ├── permission.ts         # 路由权限守卫
│   │   └── views/                # login / dashboard / guestbook / visitor / friendLink / nav
│   └── vite.config.ts            # 默认端口 5174，代理 /api -> 127.0.0.1:3000
├── backend/                      # 后端服务 (Bun + Hono + Drizzle)
│   ├── src/
│   │   ├── controllers/          # 控制器层 (auth / guestbook / visitor / friendLink / nav)
│   │   ├── services/             # 业务逻辑层
│   │   ├── middlewares/          # 鉴权与限流中间件
│   │   ├── db/                   # D1/SQLite 适配、schema.ts、init.sql、migrations
│   │   ├── routes/index.ts       # API 路由总入口
│   │   ├── utils/                # 响应、鉴权、邮件、敏感词过滤等工具
│   │   └── index.ts              # Hono 应用入口 (CORS / BodyLimit / Workers 导出)
│   ├── wrangler.toml             # Cloudflare Workers、D1、KV 绑定配置
│   └── drizzle.config.ts         # Drizzle 迁移配置
├── data/                         # 本地 Bun 运行自动生成的 SQLite 数据库 (local.db)
├── docs/                         # 专项指南与 PRD 文档
└── package.json                  # 根目录多工程快捷命令
```

---

## 本地开发调试

### 1. 启动后端

```bash
cd backend
bun install

# 模式 A：Bun 直接运行（默认端口 3000，自动使用本地 SQLite 并初始化表结构）
bun run dev

# 模式 B：Wrangler 本地模拟 Cloudflare Workers + D1/KV（默认端口 8787）
bun run dev:wrangler

# 模式 C：Wrangler 连接远程 D1/KV 调试
bun run dev:remote
```

### 2. 启动前台门户（默认端口 `5173`）

```bash
cd frontend
pnpm install
pnpm run dev
```

> 前台 `/api` 代理目标通过 `frontend/.env.*` 中的 `VITE_API_PROXY_TARGET` 配置。

### 3. 启动管理后台（默认端口 `5174`）

```bash
cd admin
pnpm install
pnpm run dev
```

> 后台默认将 `/api` 代理至 `http://127.0.0.1:3000`。

### 根目录快捷脚本

可在仓库根目录直接执行：

```bash
npm run dev:backend          # 启动后端 (Bun)
npm run dev:backend:wrangler # 启动后端 (Wrangler)
npm run dev:frontend         # 启动前台
npm run dev:admin            # 启动管理后台
npm run build:frontend       # 构建前台
npm run build:admin          # 构建管理后台
npm run deploy:backend       # 部署后端 Workers
npm run deploy:frontend      # 构建并部署前台 Pages
npm run deploy:all           # 依次部署后端与前台
```

---

## 环境变量与 Cloudflare 绑定

后端运行依赖以下绑定与环境变量（见 `backend/src/db/index.ts` 与 `backend/wrangler.toml`）：

| 变量 / 绑定 | 说明 |
| --- | --- |
| `DB` | Cloudflare D1 数据库绑定（`minimalist-db`） |
| `KV` | Cloudflare Workers KV 命名空间绑定 |
| `JWT_SECRET` | 管理员登录 Token 签名密钥 |
| `ADMIN_PASSWORD` | 管理员登录密码 |
| `ALLOWED_ORIGINS` | 额外允许跨域的 Origin 白名单（逗号分隔，可选） |

---

## 生产部署流程

1. **初始化远程 D1 表结构**（在 `backend/` 目录下）：
   ```bash
   bun run d1:init
   ```
2. **配置 Workers Secrets**（首次部署需在 Cloudflare Workers 中设置 `JWT_SECRET`、`ADMIN_PASSWORD` 等敏感环境变量）：
   ```bash
   npx wrangler secret put JWT_SECRET
   npx wrangler secret put ADMIN_PASSWORD
   ```
3. **部署后端至 Cloudflare Workers**：
   ```bash
   npm run deploy:backend
   ```
4. **部署前台与管理后台至 Cloudflare Pages**：
   - 前台：根目录执行 `npm run deploy:frontend`（或在 Cloudflare Pages 关联 Git 仓库，设置 Root directory 为 `frontend`，Build command 为 `pnpm run build`，输出目录 `dist`）。
   - 后台：构建 `admin/`（`npm run build:admin`）并将 `admin/dist` 发布至对应的 Pages 项目（`minimalist-web-admin`）。

---

## 延伸文档

- [Cloudflare 生产环境部署与域名绑定指南](docs/deployment-guide.md)
- [Cloudflare 全生态实操总结](docs/cloudflare-guide-summary.md)
- [Jie-Hub 使用与说明指南](docs/jie-hub-guide.md)
- [Jie-Hub 留言板 PRD](docs/Jie-Hub-留言板-PRD.md)
