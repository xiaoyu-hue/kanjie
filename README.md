# 看界

[![Release](https://img.shields.io/github/v/release/xiaoyu-hue/kanjie?style=flat-square&color=2ea043)](https://github.com/xiaoyu-hue/kanjie/releases) ![License](https://img.shields.io/badge/license-GPL--3.0-blue?style=flat-square) ![Node](https://img.shields.io/badge/node-%3E%3D22.12-339933?style=flat-square&logo=node.js&logoColor=white)

![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?style=flat-square&logo=typescript&logoColor=white) ![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white) ![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white) ![Fastify](https://img.shields.io/badge/Fastify-5-000000?style=flat-square&logo=fastify&logoColor=white) ![SQLite](https://img.shields.io/badge/SQLite-3-003B57?style=flat-square&logo=sqlite&logoColor=white) ![ArtPlayer](https://img.shields.io/badge/ArtPlayer-5-0F8BFF?style=flat-square)

看界是一套本地优先的影音管理与播放 Web 应用。它扫描本机视频目录，按片名和集数整理成资料库，提供播放、续播、收藏、观看历史与观影统计。前端是响应式 Web 界面，桌面和手机浏览器均可使用；后端是单进程 Fastify 服务，数据存放在本地 SQLite 文件中。

应用不提供影视内容。它不内置片源，不推荐片源，也不搜索第三方资源。本地文件由使用者扫描入库，外部流地址由使用者在设置页自行添加，应用只播放这两类由使用者提供的内容。

在线演示：<https://kanjie.onrender.com>。演示站运行在免费托管平台上，数据库不持久，每次重启后由仓库中的演示素材自动恢复；15 分钟无访问会进入休眠，首次打开需要等待 30 至 60 秒，观看进度在重启后归零。

当前版本 1.1.0。P0 至 P6 各阶段已完成并通过验收，页面数据全部来自后端接口，源码中的假数据文件已删除。主链路为：放入本地文件 → 触发扫描 → 浏览资料库 → 播放 → 记录进度 → 下次续播。

## 功能

### 媒体库

递归扫描本地目录，支持 13 种视频扩展名。命名解析先走自研规则，未命中时由 guessit-js 兜底；同片名（含同年份）的文件聚合为一部作品，多集挂在同一作品下。扫描作为异步任务执行，界面可轮询进度与结果。未识别的条目可从待整理接口查出，手动修正接口尚未实现。

### 播放

播放器基于 ArtPlayer，视频流由后端通过 HTTP Range（206）提供。播放进度节流上报并写入 SQLite，下次打开时定位到上次的位置，播完自动跳到下一集。外挂字幕通过同目录同名文件（`.srt`、`.vtt`、`.ass`、`.ssa`）自动关联，播放器列出真实字幕轨并加载。片头跳过秒数按作品配置，存后端。

分辨率由 ffprobe 在扫描时探测并缓存，设置面板显示文件的真实分辨率。本地单文件不存在码率档位，面板不提供假的画质切换。

### 外观

主题变量基于 OKLCH，跟随系统或手动指定浅色、深色；强调色有琥珀金和深红两种。液态玻璃分为关闭、标准、极致三档，由用户在设置页选择，系统不自动降级。这些设置保存在浏览器 localStorage，切换即时生效。

### 搜索、收藏与统计

搜索由后端按片名、简介、分类名做模糊匹配，前端输入防抖 300 毫秒，空词不请求。详情页可收藏或加入稍后再看，"我的"页分栏展示并可取消。观看历史读取观看进度表，支持单条删除与清空。观影统计基于观看进度表返回累计时长、集数、作品数（精确值），近 7 天趋势按当天有观看活动的记录近似聚合，作品排行取前 8，图表由 Recharts 绘制。

### 外部源

用户可在设置页自行添加流地址，仅接受 m3u8 与 m3u 两种协议，非白名单协议返回错误码 40001。`.m3u` 文件可解析导入。独立播放页用 hls.js 加载 M3U8 地址；M3U 播放列表需填入其中的具体 m3u8 地址才能播放。应用不校验第三方源的内容、可用性与合法性，也不对其做缓存或代理。

## 范围

包含在版本内的：本地目录扫描与命名解析、资料库整理、播放与续播、外挂字幕、片头跳过、分辨率显示、搜索、收藏与稍后再看、观看历史、观影统计、外观设置、用户自配外部源。

明确不做的：内容聚合、推荐与第三方资源搜索；会员、支付、账号、多用户与家庭共享；弹幕、评论、社交与社区；内置任何第三方片源，或对第三方源的可用性与合法性作出承诺。

`docs/08-风险与边界.md` 记录了同一份范围约定，不在清单内的内容不进入开发排期。

## 各模块状态

下表按代码中的实际状态列出，界面元素与已生效功能分开记。

| 模块 | 状态 | 说明 |
|---|---|---|
| 文件扫描与入库 | 可用 | 递归扫描、混合命名解析、事务写入、异步任务查询 |
| 扫描入口 | 可用 | 设置页按钮触发扫描，轮询任务进度，完成后显示结果并自动刷新资料库 |
| 首页 / 资料库 / 详情 | 可用 | 货架、分类、集数均来自后端 |
| 播放与续播 | 可用 | ArtPlayer 解码、HTTP Range 流、进度节流上报、续播定位、播完自动下一集 |
| 外观设置 | 可用（本地持久化） | 主题、强调色、玻璃三档存 localStorage，切换即时生效 |
| 搜索 | 可用 | 服务端 `/search` 模糊匹配片名、简介、分类名；前端 300ms 防抖，空词不请求 |
| 外挂字幕 | 可用 | 扫描同名 `.srt/.vtt/.ass/.ssa` 并关联到集数，播放器列出真实字幕轨并加载；内嵌字幕不支持切换 |
| 画质显示 | 可用（只读） | ffprobe 探测真实分辨率并缓存，如实显示当前分辨率；不提供码率档位切换 |
| 自动跳过片头 | 可用 | 按作品配置片头结束秒数并存入后端，开启时未看过自动跳到该点，0 表示关闭 |
| 片源管理 | 可用 | 设置页入口已启用，支持新增、删除、表单校验、`.m3u` 解析导入；非法协议明确提示 |
| 外部源播放 | 可用（M3U8） | 独立播放页用 hls.js 加载用户自配的 m3u8 地址；M3U 列表需填其中的具体地址 |
| 收藏与稍后再看 | 可用 | 详情页一键设置，"我的"页分栏展示并可取消；重复状态返回 40901 |
| 观看历史 | 可用 | 按进度表呈现，支持单条删除与清空 |
| 观影统计 | 可用 | 总量精确值，近 7 天趋势近似聚合，作品排行前 8；Recharts 深浅主题自适应 |
| 手动整理未识别文件 | 未实现 | 有"待整理"查询接口，手动指定片名与归类的接口尚未实现 |

验收记录（浏览器实测加命令校验）：

| 阶段 | 结果 | 覆盖要点 |
|---|---|---|
| V1 主链路 | 通过 | 真实 H.264 片播放、续播定位、进度写库 |
| V1 收口 | 9/9 | 字幕轨读取与加载、真实分辨率（640×360）、片头秒数写入回读、假画质档位已移除 |
| 扫描入口 | 5/5 | 按钮触发真实扫描、结果文本显示、扫描后资料库自动出现新片 |
| V2 搜索 | 6/6 | 后端模糊匹配、防抖、空词不请求 |
| V2 收藏与历史 | 15/15 | 写库回读、状态切换、单条删除与清空 |
| V2 片源管理 | 11/11 | 源增删改查、m3u 导入、非法协议 40001、真实 HLS 解码（readyState=4、分片 206） |
| P6 终检 | 22/22 | 375/768/1440 三档零溢出、零控制台错误、主链路、无障碍标签、路径穿越与非法协议被拒 |
| 代码分割回归 | 8/8 | 四 tab、搜索、设置懒加载正常，播放器真实播放无回归 |
| V3 观影统计 | 10/10 | 入口、总览卡片、Recharts 趋势图（7 根柱）、作品排行、真实数据、深浅主题自适应 |

`npm run typecheck` 与 `npm run build` 均通过。代码分割后首屏主包由 1068 kB 降至约 390 kB（gzip 由 329 kB 降至 127 kB）。测试片为 Blender 基金会开放许可的 Sintel 短片（CC BY 3.0，854×480、52 秒）：本地使用时放在 `data/media/`（已忽略），同一素材的副本另存于 `demo/media/` 随仓库分发，供无状态平台自动恢复演示站。

## 环境要求

- Node.js 22.12.0 或更高版本，由 `package.json` 的 `engines` 字段约束
- npm，随 Node 一同安装
- 浏览器需支持 ES 模块与 `backdrop-filter`；玻璃"极致"档还依赖 SVG 滤镜与浏览器合成能力

## 快速开始

```bash
npm install
npm run dev
```

`dev.mjs` 并行启动前后端并为日志加前缀；任一进程异常退出时，另一个也会终止。

- 前端：<http://localhost:5173>
- 后端：<http://localhost:3000>
- 健康检查：<http://localhost:3000/health>

开发模式下 Vite 将 `/api` 代理到 `http://localhost:3000`，前端只请求同源的 `/api/v1`。后端默认绑定 `127.0.0.1`；从局域网其他设备访问前端时，代理请求仍走后端所在机器，无需额外改动。

## 配置

环境变量集中在 `apps/server/src/config.ts` 读取与校验，其他模块不直接访问 `process.env`。

| 变量 | 默认值 | 说明 |
|---|---|---|
| `PORT` | `3000` | 后端监听端口 |
| `HOST` | `127.0.0.1` | 后端监听地址 |
| `MEDIA_ROOT` | `<仓库根>/data/media` | 扫描根目录 |
| `DB_PATH` | `<仓库根>/data/kanjie.db` | SQLite 数据库文件路径 |

把视频放进 `data/media/`，或把 `MEDIA_ROOT` 指向其他目录。支持的扩展名：`mkv`、`mp4`、`avi`、`mov`、`m4v`、`ts`、`wmv`、`flv`、`webm`、`rmvb`、`rm`、`vob`、`m2ts`。符号链接不跟随，以避免循环与越界。

命名解析示例：

| 文件/目录名 | 识别结果 |
|---|---|
| `山与城 (2023).mp4` | 电影，片名"山与城"，年份 2023 |
| `深海回声 S01E01.mkv` | 剧集，第 1 季第 1 集 |
| `深海回声 第02集.mp4` | 剧集，第 1 季第 2 集 |
| `深海回声 S02E03.mkv` | 剧集，第 2 季第 3 集 |

解析不保证覆盖所有命名习惯；识别不出来的条目可从待整理接口查询，手动指定功能尚未实现。

扫描入库在设置页点"扫描媒体目录"即可，界面显示进度与结果，完成后资料库自动刷新。程序化触发可调用接口：

```bash
# 触发扫描，返回 taskId
curl -X POST http://localhost:3000/api/v1/library/scan

# 用上一步返回的 taskId 查询进度与结果
curl http://localhost:3000/api/v1/library/scan/<taskId>
```

扫描任务保存在进程内存中，服务重启后任务记录清零；已入库的数据不受影响。

## 技术栈

版本以 `package.json` 和 `package-lock.json` 为准，安装后由 lockfile 锁定，不做自动升级。

| 层 | 技术 | 版本 |
|---|---|---|
| 语言 | TypeScript | 7.0.2 |
| 前端框架 | React / React DOM | 19.3.1 |
| 前端构建 | Vite / `@vitejs/plugin-react` | 8.4.1 / 6.3.1 |
| 样式 | Tailwind CSS / `@tailwindcss/vite` | 4.3.5 |
| UI 基础 | Base UI（`@base-ui/react`） | 1.9.0 |
| 动效 | Motion | 15.0.1 |
| 图标 | lucide-react | 1.88.0 |
| 播放内核 | ArtPlayer | 5.4.0 |
| HLS 解码 | hls.js | 1.6.15 |
| 服务端状态 | TanStack Query | 5.108.6 |
| 后端框架 | Fastify | 5.12.8 |
| 数据库 | better-sqlite3 | 13.2.0 |
| 命名解析 | guessit-js | 5.5.1 |
| 图表 | Recharts | 2.15.4 |
| 后端运行 | tsx | 4.23.15 |

`@dnd-kit` 的两个包仍在依赖清单中，是早期可拖动胶囊方案的遗留；该方案已停用，组件文件保留在源码中但未被引用。未引入 Zustand，界面状态由 React 内置 hooks 管理。选型理由见 `docs/02-系统架构设计.md` 与 `docs/09-开源调研与选型依据.md`。

## 目录结构

```text
.
├── apps/
│   ├── web/                  # React + Vite 前端
│   │   └── src/
│   │       ├── api/          # fetch 封装、类型映射、TanStack Query hooks
│   │       ├── app/          # 应用入口、主题 Provider
│   │       ├── components/   # 顶栏、底部导航
│   │       ├── features/     # 玻璃组件、媒体卡片与筛选
│   │       ├── pages/        # 首页、资料库、搜索、详情、追剧、我的、设置、片源、播放器、统计
│   │       └── styles/       # 全局样式与主题变量
│   └── server/               # Fastify 后端
│       ├── db/migrations/    # 版本化 SQL 迁移
│       └── src/
│           ├── library/      # 扫描、命名解析、分辨率探测、路径安全检查
│           ├── middleware/   # 统一响应、错误、参数校验
│           └── routes/       # 媒体、播放、设置、收藏历史、统计路由
├── packages/shared/          # 前后端共享类型
├── docs/                     # 产品与工程文档
├── demo/                     # 演示种子：随仓库分发的 Sintel 素材与 seed.sql
├── data/                     # 本地数据库与测试媒体（已忽略）
├── render.yaml               # Render 免费档部署配置（Blueprint）
└── dev.mjs                   # 并行启动前后端
```

## HTTP 接口

Base URL 为 `/api/v1`。除视频流外，响应统一为 `{ "code": 0, "message": "ok", "data": ... }`；业务失败时 `code` 非 0，`data` 为 `null`。错误码分段：4xxxx 为客户端错误（40001 协议不支持、40002 参数非法、40003 路径非法、40401 资源不存在），5xxxx 为服务端错误。时间字段为 Unix 秒级整数，不涉及时区转换。V1 至 V3 为单机自托管，不设账号与 token。

已实现的接口：

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/health` | 健康检查 |
| GET | `/media` | 影片列表，支持 `type`、`categoryId`、`page`、`pageSize`、`sort` |
| GET | `/search` | 关键词模糊搜索（`q`、`page`、`pageSize`），匹配片名、简介与分类名 |
| GET | `/media/:id` | 影片详情，含集数、分类、真实分辨率与片头秒数 |
| GET | `/media/:id/intro` | 读取片头结束秒数，0 表示不跳过 |
| PUT | `/media/:id/intro` | 写入片头结束秒数（`introEndSec`，0–7200） |
| GET | `/categories` | 分类树 |
| GET | `/home/rows` | 首页聚合：继续观看、最近添加、分类货架 |
| POST | `/library/scan` | 触发扫描，返回任务 id |
| GET | `/library/scan/:taskId` | 查询扫描状态与结果 |
| GET | `/library/unmatched` | 待整理条目 |
| GET | `/progress` | 续播列表 |
| GET | `/progress/:episodeId` | 单集进度 |
| PUT | `/progress/:episodeId` | 上报进度，字段 `positionSec`、`durationSec`、`completed` |
| GET | `/favorites` | 收藏列表，可按 `state`（favorite / watch_later）过滤 |
| PUT | `/favorites/:mediaId` | 设置收藏状态，重复返回 40901 |
| DELETE | `/favorites/:mediaId/:state` | 取消某收藏状态 |
| GET | `/history` | 观看历史，支持 `sort` |
| DELETE | `/history/:episodeId` | 删除单条历史 |
| DELETE | `/history` | 清空历史 |
| GET | `/stats` | 观影统计：总量精确值、近 7 天趋势（近似）、作品排行前 8 |
| GET | `/subtitles/:episodeId` | 单集外挂字幕轨列表 |
| GET | `/subtitle/:id/content` | 字幕文本内容（UTF-8） |
| POST | `/episode/:id/probe` | 按需补探测集数分辨率并写回 |
| GET | `/stream/episode/:id` | 本地视频流，支持 HTTP Range（206） |
| GET | `/stream/source/:id` | 外部源地址解析，协议白名单 m3u8 / m3u |
| GET | `/settings` | 读取外观设置与媒体根目录 |
| PUT | `/settings` | 更新外观设置（白名单字段） |
| GET | `/sources` | 已配置源列表 |
| POST | `/sources` | 新增源，协议非白名单返回 40001 |
| DELETE | `/sources/:id` | 删除源 |

设计文件中列出但代码尚未实现的接口：`PUT /library/unmatched/:id`。`docs/05-API接口设计.md` 描述的是目标设计，与上面的已实现清单分开维护。

## 数据存储

`001_initial.sql` 建立 8 张表：`schema_migration`（迁移版本）、`media`（作品）、`episode`（集数）、`category` 与 `media_category`（分类树与关联）、`watch_progress`（观看进度）、`favorite`（收藏状态）、`source`（外部源）。`002_playback_enhancements.sql` 增加 `subtitle` 表（外挂字幕轨），为 `episode` 增加 `width`/`height`（真实分辨率），为 `media` 增加 `intro_end_sec`（片头结束秒数）。数据库启用 WAL、外键约束与 `busy_timeout`，写操作走参数化查询，扫描入库包在单个事务内。迁移按版本执行，不在运行时临时执行 `ALTER`。

分辨率探测依赖 ffprobe（随 ffmpeg 提供），在扫描时对新集数执行。探测失败写入 NULL，不阻断入库，之后可通过 `/episode/:id/probe` 补探测。缺少 ffprobe 时不影响播放，画质面板显示"未知"。

媒体根目录中的文件路径以相对路径入库，读取时经过路径安全检查；客户端无法直接传绝对路径，越界与路径穿越构造会被拒绝。个人数据目录 `data/`（数据库、测试媒体、截图）在 `.gitignore` 中，不会提交到仓库。唯一例外是 `demo/` 中的演示素材与种子 SQL，它们随仓库分发，供无状态平台重启后恢复演示站。

## 验证

```bash
npm run typecheck   # 三个 workspace 的类型检查
npm run build       # 前端构建 + 后端类型检查
npm run dev         # 并行启动前后端
```

## 已知限制

1. 单人使用。没有账号体系、多用户、家庭共享和数据同步。
2. 观看历史直接读取观看进度表，没有独立的历史记录表；完成标记与进度共用同一行数据。
3. 搜索是服务端对片名、简介、分类名的 SQL 模糊匹配，不是全文检索，没有分词与相关性排序。筛选、排序、URL 回溯尚未实现。
4. 字幕只支持与视频同目录、同名的外挂文件（`.srt`、`.vtt`、`.ass`、`.ssa`）。内嵌字幕流浏览器无法单独切换。画质仅读取文件真实分辨率，不提供码率切换。片头秒数按作品保存，同作品各集共用配置，没有逐集设置。
5. 外部源只支持 M3U8 直接播放。M3U 播放列表可解析导入，但需填入其中的具体 m3u8 地址才能播放。应用不校验源内容的可用性与合法性，也不对第三方源做缓存或代理。
6. 视频流接口对本地文件统一返回 `Content-Type: video/mp4`。非 MP4 容器能否播放取决于浏览器的解码支持。
7. 命名解析不能保证覆盖所有命名习惯。待整理列表能查出未识别条目，但还不能手动修正。
8. 玻璃"极致"档依赖浏览器的滤镜与合成能力，低性能设备建议改用"标准"或"关闭"。系统不自动降级，由用户在设置页选择。
9. 扫描进度存于内存，重启后任务查询返回"任务不存在"，不影响已入库数据。
10. 已做代码分割：首屏主包约 390 kB（gzip 约 127 kB），播放器（artplayer/hls.js）与观影统计（Recharts）均为按需加载的独立 chunk。Vite 仍会对体积最大的 `SourcePlayerPage` chunk（约 509 kB，gzip 157 kB）给出提示；该 chunk 只在用户主动打开外部源播放器时加载，不影响首屏。

## 许可

版权所有 © 2026 xiaoyu-hue。源代码以 GNU General Public License v3.0 或任何更新版本授权（SPDX：`GPL-3.0-or-later`）。`LICENSE` 为 GPL-3.0 官方全文，仅在文末官方预留的"如何应用到你的程序"示例处填入本项目版权信息；全部源码文件头部均标注版权与 SPDX 标识。

| 对象 | 许可 | 文件 |
|---|---|---|
| 源代码 | GPL-3.0-or-later | `LICENSE` |
| 文档（`docs/`、`README.md`、仓库说明文件） | CC BY-SA 4.0 | `LICENSE-DOCS.md` |
| 第三方依赖组件 | 保留各自原有许可证与版权 | `THIRD_PARTY_NOTICES.md` |

GPL-3.0-or-later 属于强 copyleft 许可：分发基于本项目的衍生作品时，须以相同许可开源全部源码，并保留版权与许可声明。文档采用 CC BY-SA 4.0，允许复制、修改与商用，但需署名、标明修改，并以相同许可分享演绎版本。第三方组件不做版权声索，各自许可证随 npm 包分发。

## 第三方组件与致谢

下表按直接使用、思路参考、测试素材三类列出。直接使用指以 npm 依赖形式引入并保留各自许可证；思路参考指借鉴设计或流程，未引入对应项目的代码。

直接使用的组件：

| 项目 | 用途 | 许可证 |
|---|---|---|
| [React](https://react.dev/) / [React DOM](https://react.dev/) | 前端 UI 框架 | MIT |
| [TypeScript](https://www.typescriptlang.org/) | 前后端类型系统 | Apache-2.0 |
| [Vite](https://vite.dev/) / [Rolldown](https://rolldown.rs/) | 前端构建与打包 | MIT |
| [Tailwind CSS](https://tailwindcss.com/) | 样式基础 | MIT |
| [Base UI](https://base-ui.com/) | 无障碍组件底层（经 shadcn/ui 方式使用） | MIT |
| [Motion](https://motion.dev/) | 动效与弹簧交互 | MIT |
| [lucide-react](https://lucide.dev/) | 图标 | ISC |
| [ArtPlayer](https://artplayer.org/) | 视频播放内核 | MIT |
| [hls.js](https://github.com/video-dev/hls.js) | M3U8 流解码 | Apache-2.0 |
| [Recharts](https://recharts.org/) | 观影统计图表 | MIT |
| [TanStack Query](https://tanstack.com/query) | 服务端数据缓存 | MIT |
| [Fastify](https://fastify.dev/) | 后端 HTTP 框架 | MIT |
| [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) | SQLite 驱动 | MIT |
| [guessit-js](https://github.com/TheFallingFox/guessit-js) | 复杂命名解析兜底 | LGPL-3.0 |
| [tsx](https://tsx.is/) | TypeScript 运行 | MIT |

思路参考的项目：

| 项目 | 参考点 |
|---|---|
| [Jellyfin](https://jellyfin.org/) | 媒体库刮削与剧集识别的流程 |
| [Streama](https://github.com/streamaserver/streama) | 界面组织方式 |
| [Stremio](https://www.stremio.com/) | 把外部源抽象为"接口"的设计思路，不采用其内容聚合模式 |
| [弄文影视（nowen-video）](https://github.com/nowen-video/nowen-video) | 中文命名场景与刮削思路 |
| [Glisse](https://github.com/0kzh/glisse) 等开源液态玻璃实现 | 折射、色散与玻璃交互的实现思路；本项目玻璃组件为自研封装 |

本项目不内置、不推荐、不聚合片源。表中聚合型项目仅用于架构与界面参考，其代码与片源均未进入本仓库。

测试素材：开发验证与云端演示站使用 Blender 基金会开放电影项目的 [Sintel](https://durian.blender.org/)（© Blender Foundation / durian.blender.org，以 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) 授权）。素材未作修改，保留原署名。

完整的 253 个依赖包及其许可证见 `THIRD_PARTY_NOTICES.md`，选型依据见 `docs/09-开源调研与选型依据.md`。

## 文档索引

| 文档 | 内容 |
|---|---|
| `docs/01-产品需求文档-PRD.md` | 需求清单、范围约定、验收标准 |
| `docs/02-系统架构设计.md` | 技术选型、分层、模块边界、依赖版本 |
| `docs/03-实施计划.md` | 阶段划分与各阶段执行记录 |
| `docs/04-数据库设计.md` | 表结构、索引、迁移策略 |
| `docs/05-API接口设计.md` | 接口契约与错误码（目标设计） |
| `docs/06-视觉设计规范.md` | 主题变量、玻璃使用范围、交互红线 |
| `docs/07-质量保障.md` | 测试与检查清单 |
| `docs/08-风险与边界.md` | 合规、技术、范围风险与缓解措施 |
| `docs/09-开源调研与选型依据.md` | 参考项目与选型理由 |

## 仓库

<https://github.com/xiaoyu-hue/kanjie>
