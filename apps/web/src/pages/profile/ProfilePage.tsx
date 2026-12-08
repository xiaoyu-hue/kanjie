// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { ChevronRight, Clock3, Heart, Settings2 } from 'lucide-react';
import { MediaCard } from '@/features/media/MediaCard';
import { useProgress } from '@/api/hooks';
import type { MediaItem } from '@/api/types';
import '../pages.css';

export interface ProfilePageProps {
  onSettings: () => void;
  onOpen: (item: MediaItem) => void;
}

/** 我的：观看历史（真实进度）、收藏（待后端接口）、设置入口。 */
export function ProfilePage({ onSettings, onOpen }: ProfilePageProps): React.ReactNode {
  const { data: history = [], isLoading } = useProgress();

  return (
    <main className="kj-page">
      <header className="kj-page__header">
        <h1 className="kj-page__title">我的</h1>
        <p className="kj-page__subtitle">你的收藏与设置</p>
      </header>

      <section className="kj-profile-section" aria-label="观看历史">
        <h2 className="kj-profile-section__title"><Clock3 size={18} aria-hidden="true" /> 观看历史</h2>
        {isLoading ? (
          <p className="kj-page__subtitle kj-empty-hint">正在读取…</p>
        ) : history.length > 0 ? (
          <div className="kj-shelf__track">
            {history.map((item) => (
              <div className="kj-history-item" key={item.id}>
                <MediaCard item={item} onOpen={onOpen} size="shelf" />
                <span className="kj-history-item__date">{item.watchDate}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="kj-page__subtitle kj-empty-hint">还没有观看记录</p>
        )}
      </section>

      <section className="kj-profile-section" aria-label="我的收藏">
        <h2 className="kj-profile-section__title"><Heart size={18} aria-hidden="true" /> 我的收藏</h2>
        <p className="kj-page__subtitle kj-empty-hint">收藏功能将在后续版本开放</p>
      </section>

      <div className="kj-profile">
        <button type="button" className="kj-profile__row" onClick={onSettings}>
          <Settings2 size={20} aria-hidden="true" />
          <span>设置</span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
    </main>
  );
}
