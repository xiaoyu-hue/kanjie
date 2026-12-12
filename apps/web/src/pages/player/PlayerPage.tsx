// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import Artplayer from 'artplayer';
import {
  ArrowLeft, Check, List, Pause, Play, RotateCw, Settings2,
  SkipBack, SkipForward, Subtitles, Sun, Volume2, X,
} from 'lucide-react';
import { enterLandscapeFullscreen, exitLandscapeFullscreen, isFullscreen } from './fullscreen';
import { api } from '@/api/client';
import {
  useMediaDetail, useReportProgress, useSubtitles, useSaveIntro,
} from '@/api/hooks';
import {
  detailToItem, resolutionLabel,
  type MediaItem, type EpisodeItem, type SubtitleTrack,
} from '@/api/types';
import '../pages.css';
import './player.css';

export interface PlayerPageProps {
  item: MediaItem;
  /** 从详情页点选的集数（episodeNo）；未传时用续播集或第一集。 */
  episode?: number;
  onBack: () => void;
}

type Panel = 'episodes' | 'speed' | 'subtitles' | 'settings' | null;
type GestureKind = 'seek' | 'volume' | 'brightness' | null;
type Hud = { kind: GestureKind; label: string; value: string; ratio: number } | null;

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const PANEL_TITLES: Record<Exclude<Panel, null>, string> = {
  episodes: '选集', speed: '播放速度', subtitles: '字幕', settings: '播放设置',
};

