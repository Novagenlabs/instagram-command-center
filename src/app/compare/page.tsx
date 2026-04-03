'use client';

import { useState, useMemo, useEffect } from 'react';
import { ChevronDown, Lightbulb } from 'lucide-react';
import { MOCK_POSTS } from '@/lib/mock-data';
import { loadPosts } from '@/lib/data-store';
import { InstagramPost } from '@/types/instagram';
import { computeAllPostMetrics, TIER_CONFIG, formatNumber, formatPercent, formatDuration } from '@/lib/metrics';
import type { PostWithMetrics } from '@/types/instagram';

const PILLAR_LABELS: Record<string, string> = { process: 'Process', product: 'Product', education: 'Education', customer: 'Customer', bts: 'BTS' };
const HOOK_LABELS: Record<string, string> = { question: 'Question', 'bold-statement': 'Bold Statement', 'visual-surprise': 'Visual Surprise', 'result-first': 'Result First', contrarian: 'Contrarian', 'curiosity-gap': 'Curiosity Gap' };
const FORMAT_LABELS: Record<string, string> = { 'talking-head': 'Talking Head', 'b-roll': 'B-Roll', timelapse: 'Timelapse', 'before-after': 'Before/After', asmr: 'ASMR', 'trending-audio': 'Trending Audio', montage: 'Montage' };

/* ── Compact metric row ─────────────────────────────────────────────────── */

function MetricRow({ label, a, b, fmt, higher = true }: { label: string; a: number; b: number; fmt: (v: number) => string; higher?: boolean }) {
  const max = Math.max(a, b, 0.001);
  const diff = Math.abs(a - b);
  const tie = diff < max * 0.02;
  const aWins = !tie && (higher ? a > b : a < b);
  const bWins = !tie && !aWins;
  return (
    <div className="grid grid-cols-[72px_1fr_60px_1fr_72px] gap-1 items-center h-7">
      <span className={`font-data text-[11px] tabular-nums text-right ${aWins ? 'text-[#34D399] font-semibold' : bWins ? 'text-[#52525B]' : 'text-[#A0A0AB]'}`}>{fmt(a)}</span>
      <div className="h-1 bg-white/[0.04] rounded-full overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(a / max) * 100}%`, background: aWins ? '#34D399' : '#52525B', opacity: 0.6 }} /></div>
      <span className="text-[10px] text-[#52525B] text-center font-data uppercase">{label}</span>
      <div className="h-1 bg-white/[0.04] rounded-full overflow-hidden flex justify-end"><div className="h-full rounded-full" style={{ width: `${(b / max) * 100}%`, background: bWins ? '#34D399' : '#52525B', opacity: 0.6 }} /></div>
      <span className={`font-data text-[11px] tabular-nums ${bWins ? 'text-[#34D399] font-semibold' : aWins ? 'text-[#52525B]' : 'text-[#A0A0AB]'}`}>{fmt(b)}</span>
    </div>
  );
}

/* ── Attribute row ──────────────────────────────────────────────────────── */

function AttrRow({ label, a, b }: { label: string; a: string; b: string }) {
  const same = a === b;
  return (
    <div className="grid grid-cols-3 items-center h-6">
      <span className={`text-[11px] font-data text-right ${same ? 'text-[#52525B]' : 'text-[#FAFAFA]'}`}>{a}</span>
      <span className="text-[10px] text-[#52525B] text-center font-data uppercase">{label}</span>
      <span className={`text-[11px] font-data ${same ? 'text-[#52525B]' : 'text-[#FAFAFA]'}`}>{b}</span>
    </div>
  );
}

/* ── Analysis engine (condensed) ────────────────────────────────────────── */

function generateInsights(a: PostWithMetrics, b: PostWithMetrics): string[] {
  const insights: string[] = [];
  const w = a.performanceIndex >= b.performanceIndex ? a : b;
  const l = w === a ? b : a;
  const wL = w === a ? 'A' : 'B';

  if (w.duration && l.duration && Math.abs(w.duration - l.duration) > 5 && w.duration < l.duration)
    insights.push(`Post ${wL} is ${Math.abs(w.duration - l.duration)}s shorter — shorter reels complete better.`);
  if (w.completionRate && l.completionRate && Math.abs(w.completionRate - l.completionRate) > 0.05)
    insights.push(`${((w.completionRate - l.completionRate) * 100).toFixed(0)}% higher completion rate on Post ${wL}. This is the #1 algorithm signal.`);
  if (w.hookType && l.hookType && w.hookType !== l.hookType)
    insights.push(`"${HOOK_LABELS[w.hookType] || w.hookType}" hook outperformed "${HOOK_LABELS[l.hookType] || l.hookType}" hook.`);
  if (w.contentFormat && l.contentFormat && w.contentFormat !== l.contentFormat)
    insights.push(`${FORMAT_LABELS[w.contentFormat] || w.contentFormat} format drove ${((w.views / Math.max(l.views, 1) - 1) * 100).toFixed(0)}% more views.`);
  if (w.hasSubtitles !== l.hasSubtitles && w.hasSubtitles)
    insights.push(`Subtitles present on winning post — 80% of viewers watch with sound off.`);
  if (w.shares - l.shares > 50)
    insights.push(`${formatNumber(w.shares - l.shares)} more shares on Post ${wL}. DM shares are weighted 3-5x by the algorithm.`);
  if (w.contentPillar !== l.contentPillar)
    insights.push(`"${PILLAR_LABELS[w.contentPillar]}" content outperformed "${PILLAR_LABELS[l.contentPillar]}".`);
  if (!w.hasFaceInFrame && l.hasFaceInFrame)
    insights.push(`Process content without face outperformed talking-head content.`);

  if (insights.length === 0) insights.push(`Post ${wL} had a stronger combination of hook, format, and timing.`);
  return insights;
}

