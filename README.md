# 看界

本地优先的影音管理应用。玻璃通透、跟随系统、深色电影质感。

当前进度：P1（视觉基线）+ P1.5（移动端骨架与交互）进行中。P1.5 已完成导航骨架、页面内容、播放器交互、底栏酷安质感；剩余设置页玻璃三档与整体验收。下一步 P2 后端数据闭环。完整规格见 `docs/` 目录。

## 当前已实现（静态预览，数据为假数据）

- **导航**：底部 4 tab（发现 / 资料库 / 追剧 / 我的），按住冒出液态玻璃透镜（克制色散高光），切换时指示器弹簧过冲归位；顶栏含搜索 / 设置，子页自动变返回键。
- **页面**：发现（分类行 + 横滑货架）、资料库（快捷 chips + 底部筛选抽屉）、搜索（实时筛选 + 热门词）、追剧（追更状态 + 继续播放）、我的（观看历史 + 收藏）。
- **播放器**：强制深色电影质感；横滑改进度、左半屏滑亮度 / 右半屏滑音量、点击显隐控件；选集（24 集）、倍速、字幕、画质 / 跳过片头设置面板；进度条可点击 / 键盘操作。
- **主题**：跟随系统 / 浅色 / 深色，强调色琥珀金（可切深红对比），首次加载防闪烁。玻璃档位（关闭 / 标准 / 极致）将在设置页提供，默认标准。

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

## 推送到 GitHub（本环境注意事项）

本沙箱出口有 zeroproxy 透明层，对 HTTP/2 的 git 写请求（`git-receive-pack`）会返回 502。推送需强制 HTTP/1.1，并用一次性带 token 的 URL（token 不落盘）：

```bash
git -c http.version=HTTP/1.1 push "https://<TOKEN>@github.com/xiaoyu-hue/kanjie.git" HEAD:main
```

同时需保证 `/etc/hosts` 与 `~/.user_hosts` 指向 GitHub 真实 IP（`140.82.113.4`，DNS 默认解析到腾讯云 IP 会 502）。推送后建议撤销所用 token。

## 版本约定

所有依赖版本以 `docs/02-系统架构设计.md` 第 2 节为准，安装后由 `package-lock.json` 锁定，禁止自动升级。
运行环境：Node v26.14.0 LTS + npm 12.2.3。

P0 已装依赖（按阶段闸门，只含骨架所需）：React 19.3.1、Vite 8.4.1、Tailwind 4.3.5、TypeScript 7.0.2、Base UI 1.9.0、Fastify 5.12.8、better-sqlite3 13.2.0。P1 追加 Motion（玻璃透镜 / 指示器弹簧、拖拽）。dnd-kit 旧拖拽胶囊已弃用（改用 Motion 直接实现）；ArtPlayer / Zustand / TanStack Query 待 P2 对应阶段再引入。
