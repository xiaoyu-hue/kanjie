// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  createDisplacementMap,
  prefersReducedEffects,
  supportsBackdropRefraction,
} from './refraction';
import './glass.css';

export interface LiquidGlassProps {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** 圆角（px）；用 999 得到胶囊。默认 12。 */
  radius?: number;
  /** 折射带宽度（px）。默认取短边 30%，上限 36。 */
  depth?: number;
  /** 色散强度 0–1。默认 0.6（红比蓝多弯约 12%）。 */
  dispersion?: number;
  /** 是否为浮动控件（导航胶囊、控制浮层）——影响阴影层级。 */
  floating?: boolean;
}

type Mode = 'refract' | 'frost';

/**
 * 液态玻璃容器：唯一允许定义玻璃材质的地方。
 * Chromium 且非移动端、用户未要求减少效果时启用真实折射；其余优雅降级为毛玻璃。
 */
export function LiquidGlass({
  children,
  className = '',
  style,
  radius = 12,
  depth,
  dispersion = 0.6,
  floating = false,
}: LiquidGlassProps): ReactNode {
  const ref = useRef<HTMLDivElement>(null);
  const rawId = useId().replace(/:/g, '');
  const [mapUrl, setMapUrl] = useState<string | null>(null);
  const [shape, setShape] = useState({ w: 0, h: 0 });
  const [mode, setMode] = useState<Mode>('frost');

  // 决定渲染模式：由用户选择的玻璃档位主控（off/standard=frost, ultra=refract），
  // 叠加能力检测与可访问性。系统不自动降级——档位即用户意愿。
  // 监听 data-glass 属性变化，档位切换时所有玻璃实时重估。
  useEffect(() => {
    const decide = () => {
      const level = document.documentElement.getAttribute('data-glass') ?? 'standard';
      const wantsRefract = level === 'ultra' && supportsBackdropRefraction() && !prefersReducedEffects();
      setMode(wantsRefract ? 'refract' : 'frost');
    };
    decide();
    window.addEventListener('resize', decide, { passive: true });
    const observer = new MutationObserver(decide);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-glass'] });
    return () => {
      window.removeEventListener('resize', decide);
      observer.disconnect();
    };
  }, []);

  // 测量尺寸并生成位移贴图（仅折射模式）
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (!w || !h) return;
      setShape((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (mode !== 'refract' || !shape.w || !shape.h) return;
    const band = depth ?? Math.min(36, Math.min(shape.w, shape.h) * 0.3);
    const strength = Math.round(band * 0.5);
    setMapUrl(createDisplacementMap({ width: shape.w, height: shape.h, radius }, band, strength));
  }, [mode, shape, radius, depth]);

  const filterId = `kj-glass-${rawId}`;
  const split = (dispersion * 0.12).toFixed(3); // 三通道色散系数

  return (
    <div
      ref={ref}
      className={`kj-glass kj-glass--${mode} ${floating ? 'kj-glass--floating' : ''} ${className}`}
      style={
        {
          '--kj-glass-radius': `${radius}px`,
          ...(mode === 'refract' && mapUrl ? { '--kj-glass-filter': `url(#${filterId})` } : {}),
          ...style,
        } as CSSProperties
      }
    >
      {mode === 'refract' && mapUrl && (
        <svg className="kj-glass__defs" aria-hidden="true" width="0" height="0">
          <defs>
            <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
              <feImage href={mapUrl} x="0" y="0" width={shape.w} height={shape.h} preserveAspectRatio="none" result="map" />
              <feDisplacementMap in="SourceGraphic" in2="map" scale={split} xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </defs>
        </svg>
      )}
      <div className="kj-glass__tint" aria-hidden="true" />
      <div className="kj-glass__rim" aria-hidden="true" />
      <div className="kj-glass__content">{children}</div>
    </div>
  );
}
