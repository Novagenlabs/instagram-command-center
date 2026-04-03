// ============================================================================
// RapidAPI Instagram Scraper Client
// Fetches public post data without needing Meta Developer App
// ============================================================================

import { InstagramPost } from '@/types/instagram';

// ── Supported API Providers ─────────────────────────────────────────────────

interface RapidApiConfig {
  host: string;
  profileEndpoint: string;
  mediasEndpoint: string;
  profileParam: string;
  mediasParam: string;
}

const API_PROVIDERS: Record<string, RapidApiConfig> = {
  'instagram-looter2': {
    host: 'instagram-looter2.p.rapidapi.com',
    profileEndpoint: '/profile',
    mediasEndpoint: '/profile',
    profileParam: 'username',
    mediasParam: 'username',
  },
  'instagram-scraper-api2': {
    host: 'instagram-scraper-api2.p.rapidapi.com',
    profileEndpoint: '/v1/info',
    mediasEndpoint: '/v1.2/posts',
    profileParam: 'username_or_id_or_url',
    mediasParam: 'username_or_id_or_url',
  },
  'instagram28': {
    host: 'instagram28.p.rapidapi.com',
    profileEndpoint: '/user-info',
    mediasEndpoint: '/user-medias',
    profileParam: 'user_name',
    mediasParam: 'user_name',
  },
  'instagram-scraper': {
    host: 'instagram-scraper.p.rapidapi.com',
    profileEndpoint: '/profile',
    mediasEndpoint: '/medias',
    profileParam: 'username',
    mediasParam: 'username',
  },
};

// ── API Helper ──────────────────────────────────────────────────────────────

async function rapidFetch(
  host: string,
  endpoint: string,
  params: Record<string, string>,
  apiKey: string
): Promise<Record<string, unknown>> {
  const searchParams = new URLSearchParams(params);
  const url = `https://${host}${endpoint}?${searchParams.toString()}`;

  const res = await fetch(url, {
    method: 'GET',
    headers: {
      'x-rapidapi-host': host,
      'x-rapidapi-key': apiKey,
    },
  });

  if (!res.ok) {
    const text = await res.text();
    if (res.status === 403) throw new Error('Invalid RapidAPI key or not subscribed to this API');
    if (res.status === 429) throw new Error('Rate limit exceeded — wait a moment and try again');
    throw new Error(`RapidAPI error ${res.status}: ${text.slice(0, 200)}`);
  }

  return res.json();
}

// ── Fetch Profile ───────────────────────────────────────────────────────────

export async function fetchProfile(
  username: string,
  apiKey: string,
  provider: string = 'instagram-scraper-api2'
): Promise<{
  id: string;
  username: string;
  fullName: string;
  biography: string;
  followers: number;
  following: number;
  postCount: number;
  profilePicUrl: string;
}> {
  const config = API_PROVIDERS[provider];
  if (!config) throw new Error(`Unknown API provider: ${provider}`);

  const data = await rapidFetch(
    config.host,
    config.profileEndpoint,
    { [config.profileParam]: username },
    apiKey
  );

  // Normalize response — different APIs return different structures
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d: any = data.data || data;

  return {
    id: String(d.id || d.pk || d.user_id || ''),
    username: String(d.username || username),
    fullName: String(d.full_name || d.fullName || d.name || ''),
    biography: String(d.biography || d.bio || ''),
    followers: Number(d.follower_count || d.followers || d.edge_followed_by?.count || 0),
    following: Number(d.following_count || d.following || d.edge_follow?.count || 0),
    postCount: Number(d.media_count || d.post_count || d.edge_owner_to_timeline_media?.count || 0),
    profilePicUrl: String(d.profile_pic_url || d.profile_pic_url_hd || ''),
  };
}

// ── Fetch Posts ─────────────────────────────────────────────────────────────

export async function fetchPosts(
  username: string,
  apiKey: string,
  provider: string = 'instagram-scraper-api2'
): Promise<InstagramPost[]> {
  const config = API_PROVIDERS[provider];
  if (!config) throw new Error(`Unknown API provider: ${provider}`);

  const data = await rapidFetch(
    config.host,
    config.mediasEndpoint,
    { [config.mediasParam]: username },
    apiKey
  );

  // Extract the posts array from response
  const items = extractPostsArray(data);

  return items.map(item => normalizePost(item)).filter(Boolean) as InstagramPost[];
}

// ── Extract posts array from various API response formats ───────────────────

function extractPostsArray(data: Record<string, unknown>): Record<string, unknown>[] {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d = data as any;

  // Try common response structures
  if (Array.isArray(d.data)) return d.data;
  if (Array.isArray(d.items)) return d.items;
  if (Array.isArray(d.medias)) return d.medias;
  if (Array.isArray(d.posts)) return d.posts;

  // GraphQL structure
  if (d.edge_owner_to_timeline_media?.edges && Array.isArray(d.edge_owner_to_timeline_media.edges)) {
    return d.edge_owner_to_timeline_media.edges.map((e: any) => e.node || e);
  }

  // Collector structure
  if (Array.isArray(d.collector)) return d.collector;

  // If data itself looks like an array
  if (Array.isArray(d)) return d;

  return [];
}

// ── Normalize a single post from any API format ─────────────────────────────

