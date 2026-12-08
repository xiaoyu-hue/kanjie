// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import type { FastifyInstance } from 'fastify';
import fs from 'node:fs';
import { getDb } from '../db/index.js';
import { ok, errors } from '../middleware/error.js';
import { positiveInt, oneOf } from '../middleware/validate.js';
import { loadConfig } from '../config.js';

const PROTOCOLS = ['m3u8', 'm3u'] as const;

export async function registerSettingsRoutes(app: FastifyInstance): Promise<void> {
  const db = getDb();
  const config = loadConfig();
  const settingsPath = `${config.dbPath}.settings.json`;

  // 读取设置（外观 + 媒体根目录，不暴露绝对路径以外的敏感信息）
  app.get('/api/v1/settings', async () => {
    let stored: Record<string, unknown> = {};
    try {
      if (fs.existsSync(settingsPath)) stored = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
    } catch {
      stored = {};
    }
    return ok({ theme: stored.theme ?? 'system', accent: stored.accent ?? 'amber', mediaRoot: config.mediaRoot });
  });

  // 更新设置（仅外观字段，白名单）
  app.put('/api/v1/settings', async (request) => {
    const body = request.body as Record<string, unknown>;
    let stored: Record<string, unknown> = {};
    try {
      if (fs.existsSync(settingsPath)) stored = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
    } catch {
      stored = {};
    }
    if (body.theme !== undefined) stored.theme = oneOf(body.theme, ['system', 'light', 'dark'] as const, 'theme');
    if (body.accent !== undefined) stored.accent = oneOf(body.accent, ['amber', 'crimson'] as const, 'accent');
    fs.writeFileSync(settingsPath, JSON.stringify(stored, null, 2));
    return ok(stored);
  });

  // 源列表
  app.get('/api/v1/sources', async () => {
    return ok(db.prepare('SELECT id, title, url, protocol, status, created_at FROM source ORDER BY id').all());
  });

  // 新增源：协议白名单，非法协议 40001
  app.post('/api/v1/sources', async (request) => {
    const body = request.body as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const url = typeof body.url === 'string' ? body.url.trim() : '';
    if (!title) throw errors.invalidParam('title 不能为空');
    if (!url) throw errors.invalidParam('url 不能为空');
    if (typeof body.protocol !== 'string' || !PROTOCOLS.includes(body.protocol as (typeof PROTOCOLS)[number])) {
      throw errors.unsupportedProtocol(`不支持的协议：${String(body.protocol ?? '')}`);
    }
    const protocol = body.protocol;
    const info = db.prepare(
      'INSERT INTO source (title, url, protocol, status, created_at) VALUES (?, ?, ?, ?, ?)',
    ).run(title, url, protocol, 'active', Math.floor(Date.now() / 1000));
    return ok({ id: Number(info.lastInsertRowid), title, url, protocol, status: 'active' });
  });

  // 删除源
  app.delete('/api/v1/sources/:id', async (request) => {
    const id = positiveInt((request.params as { id: string }).id);
    const info = db.prepare('DELETE FROM source WHERE id = ?').run(id);
    if (info.changes === 0) throw errors.notFound('源不存在');
    return ok({ id });
  });
}
