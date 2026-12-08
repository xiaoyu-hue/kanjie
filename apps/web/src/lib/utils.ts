// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** 合并条件类名并消解 Tailwind 冲突类。不依赖第三方 cn 包。 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
