// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { errors } from './error.js';

/** 解析正整数 id，失败抛 40002。 */
export function positiveInt(value: unknown, field = 'id'): number {
  if (typeof value !== 'string' && typeof value !== 'number') throw errors.invalidParam(`${field} 必须为正整数`);
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw errors.invalidParam(`${field} 必须为正整数`);
  return n;
}

/** 解析非负整数（0 合法，用于"关闭/不跳过"类配置），失败抛 40002。 */
export function nonNegativeInt(value: unknown, field = 'value', max?: number): number {
  if (typeof value !== 'string' && typeof value !== 'number') throw errors.invalidParam(`${field} 必须为非负整数`);
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0) throw errors.invalidParam(`${field} 必须为非负整数`);
  if (max !== undefined && n > max) throw errors.invalidParam(`${field} 不能超过 ${max}`);
  return n;
}

/** 解析分页参数，pageSize 上限 100。 */
export function pagination(query: Record<string, unknown>): { page: number; pageSize: number } {
  const page = query.page === undefined ? 1 : positiveInt(query.page, 'page');
  const pageSizeRaw = query.pageSize === undefined ? 20 : positiveInt(query.pageSize, 'pageSize');
  const pageSize = Math.min(pageSizeRaw, 100);
  return { page, pageSize };
}

/** 白名单枚举校验。 */
export function oneOf<T extends string>(value: unknown, allowed: readonly T[], field: string): T {
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    throw errors.invalidParam(`${field} 必须是 ${allowed.join(' / ')} 之一`);
  }
  return value as T;
}

/** 可选枚举：未提供时返回默认值。 */
export function optionalOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string,
  fallback: T,
): T {
  if (value === undefined) return fallback;
  return oneOf(value, allowed, field);
}
