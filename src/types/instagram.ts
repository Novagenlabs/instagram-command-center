// ============================================================================
// Instagram Command Center — Type Definitions
// ============================================================================

export type ContentPillar = 'process' | 'product' | 'education' | 'customer' | 'bts';
export type ContentFormat = 'talking-head' | 'b-roll' | 'timelapse' | 'before-after' | 'asmr' | 'trending-audio' | 'montage';
export type HookType = 'question' | 'bold-statement' | 'visual-surprise' | 'result-first' | 'contrarian' | 'curiosity-gap';
export type CampaignIntent = 'awareness' | 'consideration' | 'conversion' | 'retention';
export type MediaType = 'reel' | 'carousel' | 'image';
export type PerformanceTier = 'viral' | 'great' | 'good' | 'average' | 'below-average' | 'flop';

export interface AgeGenderBreakdown {
  ageRange: string;
  male: number;
  female: number;
  other: number;
}

export interface LocationBreakdown {
  name: string;
  value: number;
}

export interface InstagramPost {
  id: string;
  type: MediaType;
  caption: string;
  hashtags: string[];
  thumbnailUrl?: string;
  videoUrl?: string;
  publishedAt: string;
  dayOfWeek: number; // 0=Sun, 6=Sat
  hourOfDay: number; // 0-23
  duration?: number; // seconds, for reels

  // Core Metrics
  views: number;
  reach: number;
  impressions: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;

  // Reel-specific
  plays?: number;
  averageWatchTime?: number;
  completionRate?: number;
  threeSecondHoldRate?: number;

  // Audience reach split
  followerReach: number;
  nonFollowerReach: number;

  // Demographics (per post)
  audienceAgeGender?: AgeGenderBreakdown[];
  audienceCities?: LocationBreakdown[];
  audienceCountries?: LocationBreakdown[];

  // Content Tags
  contentPillar: ContentPillar;
  contentFormat?: ContentFormat;
  hookType?: HookType;
  campaignIntent: CampaignIntent;

  // Content details
  hasSubtitles?: boolean;
  hasFaceInFrame?: boolean;
  hasProductTag?: boolean;
  editingPace?: 'slow' | 'medium' | 'fast';
  audioType?: 'original' | 'trending' | 'voiceover' | 'asmr-natural' | 'none';
}

// Computed metrics (calculated by the dashboard)
export interface PostWithMetrics extends InstagramPost {
  engagementRate: number;
  engagementRateByReach: number;
  weightedEngagementScore: number;
  viralityScore: number;
  replayRatio: number;
  performanceIndex: number;
  performanceTier: PerformanceTier;
  sharesPerReach: number;
  savesPerReach: number;
  likesPerReach: number;
}

export interface AccountMetrics {
  totalFollowers: number;
  followerGrowth: number;
  followerGrowthRate: number;
  totalViews: number;
  totalReach: number;
  avgEngagementRate: number;
  avgWeightedScore: number;
  avgCompletionRate: number;
  totalShares: number;
  totalSaves: number;
  postsPublished: number;
  avgViewsPerPost: number;
  profileVisits: number;
  linkClicks: number;
}

export interface ContentPillarStats {
  pillar: ContentPillar;
  label: string;
  count: number;
  avgViews: number;
  avgEngagement: number;
  avgShares: number;
  avgWeightedScore: number;
  color: string;
}

export interface HeatmapCell {
  day: number;
  hour: number;
  value: number;
  count: number;
}

export interface TrendDataPoint {
  date: string;
  views: number;
  engagement: number;
  followers: number;
  shares: number;
}

export interface AIAnalysisResult {
  postId: string;
  hookScore: number;
  hookAnalysis: string;
  contentScore: number;
  contentAnalysis: string;
  captionScore: number;
  captionAnalysis: string;
  hashtagScore: number;
  hashtagAnalysis: string;
  overallScore: number;
  psychologyBreakdown?: string[];
  missingPsychology?: string[];
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  comparisonToTop: string;
  predictedPerformance: PerformanceTier;
}

export interface DashboardSettings {
  aiProvider: 'anthropic' | 'openrouter';
  apiKey: string;
  instagramBusinessId?: string;
  instagramAccessToken?: string;
  rapidApiKey?: string;
}