/* ── Main ───────────────────────────────────────────────────────────────── */

export default function ComparePage() {
  const [rawPosts, setRawPosts] = useState<InstagramPost[]>(MOCK_POSTS);
  useEffect(() => { loadPosts().then(r => setRawPosts(r.posts)); }, []);

  const allPosts = useMemo(() => {
    return [...computeAllPostMetrics(rawPosts)].sort((a, b) => b.performanceIndex - a.performanceIndex);
  }, [rawPosts]);

  const [postAId, setPostAId] = useState('');
  const [postBId, setPostBId] = useState('');

  useEffect(() => {
    if (allPosts.length > 0 && !postAId) {
      setPostAId(allPosts[0]?.id ?? '');
      setPostBId(allPosts[allPosts.length - 1]?.id ?? '');
    }
  }, [allPosts, postAId]);

  const postA = useMemo(() => allPosts.find(p => p.id === postAId) ?? allPosts[0], [allPosts, postAId]);
  const postB = useMemo(() => allPosts.find(p => p.id === postBId) ?? allPosts[allPosts.length - 1], [allPosts, postBId]);
  const aWins = postA?.performanceIndex >= postB?.performanceIndex;
  const insights = useMemo(() => postA && postB ? generateInsights(postA, postB) : [], [postA, postB]);

  if (!postA || !postB) return null;

  const tierA = TIER_CONFIG[postA.performanceTier];
  const tierB = TIER_CONFIG[postB.performanceTier];

  return (
    <div className="space-y-3">
      {/* Header + selectors — one line */}
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-xl font-bold text-text-primary">Compare</h1>
      </div>

      {/* Post selectors — compact inline */}
      <div className="glass-card p-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <select value={postAId} onChange={e => setPostAId(e.target.value)} className="w-full pl-3 pr-8 py-1.5 rounded-md bg-[#09090B] border border-border text-xs text-text-primary font-sans appearance-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#FF3333]/30">
              {allPosts.map(p => <option key={p.id} value={p.id}>[{TIER_CONFIG[p.performanceTier].label}] {formatNumber(p.views)} - {p.caption.slice(0, 40)}...</option>)}
            </select>
            <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#52525B] pointer-events-none" />
          </div>
          <span className="text-[10px] font-data text-[#52525B]">vs</span>
          <div className="relative flex-1">
            <select value={postBId} onChange={e => setPostBId(e.target.value)} className="w-full pl-3 pr-8 py-1.5 rounded-md bg-[#09090B] border border-border text-xs text-text-primary font-sans appearance-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#FF3333]/30">
              {allPosts.map(p => <option key={p.id} value={p.id}>[{TIER_CONFIG[p.performanceTier].label}] {formatNumber(p.views)} - {p.caption.slice(0, 40)}...</option>)}
            </select>
            <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#52525B] pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Everything in one card — two columns */}
      <div className="glass-card p-4">
        {/* Post headers */}
        <div className="grid grid-cols-2 gap-4 mb-4 pb-3 border-b border-border">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className={`text-[10px] font-data font-bold uppercase px-1.5 py-0.5 rounded ${aWins ? 'bg-[#34D399]/10 text-[#34D399]' : 'bg-[#FF3333]/10 text-[#FF3333]'}`}>
                A {aWins ? '(Winner)' : ''}
              </span>
              <span className="text-[10px] font-data font-semibold uppercase px-1.5 py-0.5 rounded" style={{ color: tierA.color, background: tierA.bgColor }}>{tierA.label}</span>
              <span className="font-data text-xs tabular-nums text-[#A0A0AB]">{formatNumber(postA.views)} views</span>
            </div>
            <p className="text-xs text-[#A0A0AB] line-clamp-2 leading-relaxed">{postA.caption}</p>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className={`text-[10px] font-data font-bold uppercase px-1.5 py-0.5 rounded ${!aWins ? 'bg-[#34D399]/10 text-[#34D399]' : 'bg-[#FF3333]/10 text-[#FF3333]'}`}>
                B {!aWins ? '(Winner)' : ''}
              </span>
              <span className="text-[10px] font-data font-semibold uppercase px-1.5 py-0.5 rounded" style={{ color: tierB.color, background: tierB.bgColor }}>{tierB.label}</span>
              <span className="font-data text-xs tabular-nums text-[#A0A0AB]">{formatNumber(postB.views)} views</span>
            </div>
            <p className="text-xs text-[#A0A0AB] line-clamp-2 leading-relaxed">{postB.caption}</p>
          </div>
        </div>

        {/* Metrics — NO progress bars, just numbers in a tight grid */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-0 mb-4">
          <div>
            <div className="text-[10px] font-data text-[#52525B] uppercase mb-1">Reach & Views</div>
            <MetricRow label="Views" a={postA.views} b={postB.views} fmt={formatNumber} />
            <MetricRow label="Reach" a={postA.reach} b={postB.reach} fmt={formatNumber} />
          </div>
          <div>
            <div className="text-[10px] font-data text-[#52525B] uppercase mb-1">Engagement</div>
            <MetricRow label="Likes" a={postA.likes} b={postB.likes} fmt={formatNumber} />
            <MetricRow label="Shares" a={postA.shares} b={postB.shares} fmt={formatNumber} />
          </div>
          <div>
            <div className="text-[10px] font-data text-[#52525B] uppercase mt-2 mb-1">Rates</div>
            <MetricRow label="Eng %" a={postA.engagementRate} b={postB.engagementRate} fmt={v => formatPercent(v)} />
            <MetricRow label="Score" a={postA.weightedEngagementScore} b={postB.weightedEngagementScore} fmt={v => v.toFixed(1)} />
          </div>
          <div>
            <div className="text-[10px] font-data text-[#52525B] uppercase mt-2 mb-1">Retention</div>
            <MetricRow label="Compl" a={(postA.completionRate ?? 0) * 100} b={(postB.completionRate ?? 0) * 100} fmt={v => formatPercent(v, 0)} />
            <MetricRow label="3s Hold" a={(postA.threeSecondHoldRate ?? 0) * 100} b={(postB.threeSecondHoldRate ?? 0) * 100} fmt={v => formatPercent(v, 0)} />
          </div>
        </div>

        {/* Attributes — single compact section */}
        <div className="border-t border-border pt-3 mb-4">
          <div className="text-[10px] font-data text-[#52525B] uppercase mb-2">Content Attributes</div>
          <div className="grid grid-cols-2 gap-x-6">
            <div>
              <AttrRow label="Duration" a={postA.duration ? formatDuration(postA.duration) : '—'} b={postB.duration ? formatDuration(postB.duration) : '—'} />
              <AttrRow label="Format" a={FORMAT_LABELS[postA.contentFormat ?? ''] ?? '—'} b={FORMAT_LABELS[postB.contentFormat ?? ''] ?? '—'} />
              <AttrRow label="Hook" a={HOOK_LABELS[postA.hookType ?? ''] ?? '—'} b={HOOK_LABELS[postB.hookType ?? ''] ?? '—'} />
              <AttrRow label="Pillar" a={PILLAR_LABELS[postA.contentPillar] ?? '—'} b={PILLAR_LABELS[postB.contentPillar] ?? '—'} />
            </div>
            <div>
              <AttrRow label="Audio" a={postA.audioType ?? '—'} b={postB.audioType ?? '—'} />
              <AttrRow label="Subs" a={postA.hasSubtitles ? 'Yes' : 'No'} b={postB.hasSubtitles ? 'Yes' : 'No'} />
              <AttrRow label="Face" a={postA.hasFaceInFrame ? 'Yes' : 'No'} b={postB.hasFaceInFrame ? 'Yes' : 'No'} />
              <AttrRow label="Pace" a={postA.editingPace ?? '—'} b={postB.editingPace ?? '—'} />
            </div>
          </div>
        </div>

        {/* Why — compact insights */}
        <div className="border-t border-border pt-3">
          <div className="flex items-center gap-1.5 mb-2">
            <Lightbulb size={12} className="text-[#FBBF24]" />
            <span className="text-[10px] font-data text-[#FBBF24] uppercase">Why {aWins ? 'A' : 'B'} Won</span>
            <span className="font-data text-xs tabular-nums text-[#A0A0AB] ml-auto">
              {postA.performanceIndex.toFixed(0)} vs {postB.performanceIndex.toFixed(0)} performance index
            </span>
          </div>
          <div className="space-y-1">
            {insights.map((s, i) => (
              <p key={i} className="text-xs text-[#A0A0AB] leading-relaxed pl-4 relative before:content-['•'] before:absolute before:left-0 before:text-[#52525B]">{s}</p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
