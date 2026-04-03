'use client';

import { useMemo } from 'react';
import type { PostWithMetrics } from '@/types/instagram';
import { TIER_CONFIG, formatNumber } from '@/lib/metrics';

/* ── Types ──────────────────────────────────────────────────────────────── */

interface TopPostsProps {
  posts: PostWithMetrics[];
}

/* ── Post Row ───────────────────────────────────────────────────────────── */

function PostRow({
  post,
  rank,
}: {
  post: PostWithMetrics;
  rank: number;
}) {
  const tierCfg = TIER_CONFIG[post.performanceTier];

  const truncatedCaption =
    post.caption.length > 40
      ? post.caption.slice(0, 40).trim() + '...'
      : post.caption;

  return (
    <div className="flex items-center gap-2 py-1.5 px-2 text-xs">
      {/* Rank */}
      <span className="flex-shrink-0 w-4 text-right font-data font-bold text-text-tertiary">
        {rank}
      </span>

      {/* Caption */}
      <span className="flex-1 min-w-0 truncate text-text-primary">
        {truncatedCaption}
      </span>

      {/* Views */}
      <span className="flex-shrink-0 font-data text-text-secondary tabular-nums">
        {formatNumber(post.views)}
      </span>

      {/* Tier badge */}
      <span
        className="flex-shrink-0 px-1.5 py-0.5 rounded text-[10px] font-data font-semibold uppercase tracking-wider leading-none"
        style={{
          color: tierCfg.color,
          background: tierCfg.bgColor,
        }}
      >
        {tierCfg.label}
      </span>
    </div>
  );
}

/* ── Component ──────────────────────────────────────────────────────────── */

export function TopPosts({ posts }: TopPostsProps) {
  const { topPosts, bottomPosts } = useMemo(() => {
    const sorted = [...posts].sort(
      (a, b) => b.performanceIndex - a.performanceIndex,
    );
    return {
      topPosts: sorted.slice(0, 5),
      bottomPosts: sorted.slice(-5).reverse(),
    };
  }, [posts]);

  return (
    <div className="glass-card p-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Top 5 */}
        <div>
          <h3 className="text-xs font-heading font-semibold text-neon uppercase tracking-wider mb-1.5 px-2">
            Top 5
          </h3>
          <div className="divide-y divide-white/[0.04]">
            {topPosts.map((post, idx) => (
              <PostRow key={post.id} post={post} rank={idx + 1} />
            ))}
          </div>
        </div>

        {/* Bottom 5 */}
        <div>
          <h3 className="text-xs font-heading font-semibold text-amber uppercase tracking-wider mb-1.5 px-2">
            Bottom 5
          </h3>
          <div className="divide-y divide-white/[0.04]">
            {bottomPosts.map((post, idx) => (
              <PostRow key={post.id} post={post} rank={idx + 1} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
