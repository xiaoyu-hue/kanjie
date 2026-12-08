import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

export type ThemeMode = 'system' | 'light' | 'dark';
export type AccentKind = 'amber' | 'crimson';

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  accent: AccentKind;
  setAccent: (kind: AccentKind) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = 'kanjie.theme';
const ACCENT_KEY = 'kanjie.accent';

function readStored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return allowed.includes(value as T) ? (value as T) : fallback;
  } catch {
    return fallback;
  }
}

/** 应用主题到 <html>。切换用 View Transition 避免闪烁，不支持时直接切换。 */
function applyTheme(theme: ThemeMode, accent: AccentKind, animated = true): void {
  const root = document.documentElement;
  const write = () => {
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);
    if (accent === 'crimson') root.setAttribute('data-accent', 'crimson');
    else root.removeAttribute('data-accent');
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

  const firstRun = useRef(true);
  useEffect(() => {
    // 首次由 main.tsx 已同步应用，这里不重复做动画 transition
    applyTheme(theme, accent, !firstRun.current);
    firstRun.current = false;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
      localStorage.setItem(ACCENT_KEY, accent);
    } catch {
      // 隐私模式下 localStorage 不可写，忽略即可，不影响本次会话
    }
  }, [theme, accent]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme: setThemeState,
      accent,
      setAccent: setAccentState,
    }),
    [theme, accent],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme 必须在 ThemeProvider 内使用');
  return ctx;
}
