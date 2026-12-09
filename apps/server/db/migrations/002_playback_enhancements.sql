-- Copyright (C) 2026 xiaoyu-hue
-- SPDX-License-Identifier: GPL-3.0-or-later
-- 完整许可见项目根目录 LICENSE。

-- V1 收口：外挂字幕、真实分辨率、片头时长。
-- 全部为增量字段/新表，不修改 001 中已有结构。

-- 外挂字幕：一个集数可挂多条字幕轨，同名字幕文件在扫描时自动关联。
CREATE TABLE IF NOT EXISTS subtitle (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  episode_id INTEGER NOT NULL REFERENCES episode(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'und',
  label TEXT NOT NULL,
  format TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(episode_id, file_path)
);
CREATE INDEX IF NOT EXISTS idx_subtitle_episode ON subtitle(episode_id);

-- 视频真实分辨率（宽×高），由 ffprobe 探测后缓存；为 NULL 表示尚未探测或探测失败。
ALTER TABLE episode ADD COLUMN width INTEGER;
ALTER TABLE episode ADD COLUMN height INTEGER;

-- 片头结束秒数：按作品配置，播放时自动跳到该时间点；0 或 NULL 表示不跳过。
ALTER TABLE media ADD COLUMN intro_end_sec INTEGER NOT NULL DEFAULT 0;
