# 看界 · API 接口设计

> 版本：v1.0 ｜ 基线日期：2026-12-05 ｜ 对应架构设计 v1.0
> 前后端通过 HTTP JSON API 解耦。本文档是双方的唯一契约。

---

## 1. 通用约定

- Base URL：`/api/v1`
- 请求/响应格式：JSON（`Content-Type: application/json`）
- 视频流为特例，使用 HTTP Range 请求，不走 JSON
- 认证：V1–V3 单机自托管，无账号体系，不设 token
- 时间字段：Unix 秒级时间戳（整数）
- 分页：统一 `page`（从 1 起）与 `pageSize`，响应带 `total`

### 统一成功响应

```json
{ "code": 0, "message": "ok", "data": { } }
```

### 统一错误响应

```json
{ "code": 40001, "message": "不支持的协议：rtmp", "data": null }
```

错误码分段：4xxxx 为客户端错误，5xxxx 为服务端错误。完整错误码见第 6 节。

## 2. 端点清单

### 2.1 媒体库（V1）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/media` | 影片列表，支持 `type`、`categoryId`、`page`、`pageSize`、`sort` |
| GET | `/media/:id` | 影片详情（含集数列表、真实分辨率、片头秒数） |
| GET | `/media/:id/intro` | 读取片头结束秒数（`introEndSec`，0 表示不跳过） |
| PUT | `/media/:id/intro` | 写入片头结束秒数（0–7200，按作品保存） |
| GET | `/categories` | 分类树 |
| GET | `/home/rows` | 首页货架聚合数据（继续观看 / 最近添加 / 各分类） |
| POST | `/library/scan` | 触发本地目录扫描，返回任务 id |
| GET | `/library/scan/:taskId` | 查询扫描进度与结果 |
| GET | `/library/unmatched` | 待整理文件列表 |
| PUT | `/library/unmatched/:id` | 手动指定片名与归类 |

### 2.2 播放（V1–V2）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/stream/episode/:id` | 本地视频流，支持 Range |
| GET | `/stream/source/:id` | 外部源流（m3u8 透传 / m3u 解析） |
| GET | `/progress` | 续播列表（未完成的观看进度） |
| GET | `/progress/:episodeId` | 单集进度 |
| PUT | `/progress/:episodeId` | 上报进度（`positionSec`、`durationSec`、`completed`） |
| GET | `/subtitles/:episodeId` | 单集外挂字幕轨列表（`id`/`language`/`label`/`format`） |
| GET | `/subtitle/:id/content` | 字幕文本内容（UTF-8，随 `{content,format,language}` 返回） |
| POST | `/episode/:id/probe` | 按需补探测集数分辨率（ffprobe）并写回，失败返回 null |

进度上报做节流：前端按间隔聚合后上报，避免高频写库。字幕只覆盖扫描到的同目录同名外挂文件；内嵌字幕流不在支持范围。片头跳过按作品保存秒数，播放器在未看过时自动跳到该时间点。

### 2.3 片源（V2，已实现 P4-3）

前端设置页已启用源管理入口：表单新增（标题 / 地址 / 协议白名单）、列表、删除、`.m3u` 文件解析导入（`#EXTINF` 名称与地址行）。非法协议后端返回 40001，界面给出明确提示，不白屏。M3U8 源可在独立播放页用 hls.js 加载；M3U 播放列表需填入其中的具体 m3u8 地址才能播放。

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/sources` | 已配置源列表 |
| POST | `/sources` | 新增源（`title`、`url`、`protocol`） |
| DELETE | `/sources/:id` | 删除源 |

`protocol` 必须为 `m3u8` 或 `m3u`，否则返回 40001。

### 2.4 收藏与历史（V2，已实现 P4-2）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/favorites` | 收藏 / 稍后再看列表（按 `state` 过滤） |
| PUT | `/favorites/:mediaId` | 设置状态（`favorite` / `watch_later`），重复返回 40901 |
| DELETE | `/favorites/:mediaId/:state` | 取消某状态 |
| GET | `/history` | 观看历史，支持 `sort=recent|title` |
| DELETE | `/history/:episodeId` | 删除单条历史 |
| DELETE | `/history` | 清空历史 |

历史直接读取 `watch_progress` 表，不设独立历史表；完成标记与进度共用同一行数据。

### 2.5 搜索（V2）

| 方法 | 路径 | 状态 | 说明 |
|---|---|---|---|
| GET | `/search` | 已实现（P4-1） | 当前支持 `q`、`page`、`pageSize`，按片名、简介、分类名参数化模糊匹配 |
| GET | `/search` | 目标设计 | `type`、`year`、`region`、`watched`、`sort` 等筛选排序参数尚未实现 |

复用与资料库相同的卡片数据结构。前端输入经 300ms 防抖，空关键词不请求。

### 2.6 设置（V1）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/settings` | 读取设置（外观、媒体根目录等） |
| PUT | `/settings` | 更新设置 |

外观设置三值：`system` / `light` / `dark`；播放器强制深色为前端规则，不作为可覆盖设置。

### 2.7 统计（V3）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/stats/overview` | 总观看时长、按分类分布 |
| GET | `/stats/monthly` | 月度趋势 |

## 3. 视频流约定

本地视频播放使用标准 HTTP 范围请求：

- 客户端发送 `Range: bytes=start-end`
- 服务端返回 `206 Partial Content`，带 `Accept-Ranges: bytes`、`Content-Range`、`Content-Length`
- 不支持 Range 时返回 `200` 与完整内容

外部源：

- m3u8：服务端校验地址后透传，前端播放器直接消费
- m3u：服务端解析为条目列表返回；条目协议不在白名单时标记不可用，不推送给播放器

## 4. 请求校验

所有入参在 `routes` 层校验：

| 参数 | 规则 |
|---|---|
| `id` 类 | 正整数 |
| `page` / `pageSize` | 正整数，`pageSize` 上限 100 |
| `sort` | 白名单枚举（recent / title / watched） |
| `protocol` | 白名单枚举（m3u8 / m3u） |
| 文件路径 | 不接受来自客户端的绝对路径 |

校验失败返回 40002，message 指明具体字段。

## 5. 错误码表

| 错误码 | 含义 |
|---|---|
| 40001 | 不支持的协议 |
| 40002 | 请求参数非法 |
| 40003 | 路径非法（越界或穿越） |
| 40401 | 资源不存在 |
| 40901 | 资源冲突（重复入库、重复状态） |
| 50001 | 服务内部错误 |
| 50002 | 数据库错误 |

## 6. 前端调用规约

1. 全站请求经 `apps/web/src/api/` 封装，组件内禁止直接 fetch
2. API 客户端统一处理错误码，5xxxx 走全局错误提示，4xxxx 由调用方按需处理
3. 加载态由调用方管理，用于驱动骨架屏
4. 空数据返回空数组而非 null，前端据此渲染空状态
