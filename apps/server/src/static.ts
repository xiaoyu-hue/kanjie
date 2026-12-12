// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import fs from 'node:fs';
import path from 'node:path';
import type { FastifyInstance, FastifyReply } from 'fastify';

// 前端构建产物的 MIME 映射。视频文件由 API 的 Range 接口提供，不在此列。
const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.vtt': 'text/vtt',
};

/**
 * 把已构建的 Web 前端挂到同一个 HTTP 端口。
 * 这样整个应用只需监听一个 PORT，符合云端发布通道的约束。
 * 若 dist 不存在（纯开发模式）则跳过，不影响本地前后端分离的开发流程。
 */
export async function registerStatic(app: FastifyInstance, distDir: string): Promise<void> {
  const root = path.resolve(distDir);
  if (!fs.existsSync(path.join(root, 'index.html'))) {
    app.log.warn(`前端构建产物不存在（${root}），跳过静态托管`);
    return;
  }

  app.get('/*', async (request, reply: FastifyReply) => {
    const raw = (request.params as { '*'?: string })['*'] ?? '';

    // /api 未被任何接口匹配时，保持与业务接口一致的 JSON 404，不能回退成前端页面
    if (raw === 'api' || raw.startsWith('api/')) {
      return reply.code(404).send({ code: 40401, message: '接口不存在', data: null });
    }

    let decoded: string;
    try {
      decoded = decodeURIComponent(raw);
    } catch {
      return reply.code(400).send({ code: 40002, message: '路径非法', data: null });
    }

    const candidate = path.resolve(root, decoded || 'index.html');
    // 路径穿越防护：解析后的绝对路径必须落在 dist 目录内
    if (candidate !== root && !candidate.startsWith(root + path.sep)) {
      return reply.code(403).send({ code: 40003, message: '路径非法', data: null });
    }

    let file = candidate;
    try {
      const stat = fs.statSync(file);
      if (!stat.isFile()) file = path.join(root, 'index.html');
    } catch {
      // SPA 回退：前端是自管理的覆盖式界面，未知路径一律交给 index.html
      file = path.join(root, 'index.html');
    }

    const ext = path.extname(file).toLowerCase();
    reply.header('Cache-Control', ext === '.html' ? 'no-cache' : 'public, max-age=3600');
    return reply.type(MIME[ext] ?? 'application/octet-stream').send(fs.createReadStream(file));
  });
}
