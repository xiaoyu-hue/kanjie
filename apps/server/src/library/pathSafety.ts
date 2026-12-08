// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import path from 'node:path';

/** 客户端传入的相对路径校验：拒绝绝对路径、空段、以及任何 .. 穿越（含 Windows 分隔符与编码形式）。 */
export function assertSafeRelative(relative: string): void {
  if (typeof relative !== 'string' || relative.length === 0) {
    throw new Error('INVALID_PATH');
  }
  if (path.isAbsolute(relative) || /^[a-zA-Z]:[\\/]/.test(relative)) {
    throw new Error('INVALID_PATH');
  }
  const decoded = safeDecode(relative);
  const segments = decoded.split(/[\\/]+/);
  if (segments.some((seg) => seg === '..')) throw new Error('INVALID_PATH');
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** 相对路径 → 绝对路径，并二次校验前缀确实落在媒体根目录内。 */
export function resolveSafePath(mediaRoot: string, relative: string): string {
  assertSafeRelative(relative);
  const root = path.resolve(mediaRoot);
  const full = path.resolve(root, relative);
  if (full !== root && !full.startsWith(root + path.sep)) {
    throw new Error('INVALID_PATH');
  }
  return full;
}

/** 绝对路径 → 相对路径（仅当位于媒体根目录内），否则拒绝。 */
export function toRelativePath(mediaRoot: string, absolute: string): string {
  const root = path.resolve(mediaRoot);
  const full = path.resolve(absolute);
  if (full !== root && !full.startsWith(root + path.sep)) {
    throw new Error('INVALID_PATH');
  }
  return path.relative(root, full).split(path.sep).join('/');
}