function normalizePost(raw: Record<string, unknown>): InstagramPost | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = raw as any;
    // Extract basic fields trying multiple possible key names
    const id = String(r.id || r.pk || r.shortcode || r.code || `post-${Date.now()}-${Math.random()}`);
    const caption = extractCaption(raw);
    const timestamp = extractTimestamp(raw);
    const publishDate = new Date(timestamp);

    const mediaType = detectMediaType(raw);
    const likes = Number(r.like_count || r.likes || r.edge_liked_by?.count || r.likes_count || 0);
    const comments = Number(r.comment_count || r.comments || r.edge_media_to_comment?.count || r.comments_count || 0);
    const views = Number(r.view_count || r.views || r.video_view_count || r.play_count || 0);
    const thumbnailUrl = String(r.thumbnail_url || r.display_url || r.image_url || r.thumbnail_src || '');

    // For non-video posts, views might be 0 — use likes * ~10 as rough estimate
    const estimatedViews = views > 0 ? views : (likes > 0 ? likes * 12 : 0);

    return {
      id,
      type: mediaType,
      caption,
      hashtags: extractHashtags(caption),
      thumbnailUrl: thumbnailUrl || undefined,
      videoUrl: mediaType === 'reel' ? String(r.video_url || '') || undefined : undefined,
      publishedAt: publishDate.toISOString(),
      dayOfWeek: publishDate.getDay(),
      hourOfDay: publishDate.getHours(),
      duration: Number(r.video_duration || r.duration || 0) || undefined,

      views: estimatedViews,
      reach: Math.floor(estimatedViews * 0.77), // Estimate: ~77% of views = unique reach
      impressions: Math.floor(estimatedViews * 1.15), // Estimate
      likes,
      comments,
      shares: 0, // Not available from scraper APIs
      saves: 0, // Not available from scraper APIs

      plays: mediaType === 'reel' ? views : undefined,
      averageWatchTime: undefined,
      completionRate: undefined,
      threeSecondHoldRate: undefined,

      followerReach: Math.floor(estimatedViews * 0.3 * 0.77),
      nonFollowerReach: Math.floor(estimatedViews * 0.7 * 0.77),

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
  } catch {
    return null;
  }
}

// ── Helper functions ────────────────────────────────────────────────────────

function extractCaption(raw: Record<string, unknown>): string {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r = raw as any;
  if (typeof r.caption === 'string') return r.caption;
  if (typeof r.caption === 'object' && r.caption !== null) {
    return String(r.caption.text || r.caption.content || '');
  }
  if (typeof r.text === 'string') return r.text;
  if (r.edge_media_to_caption?.edges?.[0]?.node?.text) {
    return String(r.edge_media_to_caption.edges[0].node.text);
  }
  return '';
}

function extractTimestamp(raw: Record<string, unknown>): number {
  // Unix timestamp
  if (typeof raw.taken_at === 'number') return raw.taken_at * 1000;
  if (typeof raw.timestamp === 'number') {
    return raw.timestamp > 1e12 ? raw.timestamp : raw.timestamp * 1000;
  }
  if (typeof raw.taken_at_timestamp === 'number') return raw.taken_at_timestamp * 1000;

  // ISO string
  if (typeof raw.taken_at === 'string') return new Date(raw.taken_at).getTime();
  if (typeof raw.timestamp === 'string') return new Date(raw.timestamp).getTime();

  return Date.now();
}

function detectMediaType(raw: Record<string, unknown>): 'reel' | 'carousel' | 'image' {
  const type = String(raw.media_type || raw.type || raw.product_type || '').toLowerCase();

  if (type.includes('reel') || type === 'clips' || raw.product_type === 'clips') return 'reel';
  if (type.includes('video') || type === '2' || raw.is_video === true || raw.video_url) return 'reel';
  if (type.includes('carousel') || type.includes('sidecar') || type === '8' || raw.carousel_media) return 'carousel';
  return 'image';
}

function extractHashtags(caption: string): string[] {
  const matches = caption.match(/#(\w+)/g);
  return matches ? matches.map(h => h.replace('#', '')) : [];
}

function guessContentPillar(caption: string): InstagramPost['contentPillar'] {
  const lower = caption.toLowerCase();
  if (lower.includes('satisfying') || lower.includes('asmr') || lower.includes('process') ||
      lower.includes('laser') || lower.includes('engrav') || lower.includes('close-up') ||
      lower.includes('timelapse') || lower.includes('time-lapse') || lower.includes('watch'))
    return 'process';
  if (lower.includes('customer') || lower.includes('reaction') || lower.includes('reveal') ||
      lower.includes('unbox') || lower.includes('review'))
    return 'customer';
  if (lower.includes('how to') || lower.includes('tip') || lower.includes('guide') ||
      lower.includes('tutorial') || lower.includes('learn') || lower.includes('never'))
    return 'education';
  if (lower.includes('behind') || lower.includes('shop') || lower.includes('workspace') ||
      lower.includes('day in') || lower.includes('studio'))
    return 'bts';
  return 'product';
}

function guessCampaignIntent(caption: string): InstagramPost['campaignIntent'] {
  const lower = caption.toLowerCase();
  if (lower.includes('link in bio') || lower.includes('shop now') || lower.includes('order') ||
      lower.includes('available') || lower.includes('dm'))
    return 'conversion';
  if (lower.includes('follow') || lower.includes('care') || lower.includes('thank'))
    return 'retention';
  if (lower.includes('custom') || lower.includes('gift idea') || lower.includes('which one'))
    return 'consideration';
  return 'awareness';
}

// ── Test Connection ─────────────────────────────────────────────────────────

export async function testRapidApiConnection(
  username: string,
  apiKey: string,
  provider: string = 'instagram-scraper-api2'
): Promise<{ success: boolean; username?: string; followers?: number; error?: string }> {
  try {
    const profile = await fetchProfile(username, apiKey, provider);
    return {
      success: true,
      username: profile.username,
      followers: profile.followers,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return { success: false, error: message };
  }
}
