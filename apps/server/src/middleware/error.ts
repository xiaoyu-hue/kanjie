import type { FastifyInstance } from 'fastify';

interface HttpError {
  statusCode?: number;
  message?: string;
}

/** 统一错误处理。业务层抛出带 statusCode 的错误，此处转换为响应。 */
export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error, _request, reply) => {
    // Fastify 的 error 形参在严格模式下为 unknown，先做安全收窄再读取属性。
    const err = error as HttpError;
    const statusCode =
      typeof err.statusCode === 'number' && err.statusCode >= 400 && err.statusCode < 600
        ? err.statusCode
        : 500;
    app.log.error(error);
    reply.code(statusCode).send({
      error: statusCode === 500 ? '内部错误' : (err.message ?? '请求失败'),
    });
  });
}
