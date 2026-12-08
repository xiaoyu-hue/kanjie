// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import { ThemeProvider } from './ThemeProvider';
import '@/styles/global.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
  },
});

// 首帧前同步应用已保存的主题，避免白闪（FOUC）
(function applyInitialTheme() {
  try {
    const t = localStorage.getItem('kanjie.theme');
    const a = localStorage.getItem('kanjie.accent');
    const g = localStorage.getItem('kanjie.glass');
    const root = document.documentElement;
    if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t);
    if (a === 'crimson') root.setAttribute('data-accent', 'crimson');
    // 玻璃档位：standard 为默认；off / ultra 首帧即落下，避免闪烁
    root.setAttribute('data-glass', g === 'off' || g === 'ultra' ? g : 'standard');
  } catch {
    /* 隐私模式忽略 */
  }
})();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
);
