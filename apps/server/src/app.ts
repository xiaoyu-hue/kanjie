// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import Fastify, { type FastifyInstance } from 'fastify';
import { registerRoutes } from './routes.js';
import { registerErrorHandler } from './middleware/error.js';

/** Fastify 实例装配。仅注册插件与路由，不执行监听。 */
export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: true });

  registerErrorHandler(app);
  await registerRoutes(app);

  return app;
}
