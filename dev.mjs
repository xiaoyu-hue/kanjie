// 并行启动前端与后端，统一前缀输出，任一异常退出则全部终止。
// 使用 Node 内置能力，不引入额外进程管理依赖。
import { spawn } from 'node:child_process';

const tasks = [
  { name: 'web', cmd: 'npm', args: ['run', 'dev', '--workspace', '@kanjie/web'], color: '\x1b[36m' },
  { name: 'server', cmd: 'npm', args: ['run', 'dev', '--workspace', '@kanjie/server'], color: '\x1b[33m' },
];

const children = [];
let stopping = false;

function stop(signal = 'SIGTERM') {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (!child.killed) child.kill(signal);
  }
}

for (const { name, cmd, args, color } of tasks) {
  const child = spawn(cmd, args, {
    stdio: ['inherit', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
  });
  children.push(child);
  const prefix = `${color}[${name}]\x1b[0m `;
  for (const stream of [child.stdout, child.stderr]) {
    stream.setEncoding('utf8');
    stream.on('data', (chunk) => {
      for (const line of chunk.split('\n')) {
        if (line.trim()) process.stdout.write(prefix + line + '\n');
      }
    });
  }
  child.on('exit', (code) => {
    process.stdout.write(`${prefix}进程退出（code=${code}）\n`);
    if (code !== 0 && !stopping) stop();
  });
  child.on('error', (err) => {
    process.stderr.write(`${prefix}启动失败：${err.message}\n`);
    stop();
  });
}

process.on('SIGINT', () => stop('SIGINT'));
process.on('SIGTERM', () => stop('SIGTERM'));
