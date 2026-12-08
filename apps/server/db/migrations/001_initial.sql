-- Copyright (C) 2026 xiaoyu-hue
-- SPDX-License-Identifier: GPL-3.0-or-later
-- 完整许可见项目根目录 LICENSE。

-- 看界 V1 初始表结构，对应 docs/04-数据库设计.md
-- 全部写操作走参数化查询；本文件仅建表与预置数据，无运行时 ALTER。

CREATE TABLE IF NOT EXISTS schema_migration (
  version INTEGER PRIMARY KEY,
  applied_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  original_title TEXT,
  type TEXT NOT NULL,
  year INTEGER,
  region TEXT,
  description TEXT,
  poster_path TEXT,
  rating REAL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_media_type ON media(type);
CREATE INDEX IF NOT EXISTS idx_media_created ON media(created_at);

CREATE TABLE IF NOT EXISTS episode (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  media_id INTEGER NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  season INTEGER NOT NULL DEFAULT 1,
  episode_no INTEGER NOT NULL,
  title TEXT,
  file_path TEXT NOT NULL,
  duration INTEGER,
  size_bytes INTEGER,
  UNIQUE(media_id, season, episode_no)
);
CREATE INDEX IF NOT EXISTS idx_episode_media ON episode(media_id);

CREATE TABLE IF NOT EXISTS category (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  parent_id INTEGER REFERENCES category(id) ON DELETE CASCADE,
  sort_order INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS media_category (
  media_id INTEGER NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES category(id) ON DELETE CASCADE,
  PRIMARY KEY(media_id, category_id)
);

CREATE TABLE IF NOT EXISTS watch_progress (
  episode_id INTEGER PRIMARY KEY REFERENCES episode(id) ON DELETE CASCADE,
  position_sec INTEGER NOT NULL,
  duration_sec INTEGER,
  completed INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_progress_updated ON watch_progress(updated_at);

CREATE TABLE IF NOT EXISTS favorite (
  media_id INTEGER NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  state TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY(media_id, state)
);

CREATE TABLE IF NOT EXISTS source (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  protocol TEXT NOT NULL,
  status TEXT DEFAULT 'active',
  created_at INTEGER NOT NULL
);

-- 预置分类树：影视世界 / 动漫世界
INSERT INTO category (name, parent_id, sort_order) VALUES ('影视世界', NULL, 0);
INSERT INTO category (name, parent_id, sort_order)
  SELECT '电影', id, 0 FROM category WHERE name = '影视世界' AND parent_id IS NULL;
INSERT INTO category (name, parent_id, sort_order)
  SELECT '电视剧', id, 1 FROM category WHERE name = '影视世界' AND parent_id IS NULL;
INSERT INTO category (name, parent_id, sort_order)
  SELECT '综艺', id, 2 FROM category WHERE name = '影视世界' AND parent_id IS NULL;
INSERT INTO category (name, parent_id, sort_order) VALUES ('动漫世界', NULL, 1);
INSERT INTO category (name, parent_id, sort_order)
  SELECT '漫剧', id, 0 FROM category WHERE name = '动漫世界' AND parent_id IS NULL;
INSERT INTO category (name, parent_id, sort_order)
  SELECT '国漫', id, 1 FROM category WHERE name = '动漫世界' AND parent_id IS NULL;
INSERT INTO category (name, parent_id, sort_order)
  SELECT '日漫', id, 2 FROM category WHERE name = '动漫世界' AND parent_id IS NULL;
