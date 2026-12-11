// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import {
  ArrowRight, CircleAlert, CircleCheck, CircleOff, Droplets, LoaderCircle, Moon,
  RefreshCw, Sparkles, Sun, SunMoon, WandSparkles,
} from 'lucide-react';
import { useTheme, type AccentKind, type GlassLevel, type ThemeMode } from '@/app/ThemeProvider';
import { useLibraryScan } from '@/api/hooks';
import '../pages.css';

const themeOptions: Array<{ value: ThemeMode; label: string; icon: typeof Sun }> = [
  { value: 'system', label: '跟随系统', icon: SunMoon },
  { value: 'light', label: '浅色', icon: Sun },
  { value: 'dark', label: '深色', icon: Moon },
];

const accentOptions: Array<{ value: AccentKind; label: string; swatch: string }> = [
  { value: 'amber', label: '琥珀金', swatch: 'oklch(0.68 0.14 72)' },
  { value: 'crimson', label: '深红', swatch: 'oklch(0.62 0.17 18)' },
];

const glassOptions: Array<{ value: GlassLevel; label: string; desc: string; icon: typeof Droplets }> = [
  { value: 'off', label: '关闭', desc: '纯色界面，最快响应、省电', icon: CircleOff },
  { value: 'standard', label: '标准', desc: '轻模糊，日常使用（默认）', icon: Droplets },
  { value: 'ultra', label: '极致', desc: '折射高光，高性能设备', icon: Sparkles },
];

export interface SettingsPageProps {
  onSources: () => void;
}

/** 设置：主题 / 强调色 / 玻璃档位实时切换；媒体库扫描；源管理入口。 */
export function SettingsPage({ onSources }: SettingsPageProps): React.ReactNode {
  const { theme, setTheme, accent, setAccent, glass, setGlass } = useTheme();
  const { start, task, error, scanning } = useLibraryScan();

  return (
    <main className="kj-page">
      <header className="kj-page__header">
        <h1 className="kj-page__title">设置</h1>
      </header>
      <div className="kj-settings">
        <section className="kj-settings__group" aria-label="主题">
          <h2 className="kj-settings__label">主题</h2>
          <div className="kj-settings__row">
            {themeOptions.map(({ value, label, icon: Icon }) => (
              <button
                type="button"
                key={value}
                className="kj-settings__choice"
                data-active={theme === value}
                aria-pressed={theme === value}
                onClick={() => setTheme(value)}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="kj-settings__group" aria-label="强调色">
          <h2 className="kj-settings__label">强调色</h2>
          <div className="kj-settings__row">
            {accentOptions.map(({ value, label, swatch }) => (
              <button
                type="button"
                key={value}
                className="kj-settings__choice"
                data-active={accent === value}
                aria-pressed={accent === value}
                onClick={() => setAccent(value)}
              >
                <span className="kj-settings__swatch" style={{ backgroundColor: swatch }} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="kj-settings__group" aria-label="玻璃质感">
          <h2 className="kj-settings__label">玻璃质感</h2>
          <p className="kj-settings__hint">由你决定，系统不会自动降低效果。</p>
          <div className="kj-settings__glass-list">
            {glassOptions.map(({ value, label, desc, icon: Icon }) => (
              <button
                type="button"
                key={value}
                className="kj-settings__glass-option"
                data-active={glass === value}
                aria-pressed={glass === value}
                onClick={() => setGlass(value)}
              >
                <span className="kj-settings__glass-icon" aria-hidden="true"><Icon size={20} /></span>
                <span className="kj-settings__glass-text">
                  <strong>{label}</strong>
                  <small>{desc}</small>
                </span>
                <span className="kj-settings__glass-check" aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>

        <section className="kj-settings__group" aria-label="媒体库">
          <h2 className="kj-settings__label">媒体库</h2>
          <p className="kj-settings__hint">把视频文件放进媒体目录后，点下面的按钮扫描入库。</p>
          <button
            type="button"
            className="kj-profile__row kj-settings__scan-btn"
            disabled={scanning}
            aria-disabled={scanning}
            onClick={() => void start()}
          >
            {scanning ? <LoaderCircle size={18} className="kj-spin" aria-hidden="true" /> : <RefreshCw size={18} aria-hidden="true" />}
            <span>{scanning ? '正在扫描…' : '扫描媒体目录'}</span>
          </button>
          <div className="kj-settings__scan-feedback" role="status" aria-live="polite">
            {error && (
              <p className="kj-settings__scan-error"><CircleAlert size={16} aria-hidden="true" />{error}</p>
            )}
            {task?.status === 'done' && task.result && (
              <p className="kj-settings__scan-done">
                <CircleCheck size={16} aria-hidden="true" />
                扫描 {task.result.scanned} 个文件，新增 {task.result.mediaCreated} 部作品 / {task.result.episodesCreated} 集 / {task.result.subtitlesCreated} 条字幕
                {task.result.unmatched > 0 ? `，${task.result.unmatched} 个未识别` : ''}
              </p>
            )}
            {task?.status === 'failed' && (
              <p className="kj-settings__scan-error"><CircleAlert size={16} aria-hidden="true" />扫描失败：{task.error}</p>
            )}
          </div>
        </section>

        <section className="kj-settings__group" aria-label="片源">
          <h2 className="kj-settings__label">片源</h2>
          <button type="button" className="kj-profile__row" onClick={onSources}>
            <WandSparkles size={18} aria-hidden="true" />
            <span>管理外部源</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </section>
      </div>
    </main>
  );
}
