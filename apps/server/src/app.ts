// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import path from 'node:path';
import Fastify, { type FastifyInstance } from 'fastify';
import { registerRoutes } from './routes.js';
import { registerErrorHandler } from './middleware/error.js';
import { registerStatic } from './static.js';

/** Fastify 实例装配。仅注册插件与路由，不执行监听。 */
export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: true });

  registerErrorHandler(app);
  await registerRoutes(app);

  // 单端口部署：同一个进程既提供 /api 接口，也托管构建后的前端页面。
  const rootDir = path.resolve(import.meta.dirname, '../../..');
  await registerStatic(app, path.join(rootDir, 'apps', 'web', 'dist'));

  return app;
}
