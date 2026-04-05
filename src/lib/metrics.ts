// ============================================================================
// Instagram Command Center — Metrics Engine
// All formulas from top strategist research + Instagram algorithm signals
// ============================================================================

import {
  InstagramPost,
  PostWithMetrics,
  PerformanceTier,
  AccountMetrics,
  ContentPillarStats,
  ContentPillar,
  HeatmapCell,
  TrendDataPoint,
} from '@/types/instagram';

// ── Engagement Formulas ─────────────────────────────────────────────────────

export function engagementRateByViews(post: InstagramPost): number {
  if (post.views === 0) return 0;
  return ((post.likes + post.comments + post.shares + post.saves) / post.views) * 100;
}

export function engagementRateByReach(post: InstagramPost): number {
  if (post.reach === 0) return 0;
  return ((post.likes + post.comments + post.shares + post.saves) / post.reach) * 100;
}

// Weighted engagement: shares (4x) > saves (3x) > comments (2x) > likes (1x)
// Reflects algorithm priorities: DM shares are 3-5x more powerful than likes
export function weightedEngagementScore(post: InstagramPost): number {
  if (post.views === 0) return 0;
  const weighted = post.shares * 4 + post.saves * 3 + post.comments * 2 + post.likes * 1;
  return (weighted / post.views) * 100;
}

// Virality = (shares/reach) × (non-follower reach / total reach)
export function viralityScore(post: InstagramPost): number {
  if (post.reach === 0) return 0;
  const shareRate = post.shares / post.reach;
  const nonFollowerRatio = post.nonFollowerReach / post.reach;
  return shareRate * nonFollowerRatio * 1000; // Scale for readability
}

// Replay ratio: views/reach — above 1.5 = strong rewatchability
export function replayRatio(post: InstagramPost): number {
  if (post.reach === 0) return 0;
  return post.views / post.reach;
}

export function sharesPerReach(post: InstagramPost): number {
  if (post.reach === 0) return 0;
  return (post.shares / post.reach) * 100;
}

export function savesPerReach(post: InstagramPost): number {
  if (post.reach === 0) return 0;
  return (post.saves / post.reach) * 100;
}

export function likesPerReach(post: InstagramPost): number {
  if (post.reach === 0) return 0;
  return (post.likes / post.reach) * 100;
}

// ── Performance Indexing ────────────────────────────────────────────────────

// Composite Performance Index: normalized against account averages
export function calculatePerformanceIndex(
  post: InstagramPost,
  avgViews: number,
  avgEngagement: number,
  avgShares: number,
  avgSaves: number,
  avgWatchTime: number
): number {
  const viewsNorm = avgViews > 0 ? post.views / avgViews : 1;
  const engNorm = avgEngagement > 0 ? engagementRateByViews(post) / avgEngagement : 1;
  const sharesNorm = avgShares > 0 ? post.shares / avgShares : 1;
  const savesNorm = avgSaves > 0 ? post.saves / avgSaves : 1;
  const watchNorm = avgWatchTime > 0 && post.averageWatchTime
    ? post.averageWatchTime / avgWatchTime
    : 1;

  // Weighted composite: views 25%, engagement 20%, shares 25%, saves 15%, watch time 15%
  return (
    viewsNorm * 0.25 +
    engNorm * 0.20 +
    sharesNorm * 0.25 +
    savesNorm * 0.15 +
    watchNorm * 0.15
  ) * 100;
}

// Performance tier classification
export function getPerformanceTier(performanceIndex: number): PerformanceTier {
  if (performanceIndex >= 500) return 'viral';
  if (performanceIndex >= 200) return 'great';
  if (performanceIndex >= 120) return 'good';
  if (performanceIndex >= 80) return 'average';
  if (performanceIndex >= 50) return 'below-average';
  return 'flop';
}

export const TIER_CONFIG: Record<PerformanceTier, { label: string; color: string; bgColor: string }> = {
  viral: { label: 'VIRAL', color: '#FF3333', bgColor: 'rgba(255, 51, 51, 0.15)' },
  great: { label: 'GREAT', color: '#00FF88', bgColor: 'rgba(0, 255, 136, 0.15)' },
  good: { label: 'GOOD', color: '#00D4FF', bgColor: 'rgba(0, 212, 255, 0.15)' },
  average: { label: 'AVG', color: '#FFB800', bgColor: 'rgba(255, 184, 0, 0.15)' },
  'below-average': { label: 'BELOW', color: '#FF8800', bgColor: 'rgba(255, 136, 0, 0.15)' },
  flop: { label: 'FLOP', color: '#FF4466', bgColor: 'rgba(255, 68, 102, 0.15)' },
};

