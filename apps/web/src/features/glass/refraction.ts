// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

/**
 * 液态玻璃折射的位移贴图生成器。
 * 参考 0kzh/glisse（MIT）的核心原理并按本项目需要精简：
 * 圆角矩形边缘产生梯度位移，模拟光经过玻璃边缘的弯折（折射率约 1.5）。
 * 位移贴图是灰度图：128 为不位移，亮/暗分别向两侧推移。
 */

export interface GlassShape {
  width: number;
  height: number;
  radius: number;
}

/** 圆角矩形有符号距离（内部为负），用于计算边缘带内的折射强度。 */
function roundedRectDistance(x: number, y: number, shape: GlassShape): number {
  const hw = shape.width / 2;
  const hh = shape.height / 2;
  const r = Math.min(shape.radius, hw, hh);
  const qx = Math.abs(x) - hw + r;
  const qy = Math.abs(y) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

/**
 * 生成一张位移贴图（data URL）。横向位移编码在 R 通道，纵向在 G 通道。
 * depth：边缘折射带宽度（px）；strength：最大位移（px，换算到 0–255）。
 * 使用离屏 canvas 绘制，仅首次或尺寸变化时调用，结果由调用方缓存。
 */
export function createDisplacementMap(shape: GlassShape, depth: number, strength: number): string | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(shape.width));
  canvas.height = Math.max(1, Math.round(shape.height));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const image = ctx.createImageData(canvas.width, canvas.height);
  const hw = shape.width / 2;
  const hh = shape.height / 2;
  const band = Math.max(1, depth);
  const maxShift = Math.min(127, strength);

  for (let row = 0; row < canvas.height; row++) {
    for (let col = 0; col < canvas.width; col++) {
      const x = col + 0.5 - hw;
      const y = row + 0.5 - hh;
      const dist = roundedRectDistance(x, y, shape);
      const i = (row * canvas.width + col) * 4;

      if (dist >= 0 || dist <= -band) {
        // 边缘带之外不做位移：中性值 128
        image.data[i] = 128;
        image.data[i + 1] = 128;
        image.data[i + 2] = 128;
        image.data[i + 3] = 255;
        continue;
      }

      // 带内：越靠边缘弯折越强；方向取朝内的法线近似（用坐标相对中心的归一化方向）
      const t = -dist / band; // 1 在边缘，0 在带内侧
      const bend = t * t * (3 - 2 * t) * maxShift; // smoothstep
      const nx = hw > 0 ? x / hw : 0;
      const ny = hh > 0 ? y / hh : 0;
      image.data[i] = Math.round(128 - nx * bend);
      image.data[i + 1] = Math.round(128 - ny * bend);
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/** 浏览器是否支持对实时背景应用 SVG 滤镜折射（仅 Chromium 系可靠）。 */
export function supportsBackdropRefraction(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Chrom(?:e|ium)\//.test(navigator.userAgent);
}

/** 用户是否要求减少透明/动态效果——此时应降级，尊重可访问性偏好。 */
export function prefersReducedEffects(): boolean {
  if (typeof matchMedia === 'undefined') return false;
  return matchMedia(
    '(prefers-reduced-transparency: reduce), (prefers-reduced-motion: reduce), (prefers-contrast: more)',
  ).matches;
}

/** 移动端默认降级：背景滤镜在触屏设备上代价高且收益低。 */
export function isCompactViewport(): boolean {
  if (typeof matchMedia === 'undefined') return false;
  return matchMedia('(max-width: 767px)').matches;
}
