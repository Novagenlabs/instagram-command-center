// ============================================================================
// Instagram Graph API Client
// Fetches real data from Meta's official Instagram Graph API
// ============================================================================

import { InstagramPost, AgeGenderBreakdown, LocationBreakdown } from '@/types/instagram';

const GRAPH_API_BASE = 'https://graph.facebook.com/v22.0';

// ── Types for API Responses ─────────────────────────────────────────────────

interface IGMediaResponse {
  data: IGMediaItem[];
  paging?: { cursors: { after: string }; next?: string };
}

interface IGMediaItem {
  id: string;
  caption?: string;
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  media_product_type?: string;
  media_url?: string;
  thumbnail_url?: string;
  permalink?: string;
  timestamp: string;
  like_count?: number;
  comments_count?: number;
  children?: { data: { id: string }[] };
}

interface IGInsightsResponse {
  data: IGInsightMetric[];
}

interface IGInsightMetric {
  name: string;
  period: string;
  values: { value: number | Record<string, number> }[];
  title: string;
  description: string;
  total_value?: { value: number };
}

interface IGAccountResponse {
  id: string;
  username: string;
  name: string;
  biography?: string;
  followers_count: number;
  follows_count: number;
  media_count: number;
  profile_picture_url?: string;
  website?: string;
}

// ── API Helper ──────────────────────────────────────────────────────────────

async function graphFetch<T>(endpoint: string, accessToken: string): Promise<T> {
  const separator = endpoint.includes('?') ? '&' : '?';
  const url = `${GRAPH_API_BASE}${endpoint}${separator}access_token=${accessToken}`;

  const res = await fetch(url);
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: { message: res.statusText } }));
    throw new Error(error?.error?.message || `API error: ${res.status}`);
  }
  return res.json();
}

// ── Fetch Account Info ──────────────────────────────────────────────────────

export async function fetchAccountInfo(
  igUserId: string,
  accessToken: string
): Promise<IGAccountResponse> {
  return graphFetch<IGAccountResponse>(
    `/${igUserId}?fields=id,username,name,biography,followers_count,follows_count,media_count,profile_picture_url,website`,
    accessToken
  );
}

// ── Fetch Account Insights ──────────────────────────────────────────────────

export async function fetchAccountInsights(
  igUserId: string,
  accessToken: string
): Promise<{
  audienceAgeGender: AgeGenderBreakdown[];
  audienceCities: LocationBreakdown[];
  audienceCountries: LocationBreakdown[];
  onlineFollowers: Record<string, number>;
}> {
  // Audience demographics (lifetime period)
  const demographicsRes = await graphFetch<IGInsightsResponse>(
    `/${igUserId}/insights?metric=follower_demographics&period=lifetime&metric_type=total_value&breakdown=age,gender`,
    accessToken
  ).catch(() => ({ data: [] }));

  // Online followers (last 30 days)
  const onlineRes = await graphFetch<IGInsightsResponse>(
    `/${igUserId}/insights?metric=online_followers&period=lifetime`,
    accessToken
  ).catch(() => ({ data: [] }));

  // Parse demographics
  const audienceAgeGender: AgeGenderBreakdown[] = [];
  const ageGenderMetric = demographicsRes.data.find(m => m.name === 'follower_demographics');
  if (ageGenderMetric?.total_value) {
    const breakdown = ageGenderMetric.total_value.value as unknown as Record<string, number>;
    const ageRanges = new Set<string>();
    for (const key of Object.keys(breakdown)) {
      const parts = key.split('.');
      if (parts.length === 2) ageRanges.add(parts[1]);
    }
    for (const age of ageRanges) {
      audienceAgeGender.push({
        ageRange: age,
        male: (breakdown[`M.${age}`] || 0),
        female: (breakdown[`F.${age}`] || 0),
        other: (breakdown[`U.${age}`] || 0),
      });
    }
  }

  // Parse online followers
  let onlineFollowers: Record<string, number> = {};
  const onlineMetric = onlineRes.data.find(m => m.name === 'online_followers');
  if (onlineMetric?.values?.[0]?.value && typeof onlineMetric.values[0].value === 'object') {
    onlineFollowers = onlineMetric.values[0].value as Record<string, number>;
  }

  return {
    audienceAgeGender,
    audienceCities: [],
    audienceCountries: [],
    onlineFollowers,
  };
}

// ── Fetch All Media ─────────────────────────────────────────────────────────

export async function fetchAllMedia(
  igUserId: string,
  accessToken: string,
  limit: number = 50
): Promise<IGMediaItem[]> {
  const allMedia: IGMediaItem[] = [];
  let url = `/${igUserId}/media?fields=id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count&limit=${Math.min(limit, 50)}`;

  while (url && allMedia.length < limit) {
    const res = await graphFetch<IGMediaResponse>(url, accessToken);
    allMedia.push(...res.data);
    url = res.paging?.next
      ? res.paging.next.replace(GRAPH_API_BASE, '').split('&access_token=')[0]
      : '';
  }

  return allMedia.slice(0, limit);
}

// ── Fetch Media Insights ────────────────────────────────────────────────────

