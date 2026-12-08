/** 静态预览用的假数据。P2 接入真实数据后移除。 */

export interface MediaItem {
  id: string;
  title: string;
  category: string;
  year: number;
  progress?: number; // 0–1，仅继续观看行使用
  episode?: string;
  /** 追更提示，如「更新至 12 集」，仅追剧页使用 */
  updateText?: string;
  /** 最近观看时间文案，仅「我的 · 观看历史」使用 */
  watchDate?: string;
  /** 封面底色：中性/低饱和色，避免花哨渐变 */
  tone: string;
}

// 低饱和中性色，色相避开 violet/lavender 区间（反 AI 味硬规则）
const tones = [
  'oklch(0.42 0.045 220)',
  'oklch(0.38 0.05 30)',
  'oklch(0.44 0.04 150)',
  'oklch(0.40 0.05 20)',
  'oklch(0.45 0.04 80)',
  'oklch(0.36 0.05 190)',
];

function tone(i: number): string {
  return tones[i % tones.length]!;
}

export const continueWatching: MediaItem[] = [
  { id: 'c1', title: '深海回声', category: '国漫', year: 2025, progress: 0.62, episode: '第 12 集', updateText: '更新至 15 集', watchDate: '昨天', tone: tone(0) },
  { id: 'c2', title: '漫长季节', category: '电视剧', year: 2024, progress: 0.28, episode: '第 4 集', updateText: '更新至 8 集', watchDate: '3 天前', tone: tone(1) },
  { id: 'c3', title: '星海边缘', category: '日漫', year: 2025, progress: 0.85, episode: '第 21 集', updateText: '已完结', watchDate: '上周', tone: tone(3) },
  { id: 'c4', title: '山与城', category: '电影', year: 2023, progress: 0.45, episode: '正片', watchDate: '上周', tone: tone(4) },
];

export const recentlyAdded: MediaItem[] = [
  { id: 'r1', title: '夜航西飞', category: '电影', year: 2024, tone: tone(2) },
  { id: 'r2', title: '雾中列车', category: '电视剧', year: 2025, tone: tone(5) },
  { id: 'r3', title: ' harvest 之歌', category: '漫剧', year: 2025, tone: tone(1) },
  { id: 'r4', title: '蓝色纪念馆', category: '日漫', year: 2023, tone: tone(0) },
  { id: 'r5', title: '无声之地', category: '电影', year: 2022, tone: tone(3) },
];

export const shelves: Array<{ title: string; items: MediaItem[] }> = [
  {
    title: '影视世界 · 电影',
    items: [
      { id: 'm1', title: '金色海岸', category: '电影', year: 2024, tone: tone(4) },
      { id: 'm2', title: '最后一班地铁', category: '电影', year: 2023, tone: tone(0) },
      { id: 'm3', title: '风起之时', category: '电影', year: 2025, tone: tone(2) },
      { id: 'm4', title: '静默交响', category: '电影', year: 2021, tone: tone(5) },
      { id: 'm5', title: '远山来信', category: '电影', year: 2024, tone: tone(1) },
    ],
  },
  {
    title: '动漫世界 · 日漫',
    items: [
      { id: 'a1', title: '樱色轨迹', category: '日漫', year: 2025, tone: tone(0) },
      { id: 'a2', title: '机械之心', category: '日漫', year: 2024, tone: tone(3) },
      { id: 'a3', title: '海边约定', category: '日漫', year: 2023, tone: tone(4) },
      { id: 'a4', title: '天台上的云', category: '日漫', year: 2025, tone: tone(2) },
    ],
  },
  {
    title: '动漫世界 · 国漫',
    items: [
      { id: 'g1', title: '山海行', category: '国漫', year: 2025, tone: tone(1) },
      { id: 'g2', title: '长安夜', category: '国漫', year: 2024, tone: tone(5) },
      { id: 'g3', title: '归墟', category: '国漫', year: 2023, tone: tone(0) },
    ],
  },
];

/** 资料库分类树（两级），与 PRD 第 1.4 节一致 */
export const categoryTree = [
  { name: '影视世界', children: ['电影', '电视剧', '综艺'] },
  { name: '动漫世界', children: ['漫剧', '国漫', '日漫'] },
] as const;

export const allItems: MediaItem[] = [...continueWatching, ...recentlyAdded, ...shelves.flatMap((s) => s.items)];

/** 观看历史与收藏：按最近观看排序，供「我的」页使用（P2 接入真实数据后移除）。 */
export const watchHistory: MediaItem[] = [
  { ...continueWatching[2]!, watchDate: '今天 21:40' },
  { ...continueWatching[0]!, watchDate: '昨天 20:15' },
  { ...recentlyAdded[0]!, watchDate: '12-02 19:30' },
  { ...continueWatching[1]!, watchDate: '12-01 22:10' },
];

export const favorites: MediaItem[] = [
  recentlyAdded[0]!,
  shelves[0]!.items[2]!,
  continueWatching[0]!,
  shelves[1]!.items[0]!,
];
