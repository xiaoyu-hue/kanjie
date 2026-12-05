import { buildApp } from './app.js';
import { loadConfig } from './config.js';

/** 进程入口：仅负责读取配置并启动监听。 */
async function main(): Promise<void> {
  const config = loadConfig();
  const app = await buildApp();

  await app.listen({ port: config.port, host: config.host });
}

main().catch((error: unknown) => {
  console.error('服务启动失败：', error);
  process.exit(1);
});
