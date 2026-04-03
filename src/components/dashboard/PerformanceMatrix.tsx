'use client';

import { useMemo, useCallback } from 'react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
  ZAxis,
} from 'recharts';
import { Crosshair } from 'lucide-react';
import type { PostWithMetrics } from '@/types/instagram';
import { TIER_CONFIG, formatNumber } from '@/lib/metrics';

/* ── Types ──────────────────────────────────────────────────────────────── */

interface PerformanceMatrixProps {
  posts: PostWithMetrics[];
}

interface ScatterPoint {
  id: string;
  x: number; // views (log scale)
  y: number; // weighted engagement score
  z: number; // shares (for dot size)
  caption: string;
  views: number;
  engagement: number;
  shares: number;
  tier: PostWithMetrics['performanceTier'];
  color: string;
}

/* ── Custom Tooltip ─────────────────────────────────────────────────────── */

interface TooltipPayloadItem {
  payload: ScatterPoint;
}

function MatrixTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  const tierCfg = TIER_CONFIG[d.tier];

  return (
    <div className="chart-tooltip max-w-[280px]">
      {/* Caption */}
      <p className="text-text-primary text-xs leading-relaxed mb-2 line-clamp-2">
        {d.caption.length > 80 ? d.caption.slice(0, 80) + '...' : d.caption}
      </p>

      {/* Metrics grid */}
      <div className="grid grid-cols-3 gap-3 mb-2">
        <div>
          <div className="text-[10px] text-text-tertiary uppercase tracking-wider mb-0.5">
            Views
          </div>
          <div className="font-data text-xs text-cyan">
            {formatNumber(d.views)}
          </div>
        </div>
        <div>
          <div className="text-[10px] text-text-tertiary uppercase tracking-wider mb-0.5">
            Engagement
          </div>
          <div className="font-data text-xs text-laser">
            {d.engagement.toFixed(2)}%
          </div>
        </div>
        <div>
          <div className="text-[10px] text-text-tertiary uppercase tracking-wider mb-0.5">
            Shares
          </div>
          <div className="font-data text-xs text-purple">
            {formatNumber(d.shares)}
          </div>
        </div>
      </div>

      {/* Tier badge */}
      <div className="flex items-center gap-2">
        <span
          className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-data font-semibold uppercase tracking-wider"
          style={{
            color: tierCfg.color,
            background: tierCfg.bgColor,
          }}
        >
          {tierCfg.label}
        </span>
      </div>
    </div>
  );
}

/* ── Quadrant Labels ────────────────────────────────────────────────────── */

function QuadrantLabels({
  avgX,
  avgY,
  minX,
  maxX,
  minY,
  maxY,
}: {
  avgX: number;
  avgY: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}) {
  const labels = [
    {
      text: 'UNICORNS',
      emoji: '',
      x: avgX + (maxX - avgX) * 0.5,
      y: avgY + (maxY - avgY) * 0.7,
      color: 'var(--color-neon)',
    },
    {
      text: 'HIDDEN GEMS',
      emoji: '',
      x: minX + (avgX - minX) * 0.4,
      y: avgY + (maxY - avgY) * 0.7,
      color: 'var(--color-amber)',
    },
    {
      text: 'NEEDS OPTIMIZATION',
      emoji: '',
      x: avgX + (maxX - avgX) * 0.5,
      y: minY + (avgY - minY) * 0.3,
      color: 'var(--color-text-tertiary)',
    },
    {
      text: 'RETIRE',
      emoji: '',
      x: minX + (avgX - minX) * 0.4,
      y: minY + (avgY - minY) * 0.3,
      color: 'var(--color-laser)',
    },
  ];

  // Quadrant labels are rendered as recharts reference labels via the
  // component. Since recharts doesn't natively support quadrant text,
  // we overlay them absolutely.
  void labels;
  void avgX;
  void avgY;
  void minX;
  void maxX;
  void minY;
  void maxY;
  return null;
}

/* ── Component ──────────────────────────────────────────────────────────── */

