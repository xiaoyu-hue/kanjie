// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import type { FastifyInstance } from 'fastify';
import { getDb } from '../db/index.js';
import { ok, errors } from '../middleware/error.js';
import { pagination, optionalOneOf, positiveInt, nonNegativeInt } from '../middleware/validate.js';
import { startScan, getScanTask, listUnmatched } from '../library/scanner.js';
import { loadConfig } from '../config.js';

const SORTS = ['recent', 'title', 'watched'] as const;
const TYPES = ['movie', 'series', 'variety', 'manju', 'guoman', 'riman'] as const;

interface MediaRow {
  id: number;
  title: string;
  type: string;
  year: number | null;
  description: string | null;
  poster_path: string | null;
  rating: number | null;
  created_at: number;
}

export async function registerMediaRoutes(app: FastifyInstance): Promise<void> {
  const db = getDb();
  const config = loadConfig();

  // 影片列表：type / categoryId / page / pageSize / sort
  app.get('/api/v1/media', async (request) => {
    const q = request.query as Record<string, unknown>;
    const { page, pageSize } = pagination(q);
    const type = q.type === undefined ? undefined : optionalOneOf(q.type, TYPES, 'type', 'movie');
    const sort = optionalOneOf(q.sort, SORTS, 'sort', 'recent');
    const where: string[] = [];
    const params: Array<string | number> = [];
    if (type) { where.push('m.type = ?'); params.push(type); }
    if (q.categoryId !== undefined) {
      const cid = positiveInt(q.categoryId, 'categoryId');
      where.push('EXISTS (SELECT 1 FROM media_category mc WHERE mc.media_id = m.id AND mc.category_id = ?)');
      params.push(cid);
    }
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const order = sort === 'title' ? 'm.title ASC' : 'm.created_at DESC';
    const total = (db.prepare(`SELECT COUNT(*) AS n FROM media m ${clause}`).get(...params) as { n: number }).n;
    const rows = db.prepare(`SELECT m.* FROM media m ${clause} ORDER BY ${order} LIMIT ? OFFSET ?`)
      .all(...params, pageSize, (page - 1) * pageSize) as MediaRow[];
    return ok({ items: rows, total, page, pageSize });
  });

  // 搜索：按片名 / 简介 / 分类名模糊匹配，参数化查询防注入
  app.get('/api/v1/search', async (request) => {
    const q = request.query as Record<string, unknown>;
    const { page, pageSize } = pagination(q);
    const keyword = typeof q.q === 'string' ? q.q.trim() : '';
    if (!keyword) return ok({ items: [], total: 0, page, pageSize });
    const like = `%${keyword.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    const where = `(m.title LIKE ? ESCAPE '\\' OR m.description LIKE ? ESCAPE '\\'
      OR EXISTS (SELECT 1 FROM media_category mc JOIN category c ON c.id = mc.category_id
                 WHERE mc.media_id = m.id AND c.name LIKE ? ESCAPE '\\'))`;
    const params = [like, like, like];
    const total = (db.prepare(`SELECT COUNT(*) AS n FROM media m WHERE ${where}`).get(...params) as { n: number }).n;
    const rows = db.prepare(
      `SELECT m.* FROM media m WHERE ${where}
       ORDER BY (m.title LIKE ? ESCAPE '\\') DESC, m.created_at DESC LIMIT ? OFFSET ?`,
    ).all(...params, like, pageSize, (page - 1) * pageSize) as MediaRow[];
    return ok({ items: rows, total, page, pageSize });
  });

  // 影片详情（含集数）
  app.get('/api/v1/media/:id', async (request) => {
    const id = positiveInt((request.params as { id: string }).id);
    const media = db.prepare('SELECT * FROM media WHERE id = ?').get(id) as MediaRow | undefined;
    if (!media) throw errors.notFound('影片不存在');
    const episodes = db.prepare(
      'SELECT id, season, episode_no, title, duration, size_bytes, width, height FROM episode WHERE media_id = ? ORDER BY season, episode_no',
    ).all(id);
    const intro_end_sec = (db.prepare('SELECT intro_end_sec FROM media WHERE id = ?').get(id) as
      | { intro_end_sec: number }).intro_end_sec;
    const categories = db.prepare(
      `SELECT c.id, c.name FROM category c JOIN media_category mc ON mc.category_id = c.id WHERE mc.media_id = ?`,
    ).all(id);
    return ok({ ...media, episodes, categories, introEndSec: intro_end_sec ?? 0 });
  });

  // 片头跳过配置：读取（默认 0 表示不跳过）
  app.get('/api/v1/media/:id/intro', async (request) => {
    const id = positiveInt((request.params as { id: string }).id);
    const row = db.prepare('SELECT intro_end_sec FROM media WHERE id = ?').get(id) as
      | { intro_end_sec: number }
      | undefined;
    if (!row) throw errors.notFound('影片不存在');
    return ok({ mediaId: id, introEndSec: row.intro_end_sec ?? 0 });
  });

  // 片头跳过配置：写入，单位为秒；0 表示关闭。上限 7200 秒（2 小时）。
  app.put('/api/v1/media/:id/intro', async (request) => {
    const id = positiveInt((request.params as { id: string }).id);
    const body = request.body as Record<string, unknown>;
    const sec = nonNegativeInt(body.introEndSec ?? -1, 'introEndSec', 7200);
    const exists = db.prepare('SELECT 1 FROM media WHERE id = ?').get(id);
    if (!exists) throw errors.notFound('影片不存在');
    db.prepare('UPDATE media SET intro_end_sec = ?, updated_at = ? WHERE id = ?')
      .run(sec, Math.floor(Date.now() / 1000), id);
    return ok({ mediaId: id, introEndSec: sec });
  });

  // 分类树（顶层带子节点）
  app.get('/api/v1/categories', async () => {
    const all = db.prepare('SELECT id, name, parent_id, sort_order FROM category ORDER BY sort_order, id').all() as Array<{
      id: number; name: string; parent_id: number | null; sort_order: number;
    }>;
    const roots = all.filter((c) => c.parent_id === null).map((c) => ({
      ...c,
      children: all.filter((x) => x.parent_id === c.id),
    }));
    return ok(roots);
  });

  // 首页货架聚合
  app.get('/api/v1/home/rows', async () => {
    const continueWatching = db.prepare(
      `SELECT m.id, m.title, m.type, e.id AS episode_id, p.position_sec, p.duration_sec
       FROM watch_progress p JOIN episode e ON e.id = p.episode_id JOIN media m ON m.id = e.media_id
       WHERE p.completed = 0 ORDER BY p.updated_at DESC LIMIT 12`,
    ).all();
    const recent = db.prepare('SELECT id, title, type, year, poster_path, created_at FROM media ORDER BY created_at DESC LIMIT 12').all();
    const rows = db.prepare('SELECT id, name, parent_id FROM category WHERE parent_id IS NOT NULL ORDER BY sort_order').all() as Array<{ id: number; name: string }>;
    return ok({
      continueWatching,
      recentlyAdded: recent,
      shelves: rows.map((c) => ({
        title: c.name,
        items: db.prepare(
          `SELECT m.id, m.title, m.type, m.year, m.poster_path FROM media m
           JOIN media_category mc ON mc.media_id = m.id WHERE mc.category_id = ?
           ORDER BY m.created_at DESC LIMIT 12`,
        ).all(c.id),
      })),
    });
  });

  // 触发扫描
  app.post('/api/v1/library/scan', async () => {
    const task = startScan(config.mediaRoot);
    return ok({ taskId: task.id });
  });

  // 查询扫描任务
  app.get('/api/v1/library/scan/:taskId', async (request) => {
    const taskId = (request.params as { taskId: string }).taskId;
    const task = getScanTask(taskId);
    if (!task) throw errors.notFound('任务不存在');
    return ok({ id: task.id, status: task.status, result: task.result ?? null, error: task.error ?? null });
  });

  // 待整理列表
  app.get('/api/v1/library/unmatched', async () => ok(listUnmatched()));
}
