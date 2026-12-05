# 看界

本地优先的影音管理应用。玻璃通透、跟随系统、深色电影质感。

当前进度：P0 已完成（环境与前后端骨架就绪，验收通过）。下一步 P1 视觉基线。完整规格见 `docs/` 目录。

## 目录结构

- `apps/web` — React 前端（Vite 构建）
- `apps/server` — Fastify 后端（文件扫描、SQLite、流媒体）
- `packages/shared` — 前后端共享 TypeScript 类型
- `docs` — 产品、架构、实施、数据库等正式文档

## 启动

```bash
npm install
npm run dev
```

`npm run dev` 同时启动前后端：前端默认在 http://localhost:5173，后端在 http://localhost:3000。
后端健康检查：http://localhost:3000/health

## 验收命令

```bash
npm run typecheck   # 三个 workspace 类型检查
npm run build       # 前端产物 + 后端类型检查
npm run dev         # 同时启动前后端
```

## 版本约定

所有依赖版本以 `docs/02-系统架构设计.md` 第 2 节为准，安装后由 `package-lock.json` 锁定，禁止自动升级。
运行环境：Node v26.14.0 LTS + npm 12.2.3。

P0 已装依赖（按阶段闸门，只含骨架所需）：React 19.3.1、Vite 8.4.1、Tailwind 4.3.5、TypeScript 7.0.2、Base UI 1.9.0、Fastify 5.12.8、better-sqlite3 13.2.0。Motion / dnd-kit / ArtPlayer / Zustand / TanStack Query 待对应阶段再引入。
