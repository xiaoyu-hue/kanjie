// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

/**
 * 横屏全屏工具。
 *
 * 浏览器约束（如实说明）：
 * - 全屏必须用户手势触发（点击按钮），不能在页面加载时自动调用。
 * - `screen.orientation.lock('landscape')` 多数移动端浏览器要求先进入全屏，
 *   且 iOS Safari 完全不支持该 API。因此锁横屏失败时静默退化——
 *   此时仍是全屏，用户可手动旋转设备，不影响观看。
 */

/** 进入横屏全屏：先请求全屏，再尝试锁定横屏方向。 */
export async function enterLandscapeFullscreen(element: HTMLElement): Promise<void> {
  if (!document.fullscreenElement) {
    try {
      await element.requestFullscreen();
    } catch {
      // 全屏被拒绝（如浏览器策略），直接返回，不抛出打扰用户
      return;
    }
  }
  const orientation = screen.orientation as ScreenOrientation | undefined;
  if (orientation && typeof orientation.lock === 'function') {
    try {
      await orientation.lock('landscape');
    } catch {
      // iOS Safari 等不支持方向锁，保持全屏即可
    }
  }
}

/** 退出全屏并解除方向锁。 */
export async function exitLandscapeFullscreen(): Promise<void> {
  const orientation = screen.orientation as ScreenOrientation | undefined;
  if (orientation && typeof orientation.unlock === 'function') {
    try {
      orientation.unlock();
    } catch {
      // 忽略：未锁定或不支持时无需处理
    }
  }
  if (document.fullscreenElement) {
    try {
      await document.exitFullscreen();
    } catch {
      // 忽略：已退出或被拒绝
    }
  }
}

/** 当前是否处于全屏（含用户手动进入的全屏）。 */
export function isFullscreen(): boolean {
  return Boolean(document.fullscreenElement);
}
