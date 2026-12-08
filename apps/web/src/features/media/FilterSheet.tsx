// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { X } from 'lucide-react';
import { useEffect } from 'react';
import { LiquidGlass } from '@/features/glass/LiquidGlass';
import './media.css';

export interface FilterGroup {
  name: string;
  children: string[];
}

export interface FilterSheetProps {
  open: boolean;
  groups: FilterGroup[];
  active: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}

/** 底部分类筛选抽屉：移动端收纳两级分类，选中即关闭。 */
export function FilterSheet({ open, groups, active, onSelect, onClose }: FilterSheetProps): React.ReactNode {
  // ESC 关闭 + 打开时锁背景滚动
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  const choose = (value: string) => { onSelect(value); onClose(); };

  return (
    <div className="kj-sheet" role="presentation">
      <div className="kj-sheet__scrim" onClick={onClose} aria-hidden="true" />
      <div className="kj-sheet__panel" role="dialog" aria-modal="true" aria-label="筛选分类">
        <LiquidGlass radius={16} className="kj-sheet__glass">
          <div className="kj-sheet__inner">
            <div className="kj-sheet__head">
              <h2 className="kj-sheet__title">筛选</h2>
              <button type="button" className="kj-sheet__close" onClick={onClose} aria-label="关闭筛选">
                <X size={20} />
              </button>
            </div>
            <div className="kj-sheet__body">
              <button type="button" className="kj-sheet__item" data-active={active === '全部'} onClick={() => choose('全部')}>
                全部
              </button>
              {groups.map((group) => (
                <section key={group.name} className="kj-sheet__group">
                  <h3 className="kj-sheet__group-title">{group.name}</h3>
                  <div className="kj-sheet__items">
                    {group.children.map((child) => (
                      <button
                        type="button"
                        key={child}
                        className="kj-sheet__item"
                        data-active={active === child}
                        onClick={() => choose(child)}
                      >
                        {child}
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </LiquidGlass>
      </div>
    </div>
  );
}
