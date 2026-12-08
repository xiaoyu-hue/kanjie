// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import './media.css';

export interface Chip {
  key: string;
  label: string;
}

export interface ChipsRowProps {
  chips: Chip[];
  active: string;
  onChange: (key: string) => void;
  label: string;
}

/** 横向分类 chips：移动端可横滑，触摸热区达标。 */
export function ChipsRow({ chips, active, onChange, label }: ChipsRowProps): React.ReactNode {
  return (
    <div className="kj-chips" role="group" aria-label={label}>
      {chips.map((chip) => (
        <button
          type="button"
          key={chip.key}
          className="kj-chip"
          data-active={active === chip.key}
          aria-pressed={active === chip.key}
          onClick={() => onChange(chip.key)}
        >
          {chip.label}
        </button>
      ))}
    </div>
  );
}
