import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft, Check, List, Maximize2, Pause, Play, Settings2,
  SkipBack, SkipForward, Subtitles, Sun, Volume2, X,
} from 'lucide-react';
import type { MediaItem } from '@/features/media/mockData';
import '../pages.css';
import './player.css';

export interface PlayerPageProps {
  item: MediaItem;
  /** 从详情页点选的集数；未传时默认第 12 集（预览数据）。 */
  episode?: number;
  onBack: () => void;
}

type Panel = 'episodes' | 'speed' | 'subtitles' | 'settings' | null;
type GestureKind = 'seek' | 'volume' | 'brightness' | null;
type Hud = { kind: GestureKind; label: string; value: string; ratio: number } | null;

const DURATION = 42 * 60 + 18;
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const SUBTITLES = ['关闭', '简体中文', '繁體中文', 'English', '双语'];
const QUALITIES = ['自动', '蓝光 1080P', '超清 720P', '高清 480P'];
const PANEL_TITLES: Record<Exclude<Panel, null>, string> = {
  episodes: '选集', speed: '播放速度', subtitles: '字幕', settings: '播放设置',
};

function fmt(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/**
 * 播放器：强制深色、手势可控（横滑进度 / 左半屏亮度 / 右半屏音量）、
 * 点击显隐控件、底部面板（选集 / 倍速 / 字幕 / 设置）。触屏不依赖 hover。
 */
export function PlayerPage({ item, episode = 12, onBack }: PlayerPageProps): ReactNode {
  const [playing, setPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(38 * 60);
  const [currentEpisode, setCurrentEpisode] = useState(episode);
  const [speed, setSpeed] = useState(1);
  const [subtitle, setSubtitle] = useState('简体中文');
  const [quality, setQuality] = useState('自动');
  const [skipIntro, setSkipIntro] = useState(true);
  const [volume, setVolume] = useState(0.7);
  const [brightness, setBrightness] = useState(0.85);
  const [controls, setControls] = useState(true);
  const [panel, setPanel] = useState<Panel>(null);
  const [hud, setHud] = useState<Hud>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<{
    x: number; y: number; value: number; kind: GestureKind;
    w: number; h: number; left: number; moved: boolean;
  } | null>(null);
  const hudTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 模拟播放推进（P2 接真实视频元素后替换为 timeupdate）
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setCurrentTime((t) => (t + speed >= DURATION ? DURATION : t + speed));
    }, 1000);
    return () => clearInterval(id);
  }, [playing, speed]);

  // 播放时控件_autohide；面板打开时保持显示
  useEffect(() => {
    if (!playing || panel || !controls) return;
    const id = setTimeout(() => setControls(false), 3500);
    return () => clearTimeout(id);
  }, [playing, controls, panel]);

  useEffect(() => () => {
    if (hudTimer.current) clearTimeout(hudTimer.current);
  }, []);

  const showHud = (next: Hud) => {
    setHud(next);
    if (hudTimer.current) clearTimeout(hudTimer.current);
    if (next) hudTimer.current = setTimeout(() => setHud(null), 900);
  };

  const selectEpisode = (n: number) => {
    setCurrentEpisode(n);
    setCurrentTime(0);
    setPanel(null);
    setPlaying(true);
    setControls(true);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    gesture.current = {
      x: e.clientX, y: e.clientY, value: 0, kind: null,
      w: rect.width, h: rect.height, left: rect.left, moved: false,
    };
    stage.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;

    if (!g.kind) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      g.moved = true;
      if (Math.abs(dx) > Math.abs(dy)) {
        g.kind = 'seek';
        g.value = currentTime;
      } else {
        g.kind = e.clientX - g.left < g.w / 2 ? 'brightness' : 'volume';
        g.value = g.kind === 'brightness' ? brightness : volume;
      }
    }

    if (g.kind === 'seek') {
      const next = clamp(g.value + (dx / g.w) * DURATION * 1.5, 0, DURATION);
      setCurrentTime(next);
      showHud({ kind: 'seek', label: '进度', value: `${fmt(next)} / ${fmt(DURATION)}`, ratio: next / DURATION });
    } else if (g.kind === 'brightness') {
      const next = clamp(g.value - dy / g.h, 0, 1);
      setBrightness(next);
      showHud({ kind: 'brightness', label: '亮度', value: `${Math.round(next * 100)}%`, ratio: next });
    } else {
      const next = clamp(g.value - dy / g.h, 0, 1);
      setVolume(next);
      showHud({ kind: 'volume', label: '音量', value: `${Math.round(next * 100)}%`, ratio: next });
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g) return;
    if (!g.moved) setControls((v) => !v);
    else setControls(true);
    gesture.current = null;
    try { stageRef.current?.releasePointerCapture(e.pointerId); } catch { /* 指针已释放 */ }
  };

  const toggleFullscreen = async () => {
    const el = document.querySelector('.kj-player');
    try {
      if (!document.fullscreenElement) await el?.requestFullscreen?.();
      else await document.exitFullscreen?.();
    } catch { /* WebView 可能不支持全屏，忽略 */ }
  };

  const seekByClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCurrentTime(clamp(((e.clientX - rect.left) / rect.width) * DURATION, 0, DURATION));
  };

  const pct = (currentTime / DURATION) * 100;
  const showUi = controls || panel !== null;

  return (
    <main className={`kj-player ${showUi ? 'kj-player--show' : ''}`}>
      <h1 className="kj-visually-hidden">正在播放：{item.title} 第 {currentEpisode} 集</h1>

      {/* 手势层：铺满播放器，touch-action:none 让横滑/竖滑不被页面滚动抢走 */}
      <div
        className="kj-player__stage"
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div
          className="kj-player__screen"
          style={{ backgroundColor: item.tone, filter: `brightness(${0.6 + brightness * 0.4})` }}
        >
          <span className="kj-player__screen-title">{item.title}</span>
          <span className="kj-player__screen-ep">第 {currentEpisode} 集</span>
        </div>
      </div>

      {/* 控件层：默认透明，点击画面显隐；按钮自身可点 */}
      <div className="kj-player__ui">
        <div className="kj-player__top">
          <button type="button" className="kj-player__btn" onClick={onBack} aria-label="返回">
            <ArrowLeft size={22} />
          </button>
          <span className="kj-player__top-title">{item.title} · 第 {currentEpisode} 集</span>
          <button type="button" className="kj-player__btn" onClick={() => setPanel('settings')} aria-label="播放设置">
            <Settings2 size={20} />
          </button>
        </div>

        <button
          type="button"
          className="kj-player__center-play"
          onClick={() => setPlaying((v) => !v)}
          aria-label={playing ? '暂停' : '播放'}
        >
          {playing ? <Pause size={30} fill="currentColor" /> : <Play size={30} fill="currentColor" />}
        </button>

        {hud && (
          <div className="kj-player__hud" aria-live="polite">
            <span className="kj-player__hud-label">
              {hud.kind === 'brightness' && <Sun size={16} />}
              {hud.kind === 'volume' && <Volume2 size={16} />}
              {hud.kind === 'seek' && '进度'}
              <span>{hud.kind === 'seek' ? '' : hud.label}</span>
            </span>
            <strong>{hud.value}</strong>
            <span className="kj-player__hud-track"><span style={{ width: `${hud.ratio * 100}%` }} /></span>
          </div>
        )}

        <div className="kj-player__bottom">
          <div
            className="kj-player__seekbar"
            onClick={seekByClick}
            role="slider"
            tabIndex={0}
            aria-label="播放进度"
            aria-valuemin={0}
            aria-valuemax={DURATION}
            aria-valuenow={Math.round(currentTime)}
            aria-valuetext={`${fmt(currentTime)} / ${fmt(DURATION)}`}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') setCurrentTime((t) => clamp(t + 5, 0, DURATION));
              if (e.key === 'ArrowLeft') setCurrentTime((t) => clamp(t - 5, 0, DURATION));
            }}
          >
            <span className="kj-player__seek-fill" style={{ width: `${pct}%` }} />
            <span className="kj-player__seek-knob" style={{ left: `${pct}%` }} />
          </div>
          <div className="kj-player__time"><span>{fmt(currentTime)}</span><span>{fmt(DURATION)}</span></div>
          <div className="kj-player__actions">
            <button type="button" className="kj-player__btn" onClick={() => setPlaying((v) => !v)} aria-label={playing ? '暂停' : '播放'}>
              {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
            </button>
            <button type="button" className="kj-player__btn" onClick={() => setCurrentTime((t) => clamp(t - 10, 0, DURATION))} aria-label="后退 10 秒"><SkipBack size={19} /></button>
            <button type="button" className="kj-player__btn" onClick={() => setCurrentTime((t) => clamp(t + 10, 0, DURATION))} aria-label="前进 10 秒"><SkipForward size={19} /></button>
            <button type="button" className="kj-player__btn" onClick={() => setVolume((v) => (v > 0 ? 0 : 0.7))} aria-label="静音切换"><Volume2 size={19} /></button>
            <button type="button" className="kj-player__btn kj-player__btn--text" onClick={() => setPanel('speed')} aria-label={`倍速 ${speed}x`}>{speed}x</button>
            <button type="button" className="kj-player__btn" onClick={() => setPanel('episodes')} aria-label="选集"><List size={20} /></button>
            <button type="button" className="kj-player__btn" onClick={() => setPanel('subtitles')} aria-label="字幕"><Subtitles size={20} /></button>
            <button type="button" className="kj-player__btn" onClick={toggleFullscreen} aria-label="全屏"><Maximize2 size={19} /></button>
          </div>
        </div>
      </div>

      {/* 面板层：遮罩点击关闭，面板从底部升起 */}
      {panel && (
        <>
          <div className="kj-player__scrim" onClick={() => setPanel(null)} aria-hidden="true" />
          <div className="kj-player__sheet" role="dialog" aria-label={PANEL_TITLES[panel]}>
            <div className="kj-player__sheet-head">
              <h2>{PANEL_TITLES[panel]}</h2>
              <button type="button" className="kj-player__btn" onClick={() => setPanel(null)} aria-label="关闭"><X size={20} /></button>
            </div>
            <div className="kj-player__sheet-body">
              {panel === 'episodes' && (
                <div className="kj-player__episodes">
                  {Array.from({ length: 24 }, (_, i) => i + 1).map((n) => (
                    <button
                      type="button"
                      key={n}
                      className="kj-player__episode"
                      data-current={n === currentEpisode}
                      data-watched={n < currentEpisode}
                      onClick={() => selectEpisode(n)}
                      aria-label={`第 ${n} 集${n === currentEpisode ? '（当前）' : ''}${n < currentEpisode ? '（已看）' : ''}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              )}
              {panel === 'speed' && SPEEDS.map((s) => (
                <button type="button" key={s} className="kj-player__option" data-selected={s === speed} onClick={() => { setSpeed(s); setPanel(null); }}>
                  <span>{s}x{s === 1 ? ' · 正常' : ''}</span>{s === speed && <Check size={18} />}
                </button>
              ))}
              {panel === 'subtitles' && SUBTITLES.map((s) => (
                <button type="button" key={s} className="kj-player__option" data-selected={s === subtitle} onClick={() => { setSubtitle(s); setPanel(null); }}>
                  <span>{s}</span>{s === subtitle && <Check size={18} />}
                </button>
              ))}
              {panel === 'settings' && (
                <>
                  <p className="kj-player__group-label">画质</p>
                  {QUALITIES.map((q) => (
                    <button type="button" key={q} className="kj-player__option" data-selected={q === quality} onClick={() => setQuality(q)}>
                      <span>{q}</span>{q === quality && <Check size={18} />}
                    </button>
                  ))}
                  <p className="kj-player__group-label">播放偏好</p>
                  <button type="button" className="kj-player__option" data-selected={skipIntro} onClick={() => setSkipIntro((v) => !v)} aria-pressed={skipIntro}>
                    <span>自动跳过片头</span><span className="kj-player__switch" data-on={skipIntro} />
                  </button>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </main>
  );
}
