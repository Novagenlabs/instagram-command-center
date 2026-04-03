'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  FileText,
  Film,
  Images,
  ImageIcon,
  Search,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  ChevronRight,
  Eye,
  Heart,
  MessageCircle,
  Send,
  Bookmark,
  Clock,
  Zap,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { MOCK_POSTS } from '@/lib/mock-data';
import { loadPosts } from '@/lib/data-store';
import { InstagramPost } from '@/types/instagram';
import {
  computeAllPostMetrics,
  TIER_CONFIG,
  formatNumber,
  formatPercent,
  formatDuration,
} from '@/lib/metrics';
import type {
  PostWithMetrics,
  ContentPillar,
  MediaType,
  PerformanceTier,
} from '@/types/instagram';

/* ── Constants ──────────────────────────────────────────────────────────── */

type SortKey =
  | 'publishedAt'
  | 'type'
  | 'caption'
  | 'views'
  | 'likes'
  | 'comments'
  | 'shares'
  | 'saves'
  | 'engagementRate'
  | 'weightedEngagementScore'
  | 'completionRate'
  | 'performanceTier';

const MEDIA_ICONS: Record<MediaType, { icon: typeof Film; label: string; color: string }> = {
  reel: { icon: Film, label: 'Reel', color: 'var(--color-laser)' },
  carousel: { icon: Images, label: 'Carousel', color: 'var(--color-cyan)' },
  image: { icon: ImageIcon, label: 'Image', color: 'var(--color-amber)' },
};

const PILLAR_LABELS: Record<ContentPillar, string> = {
  process: 'Process & Craft',
  product: 'Product Showcase',
  education: 'Education',
  customer: 'Customer Stories',
  bts: 'Behind the Scenes',
};

const TIER_ORDER: Record<PerformanceTier, number> = {
  viral: 6,
  great: 5,
  good: 4,
  average: 3,
  'below-average': 2,
  flop: 1,
};

/* ── Expanded Row ───────────────────────────────────────────────────────── */

