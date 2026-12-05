import type { FastifyInstance } from 'fastify';

/** 路由注册入口。P2 起按域挂载 media / playback / source / library。 */
export async function registerRoutes(app: FastifyInstance): Promise<void> {
  app.get('/health', async () => ({ status: 'ok' }));
}
