# 看界

本地优先的影音管理应用。玻璃通透、跟随系统、深色电影质感。

当前进度：P1（视觉基线）+ P1.5（移动端骨架与交互）+ P2（后端数据闭环）+ P3（V1 前端真实数据闭环）全部完成并通过验收。这是第一个对用户有价值的完整版本。下一步 V2（搜索/收藏/片源）+ 横屏 / PWA。完整规格见 `docs/` 目录。

## 当前已实现（真实数据，假数据已清除）

- **导航**：底部 4 tab（发现 / 资料库 / 追剧 / 我的），按住冒出液态玻璃透镜（克制色散高光），切换时指示器弹簧过冲归位；顶栏含搜索 / 设置，子页自动变返回键。
- **页面**：发现（分类行 + 横滑货架）、资料库（快捷 chips + 底部筛选抽屉）、搜索（实时筛选 + 热门词）、追剧（追更状态 + 继续播放）、我的（观看历史 + 收藏）。
- **播放器**：ArtPlayer 真实解码（隐藏默认 UI，保留定制界面）；横滑改进度、左半屏滑亮度 / 右半屏滑音量、点击显隐控件；真实选集、倍速、字幕、画质 / 跳过片头面板；进度节流上报、续播自动定位、播完自动下一集；进度条可点击 / 键盘操作。
- **设置**：跟随系统 / 浅色 / 深色主题，强调色琥珀金 / 深红，玻璃三档（关闭 / 标准 / 极致，默认标准，用户自选不自动降级），均实时生效并刷新保持；片源管理入口占位。
- **底栏**：按住 tab 冒出液态玻璃透镜、松手弹簧回弹，切换指示器过冲吸附（酷安同款质感，尊重减少动画偏好）。

## P2 后端 + P3 前端（数据闭环已打通）

- **数据库**：SQLite + WAL，版本化迁移（`apps/server/db/migrations/`），启动自动建表与预置分类树。
- **扫描**：递归扫描媒体根目录，混合命名解析（自研规则 + guessit-js 兜底），事务入库、异步任务进度；路径相对存储 + 穿越防护。
- **API**（Base `/api/v1`）：媒体列表/详情、分类树、首页货架、扫描任务、进度上报/续播、视频 Range 流、片源管理、设置；统一 `{code,message,data}` 契约与错误码。
- **前端接通**：TanStack Query 管服务端数据（首页货架/详情/进度/分类），Zustand 留给纯 UI 状态；`src/api/` 统一封装客户端、类型映射与 hooks；Vite dev 把 `/api` 代理到后端。收藏功能待 V2 后端接口。
- **测试素材**：`data/media/` 下为 ffmpeg 生成的 H.264 测试短片（faststart / moov 在前，保证 Range 流式播放），仅用于本地验收，已 gitignore，不入库。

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

P0 已装依赖（按阶段闸门，只含骨架所需）：React 19.3.1、Vite 8.4.1、Tailwind 4.3.5、TypeScript 7.0.2、Base UI 1.9.0、Fastify 5.12.8、better-sqlite3 13.2.0。P1 追加 Motion（玻璃透镜 / 指示器弹簧）。P2 追加 guessit-js 5.5.1（复杂命名兜底解析）。P3 追加 ArtPlayer 5.4.0（真实播放内核）、@tanstack/react-query 5（服务端状态）。dnd-kit 旧拖拽胶囊已弃用（改用 Motion 直接实现）。Zustand 待引入（当前 UI 状态用 React 内置 hooks 已够）。