// ── Compute All Metrics for a Post ──────────────────────────────────────────

export function computePostMetrics(
  post: InstagramPost,
  avgViews: number,
  avgEngagement: number,
  avgShares: number,
  avgSaves: number,
  avgWatchTime: number
): PostWithMetrics {
  const er = engagementRateByViews(post);
  const erByReach = engagementRateByReach(post);
  const wes = weightedEngagementScore(post);
  const vs = viralityScore(post);
  const rr = replayRatio(post);
  const pi = calculatePerformanceIndex(post, avgViews, avgEngagement, avgShares, avgSaves, avgWatchTime);

  return {
    ...post,
    engagementRate: er,
    engagementRateByReach: erByReach,
    weightedEngagementScore: wes,
    viralityScore: vs,
    replayRatio: rr,
    performanceIndex: pi,
    performanceTier: getPerformanceTier(pi),
    sharesPerReach: sharesPerReach(post),
    savesPerReach: savesPerReach(post),
    likesPerReach: likesPerReach(post),
  };
}

// Compute metrics for all posts
export function computeAllPostMetrics(posts: InstagramPost[]): PostWithMetrics[] {
  if (posts.length === 0) return [];

  // Calculate account averages first (rolling)
  const avgViews = posts.reduce((sum, p) => sum + p.views, 0) / posts.length;
  const avgEngagement = posts.reduce((sum, p) => sum + engagementRateByViews(p), 0) / posts.length;
  const avgShares = posts.reduce((sum, p) => sum + p.shares, 0) / posts.length;
  const avgSaves = posts.reduce((sum, p) => sum + p.saves, 0) / posts.length;
  const reelPosts = posts.filter(p => p.averageWatchTime);
  const avgWatchTime = reelPosts.length > 0
    ? reelPosts.reduce((sum, p) => sum + (p.averageWatchTime || 0), 0) / reelPosts.length
    : 0;

  return posts.map(post =>
    computePostMetrics(post, avgViews, avgEngagement, avgShares, avgSaves, avgWatchTime)
  );
}

// ── Account-Level Metrics ───────────────────────────────────────────────────

/**
 * Fields that require account-level API data (Instagram Graph API /me endpoint)
 * and cannot be derived from post-level data alone. When `accountData` is not
 * provided, placeholder defaults are used so the dashboard still renders.
 */
export interface AccountLevelData {
  totalFollowers?: number;
  followerGrowth?: number;
  followerGrowthRate?: number;
  profileVisits?: number;
  linkClicks?: number;
}

/** Placeholder defaults — replace once account-level API integration is added. */
const ACCOUNT_DATA_DEFAULTS: Required<AccountLevelData> = {
  totalFollowers: 3847,
  followerGrowth: 412,
  followerGrowthRate: 12.0,
  profileVisits: 8420,
  linkClicks: 1245,
};

export function computeAccountMetrics(
  posts: PostWithMetrics[],
  accountData?: AccountLevelData,
): AccountMetrics {
  const totalViews = posts.reduce((sum, p) => sum + p.views, 0);
  const totalReach = posts.reduce((sum, p) => sum + p.reach, 0);
  const totalShares = posts.reduce((sum, p) => sum + p.shares, 0);
  const totalSaves = posts.reduce((sum, p) => sum + p.saves, 0);

  // Merge caller-supplied account data over placeholder defaults
  const account = { ...ACCOUNT_DATA_DEFAULTS, ...accountData };

  return {
    totalFollowers: account.totalFollowers,
    followerGrowth: account.followerGrowth,
    followerGrowthRate: account.followerGrowthRate,
    totalViews,
    totalReach,
    avgEngagementRate: posts.reduce((sum, p) => sum + p.engagementRate, 0) / posts.length,
    avgWeightedScore: posts.reduce((sum, p) => sum + p.weightedEngagementScore, 0) / posts.length,
    avgCompletionRate: posts.filter(p => p.completionRate).reduce((sum, p) => sum + (p.completionRate || 0), 0) / posts.filter(p => p.completionRate).length,
    totalShares,
    totalSaves,
    postsPublished: posts.length,
    avgViewsPerPost: totalViews / posts.length,
    profileVisits: account.profileVisits,
    linkClicks: account.linkClicks,
  };
}

