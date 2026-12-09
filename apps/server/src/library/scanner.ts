// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import fs from 'node:fs';
import path from 'node:path';
import { getDb, type DB } from '../db/index.js';
import { parseMediaName, VIDEO_EXT, type ParsedName } from './parser.js';
import { resolveSafePath, toRelativePath } from './pathSafety.js';
import { probeDimensions, type Dimensions } from './probe.js';

export interface ScanResult {
  scanned: number;
  mediaCreated: number;
  episodesCreated: number;
  subtitlesCreated: number;
  unmatched: number;
}

interface FileEntry {
  absolute: string;
  relative: string;
  parsed: ParsedName;
  size: number;
}

interface SubtitleEntry {
  relative: string;
  language: string;
  label: string;
  format: string;
}

const MEDIA_TYPE = (p: ParsedName): string => (p.kind === 'episode' ? 'series' : 'movie');

/** 外挂字幕扩展名。内嵌字幕不在本表内，扫描器不会冒称可切换。 */
const SUBTITLE_EXT = /\.(srt|vtt|ass|ssa)$/i;

/** 语言后缀 → 展示名。未收录的按原样显示。 */
const LANG_LABEL: Record<string, string> = {
  und: '默认',
  zh: '简体中文',
  'zh-cn': '简体中文',
  'zh-hans': '简体中文',
  简体: '简体中文',
  'zh-tw': '繁體中文',
  'zh-hk': '繁體中文',
  'zh-hant': '繁體中文',
  繁體: '繁體中文',
  en: 'English',
  english: 'English',
  ja: '日本語',
  jp: '日本語',
  ko: '한국어',
};

function labelFor(lang: string): string {
  return LANG_LABEL[lang.toLowerCase()] ?? lang;
}

/** 合法语言后缀：zh / en / zh-Hans / pt-BR 之类。 */
const LANG_SUFFIX = /^[a-z]{2,3}(-[a-z0-9]{2,4})?$/i;

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 递归收集视频与外挂字幕（符号链接不跟随，避免循环与越界）。 */
function collect(mediaRoot: string): { videos: FileEntry[]; subtitles: SubtitleEntry[] } {
  const videos: FileEntry[] = [];
  const subtitles: SubtitleEntry[] = [];
  const walk = (dir: string): void => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        walk(full);
      } else if (e.isFile()) {
        const relative = toRelativePath(mediaRoot, full);
        if (VIDEO_EXT.test(e.name)) {
          videos.push({
            absolute: full,
            relative,
            parsed: parseMediaName(e.name, path.basename(dir)),
            size: fs.statSync(full).size,
          });
        } else if (SUBTITLE_EXT.test(e.name)) {
          const ext = path.extname(e.name);
          const base = path.basename(e.name, ext);
          const suffix = base.match(/(?:^|[._-])([a-z]{2,3}(?:-[a-z0-9]{2,4})?|简体|繁體)$/i)?.[1];
          const language = suffix ? suffix.toLowerCase() : 'und';
          subtitles.push({
            relative,
            language,
            label: labelFor(language),
            format: ext.slice(1).toLowerCase(),
          });
        }
      }
    }
  };
  walk(mediaRoot);
  return { videos, subtitles };
}

