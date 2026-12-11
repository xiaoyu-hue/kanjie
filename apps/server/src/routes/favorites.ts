// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import type { FastifyInstance } from 'fastify';
import { getDb } from '../db/index.js';
import { ok, errors } from '../middleware/error.js';
import { positiveInt, oneOf, optionalOneOf } from '../middleware/validate.js';

const STATES = ['favorite', 'watch_later'] as const;

/** 收藏与观看历史接口（V2）。收藏状态存 favorite 表，历史直接读 watch_progress。 */
export async function registerFavoriteRoutes(app: FastifyInstance): Promise<void> {
  const db = getDb();

  // 收藏列表：按 state 过滤，关联作品基本信息，按收藏时间倒序
  app.get('/api/v1/favorites', async (request) => {
    const q = request.query as Record<string, unknown>;
    const state = q.state === undefined ? undefined : oneOf(q.state, STATES, 'state');
    const rows = state
      ? db.prepare(
        `SELECT m.id, m.title, m.type, m.year, f.state, f.created_at
         FROM favorite f JOIN media m ON m.id = f.media_id
         WHERE f.state = ? ORDER BY f.created_at DESC`,
      ).all(state)
      : db.prepare(
        `SELECT m.id, m.title, m.type, m.year, f.state, f.created_at
         FROM favorite f JOIN media m ON m.id = f.media_id
         ORDER BY f.created_at DESC`,
      ).all();
    return ok(rows);
  });

  // 设置收藏状态：重复状态返回 40901
  app.put('/api/v1/favorites/:mediaId', async (request) => {
    const mediaId = positiveInt((request.params as { mediaId: string }).mediaId, 'mediaId');
    const body = request.body as Record<string, unknown>;
    const state = oneOf(body.state, STATES, 'state');
    const exists = db.prepare('SELECT 1 FROM media WHERE id = ?').get(mediaId);
    if (!exists) throw errors.notFound('影片不存在');
    const dup = db.prepare('SELECT 1 FROM favorite WHERE media_id = ? AND state = ?').get(mediaId, state);
    if (dup) throw errors.conflict('该状态已存在');
    db.prepare('INSERT INTO favorite (media_id, state, created_at) VALUES (?, ?, ?)')
      .run(mediaId, state, Math.floor(Date.now() / 1000));
    return ok({ mediaId, state });
  });

  // 取消某状态
  app.delete('/api/v1/favorites/:mediaId/:state', async (request) => {
    const params = request.params as { mediaId: string; state: string };
    const mediaId = positiveInt(params.mediaId, 'mediaId');
    const state = oneOf(params.state, STATES, 'state');
    const info = db.prepare('DELETE FROM favorite WHERE media_id = ? AND state = ?').run(mediaId, state);
    if (info.changes === 0) throw errors.notFound('收藏状态不存在');
    return ok({ mediaId, state });
  });

  // 观看历史：含作品名、集数、进度，按更新时间倒序
  app.get('/api/v1/history', async (request) => {
    const q = request.query as Record<string, unknown>;
    const sort = optionalOneOf(q.sort, ['recent', 'title'] as const, 'sort', 'recent');
    const order = sort === 'title' ? 'm.title ASC' : 'wp.updated_at DESC';
    const rows = db.prepare(
      `SELECT wp.episode_id, wp.position_sec, wp.duration_sec, wp.completed, wp.updated_at,
              m.id AS media_id, m.title, e.season, e.episode_no
       FROM watch_progress wp
       JOIN episode e ON e.id = wp.episode_id
       JOIN media m ON m.id = e.media_id
       ORDER BY ${order}`,
    ).all();
    return ok(rows);
  });

  // 删除单条历史
  app.delete('/api/v1/history/:episodeId', async (request) => {
    const episodeId = positiveInt((request.params as { episodeId: string }).episodeId, 'episodeId');
    const info = db.prepare('DELETE FROM watch_progress WHERE episode_id = ?').run(episodeId);
    if (info.changes === 0) throw errors.notFound('历史记录不存在');
    return ok({ episodeId });
  });

  // 清空历史
  app.delete('/api/v1/history', async () => {
    const info = db.prepare('DELETE FROM watch_progress').run();
    return ok({ deleted: info.changes });
  });
}
