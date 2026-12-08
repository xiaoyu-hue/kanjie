// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import type { MediaItem } from '@/api/types';
import './media.css';

export interface MediaCardProps {
  item: MediaItem;
  onOpen?: (item: MediaItem) => void;
  size?: 'shelf' | 'grid' | 'hero';
}

/** 影片卡片。封面用低饱和纯色块 + 片名，不使用花哨渐变（遵守审美红线）。 */
export function MediaCard({ item, onOpen, size = 'shelf' }: MediaCardProps): React.ReactNode {
  return (
    <button
      type="button"
      className={`kj-card kj-card--${size}`}
      onClick={() => onOpen?.(item)}
      aria-label={`${item.title}${item.category ? `，${item.category}` : ''}${item.year ? `，${item.year}` : ''}`}
    >
      <span className="kj-card__cover" style={{ backgroundColor: item.tone }}>
        <span className="kj-card__title">{item.title}</span>
        {item.year > 0 && <span className="kj-card__meta">{item.year}</span>}
      </span>
      {item.progress !== undefined && (
        <span className="kj-card__progress" aria-label={`已观看 ${Math.round(item.progress * 100)}%`}>
          <span className="kj-card__progress-fill" style={{ width: `${item.progress * 100}%` }} />
        </span>
      )}
      {item.episode && <span className="kj-card__episode">{item.episode}</span>}
    </button>
  );
}
