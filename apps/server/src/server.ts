// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import fs from 'node:fs';
import { buildApp } from './app.js';
import { loadConfig } from './config.js';
import { initDatabase } from './db/index.js';

/** 进程入口：仅负责读取配置、初始化数据目录、启动监听。 */
async function main(): Promise<void> {
  const config = loadConfig();
  fs.mkdirSync(config.mediaRoot, { recursive: true });
  initDatabase(config.dbPath);
  const app = await buildApp();

  await app.listen({ port: config.port, host: config.host });
}

main().catch((error: unknown) => {
  console.error('服务启动失败：', error);
  process.exit(1);
});