// ── Content Pillar Stats ────────────────────────────────────────────────────

const PILLAR_LABELS: Record<ContentPillar, string> = {
  process: 'Process & Craft',
  product: 'Product Showcase',
  education: 'Education',
  customer: 'Customer Stories',
  bts: 'Behind the Scenes',
};

const PILLAR_COLORS: Record<ContentPillar, string> = {
  process: '#FF3333',
  product: '#00D4FF',
  education: '#FFB800',
  customer: '#00FF88',
  bts: '#A855F7',
};

export function computePillarStats(posts: PostWithMetrics[]): ContentPillarStats[] {
  const pillars: ContentPillar[] = ['process', 'product', 'education', 'customer', 'bts'];

  return pillars.map(pillar => {
    const pillarPosts = posts.filter(p => p.contentPillar === pillar);
    const count = pillarPosts.length;

    return {
      pillar,
      label: PILLAR_LABELS[pillar],
      count,
      avgViews: count > 0 ? pillarPosts.reduce((s, p) => s + p.views, 0) / count : 0,
      avgEngagement: count > 0 ? pillarPosts.reduce((s, p) => s + p.engagementRate, 0) / count : 0,
      avgShares: count > 0 ? pillarPosts.reduce((s, p) => s + p.shares, 0) / count : 0,
      avgWeightedScore: count > 0 ? pillarPosts.reduce((s, p) => s + p.weightedEngagementScore, 0) / count : 0,
      color: PILLAR_COLORS[pillar],
    };
  });
}

// ── Posting Heatmap ─────────────────────────────────────────────────────────

export function computePostingHeatmap(posts: PostWithMetrics[]): HeatmapCell[] {
  const cells: HeatmapCell[] = [];

  for (let day = 0; day < 7; day++) {
    for (let hour = 0; hour < 24; hour++) {
      const matchingPosts = posts.filter(p => p.dayOfWeek === day && p.hourOfDay === hour);
      cells.push({
        day,
        hour,
        value: matchingPosts.length > 0
          ? matchingPosts.reduce((s, p) => s + p.weightedEngagementScore, 0) / matchingPosts.length
          : 0,
        count: matchingPosts.length,
      });
    }
  }

  return cells;
}

// ── Trend Data ──────────────────────────────────────────────────────────────

export function computeTrendData(posts: PostWithMetrics[]): TrendDataPoint[] {
  const sorted = [...posts].sort((a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime());

  let followerBase = 3435; // Starting followers
  return sorted.map(post => {
    followerBase += Math.floor(post.views * 0.003 + post.shares * 0.5);
    return {
      date: post.publishedAt,
      views: post.views,
      engagement: post.weightedEngagementScore,
      followers: followerBase,
      shares: post.shares,
    };
  });
}

// ── Formatting Utilities ────────────────────────────────────────────────────

export function formatNumber(num: number): string {
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + 'M';
  if (num >= 1_000) return (num / 1_000).toFixed(1) + 'K';
  return num.toFixed(0);
}

export function formatPercent(num: number, decimals = 1): string {
  return num.toFixed(decimals) + '%';
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return mins > 0 ? `${mins}:${secs.toString().padStart(2, '0')}` : `${secs}s`;
}

// ── Benchmark Data (Under 5K followers) ─────────────────────────────────────

export const BENCHMARKS = {
  followerTier: 'Under 5K',
  avgEngagementRate: { low: 3.79, mid: 4.9, high: 6.0 },
  avgReelsReachRate: 20,
  avgShareRate: { good: 1.0, viral: 2.0 },
  completionRate: {
    short: { target: 60, excellent: 70 }, // 7-15s
    medium: { target: 35, excellent: 45 }, // 30-45s
    long: { target: 28, excellent: 35 }, // 60-90s
  },
  viewToFollowRate: 0.8,
  reelsAvgEngagement: 1.23,
  reelsReachRate: 30.81,
};
