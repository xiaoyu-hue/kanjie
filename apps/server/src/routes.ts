// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import type { FastifyInstance } from 'fastify';
import { registerMediaRoutes } from './routes/media.js';
import { registerPlaybackRoutes } from './routes/playback.js';
import { registerSettingsRoutes } from './routes/settings.js';
import { registerFavoriteRoutes } from './routes/favorites.js';
import { registerStatsRoutes } from './routes/stats.js';

/** 路由注册入口：按域挂载。 */
export async function registerRoutes(app: FastifyInstance): Promise<void> {
  app.get('/health', async () => ({ status: 'ok' }));
  await registerMediaRoutes(app);
  await registerPlaybackRoutes(app);
  await registerSettingsRoutes(app);
  await registerFavoriteRoutes(app);
  await registerStatsRoutes(app);
}
