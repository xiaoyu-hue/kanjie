// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import type { FastifyInstance } from 'fastify';

/** 文档05错误码表。业务层抛 ApiError，统一在此转换为 {code,message,data}。 */
export const ErrorCode = {
  UNSUPPORTED_PROTOCOL: 40001,
  INVALID_PARAM: 40002,
  INVALID_PATH: 40003,
  NOT_FOUND: 40401,
  CONFLICT: 40901,
  INTERNAL: 50001,
  DATABASE: 50002,
} as const;

export class ApiError extends Error {
  constructor(
    public readonly code: number,
    message: string,
    public readonly statusCode: number = 400,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const errors = {
  invalidParam: (msg: string) => new ApiError(ErrorCode.INVALID_PARAM, msg, 400),
  invalidPath: (msg = '路径非法') => new ApiError(ErrorCode.INVALID_PATH, msg, 400),
  notFound: (msg = '资源不存在') => new ApiError(ErrorCode.NOT_FOUND, msg, 404),
  conflict: (msg = '资源冲突') => new ApiError(ErrorCode.CONFLICT, msg, 409),
  unsupportedProtocol: (msg: string) => new ApiError(ErrorCode.UNSUPPORTED_PROTOCOL, msg, 400),
};

/** 统一成功响应包装。 */
export function ok<T>(data: T): { code: number; message: string; data: T } {
  return { code: 0, message: 'ok', data };
}

/** 统一错误处理：ApiError 按业务码返回，其余归为 50001。 */
export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ApiError) {
      reply.code(error.statusCode).send({ code: error.code, message: error.message, data: null });
      return;
    }
    // Fastify 校验错误（schema 不合法）映射为 40002
    const maybe = error as { validation?: unknown; statusCode?: number; message?: string };
    if (maybe.validation && maybe.statusCode === 400) {
      reply.code(400).send({
        code: ErrorCode.INVALID_PARAM,
        message: `请求参数非法：${maybe.message ?? ''}`,
        data: null,
      });
      return;
    }
    app.log.error(error);
    reply.code(500).send({ code: ErrorCode.INTERNAL, message: '服务内部错误', data: null });
  });

  app.setNotFoundHandler((_request, reply) => {
    reply.code(404).send({ code: ErrorCode.NOT_FOUND, message: '接口不存在', data: null });
  });
}