function fmt(sec: number): string {
  const s = Math.max(0, Math.round(sec || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** 播放器：ArtPlayer 真实解码（隐藏默认 UI），定制界面通过实例 API 控制。 */
export function PlayerPage({ item, episode, onBack }: PlayerPageProps): ReactNode {
  const { data: detail } = useMediaDetail(item.mediaId);
  const full = detail ? detailToItem(detail) : item;
  const episodes: EpisodeItem[] = full.episodes ?? [];

  // 确定当前集：优先传入的集号，其次续播集，最后第一集
  const initialEpisode =
    episodes.find((e) => e.episodeNo === episode) ??
    episodes.find((e) => e.id === item.episodeId) ??
    episodes[0];
  const [currentEpisodeId, setCurrentEpisodeId] = useState<number | undefined>(initialEpisode?.id);
  const currentEp = episodes.find((e) => e.id === currentEpisodeId);
  const currentNo = currentEp?.episodeNo ?? 1;

  const report = useReportProgress();
  const { data: subtitleTracks = [] } = useSubtitles(currentEpisodeId);
  const saveIntro = useSaveIntro(item.mediaId);

  // 片头秒数：详情带出的值优先，用户改后同步到这里
  const introSec = full.introEndSec ?? 0;
  const [introOverride, setIntroOverride] = useState<number | undefined>(undefined);
  const effectiveIntroSec = introOverride ?? introSec;
  const [skipIntro, setSkipIntro] = useState(true);

  const [playing, setPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [activeSubtitle, setActiveSubtitle] = useState<number | null>(null);
  const [volume, setVolume] = useState(0.7);
  const [brightness, setBrightness] = useState(0.85);
  const [controls, setControls] = useState(true);
  const [panel, setPanel] = useState<Panel>(null);
  const [hud, setHud] = useState<Hud>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const artRef = useRef<Artplayer | null>(null);
  const artBoxRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<HTMLElement>(null);
  const gesture = useRef<{
    x: number; y: number; value: number; kind: GestureKind;
    w: number; h: number; left: number; moved: boolean;
  } | null>(null);
  const hudTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastReport = useRef(0);

  // episodeId 确定后才初始化播放器；销毁重建保证切集干净
  useEffect(() => {
    if (!artBoxRef.current || currentEpisodeId === undefined) return;
    setReady(false);
    setFailed(false);
    const art = new Artplayer({
      container: artBoxRef.current,
      url: api.streamEpisodeUrl(currentEpisodeId),
      autoplay: true,
      playsInline: true,
      controls: [],
      setting: false,
      contextmenu: [],
      fullscreen: false,
      hotkey: false,
      volume: 0.7,
    });
    artRef.current = art;

    art.on('ready', () => {
      setReady(true);
      setDuration(art.duration || 0);
      // 续播定位 + 片头跳过：都在 ready 时直接取最新进度，避免依赖 useQuery 异步时序
      void api.getEpisodeProgress(currentEpisodeId).then((saved) => {
        let target = 0;
        if (
          saved && !saved.completed && saved.position_sec > 0 &&
          saved.position_sec < (art.duration || Infinity)
        ) {
          target = saved.position_sec;
        }
        // 片头跳过：未看过（无有效进度）且开启跳过时跳到片头结束点
        if (skipIntro && effectiveIntroSec > 0 && target < effectiveIntroSec && effectiveIntroSec < (art.duration || Infinity)) {
          target = effectiveIntroSec;
        }
        if (target > 0) {
          art.currentTime = target;
          setCurrentTime(target);
        }
      }).catch(() => {
        // 进度读取失败时仍尝试片头跳过
        if (skipIntro && effectiveIntroSec > 0 && effectiveIntroSec < (art.duration || Infinity)) {
          art.currentTime = effectiveIntroSec;
          setCurrentTime(effectiveIntroSec);
        }
      });
    });
    art.on('video:timeupdate', () => {
      setCurrentTime(art.currentTime || 0);
      if (art.duration) setDuration(art.duration);
      // 节流上报：每 5 秒一次
      const now = Date.now();
      if (art.currentTime > 1 && now - lastReport.current > 5000) {
        lastReport.current = now;
        report.mutate({
          episodeId: currentEpisodeId,
          positionSec: Math.floor(art.currentTime),
          durationSec: Math.floor(art.duration || 0),
        });
      }
    });
    art.on('play', () => setPlaying(true));
    art.on('pause', () => setPlaying(false));
    art.on('video:ended', () => {
      report.mutate({ episodeId: currentEpisodeId, positionSec: Math.floor(art.duration || 0), durationSec: Math.floor(art.duration || 0), completed: true });
      const idx = episodes.findIndex((e) => e.id === currentEpisodeId);
      const next = episodes[idx + 1];
      if (next) setCurrentEpisodeId(next.id);
      else onBack();
    });
    art.on('error', () => setFailed(true));

    return () => {
      art.destroy(true);
      artRef.current = null;
    };
    // 重建只由集 id 驱动；report/episodes/onBack 在闭包里取当次值即可
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentEpisodeId]);

  // 播放时控件自动收起；面板打开时保持显示
  useEffect(() => {
    if (!playing || panel || !controls) return;
    const id = setTimeout(() => setControls(false), 3500);
    return () => clearTimeout(id);
  }, [playing, controls, panel]);

  useEffect(() => () => {
    if (hudTimer.current) clearTimeout(hudTimer.current);
    if (subtitleBlobRef.current) URL.revokeObjectURL(subtitleBlobRef.current);
  }, []);

  const showHud = (next: Hud) => {
    setHud(next);
    if (hudTimer.current) clearTimeout(hudTimer.current);
    if (next) hudTimer.current = setTimeout(() => setHud(null), 900);
  };

  const togglePlay = () => {
    const art = artRef.current;
    if (!art) return;
    if (art.playing) art.pause();
    else void art.play();
  };

  const seekTo = (sec: number) => {
    const art = artRef.current;
    if (!art) return;
    const target = clamp(sec, 0, duration || 0);
    art.currentTime = target;
    setCurrentTime(target);
  };

  // 缺失分辨率的集数自动补探测一次（历史数据场景），避免画质面板长期显示"未知"
  const queryClient = useQueryClient();
  const probedRef = useRef<Set<number>>(new Set());
  useEffect(() => {
    if (!currentEp || (currentEp.width && currentEp.height)) return;
    if (probedRef.current.has(currentEp.id)) return;
    probedRef.current.add(currentEp.id);
    void api.probeEpisode(currentEp.id).then(() => {
      void queryClient.invalidateQueries({ queryKey: ['media', item.mediaId] });
    }).catch(() => { /* 探测失败保留"未知" */ });
  }, [currentEp, item.mediaId, queryClient]);

  const subtitleBlobRef = useRef<string | null>(null);

  /** 切换外挂字幕：拉取内容转 Blob URL 交给 ArtPlayer；null 表示关闭。 */
  const chooseSubtitle = async (trackId: number | null) => {
    const art = artRef.current;
    if (!art) return;
    // 释放上一次的字幕 Blob
    if (subtitleBlobRef.current) {
      URL.revokeObjectURL(subtitleBlobRef.current);
      subtitleBlobRef.current = null;
    }
    if (trackId === null) {
      art.subtitle.url = '';
      setActiveSubtitle(null);
      setPanel(null);
      return;
    }
    const track = subtitleTracks.find((t) => t.id === trackId);
    if (!track) return;
    try {
      const data = await api.getSubtitlesContent(trackId);
      // 统一按 srt 处理：ass/vtt 暂按原文交给 ArtPlayer，type 用其原始格式
      const mime = track.format === 'vtt' ? 'text/vtt' : track.format === 'ass' ? 'text/plain' : 'text/plain';
      const blob = new Blob([data.content], { type: mime });
      const url = URL.createObjectURL(blob);
      subtitleBlobRef.current = url;
      await art.subtitle.switch(url, {
        name: track.label,
        type: track.format === 'vtt' ? 'vtt' : track.format === 'ass' ? 'ass' : 'srt',
      });
      setActiveSubtitle(trackId);
    } catch {
      setActiveSubtitle(null);
    }
    setPanel(null);
  };

  /** 保存片头秒数：写后端并更新本地覆盖值，0 表示关闭跳过。 */
  const commitIntro = async (sec: number) => {
    setIntroOverride(sec);
    try {
      await saveIntro.mutateAsync(sec);
    } catch {
      setIntroOverride(undefined); // 失败时回退到详情原值
    }
  };

  const selectEpisode = (id: number) => {
    // 切集时清掉上一集的字幕
    if (subtitleBlobRef.current) {
      URL.revokeObjectURL(subtitleBlobRef.current);
      subtitleBlobRef.current = null;
    }
    setActiveSubtitle(null);
    setCurrentEpisodeId(id);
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
      const next = clamp(g.value + (dx / g.w) * (duration || 1) * 1.5, 0, duration || 0);
      seekTo(next);
      showHud({ kind: 'seek', label: '进度', value: `${fmt(next)} / ${fmt(duration)}`, ratio: duration ? next / duration : 0 });
    } else if (g.kind === 'brightness') {
      const next = clamp(g.value - dy / g.h, 0, 1);
      setBrightness(next);
      showHud({ kind: 'brightness', label: '亮度', value: `${Math.round(next * 100)}%`, ratio: next });
    } else {
      const next = clamp(g.value - dy / g.h, 0, 1);
      setVolume(next);
      if (artRef.current) artRef.current.volume = next;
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

  // 一键横屏：请求全屏后尝试锁横屏；iOS 等不支持方向锁时优雅退化为普通全屏
  const toggleFullscreen = () => {
    if (isFullscreen()) {
      void exitLandscapeFullscreen();
      return;
    }
    // 全屏整个播放器容器，保证顶部栏与控制栏（含本按钮）在全屏后依然可见可点
    if (playerRef.current) void enterLandscapeFullscreen(playerRef.current);
  };

  const seekByClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    seekTo(((e.clientX - rect.left) / rect.width) * duration);
  };

  const pct = duration > 0 ? (currentTime / duration) * 100 : 0;
  const showUi = controls || panel !== null;

  return (
    <main ref={playerRef} className={`kj-player ${showUi ? 'kj-player--show' : ''}`}>
      <h1 className="kj-visually-hidden">正在播放：{full.title} 第 {currentNo} 集</h1>

      {/* ArtPlayer 真实解码层：隐藏默认 UI，仅提供画面 */}
      <div className="kj-player__art" ref={artBoxRef} style={{ filter: `brightness(${0.6 + brightness * 0.4})` }} />

      {/* 未就绪/失败占位 */}
      {!ready && (
        <div className="kj-player__screen">
          <span className="kj-player__screen-title">{full.title}</span>
          <span className="kj-player__screen-ep">第 {currentNo} 集</span>
          {failed && <span className="kj-player__screen-ep">视频加载失败，请稍后重试</span>}
        </div>
      )}

      {/* 手势层：铺满播放器 */}
      <div
        className="kj-player__stage"
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />

      {/* 控件层 */}
      <div className="kj-player__ui">
        <div className="kj-player__top">
          <button type="button" className="kj-player__btn" onClick={onBack} aria-label="返回">
            <ArrowLeft size={22} />
          </button>
          <span className="kj-player__top-title">{full.title} · 第 {currentNo} 集</span>
          <button type="button" className="kj-player__btn" onClick={toggleFullscreen} aria-label="横屏播放">
            <RotateCw size={20} />
          </button>
          <button type="button" className="kj-player__btn" onClick={() => setPanel('settings')} aria-label="播放设置">
            <Settings2 size={20} />
          </button>
        </div>

        <button type="button" className="kj-player__center-play" onClick={togglePlay} aria-label={playing ? '暂停' : '播放'}>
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
            aria-valuemax={Math.floor(duration)}
            aria-valuenow={Math.floor(currentTime)}
            aria-valuetext={`${fmt(currentTime)} / ${fmt(duration)}`}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') seekTo(currentTime + 5);
              if (e.key === 'ArrowLeft') seekTo(currentTime - 5);
            }}
          >
            <span className="kj-player__seek-fill" style={{ width: `${pct}%` }} />
            <span className="kj-player__seek-knob" style={{ left: `${pct}%` }} />
          </div>
          <div className="kj-player__time"><span>{fmt(currentTime)}</span><span>{fmt(duration)}</span></div>
          <div className="kj-player__actions">
            <button type="button" className="kj-player__btn" onClick={togglePlay} aria-label={playing ? '暂停' : '播放'}>
              {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
            </button>
            <button type="button" className="kj-player__btn" onClick={() => seekTo(currentTime - 10)} aria-label="后退 10 秒"><SkipBack size={19} /></button>
            <button type="button" className="kj-player__btn" onClick={() => seekTo(currentTime + 10)} aria-label="前进 10 秒"><SkipForward size={19} /></button>
            <button type="button" className="kj-player__btn" onClick={() => {
              const next = volume > 0 ? 0 : 0.7;
              setVolume(next);
              if (artRef.current) artRef.current.volume = next;
            }} aria-label="静音切换"><Volume2 size={19} /></button>
            <button type="button" className="kj-player__btn kj-player__btn--text" onClick={() => setPanel('speed')} aria-label={`倍速 ${speed}x`}>{speed}x</button>
            <button type="button" className="kj-player__btn" onClick={() => setPanel('episodes')} aria-label="选集"><List size={20} /></button>
            <button
              type="button"
              className="kj-player__btn"
              data-active={activeSubtitle !== null}
              onClick={() => setPanel('subtitles')}
              aria-label="字幕"
            ><Subtitles size={20} /></button>
            <button type="button" className="kj-player__btn" onClick={toggleFullscreen} aria-label="横屏播放"><RotateCw size={19} /></button>
          </div>
        </div>
      </div>

      {/* 面板层 */}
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
                  {episodes.map((ep) => (
                    <button
                      type="button"
                      key={ep.id}
                      className="kj-player__episode"
                      data-current={ep.id === currentEpisodeId}
                      data-watched={ep.episodeNo < currentNo}
                      onClick={() => selectEpisode(ep.id)}
                      aria-label={`第 ${ep.episodeNo} 集${ep.id === currentEpisodeId ? '（当前）' : ''}`}
                    >
                      {ep.episodeNo}
                    </button>
                  ))}
                </div>
              )}
              {panel === 'speed' && SPEEDS.map((s) => (
                <button type="button" key={s} className="kj-player__option" data-selected={s === speed} onClick={() => {
                  setSpeed(s);
                  if (artRef.current) artRef.current.playbackRate = s;
                  setPanel(null);
                }}>
                  <span>{s}x{s === 1 ? ' · 正常' : ''}</span>{s === speed && <Check size={18} />}
                </button>
              ))}
              {panel === 'subtitles' && (
                <>
                  <button
                    type="button"
                    className="kj-player__option"
                    data-selected={activeSubtitle === null}
                    onClick={() => void chooseSubtitle(null)}
                  >
                    <span>关闭</span>{activeSubtitle === null && <Check size={18} />}
                  </button>
                  {subtitleTracks.length === 0 && (
                    <p className="kj-player__empty-hint">本集没有外挂字幕文件</p>
                  )}
                  {subtitleTracks.map((t: SubtitleTrack) => (
                    <button
                      type="button"
                      key={t.id}
                      className="kj-player__option"
                      data-selected={activeSubtitle === t.id}
                      onClick={() => void chooseSubtitle(t.id)}
                    >
                      <span>{t.label} · {t.format.toUpperCase()}</span>{activeSubtitle === t.id && <Check size={18} />}
                    </button>
                  ))}
                </>
              )}
              {panel === 'settings' && (
                <>
                  <p className="kj-player__group-label">画质</p>
                  <div className="kj-player__info-row">
                    <span>当前分辨率</span>
                    <strong>{currentEp ? resolutionLabel(currentEp.width, currentEp.height) : '未知'}</strong>
                  </div>
                  <p className="kj-player__hint">本地文件只有一个分辨率，可切换的画质取决于你放入的文件；此处如实显示当前文件的真实分辨率。</p>
                  <p className="kj-player__group-label">播放偏好</p>
                  <button type="button" className="kj-player__option" data-selected={skipIntro} onClick={() => setSkipIntro((v) => !v)} aria-pressed={skipIntro}>
                    <span>自动跳过片头</span><span className="kj-player__switch" data-on={skipIntro} />
                  </button>
                  <div className="kj-player__intro-config">
                    <label htmlFor="kj-intro-sec">片头结束时间（秒，0 为不跳过）</label>
                    <div className="kj-player__intro-controls">
                      <button type="button" onClick={() => void commitIntro(Math.max(0, effectiveIntroSec - 5))} aria-label="减少 5 秒">−5</button>
                      <input
                        id="kj-intro-sec"
                        type="number"
                        min={0}
                        max={7200}
                        value={effectiveIntroSec}
                        onChange={(e) => {
                          const n = Number(e.target.value);
                          if (Number.isInteger(n) && n >= 0 && n <= 7200) setIntroOverride(n);
                        }}
                        onBlur={(e) => {
                          const n = Number(e.currentTarget.value);
                          if (Number.isInteger(n) && n >= 0 && n <= 7200) void commitIntro(n);
                        }}
                      />
                      <button type="button" onClick={() => void commitIntro(Math.min(7200, effectiveIntroSec + 5))} aria-label="增加 5 秒">+5</button>
                    </div>
                    <p className="kj-player__hint">按本作品保存，下次播放自动生效。</p>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </main>
  );
}
