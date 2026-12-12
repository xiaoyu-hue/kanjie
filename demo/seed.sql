-- Copyright (C) 2026 xiaoyu-hue
-- SPDX-License-Identifier: GPL-3.0-or-later
-- 完整许可见项目根目录 LICENSE。
--
-- 演示数据种子：仅当数据库 media 表为空时执行（由 demo-seed.ts 判断）。
-- 分类由迁移 001_initial.sql 预设，这里不再重复插入。
-- 内容为开放许可的 Sintel 短片（CC BY 3.0，© Blender Foundation），
-- 仅用于无状态平台（如 Render 免费档）重启后自动恢复可体验的演示站。

INSERT OR IGNORE INTO media (
  id, title, original_title, type, year, region, description,
  poster_path, rating, created_at, updated_at, intro_end_sec
) VALUES (
  1, 'Sintel 辛特尔', 'Sintel', 'movie', 2010, NULL,
  'Blender 基金会开放电影项目短片，用于本地影音库演示。',
  NULL, NULL, 1796948902, 1796948902, 0
);

INSERT OR IGNORE INTO episode (
  id, media_id, season, episode_no, title, file_path,
  duration, size_bytes, width, height
) VALUES (
  1, 1, 1, 1, 'Sintel 辛特尔',
  '公开测试片/Sintel 辛特尔 (2010).mp4',
  52, 4372373, 854, 480
);

-- 电影分类 id=2 由迁移预设
INSERT OR IGNORE INTO media_category (media_id, category_id) VALUES (1, 2);