/** 把字幕关联到集数：同目录、且字幕名等于视频名或带语言后缀。 */
function attachSubtitles(
  db: DB,
  episodeId: number,
  videoRelative: string,
  subtitles: SubtitleEntry[],
  now: number,
): number {
  const insert = db.prepare(
    `INSERT OR IGNORE INTO subtitle (episode_id, file_path, language, label, format, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  const dir = path.posix.dirname(videoRelative);
  const videoBase = path.posix.basename(videoRelative, path.posix.extname(videoRelative));
  const pattern = new RegExp(`^${escapeRegExp(videoBase)}(?:[._-](.+))?$`, 'i');
  let created = 0;
  for (const sub of subtitles) {
    if (path.posix.dirname(sub.relative) !== dir) continue;
    const subBase = path.posix.basename(sub.relative, path.posix.extname(sub.relative));
    const m = subBase.match(pattern);
    if (!m) continue;
    if (m[1] && !LANG_SUFFIX.test(m[1]) && m[1] !== '简体' && m[1] !== '繁體') continue;
    const language = m[1] ? m[1].toLowerCase() : 'und';
    const info = insert.run(episodeId, sub.relative, language, labelFor(language), sub.format, now);
    created += info.changes;
  }
  return created;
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
  const { videos, subtitles } = collect(mediaRoot);
  const grouped = groupByTitle(videos);
  const now = Math.floor(Date.now() / 1000);
  let mediaCreated = 0;
  let episodesCreated = 0;
  let subtitlesCreated = 0;
  let unmatched = 0;

  const findMedia = db.prepare('SELECT id FROM media WHERE title = ? AND year IS ?');
  const insertMedia = db.prepare(
    `INSERT INTO media (title, original_title, type, year, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  const insertEpisode = db.prepare(
    `INSERT OR IGNORE INTO episode (media_id, season, episode_no, title, file_path, size_bytes, width, height)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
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
        const info = insertMedia.run(p.title, null, MEDIA_TYPE(p), p.year ?? null, now, now);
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
        let epRow = findEpisode.get(mediaId, f.parsed.season, ep) as { id: number } | undefined;
        if (!epRow) {
          const dim = probeDimensions(f.absolute);
          const info = insertEpisode.run(
            mediaId, f.parsed.season, ep, f.parsed.title, f.relative, f.size,
            dim?.width ?? null, dim?.height ?? null,
          );
          epRow = { id: Number(info.lastInsertRowid) };
          episodesCreated++;
        }
        subtitlesCreated += attachSubtitles(db, epRow.id, f.relative, subtitles, now);
      }
      if (group.some((f) => f.parsed.source === 'unmatched')) unmatched++;
    }
  });
  run();

  return { scanned: videos.length, mediaCreated, episodesCreated, subtitlesCreated, unmatched };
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

/**
 * 按需补探测单个集数的分辨率并写回。返回探测到的宽高；
 * 集数不存在抛 NOT_FOUND 标记，探测失败返回 null（不改写已有值）。
 */
export const EPISODE_NOT_FOUND = 'EPISODE_NOT_FOUND';

export function refreshDimensions(episodeId: number, mediaRoot: string): Dimensions | null {
  const db: DB = getDb();
  const row = db.prepare('SELECT file_path FROM episode WHERE id = ?').get(episodeId) as
    | { file_path: string }
    | undefined;
  if (!row) throw new Error(EPISODE_NOT_FOUND);
  const full = resolveSafePath(mediaRoot, row.file_path);
  if (!fs.existsSync(full)) throw new Error(EPISODE_NOT_FOUND);
  const dim = probeDimensions(full);
  if (dim) {
    db.prepare('UPDATE episode SET width = ?, height = ? WHERE id = ?')
      .run(dim.width, dim.height, episodeId);
  }
  return dim;
}

/** 集数的字幕列表。 */
export function listSubtitles(episodeId: number): Array<Record<string, unknown>> {
  const db: DB = getDb();
  return db
    .prepare('SELECT id, language, label, format FROM subtitle WHERE episode_id = ? ORDER BY id')
    .all(episodeId) as Array<Record<string, unknown>>;
}

/** 字幕文件不存在或路径非法时抛出的标记。 */
export const SUBTITLE_NOT_FOUND = 'SUBTITLE_NOT_FOUND';

/** 读取字幕内容。路径经白名单校验，越界抛错；调用方转为 40401。 */
export function readSubtitle(id: number, mediaRoot: string): { content: string; format: string; language: string } {
  const db: DB = getDb();
  const row = db
    .prepare('SELECT file_path, format, language FROM subtitle WHERE id = ?')
    .get(id) as { file_path: string; format: string; language: string } | undefined;
  if (!row) throw new Error(SUBTITLE_NOT_FOUND);
  const full = resolveSafePath(mediaRoot, row.file_path);
  if (!fs.existsSync(full)) throw new Error(SUBTITLE_NOT_FOUND);
  return {
    content: fs.readFileSync(full, 'utf8'),
    format: row.format,
    language: row.language,
  };
}
