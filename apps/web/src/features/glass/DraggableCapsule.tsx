// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { useDraggable } from '@dnd-kit/core';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { LiquidGlass } from './LiquidGlass';

export interface DraggableCapsuleProps {
  id: string;
  children: ReactNode;
  className?: string;
}

/**
 * 可拖动玻璃胶囊：dnd-kit 负责拖拽交互（含触屏、键盘），
 * Motion 在释放后给一个克制的弹簧回弹反馈。胶囊材质复用 LiquidGlass。
 */
export function DraggableCapsule({ id, children, className = '' }: DraggableCapsuleProps): ReactNode {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id });

  const x = transform?.x ?? 0;
  const y = transform?.y ?? 0;

  return (
    <motion.div
      ref={setNodeRef}
      layout
      animate={{ x, y }}
      transition={isDragging ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 34, mass: 0.7 }}
      className={`kj-capsule ${isDragging ? 'kj-capsule--dragging' : ''} ${className}`}
      style={{ touchAction: 'none' }}
      {...listeners}
      {...attributes}
    >
      <LiquidGlass radius={999} floating className="kj-capsule__glass">
        {children}
      </LiquidGlass>
    </motion.div>
  );
}
