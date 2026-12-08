// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { ArrowLeft, Search, Settings2 } from 'lucide-react';
import { LiquidGlass } from '@/features/glass/LiquidGlass';
import './header.css';

export interface AppHeaderProps {
  /** 视觉标题；语义标题仍由各页面自己的 h1 承担，避免重复 h1。 */
  title: string;
  /** tabs：显示搜索与设置入口；sub：显示返回。 */
  variant: 'tabs' | 'sub';
  onSearch?: () => void;
  onSettings?: () => void;
  onBack?: () => void;
}

/** 全局顶栏：固定顶部并避让刘海区，标题 + 一级操作。 */
export function AppHeader({ title, variant, onSearch, onSettings, onBack }: AppHeaderProps): React.ReactNode {
  return (
    <header className="kj-header">
      <LiquidGlass radius={0} className="kj-header__glass">
        <div className="kj-header__inner">
          {variant === 'sub' ? (
            <button type="button" className="kj-header__btn" onClick={onBack} aria-label="返回">
              <ArrowLeft size={20} />
            </button>
          ) : null}
          <div className="kj-header__title">{title}</div>
          {variant === 'tabs' ? (
            <div className="kj-header__actions">
              {onSearch ? (
                <button type="button" className="kj-header__btn" onClick={onSearch} aria-label="搜索">
                  <Search size={20} />
                </button>
              ) : null}
              {onSettings ? (
                <button type="button" className="kj-header__btn" onClick={onSettings} aria-label="设置">
                  <Settings2 size={20} />
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </LiquidGlass>
    </header>
  );
}
