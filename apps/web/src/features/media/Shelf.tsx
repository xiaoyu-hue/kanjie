// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { MediaCard } from './MediaCard';
import type { MediaItem } from '@/api/types';
import './media.css';

export interface ShelfProps {
  title: string;
  items: MediaItem[];
  onOpen?: (item: MediaItem) => void;
}

/** 横滑货架。CSS scroll-snap 提供惯性吸附；overscroll-behavior 阻止动量传给页面。 */
export function Shelf({ title, items, onOpen }: ShelfProps): React.ReactNode {
  return (
    <section className="kj-shelf" aria-label={title}>
      <h2 className="kj-shelf__title">{title}</h2>
      <div className="kj-shelf__track">
        {items.map((item) => (
          <MediaCard key={item.id} item={item} onOpen={onOpen} />
        ))}
      </div>
    </section>
  );
}