async function fetchMediaInsights(
  mediaId: string,
  mediaType: string,
  accessToken: string
): Promise<Record<string, number>> {
  // Different metrics available for different media types
  let metrics: string;
  if (mediaType === 'REELS' || mediaType === 'VIDEO') {
    metrics = 'reach,saved,likes,comments,shares,plays,total_interactions';
  } else if (mediaType === 'CAROUSEL_ALBUM') {
    metrics = 'reach,saved,likes,comments,shares,total_interactions';
  } else {
    metrics = 'reach,saved,likes,comments,shares,total_interactions';
  }

  try {
    const res = await graphFetch<IGInsightsResponse>(
      `/${mediaId}/insights?metric=${metrics}`,
      accessToken
    );

    const result: Record<string, number> = {};
    for (const metric of res.data) {
      const val = metric.values?.[0]?.value;
      if (typeof val === 'number') {
        result[metric.name] = val;
      } else if (metric.total_value) {
        result[metric.name] = metric.total_value.value as number;
      }
    }
    return result;
  } catch {
    return {};
  }
}

// ── Build InstagramPost from API Data ───────────────────────────────────────

function determineMediaType(item: IGMediaItem): 'reel' | 'carousel' | 'image' {
  if (item.media_product_type === 'REELS') return 'reel';
  if (item.media_type === 'VIDEO') return 'reel';
  if (item.media_type === 'CAROUSEL_ALBUM') return 'carousel';
  return 'image';
}

function extractHashtags(caption: string): string[] {
  const matches = caption.match(/#(\w+)/g);
  return matches ? matches.map(h => h.replace('#', '')) : [];
}

function guessContentPillar(caption: string): InstagramPost['contentPillar'] {
  const lower = caption.toLowerCase();
  if (lower.includes('satisfying') || lower.includes('asmr') || lower.includes('process') || lower.includes('laser') || lower.includes('engrav') || lower.includes('close-up') || lower.includes('timelapse') || lower.includes('time-lapse'))
    return 'process';
  if (lower.includes('customer') || lower.includes('reaction') || lower.includes('reveal') || lower.includes('unbox'))
    return 'customer';
  if (lower.includes('how to') || lower.includes('tip') || lower.includes('guide') || lower.includes('tutorial') || lower.includes('learn') || lower.includes('never'))
    return 'education';
  if (lower.includes('behind') || lower.includes('shop') || lower.includes('workspace') || lower.includes('day in'))
    return 'bts';
  return 'product';
}

function guessCampaignIntent(caption: string): InstagramPost['campaignIntent'] {
  const lower = caption.toLowerCase();
  if (lower.includes('link in bio') || lower.includes('shop now') || lower.includes('order') || lower.includes('available'))
    return 'conversion';
  if (lower.includes('follow') || lower.includes('care') || lower.includes('thank'))
    return 'retention';
  if (lower.includes('custom') || lower.includes('gift idea') || lower.includes('which one'))
    return 'consideration';
  return 'awareness';
}

// ── Main: Fetch and Transform All Posts ─────────────────────────────────────

export async function fetchInstagramPosts(
  igUserId: string,
  accessToken: string,
  limit: number = 50
): Promise<InstagramPost[]> {
  // 1. Fetch all media
  const mediaItems = await fetchAllMedia(igUserId, accessToken, limit);

  // 2. Fetch insights for each media item (with rate limit awareness)
  const posts: InstagramPost[] = [];

  for (const item of mediaItems) {
    const mediaType = determineMediaType(item);
    const insights = await fetchMediaInsights(
      item.id,
      item.media_product_type || item.media_type,
      accessToken
    );

    const publishDate = new Date(item.timestamp);
    const caption = item.caption || '';

    const reach = insights.reach || 0;
    const likes = insights.likes || item.like_count || 0;
    const comments = insights.comments || item.comments_count || 0;
    const shares = insights.shares || 0;
    const saves = insights.saved || 0;
    const plays = insights.plays || 0;
    const views = plays || reach || 0;

    // Estimate follower vs non-follower reach (API provides this for some accounts)
    // Default assumption: ~30% follower reach for under-5K accounts
    const estimatedFollowerReach = Math.min(reach, Math.floor(reach * 0.3));

    const post: InstagramPost = {
      id: item.id,
      type: mediaType,
      caption,
      hashtags: extractHashtags(caption),
      thumbnailUrl: item.thumbnail_url || item.media_url,
      videoUrl: mediaType === 'reel' ? item.media_url : undefined,
      publishedAt: item.timestamp,
      dayOfWeek: publishDate.getDay(),
      hourOfDay: publishDate.getHours(),
      duration: undefined, // Not available from API directly

      views,
      reach,
      impressions: Math.floor(reach * 1.15), // Estimate
      likes,
      comments,
      shares,
      saves,

      plays: mediaType === 'reel' ? plays : undefined,
      averageWatchTime: undefined, // Not directly available
      completionRate: undefined, // Not directly available
      threeSecondHoldRate: undefined, // Not directly available

      followerReach: estimatedFollowerReach,
      nonFollowerReach: reach - estimatedFollowerReach,

      contentPillar: guessContentPillar(caption),
      contentFormat: undefined,
      hookType: undefined,
      campaignIntent: guessCampaignIntent(caption),

      hasSubtitles: undefined,
      hasFaceInFrame: undefined,
      hasProductTag: undefined,
      editingPace: undefined,
      audioType: undefined,
    };

    posts.push(post);

    // Rate limit: small delay between requests
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  return posts;
}

// ── Test Connection ─────────────────────────────────────────────────────────

export async function testConnection(
  igUserId: string,
  accessToken: string
): Promise<{ success: boolean; username?: string; error?: string }> {
  try {
    const account = await fetchAccountInfo(igUserId, accessToken);
    return { success: true, username: account.username };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return { success: false, error: message };
  }
}
