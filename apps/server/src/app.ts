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
