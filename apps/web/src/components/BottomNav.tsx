// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { BookOpen, Clapperboard, Compass, UserRound } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { LiquidGlass } from '@/features/glass/LiquidGlass';
import './bottom-nav.css';

export type TabName = 'home' | 'library' | 'following' | 'profile';

export const tabs: Array<{ key: TabName; label: string; icon: typeof Compass }> = [
  { key: 'home', label: '发现', icon: Compass },
  { key: 'library', label: '资料库', icon: BookOpen },
  { key: 'following', label: '追剧', icon: Clapperboard },
  { key: 'profile', label: '我的', icon: UserRound },
];

export interface BottomNavProps {
  tab: TabName;
  onChange: (tab: TabName) => void;
}

/**
 * 底部主导航（酷安同款质感）：
 * - 按住某个 tab，上方冒出放大的液态玻璃透镜（含彩边）；松手阻尼弹簧回弹消失。
 * - 切换时高亮指示器用弹簧过冲、吸附归位，而非匀速滑动。
 * - 尊重 prefers-reduced-motion：关闭弹簧与透镜动画。
 */
export function BottomNav({ tab, onChange }: BottomNavProps): ReactNode {
  const [pressed, setPressed] = useState<TabName | null>(null);
  const activeIndex = tabs.findIndex((t) => t.key === tab);

  const release = () => setPressed(null);

  return (
    <nav className="kj-tabbar" aria-label="主导航">
      <LiquidGlass radius={0} className="kj-tabbar__glass">
        <div className="kj-tabbar__inner">
          {/* 高亮指示器：跟随 active，弹簧过冲后吸附 */}
          <motion.span
            className="kj-tabbar__indicator"
            aria-hidden="true"
            animate={{ x: `${activeIndex * 100}%` }}
            transition={{ type: 'spring', stiffness: 520, damping: 24, mass: 0.7 }}
          />

          {tabs.map(({ key, label, icon: Icon }) => {
            const isPressed = pressed === key;
            return (
              <button
                type="button"
                key={key}
                className="kj-tab"
                data-active={tab === key}
                aria-current={tab === key ? 'page' : undefined}
                onClick={() => onChange(key)}
                onPointerDown={() => setPressed(key)}
                onPointerUp={release}
                onPointerCancel={release}
                onPointerLeave={release}
                onBlur={release}
              >
                {/* 按住冒出的玻璃透镜：放大图标 + 彩边，松手 spring 回弹消失 */}
                <AnimatePresence>
                  {isPressed && (
                    <motion.span
                      className="kj-tabbar__lens"
                      aria-hidden="true"
                      initial={{ opacity: 0, y: 18, scale: 0.55 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 12, scale: 0.6 }}
                      transition={{ type: 'spring', stiffness: 460, damping: 17, mass: 0.6 }}
                    >
                      <span className="kj-tabbar__lens-rim" />
                      <LiquidGlass radius={999} floating className="kj-tabbar__lens-glass">
                        <Icon size={26} aria-hidden="true" />
                      </LiquidGlass>
                    </motion.span>
                  )}
                </AnimatePresence>

                <motion.span
                  className="kj-tab__icon"
                  animate={{ scale: isPressed ? 0.88 : 1 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 20 }}
                >
                  <Icon size={20} aria-hidden="true" />
                </motion.span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </LiquidGlass>
    </nav>
  );
}
