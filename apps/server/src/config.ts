// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import path from 'node:path';

export interface AppConfig {
  port: number;
  host: string;
  mediaRoot: string;
  dbPath: string;
}

function readInt(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === '') return fallback;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/** 单一配置出口：所有环境变量在此读取与校验，其他模块不得直接读 process.env。 */
export function loadConfig(): AppConfig {
  // 源码位于 apps/server/src，向上三级到仓库根（data/ 与文档都在此）
  const rootDir = path.resolve(import.meta.dirname, '../../..');
  return {
    port: readInt(process.env.PORT, 3000),
    host: process.env.HOST ?? '127.0.0.1',
    mediaRoot: process.env.MEDIA_ROOT
      ? path.resolve(process.env.MEDIA_ROOT)
      : path.join(rootDir, 'data', 'media'),
    dbPath: process.env.DB_PATH
      ? path.resolve(process.env.DB_PATH)
      : path.join(rootDir, 'data', 'kanjie.db'),
  };
}
