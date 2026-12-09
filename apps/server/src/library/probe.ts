// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { execFileSync } from 'node:child_process';

export interface Dimensions {
  width: number;
  height: number;
}

/**
 * 用 ffprobe 读取视频流的真实宽高。
 * 只取第一个 video 流；无视频流、probe 失败或 ffprobe 缺失时返回 null，不抛错。
 * 调用方据此决定是否缓存，避免把探测失败写成 0。
 */
export function probeDimensions(absolutePath: string): Dimensions | null {
  try {
    const out = execFileSync('ffprobe', [
      '-v', 'error',
      '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height',
      '-of', 'json',
      absolutePath,
    ], { encoding: 'utf8', timeout: 15000, stdio: ['ignore', 'pipe', 'ignore'] });
    const parsed = JSON.parse(out) as { streams?: Array<{ width?: number; height?: number }> };
    const stream = parsed.streams?.[0];
    if (!stream || !Number.isInteger(stream.width) || !Number.isInteger(stream.height)) return null;
    const width = stream.width!;
    const height = stream.height!;
    if (width <= 0 || height <= 0) return null;
    return { width, height };
  } catch {
    return null;
  }
}

/** 把宽高归类为通俗分辨率标签，供前端展示"当前 720P"。 */
export function resolutionLabel(width: number, height: number): string {
  const h = height;
  if (h >= 2160) return '4K';
  if (h >= 1440) return '2K';
  if (h >= 1080) return '1080P';
  if (h >= 720) return '720P';
  if (h >= 480) return '480P';
  return `${width}×${height}`;
}
