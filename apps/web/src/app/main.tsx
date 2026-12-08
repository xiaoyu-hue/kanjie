import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ThemeProvider } from './ThemeProvider';
import '@/styles/global.css';

// 首帧前同步应用已保存的主题，避免白闪（FOUC）
(function applyInitialTheme() {
  try {
    const t = localStorage.getItem('kanjie.theme');
    const a = localStorage.getItem('kanjie.accent');
    const root = document.documentElement;
    if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t);
    if (a === 'crimson') root.setAttribute('data-accent', 'crimson');
  } catch {
    /* 隐私模式忽略 */
  }
})();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>,
);
