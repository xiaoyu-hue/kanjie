// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import fs from 'node:fs';
import path from 'node:path';
import { buildApp } from './app.js';
import { loadConfig } from './config.js';
import { initDatabase } from './db/index.js';
import { restoreDemoData } from './demo-seed.js';

/** 进程入口：仅负责读取配置、初始化数据目录、启动监听。 */
async function main(): Promise<void> {
  const config = loadConfig();
  fs.mkdirSync(config.mediaRoot, { recursive: true });
  const db = initDatabase(config.dbPath);

  // 无状态平台重启后自动恢复演示数据（本地已有数据时跳过）
  const rootDir = path.resolve(import.meta.dirname, '../../..');
  restoreDemoData(db, { demoDir: path.join(rootDir, 'demo'), mediaRoot: config.mediaRoot });

  const app = await buildApp();
  await app.listen({ port: config.port, host: config.host });
}

main().catch((error: unknown) => {
  console.error('服务启动失败：', error);
  process.exit(1);
});
