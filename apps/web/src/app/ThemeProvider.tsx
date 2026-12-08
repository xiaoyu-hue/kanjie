// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

export type ThemeMode = 'system' | 'light' | 'dark';
export type AccentKind = 'amber' | 'crimson';
/** 玻璃档位：关闭（纯色）/ 标准（轻模糊）/ 极致（模糊 + SVG 折射）。由用户自选，系统不自动降级。 */
export type GlassLevel = 'off' | 'standard' | 'ultra';

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  accent: AccentKind;
  setAccent: (kind: AccentKind) => void;
  glass: GlassLevel;
  setGlass: (level: GlassLevel) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = 'kanjie.theme';
const ACCENT_KEY = 'kanjie.accent';
const GLASS_KEY = 'kanjie.glass';

function readStored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return allowed.includes(value as T) ? (value as T) : fallback;
  } catch {
    return fallback;
  }
}

/** 应用主题到 <html>。切换用 View Transition 避免闪烁，不支持时直接切换。 */
function applyTheme(theme: ThemeMode, accent: AccentKind, glass: GlassLevel, animated = true): void {
  const root = document.documentElement;
  const write = () => {
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);
    if (accent === 'crimson') root.setAttribute('data-accent', 'crimson');
    else root.removeAttribute('data-accent');
    // 玻璃档位始终落到 data-glass，CSS 与 LiquidGlass 都据此渲染
    root.setAttribute('data-glass', glass);
  };
  if (!animated) {
    write();
    return;
  }
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { finished: Promise<void>; skipTransition: () => void };
  };
  if (doc.startViewTransition) {
    try {
      const transition = doc.startViewTransition(write);
      // 连续切换时上一个 transition 被跳过，其 finished 会 reject；不处理会变成未捕获错误
      transition.finished.catch(() => {});
    } catch {
      write();
    }
  } else write();
}

export function ThemeProvider({ children }: { children: ReactNode }): ReactNode {
  const [theme, setThemeState] = useState<ThemeMode>(() => readStored(STORAGE_KEY, ['system', 'light', 'dark'], 'system'));
  const [accent, setAccentState] = useState<AccentKind>(() => readStored(ACCENT_KEY, ['amber', 'crimson'], 'amber'));
  const [glass, setGlassState] = useState<GlassLevel>(() => readStored(GLASS_KEY, ['off', 'standard', 'ultra'], 'standard'));

  const firstRun = useRef(true);
  useEffect(() => {
    // 首次由 main.tsx 已同步应用，这里不重复做动画 transition
    applyTheme(theme, accent, glass, !firstRun.current);
    firstRun.current = false;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
      localStorage.setItem(ACCENT_KEY, accent);
      localStorage.setItem(GLASS_KEY, glass);
    } catch {
      // 隐私模式下 localStorage 不可写，忽略即可，不影响本次会话
    }
  }, [theme, accent, glass]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme: setThemeState,
      accent,
      setAccent: setAccentState,
      glass,
      setGlass: setGlassState,
    }),
    [theme, accent, glass],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme 必须在 ThemeProvider 内使用');
  return ctx;
}
