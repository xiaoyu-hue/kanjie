import type { FastifyInstance } from 'fastify';
import { registerMediaRoutes } from './routes/media.js';
import { registerPlaybackRoutes } from './routes/playback.js';
import { registerSettingsRoutes } from './routes/settings.js';

/** 路由注册入口：按域挂载。 */
export async function registerRoutes(app: FastifyInstance): Promise<void> {
  app.get('/health', async () => ({ status: 'ok' }));
  await registerMediaRoutes(app);
  await registerPlaybackRoutes(app);
  await registerSettingsRoutes(app);
}