export function PerformanceMatrix({ posts }: PerformanceMatrixProps) {
  const { data, avgViews, avgEngagement, viewDomain, engDomain } = useMemo(() => {
    const points: ScatterPoint[] = posts.map((p) => ({
      id: p.id,
      x: p.views,
      y: p.weightedEngagementScore,
      z: Math.max(p.shares, 20),
      caption: p.caption,
      views: p.views,
      engagement: p.weightedEngagementScore,
      shares: p.shares,
      tier: p.performanceTier,
      color: TIER_CONFIG[p.performanceTier].color,
    }));

    const allViews = points.map((p) => p.x);
    const allEng = points.map((p) => p.y);
    const aViews = allViews.reduce((s, v) => s + v, 0) / allViews.length;
    const aEng = allEng.reduce((s, v) => s + v, 0) / allEng.length;

    const minV = Math.min(...allViews) * 0.7;
    const maxV = Math.max(...allViews) * 1.1;
    const minE = Math.max(0, Math.min(...allEng) * 0.7);
    const maxE = Math.max(...allEng) * 1.15;

    return {
      data: points,
      avgViews: aViews,
      avgEngagement: aEng,
      viewDomain: [minV, maxV] as [number, number],
      engDomain: [minE, maxE] as [number, number],
    };
  }, [posts]);

  const handleClick = useCallback((entry: ScatterPoint) => {
    // Could navigate to post detail; for now just log
    console.log('Clicked post:', entry.id);
  }, []);

  // Quadrant label positioning
  const quadrants = useMemo(() => {
    return [
      {
        text: 'UNICORNS',
        position: 'top-right',
        color: 'var(--color-neon)',
      },
      {
        text: 'HIDDEN GEMS',
        position: 'top-left',
        color: 'var(--color-amber)',
      },
      {
        text: 'NEEDS OPTIMIZATION',
        position: 'bottom-right',
        color: 'rgba(255,255,255,0.2)',
      },
      {
        text: 'RETIRE',
        position: 'bottom-left',
        color: 'var(--color-laser)',
      },
    ];
  }, []);

  return (
    <div className="glass-card relative overflow-hidden p-6">
      {/* Laser-red top border */}
      <div
        className="absolute top-0 left-0 right-0 h-[2px]"
        style={{
          background:
            'linear-gradient(90deg, transparent, var(--color-laser) 30%, var(--color-laser) 70%, transparent)',
        }}
      />

      {/* Header */}
      <div className="flex items-start gap-3 mb-6">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-laser/10 flex-shrink-0">
          <Crosshair size={18} className="text-laser" />
        </div>
        <div>
          <h2 className="section-title text-base">Content Performance Matrix</h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Views vs. Weighted Engagement — find your winning formulas
          </p>
        </div>
      </div>

      {/* Quadrant labels overlay */}
      <div className="relative">
        <div className="absolute inset-0 pointer-events-none z-10">
          {/* Top-right: UNICORNS */}
          <span
            className="absolute font-data text-[10px] font-semibold uppercase tracking-[0.12em] opacity-40"
            style={{ top: '12%', right: '8%', color: quadrants[0].color }}
          >
            {quadrants[0].text}
          </span>
          {/* Top-left: HIDDEN GEMS */}
          <span
            className="absolute font-data text-[10px] font-semibold uppercase tracking-[0.12em] opacity-40"
            style={{ top: '12%', left: '12%', color: quadrants[1].color }}
          >
            {quadrants[1].text}
          </span>
          {/* Bottom-right: NEEDS OPTIMIZATION */}
          <span
            className="absolute font-data text-[10px] font-semibold uppercase tracking-[0.12em] opacity-30"
            style={{ bottom: '16%', right: '8%', color: quadrants[2].color }}
          >
            {quadrants[2].text}
          </span>
          {/* Bottom-left: RETIRE */}
          <span
            className="absolute font-data text-[10px] font-semibold uppercase tracking-[0.12em] opacity-30"
            style={{ bottom: '16%', left: '12%', color: quadrants[3].color }}
          >
            {quadrants[3].text}
          </span>
        </div>

        {/* Chart */}
        <ResponsiveContainer width="100%" height={420}>
          <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 10 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(255,255,255,0.04)"
            />
            <XAxis
              type="number"
              dataKey="x"
              name="Views"
              domain={viewDomain}
              scale="log"
              tickFormatter={(v: number) => formatNumber(v)}
              tick={{ fill: 'var(--color-text-tertiary)', fontSize: 11 }}
              axisLine={{ stroke: 'rgba(255,255,255,0.06)' }}
              tickLine={{ stroke: 'rgba(255,255,255,0.06)' }}
              label={{
                value: 'Views',
                position: 'insideBottom',
                offset: -10,
                fill: 'var(--color-text-secondary)',
                fontSize: 11,
              }}
            />
            <YAxis
              type="number"
              dataKey="y"
              name="Engagement"
              domain={engDomain}
              tickFormatter={(v: number) => v.toFixed(1)}
              tick={{ fill: 'var(--color-text-tertiary)', fontSize: 11 }}
              axisLine={{ stroke: 'rgba(255,255,255,0.06)' }}
              tickLine={{ stroke: 'rgba(255,255,255,0.06)' }}
              label={{
                value: 'Weighted Engagement Score',
                angle: -90,
                position: 'insideLeft',
                offset: 5,
                fill: 'var(--color-text-secondary)',
                fontSize: 11,
                style: { textAnchor: 'middle' },
              }}
            />
            <ZAxis
              type="number"
              dataKey="z"
              range={[80, 600]}
              name="Shares"
            />

            {/* Average lines (quadrant dividers) */}
            <ReferenceLine
              x={avgViews}
              stroke="rgba(255,255,255,0.12)"
              strokeDasharray="6 4"
              label={{
                value: `Avg Views: ${formatNumber(avgViews)}`,
                position: 'insideTopRight',
                fill: 'var(--color-text-tertiary)',
                fontSize: 10,
              }}
            />
            <ReferenceLine
              y={avgEngagement}
              stroke="rgba(255,255,255,0.12)"
              strokeDasharray="6 4"
              label={{
                value: `Avg Eng: ${avgEngagement.toFixed(1)}`,
                position: 'insideTopRight',
                fill: 'var(--color-text-tertiary)',
                fontSize: 10,
              }}
            />

            <Tooltip
              content={<MatrixTooltip />}
              cursor={{ strokeDasharray: '3 3', stroke: 'rgba(255,255,255,0.1)' }}
            />

            <Scatter
              data={data}
              onClick={(entry) => handleClick(entry as unknown as ScatterPoint)}
              style={{ cursor: 'pointer' }}
            >
              {data.map((entry) => (
                <Cell
                  key={entry.id}
                  fill={entry.color}
                  fillOpacity={0.75}
                  stroke={entry.color}
                  strokeWidth={1}
                  strokeOpacity={0.3}
                />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 mt-4 pt-4 border-t border-border">
        <span className="text-[10px] text-text-tertiary uppercase tracking-wider font-data mr-2">
          Tier:
        </span>
        {(Object.keys(TIER_CONFIG) as Array<keyof typeof TIER_CONFIG>).map((tier) => {
          const cfg = TIER_CONFIG[tier];
          return (
            <div key={tier} className="flex items-center gap-1.5">
              <div
                className="w-2.5 h-2.5 rounded-full"
                style={{ background: cfg.color }}
              />
              <span className="text-[11px] font-data text-text-secondary">
                {cfg.label}
              </span>
            </div>
          );
        })}
        <span className="text-[10px] text-text-tertiary ml-auto">
          Dot size = share count
        </span>
      </div>

      {/* Suppress unused component warning */}
      <QuadrantLabels
        avgX={avgViews}
        avgY={avgEngagement}
        minX={viewDomain[0]}
        maxX={viewDomain[1]}
        minY={engDomain[0]}
        maxY={engDomain[1]}
      />
    </div>
  );
}