function ExpandedPostDetail({ post }: { post: PostWithMetrics }) {
  const tierCfg = TIER_CONFIG[post.performanceTier];

  return (
    <tr>
      <td colSpan={12} className="p-0">
        <div className="px-6 py-5 bg-bg-elevated/50 border-t border-b border-border">
          {/* Caption */}
          <p className="text-sm text-text-primary leading-relaxed mb-4">
            {post.caption}
          </p>

          {/* Metric grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-4">
            <MetricCell label="Reach" value={formatNumber(post.reach)} color="var(--color-cyan)" />
            <MetricCell label="Impressions" value={formatNumber(post.impressions)} color="var(--color-cyan)" />
            <MetricCell
              label="Eng. by Reach"
              value={formatPercent(post.engagementRateByReach)}
              color="var(--color-laser)"
            />
            <MetricCell
              label="Virality Score"
              value={post.viralityScore.toFixed(2)}
              color="var(--color-purple)"
            />
            <MetricCell
              label="Replay Ratio"
              value={post.replayRatio.toFixed(2) + 'x'}
              color="var(--color-amber)"
            />
            <MetricCell
              label="Performance Idx"
              value={post.performanceIndex.toFixed(0)}
              color={tierCfg.color}
            />
          </div>

          {/* Content attributes */}
          <div className="flex flex-wrap gap-2">
            {post.contentPillar && (
              <TagBadge label={`Pillar: ${PILLAR_LABELS[post.contentPillar]}`} />
            )}
            {post.contentFormat && (
              <TagBadge label={`Format: ${post.contentFormat}`} />
            )}
            {post.hookType && (
              <TagBadge label={`Hook: ${post.hookType}`} />
            )}
            {post.duration != null && (
              <TagBadge label={`Duration: ${formatDuration(post.duration)}`} />
            )}
            {post.audioType && (
              <TagBadge label={`Audio: ${post.audioType}`} />
            )}
            {post.hasSubtitles && <TagBadge label="Subtitles" />}
            {post.hasFaceInFrame && <TagBadge label="Face in Frame" />}
            {post.hasProductTag && <TagBadge label="Product Tag" />}
          </div>

          {/* Hashtags */}
          {post.hashtags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {post.hashtags.map((tag) => (
                <span
                  key={tag}
                  className="text-[11px] font-data text-cyan/70 px-1.5 py-0.5 rounded bg-cyan/[0.06]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </td>
    </tr>
  );
}

function MetricCell({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div>
      <div className="text-[10px] text-text-tertiary uppercase tracking-wider mb-0.5">
        {label}
      </div>
      <div className="font-data text-sm font-medium" style={{ color }}>
        {value}
      </div>
    </div>
  );
}

function TagBadge({ label }: { label: string }) {
  return (
    <span className="text-[11px] font-data text-text-secondary px-2 py-0.5 rounded-md bg-white/[0.04] border border-border">
      {label}
    </span>
  );
}

/* ── Sort Header ────────────────────────────────────────────────────────── */

function SortHeader({
  label,
  sortKey,
  currentSort,
  currentDir,
  onSort,
  align = 'left',
}: {
  label: string;
  sortKey: SortKey;
  currentSort: SortKey;
  currentDir: 'asc' | 'desc';
  onSort: (key: SortKey) => void;
  align?: 'left' | 'right';
}) {
  const isActive = currentSort === sortKey;
  return (
    <th
      className={`px-3 py-3 text-[10px] font-data uppercase tracking-wider cursor-pointer select-none whitespace-nowrap hover:text-text-primary transition-colors ${
        align === 'right' ? 'text-right' : 'text-left'
      } ${isActive ? 'text-laser' : 'text-text-tertiary'}`}
      onClick={() => onSort(sortKey)}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        {isActive ? (
          currentDir === 'asc' ? (
            <ChevronUp size={12} />
          ) : (
            <ChevronDown size={12} />
          )
        ) : (
          <ChevronsUpDown size={10} className="opacity-30" />
        )}
      </span>
    </th>
  );
}

/* ── Main Component ─────────────────────────────────────────────────────── */

export default function PostsPage() {
  const [rawPosts, setRawPosts] = useState<InstagramPost[]>(MOCK_POSTS);

  useEffect(() => {
    loadPosts().then(result => setRawPosts(result.posts));
  }, []);

  const allPosts = useMemo(() => computeAllPostMetrics(rawPosts), [rawPosts]);

  // State
  const [sortKey, setSortKey] = useState<SortKey>('publishedAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPillar, setFilterPillar] = useState<ContentPillar | 'all'>('all');
  const [filterType, setFilterType] = useState<MediaType | 'all'>('all');
  const [filterTier, setFilterTier] = useState<PerformanceTier | 'all'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Sort handler
  const handleSort = useCallback(
    (key: SortKey) => {
      if (sortKey === key) {
        setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortKey(key);
        setSortDir('desc');
      }
    },
    [sortKey],
  );

  // Filter + sort posts
  const filteredPosts = useMemo(() => {
    let posts = [...allPosts];

    // Text search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      posts = posts.filter((p) => p.caption.toLowerCase().includes(q));
    }

    // Pillar filter
    if (filterPillar !== 'all') {
      posts = posts.filter((p) => p.contentPillar === filterPillar);
    }

    // Type filter
    if (filterType !== 'all') {
      posts = posts.filter((p) => p.type === filterType);
    }

    // Tier filter
    if (filterTier !== 'all') {
      posts = posts.filter((p) => p.performanceTier === filterTier);
    }

    // Sort
    posts.sort((a, b) => {
      let aVal: number | string;
      let bVal: number | string;

      switch (sortKey) {
        case 'publishedAt':
          aVal = new Date(a.publishedAt).getTime();
          bVal = new Date(b.publishedAt).getTime();
          break;
        case 'type':
          aVal = a.type;
          bVal = b.type;
          break;
        case 'caption':
          aVal = a.caption.toLowerCase();
          bVal = b.caption.toLowerCase();
          break;
        case 'completionRate':
          aVal = a.completionRate ?? 0;
          bVal = b.completionRate ?? 0;
          break;
        case 'performanceTier':
          aVal = TIER_ORDER[a.performanceTier];
          bVal = TIER_ORDER[b.performanceTier];
          break;
        default:
          aVal = a[sortKey] as number;
          bVal = b[sortKey] as number;
      }

      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return posts;
  }, [allPosts, searchQuery, filterPillar, filterType, filterTier, sortKey, sortDir]);

  // Summary stats
  const summary = useMemo(() => {
    const posts = filteredPosts;
    if (posts.length === 0) {
      return { count: 0, views: 0, likes: 0, comments: 0, shares: 0, saves: 0, avgEng: 0, avgScore: 0 };
    }
    return {
      count: posts.length,
      views: posts.reduce((s, p) => s + p.views, 0),
      likes: posts.reduce((s, p) => s + p.likes, 0),
      comments: posts.reduce((s, p) => s + p.comments, 0),
      shares: posts.reduce((s, p) => s + p.shares, 0),
      saves: posts.reduce((s, p) => s + p.saves, 0),
      avgEng: posts.reduce((s, p) => s + p.engagementRate, 0) / posts.length,
      avgScore: posts.reduce((s, p) => s + p.weightedEngagementScore, 0) / posts.length,
    };
  }, [filteredPosts]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="mb-2">
        <div className="flex items-center gap-3 mb-1">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-laser/10">
            <FileText size={18} className="text-laser" />
          </div>
          <div>
            <h1 className="font-heading text-2xl font-bold text-text-primary tracking-tight">
              All Posts
            </h1>
            <div
              className="h-[2px] w-20 mt-1 rounded-full"
              style={{
                background:
                  'linear-gradient(90deg, var(--color-laser), transparent)',
              }}
            />
          </div>
        </div>
        <p className="text-sm text-text-secondary mt-1">
          Full sortable data table of all {allPosts.length} posts
        </p>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <SummaryChip icon={FileText} label="Posts" value={summary.count.toString()} color="var(--color-text-primary)" />
        <SummaryChip icon={Eye} label="Views" value={formatNumber(summary.views)} color="var(--color-cyan)" />
        <SummaryChip icon={Heart} label="Likes" value={formatNumber(summary.likes)} color="var(--color-laser)" />
        <SummaryChip icon={MessageCircle} label="Comments" value={formatNumber(summary.comments)} color="var(--color-amber)" />
        <SummaryChip icon={Send} label="Shares" value={formatNumber(summary.shares)} color="var(--color-purple)" />
        <SummaryChip icon={Bookmark} label="Saves" value={formatNumber(summary.saves)} color="var(--color-neon)" />
        <SummaryChip icon={Clock} label="Avg Eng%" value={formatPercent(summary.avgEng)} color="var(--color-laser)" />
        <SummaryChip icon={Zap} label="Avg Score" value={summary.avgScore.toFixed(2)} color="var(--color-amber)" />
      </div>

      {/* Filter Bar */}
      <div className="glass-card p-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary"
            />
            <input
              type="text"
              placeholder="Search captions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-bg-input border border-border text-sm text-text-primary placeholder:text-text-tertiary focus:border-laser/40 focus:outline-none focus:ring-1 focus:ring-laser/20 transition-colors font-sans"
            />
          </div>

          {/* Pillar */}
          <select
            value={filterPillar}
            onChange={(e) => setFilterPillar(e.target.value as ContentPillar | 'all')}
            className="px-3 py-2 rounded-lg bg-bg-input border border-border text-sm text-text-secondary focus:border-laser/40 focus:outline-none font-data cursor-pointer"
          >
            <option value="all">All Pillars</option>
            {(Object.keys(PILLAR_LABELS) as ContentPillar[]).map((p) => (
              <option key={p} value={p}>
                {PILLAR_LABELS[p]}
              </option>
            ))}
          </select>

          {/* Media Type */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as MediaType | 'all')}
            className="px-3 py-2 rounded-lg bg-bg-input border border-border text-sm text-text-secondary focus:border-laser/40 focus:outline-none font-data cursor-pointer"
          >
            <option value="all">All Types</option>
            <option value="reel">Reels</option>
            <option value="carousel">Carousels</option>
            <option value="image">Images</option>
          </select>

          {/* Tier */}
          <select
            value={filterTier}
            onChange={(e) => setFilterTier(e.target.value as PerformanceTier | 'all')}
            className="px-3 py-2 rounded-lg bg-bg-input border border-border text-sm text-text-secondary focus:border-laser/40 focus:outline-none font-data cursor-pointer"
          >
            <option value="all">All Tiers</option>
            {(Object.keys(TIER_CONFIG) as PerformanceTier[]).map((t) => (
              <option key={t} value={t}>
                {TIER_CONFIG[t].label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Data Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px]">
            <thead>
              <tr className="border-b border-border">
                {/* Expand chevron column */}
                <th className="w-8 px-2 py-3" />
                <SortHeader label="Date" sortKey="publishedAt" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} />
                <SortHeader label="Type" sortKey="type" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} />
                <SortHeader label="Caption" sortKey="caption" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} />
                <SortHeader label="Views" sortKey="views" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} align="right" />
                <SortHeader label="Likes" sortKey="likes" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} align="right" />
                <SortHeader label="Comments" sortKey="comments" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} align="right" />
                <SortHeader label="Shares" sortKey="shares" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} align="right" />
                <SortHeader label="Saves" sortKey="saves" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} align="right" />
                <SortHeader label="Eng %" sortKey="engagementRate" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} align="right" />
                <SortHeader label="W. Score" sortKey="weightedEngagementScore" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} align="right" />
                <SortHeader label="Compl %" sortKey="completionRate" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} align="right" />
                <SortHeader label="Tier" sortKey="performanceTier" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} />
              </tr>
            </thead>
            <tbody>
              {filteredPosts.map((post) => {
                const isExpanded = expandedId === post.id;
                const tierCfg = TIER_CONFIG[post.performanceTier];
                const mediaConfig = MEDIA_ICONS[post.type];
                const MediaIcon = mediaConfig.icon;

                let dateLabel: string;
                try {
                  dateLabel = format(parseISO(post.publishedAt), 'MMM d');
                } catch {
                  dateLabel = post.publishedAt;
                }

                return (
                  <React.Fragment key={post.id}>
                    <tr
                      className={`border-b border-border/50 cursor-pointer transition-colors duration-100 ${
                        isExpanded
                          ? 'bg-white/[0.02]'
                          : 'hover:bg-white/[0.02]'
                      }`}
                      onClick={() =>
                        setExpandedId(isExpanded ? null : post.id)
                      }
                    >
                      {/* Expand icon */}
                      <td className="px-2 py-3">
                        <ChevronRight
                          size={14}
                          className={`text-text-tertiary transition-transform duration-150 ${
                            isExpanded ? 'rotate-90' : ''
                          }`}
                        />
                      </td>

                      {/* Date */}
                      <td className="px-3 py-3 text-xs font-data text-text-secondary whitespace-nowrap">
                        {dateLabel}
                      </td>

                      {/* Type */}
                      <td className="px-3 py-3">
                        <div
                          className="w-7 h-7 rounded flex items-center justify-center"
                          style={{ background: `${mediaConfig.color}15` }}
                          title={mediaConfig.label}
                        >
                          <MediaIcon size={14} style={{ color: mediaConfig.color }} />
                        </div>
                      </td>

                      {/* Caption */}
                      <td className="px-3 py-3 text-xs text-text-primary max-w-[260px] truncate">
                        {post.caption.length > 60
                          ? post.caption.slice(0, 60).trim() + '...'
                          : post.caption}
                      </td>

                      {/* Views */}
                      <td className="px-3 py-3 text-right text-xs font-data text-cyan">
                        {formatNumber(post.views)}
                      </td>

                      {/* Likes */}
                      <td className="px-3 py-3 text-right text-xs font-data text-text-secondary">
                        {formatNumber(post.likes)}
                      </td>

                      {/* Comments */}
                      <td className="px-3 py-3 text-right text-xs font-data text-text-secondary">
                        {formatNumber(post.comments)}
                      </td>

                      {/* Shares */}
                      <td className="px-3 py-3 text-right text-xs font-data text-purple">
                        {formatNumber(post.shares)}
                      </td>

                      {/* Saves */}
                      <td className="px-3 py-3 text-right text-xs font-data text-neon">
                        {formatNumber(post.saves)}
                      </td>

                      {/* Engagement % */}
                      <td className="px-3 py-3 text-right text-xs font-data text-laser">
                        {formatPercent(post.engagementRate)}
                      </td>

                      {/* Weighted Score */}
                      <td className="px-3 py-3 text-right text-xs font-data text-amber">
                        {post.weightedEngagementScore.toFixed(2)}
                      </td>

                      {/* Completion % */}
                      <td className="px-3 py-3 text-right text-xs font-data text-text-secondary">
                        {post.completionRate != null
                          ? formatPercent(post.completionRate * 100, 0)
                          : '--'}
                      </td>

                      {/* Tier */}
                      <td className="px-3 py-3">
                        <span
                          className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-data font-semibold uppercase tracking-wider"
                          style={{
                            color: tierCfg.color,
                            background: tierCfg.bgColor,
                          }}
                        >
                          {tierCfg.label}
                        </span>
                      </td>
                    </tr>

                    {isExpanded && <ExpandedPostDetail post={post} />}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Empty state */}
        {filteredPosts.length === 0 && (
          <div className="py-16 text-center">
            <p className="text-text-tertiary text-sm">
              No posts match your filters.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Summary Chip ───────────────────────────────────────────────────────── */

function SummaryChip({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: typeof Eye;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="glass-card p-3 flex items-center gap-2.5">
      <Icon size={14} style={{ color }} className="flex-shrink-0" />
      <div className="min-w-0">
        <div className="text-[10px] text-text-tertiary uppercase tracking-wider font-data">
          {label}
        </div>
        <div className="font-data text-sm font-medium" style={{ color }}>
          {value}
        </div>
      </div>
    </div>
  );
}
