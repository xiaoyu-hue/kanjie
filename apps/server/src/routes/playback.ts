// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import fs from 'node:fs';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { getDb } from '../db/index.js';
import { ok, errors } from '../middleware/error.js';
import { positiveInt } from '../middleware/validate.js';
import { resolveSafePath, assertSafeRelative } from '../library/pathSafety.js';
import { loadConfig } from '../config.js';
import {
  listSubtitles, readSubtitle, refreshDimensions,
  SUBTITLE_NOT_FOUND, EPISODE_NOT_FOUND,
} from '../library/scanner.js';

const SUPPORTED_PROTOCOLS = ['m3u8', 'm3u'] as const;

/** 解析 Range 头，返回 [start,end]；非法返回 null（按完整响应处理）。 */
function parseRange(header: string | undefined, size: number): { start: number; end: number } | null {
  if (!header) return null;
  const m = header.match(/bytes=(\d*)-(\d*)/);
  if (!m) return null;
  const start = m[1] === '' ? 0 : Number(m[1]);
  let end = m[2] === '' ? size - 1 : Number(m[2]);
  if (!Number.isFinite(start) || start < 0 || start >= size) return null;
  if (!Number.isFinite(end) || end < start) end = size - 1;
  end = Math.min(end, size - 1);
  return { start, end };
}

export async function registerPlaybackRoutes(app: FastifyInstance): Promise<void> {
  const db = getDb();
  const config = loadConfig();

  // 集数的外挂字幕列表
  app.get('/api/v1/subtitles/:episodeId', async (request) => {
    const id = positiveInt((request.params as { episodeId: string }).episodeId, 'episodeId');
    return ok(listSubtitles(id));
  });

  // 字幕内容：返回 UTF-8 文本，供前端喂给播放器
  app.get('/api/v1/subtitle/:id/content', async (request) => {
    const id = positiveInt((request.params as { id: string }).id);
    try {
      return ok(readSubtitle(id, config.mediaRoot));
    } catch (e) {
      if (e instanceof Error && e.message === SUBTITLE_NOT_FOUND) {
        throw errors.notFound('字幕不存在或文件已丢失');
      }
      throw e;
    }
  });

  // 按需补探测集数分辨率（历史数据或扫描时探测失败的集数）
  app.post('/api/v1/episode/:id/probe', async (request) => {
    const id = positiveInt((request.params as { id: string }).id);
    try {
      const dim = refreshDimensions(id, config.mediaRoot);
      return ok(dim);
    } catch (e) {
      if (e instanceof Error && e.message === EPISODE_NOT_FOUND) {
        throw errors.notFound('集数不存在或视频文件已丢失');
      }
      throw e;
    }
  });

  // 单集进度
  app.get('/api/v1/progress/:episodeId', async (request) => {
    const id = positiveInt((request.params as { episodeId: string }).episodeId, 'episodeId');
    const row = db.prepare('SELECT * FROM watch_progress WHERE episode_id = ?').get(id);
    return ok(row ?? null);
  });

  // 续播列表（未完成，按更新时间倒序）
  app.get('/api/v1/progress', async () => {
    const rows = db.prepare(
      `SELECT p.episode_id, p.position_sec, p.duration_sec, p.updated_at,
              m.id AS media_id, m.title, e.season, e.episode_no
       FROM watch_progress p JOIN episode e ON e.id = p.episode_id JOIN media m ON m.id = e.media_id
       WHERE p.completed = 0 ORDER BY p.updated_at DESC LIMIT 50`,
    ).all();
    return ok(rows);
  });

  // 上报进度（UPSERT）
  app.put('/api/v1/progress/:episodeId', async (request) => {
    const id = positiveInt((request.params as { episodeId: string }).episodeId, 'episodeId');
    const body = request.body as Record<string, unknown>;
    const position = positiveInt(body.positionSec ?? -1, 'positionSec');
    const duration = body.durationSec === undefined ? null : positiveInt(body.durationSec, 'durationSec');
    const completed = body.completed === true ? 1 : 0;
    const exists = db.prepare('SELECT 1 FROM episode WHERE id = ?').get(id);
    if (!exists) throw errors.notFound('集数不存在');
    db.prepare(
      `INSERT INTO watch_progress (episode_id, position_sec, duration_sec, completed, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(episode_id) DO UPDATE SET
         position_sec = excluded.position_sec,
         duration_sec = excluded.duration_sec,
         completed = excluded.completed,
         updated_at = excluded.updated_at`,
    ).run(id, position, duration, completed, Math.floor(Date.now() / 1000));
    return ok({ episodeId: id, positionSec: position, completed });
  });

  // 本地视频流：HTTP Range
  app.get('/api/v1/stream/episode/:id', async (request, reply) => {
    const id = positiveInt((request.params as { id: string }).id);
    const row = db.prepare('SELECT file_path FROM episode WHERE id = ?').get(id) as { file_path: string } | undefined;
    if (!row) throw errors.notFound('集数不存在');
    const full = resolveSafePath(config.mediaRoot, row.file_path);
    if (!fs.existsSync(full)) throw errors.notFound('视频文件不存在');
    const size = fs.statSync(full).size;
    const req = request as FastifyRequest & { headers: { range?: string } };
    const range = parseRange(req.headers.range, size);

    reply.header('Accept-Ranges', 'bytes');
    reply.header('Content-Type', 'video/mp4');
    if (range) {
      reply.code(206);
      reply.header('Content-Range', `bytes ${range.start}-${range.end}/${size}`);
      reply.header('Content-Length', range.end - range.start + 1);
      return reply.send(fs.createReadStream(full, range));
    }
    reply.header('Content-Length', size);
    return reply.send(fs.createReadStream(full));
  });

  // 外部源：协议白名单 + m3u 解析，非白名单协议拒绝
  app.get('/api/v1/stream/source/:id', async (request) => {
    const id = positiveInt((request.params as { id: string }).id);
    const row = db.prepare('SELECT * FROM source WHERE id = ?').get(id) as
      | { id: number; url: string; protocol: string; status: string }
      | undefined;
    if (!row) throw errors.notFound('源不存在');
    if (!SUPPORTED_PROTOCOLS.includes(row.protocol as (typeof SUPPORTED_PROTOCOLS)[number])) {
      throw errors.unsupportedProtocol(`不支持的协议：${row.protocol}`);
    }
    return ok({ id: row.id, url: row.url, protocol: row.protocol });
  });
}
