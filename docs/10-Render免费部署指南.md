# 看界 · Render 免费档部署指南

> 适用版本：v1.1.0+ ｜ 更新：2026-12-12
> 面向：零命令行基础的决策者。全程在网页点选完成，不需要你在电脑上装任何东西。

## 先读懂三个前提（很重要）

1. **看界不是纯网页，它有一个后端服务和一个 SQLite 数据库**。所以不能 deploy 到只放静态网页的平台（Vercel、Netlify 等），那些平台会让数据库"上线即丢"。Render 这类能跑常驻服务的平台才合适。
2. **Render 免费档的文件系统不持久**：服务休眠或重新部署后，`data/` 里的数据库和视频会被清空。看界内置了"演示种子"机制（见下文），每次启动会自动把演示数据恢复到初始状态——所以**演示站永远可用**，但访客产生的观看进度会在重启后归零。这是免费档的固有限制，不是缺陷。
3. **免费档会休眠**：连续 15 分钟没人访问，服务会暂停；下一个人打开时会有 30~60 秒冷启动等待。刷新一下即可。

## 部署步骤（全程网页操作）

### 第 1 步：注册 Render

打开 <https://render.com>，点右上角 **Sign Up**，选 **Sign up with GitHub**，用你的 GitHub 账号（`xiaoyu-hue`）授权登录。

> 为什么用 GitHub 登录：Render 需要读取你的仓库来构建应用，用 GitHub 登录可以一键关联，最省事。

### 第 2 步：确认代码已在 GitHub

看界的代码仓库是 <https://github.com/xiaoyu-hue/kanjie>。确认主干（`main` 分支）包含这些文件：

- `render.yaml`（部署配置）
- `demo/media/公开测试片/Sintel 辛特尔 (2010).mp4`（演示视频）
- `demo/seed.sql`（演示数据种子）

> 这些文件已随 v1.1.0 之后的提交推送。如果你不确定，让我帮你核对。

### 第 3 步：用 Blueprint 一键部署

1. 登录 Render 后，打开 <https://dashboard.render.com/>
2. 点 **New**（新建）→ 选 **Blueprint**
3. 在仓库列表里选 `xiaoyu-hue/kanjie`，点 **Connect**（连接）
4. Render 会自动读到仓库根目录的 `render.yaml`，显示将创建的服务（名为 `kanjie`）
5. 确认配置如下（一般已自动填好，不用改）：

| 项目 | 值 |
|---|---|
| Name（服务名） | kanjie |
| Runtime（运行时） | Node |
| Plan（套餐） | Free |
| Region（区域） | Singapore（新加坡，离国内较近） |
| Build Command | `npm install && npm run build` |
| Start Command | `./node_modules/.bin/tsx apps/server/src/server.ts` |
| Health Check Path | `/health` |
| 环境变量 HOST | `0.0.0.0` |

6. 点 **Apply**（应用），Render 开始构建和部署，通常需要 2~5 分钟。

### 第 4 步：验证部署成功

部署完成后，Render 会给出一个网址，形如 `https://kanjie-xxxx.onrender.com`。打开它：

- 能看到"看界"首页 → 成功
- 首页有"为你推荐"和一部 **Sintel 辛特尔** → 演示种子恢复成功
- 点开 Sintel 能播放 → 视频文件与流接口都正常

如果打开是空白或报错，等 30 秒刷新（免费档首次启动可能较慢）。仍不行就把页面报错内容发给我。

## 演示种子机制（自动恢复的原理）

`demo/` 目录随仓库分发，包含一部开放许可短片和一条种子 SQL。后端启动时（`apps/server/src/demo-seed.ts`）会检查：

- 如果 `data/media/` 是空的 → 从 `demo/media/` 复制演示视频
- 如果数据库 `media` 表是空的 → 执行 `demo/seed.sql` 写入演示条目

两步都是幂等的：**你本地已有数据时不会触发**，个人使用行为完全不受影响。

## 免费档的三个限制（再强调一次）

| 限制 | 表现 | 应对 |
|---|---|---|
| 文件系统不持久 | 重启后观看进度、自建片源配置归零 | 演示站每次恢复成初始状态；重要数据别指望存这里 |
| 休眠冷启动 | 15 分钟无访问后，下次打开等 30~60 秒 | 打开前先刷新；或升级付费套餐取消休眠 |
| 免费额度有限 | 流量/构建时长有上限 | 个人演示通常够用；超量会暂停，需升级 |

## 什么时候该换付费平台

如果哪天你想长期保留观看数据、不想要冷启动、或要给别人稳定使用，建议迁移到带持久磁盘的平台（Fly.io / Railway），费用大约每月几美元。那时告诉我，我帮你准备迁移配置。

## 相关链接

- Render 官网：<https://render.com>
- Render 控制台：<https://dashboard.render.com/>
- Render 文档（部署 Node 服务）：<https://render.com/docs/deploy-node-express-app>
- 看界仓库：<https://github.com/xiaoyu-hue/kanjie>
