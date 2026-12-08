// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import fs from 'node:fs';
import path from 'node:path';
import { getDb, type DB } from '../db/index.js';
import { parseMediaName, VIDEO_EXT, type ParsedName } from './parser.js';
import { toRelativePath } from './pathSafety.js';

export interface ScanResult {
  scanned: number;
  mediaCreated: number;
  episodesCreated: number;
  unmatched: number;
}

interface FileEntry {
  absolute: string;
  relative: string;
  parsed: ParsedName;
  size: number;
}

const MEDIA_TYPE = (p: ParsedName): string => (p.kind === 'episode' ? 'series' : 'movie');

/** 递归收集视频文件（符号链接不跟随，避免循环与越界）。 */
function collect(mediaRoot: string): FileEntry[] {
  const out: FileEntry[] = [];
  const walk = (dir: string): void => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.isFile() && VIDEO_EXT.test(e.name)) {
        out.push({
          absolute: full,
          relative: toRelativePath(mediaRoot, full),
          parsed: parseMediaName(e.name, path.basename(dir)),
          size: fs.statSync(full).size,
        });
      }
    }
  };
  walk(mediaRoot);
  return out;
}

/** 按 title 把文件聚合为影片，剧集多集挂到同一 media 下。 */
function groupByTitle(files: FileEntry[]): Map<string, FileEntry[]> {
  const map = new Map<string, FileEntry[]>();
  for (const f of files) {
    const key = `${f.parsed.title}::${f.parsed.year ?? ''}`;
    const list = map.get(key);
    if (list) list.push(f);
    else map.set(key, [f]);
  }
  return map;
}

/** 执行一次完整扫描并在单事务内入库。返回统计。 */
export function scanLibrary(mediaRoot: string): ScanResult {
  const db = getDb();
  const files = collect(mediaRoot);
  const grouped = groupByTitle(files);
  const now = Math.floor(Date.now() / 1000);
  let mediaCreated = 0;
  let episodesCreated = 0;
  let unmatched = 0;

  const findMedia = db.prepare('SELECT id FROM media WHERE title = ? AND year IS ?');
  const insertMedia = db.prepare(
    `INSERT INTO media (title, original_title, type, year, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  const insertEpisode = db.prepare(
    `INSERT OR IGNORE INTO episode (media_id, season, episode_no, title, file_path, size_bytes)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  const findEpisode = db.prepare(
    'SELECT id FROM episode WHERE media_id = ? AND season = ? AND episode_no = ?',
  );
  const linkCategory = db.prepare(
    'INSERT OR IGNORE INTO media_category (media_id, category_id) VALUES (?, ?)',
  );
  const findCategory = db.prepare('SELECT id FROM category WHERE name = ? AND parent_id IS NOT NULL');

  const run = db.transaction(() => {
    for (const [, group] of grouped) {
      const first = group[0]!;
      const p = first.parsed;
      let row = findMedia.get(p.title, p.year ?? null) as { id: number } | undefined;
      if (!row) {
        const info = insertMedia.run(
          p.title,
          null,
          MEDIA_TYPE(p),
          p.year ?? null,
          now,
          now,
        );
        row = { id: Number(info.lastInsertRowid) };
        mediaCreated++;
        const cat = findCategory.get(MEDIA_TYPE(p) === 'movie' ? '电影' : '电视剧') as
          | { id: number }
          | undefined;
        if (cat) linkCategory.run(row.id, cat.id);
      }
      const mediaId = row.id;
      for (const f of group) {
        const ep = f.parsed.episode ?? 1;
        const exists = findEpisode.get(mediaId, f.parsed.season, ep);
        if (!exists) {
          insertEpisode.run(mediaId, f.parsed.season, ep, f.parsed.title, f.relative, f.size);
          episodesCreated++;
        }
      }
      if (group.some((f) => f.parsed.source === 'unmatched')) unmatched++;
    }
  });
  run();

  return { scanned: files.length, mediaCreated, episodesCreated, unmatched };
}

/** 扫描进度任务表（进程内，单机足够；重启后任务清零，符合自托管场景）。 */
interface ScanTask {
  id: string;
  status: 'running' | 'done' | 'failed';
  result?: ScanResult;
  error?: string;
}
const tasks = new Map<string, ScanTask>();
let seq = 0;

/** 异步触发扫描：立即返回任务 id，扫描在下一个事件循环执行。 */
export function startScan(mediaRoot: string): ScanTask {
  const id = `scan-${++seq}-${Date.now()}`;
  const task: ScanTask = { id, status: 'running' };
  tasks.set(id, task);
  setImmediate(() => {
    try {
      task.result = scanLibrary(mediaRoot);
      task.status = 'done';
    } catch (e) {
      task.status = 'failed';
      task.error = e instanceof Error ? e.message : String(e);
    }
  });
  return task;
}

export function getScanTask(id: string): ScanTask | undefined {
  return tasks.get(id);
}

export function listUnmatched(): Array<Record<string, unknown>> {
  const db: DB = getDb();
  return db
    .prepare(
      `SELECT e.id, e.file_path, e.title, m.title AS media_title
       FROM episode e JOIN media m ON m.id = e.media_id
       WHERE e.title IS NULL OR e.title = ''`,
    )
    .all() as Array<Record<string, unknown>>;
}
