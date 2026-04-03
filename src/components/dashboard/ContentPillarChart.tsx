'use client';

import { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Layers } from 'lucide-react';
import type { ContentPillarStats } from '@/types/instagram';
import { formatNumber } from '@/lib/metrics';

/* ── Types ──────────────────────────────────────────────────────────────── */

interface ContentPillarChartProps {
  data: ContentPillarStats[];
}

/* ── Custom Tooltip ─────────────────────────────────────────────────────── */

interface TooltipPayloadItem {
  payload: ContentPillarStats & { avgWeightedScoreDisplay: number };
  color: string;
}

function PillarTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;

  return (
    <div className="chart-tooltip">
      <div className="flex items-center gap-2 mb-2">
        <div
          className="w-2.5 h-2.5 rounded-full"
          style={{ background: d.color }}
        />
        <span className="text-xs text-text-primary font-medium">{d.label}</span>
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-1.5">
        <div>
          <div className="text-[10px] text-text-tertiary uppercase tracking-wider">
            Avg Score
          </div>
          <div className="font-data text-xs text-text-primary">
            {d.avgWeightedScore.toFixed(2)}
          </div>
        </div>
        <div>
          <div className="text-[10px] text-text-tertiary uppercase tracking-wider">
            Avg Views
          </div>
          <div className="font-data text-xs text-cyan">
            {formatNumber(d.avgViews)}
          </div>
        </div>
        <div>
          <div className="text-[10px] text-text-tertiary uppercase tracking-wider">
            Posts
          </div>
          <div className="font-data text-xs text-text-primary">
            {d.count}
          </div>
        </div>
        <div>
          <div className="text-[10px] text-text-tertiary uppercase tracking-wider">
            Avg Shares
          </div>
          <div className="font-data text-xs text-purple">
            {Math.round(d.avgShares)}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Custom Y-axis Tick ─────────────────────────────────────────────────── */

interface CustomTickProps {
  x: number;
  y: number;
  payload: { value: string };
  data: (ContentPillarStats & { avgWeightedScoreDisplay: number })[];
}

function CustomYTick({ x, y, payload, data }: CustomTickProps) {
  const item = data.find((d) => d.label === payload.value);
  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={-8}
        y={0}
        dy={4}
        textAnchor="end"
        className="text-xs"
        fill="var(--color-text-secondary)"
        style={{ fontFamily: 'var(--font-sans)', fontSize: '12px' }}
      >
        {payload.value}
      </text>
      {item && (
        <text
          x={-8}
          y={16}
          textAnchor="end"
          fill="var(--color-text-tertiary)"
          style={{ fontFamily: 'var(--font-data)', fontSize: '10px' }}
        >
          {formatNumber(item.avgViews)} avg views
        </text>
      )}
    </g>
  );
}

/* ── Component ──────────────────────────────────────────────────────────── */

export function ContentPillarChart({ data }: ContentPillarChartProps) {
  const sortedData = useMemo(
    () =>
      [...data]
        .sort((a, b) => b.avgWeightedScore - a.avgWeightedScore)
        .map((d) => ({
          ...d,
          avgWeightedScoreDisplay: parseFloat(d.avgWeightedScore.toFixed(2)),
        })),
    [data],
  );

  const maxScore = useMemo(
    () => Math.max(...sortedData.map((d) => d.avgWeightedScoreDisplay), 1),
    [sortedData],
  );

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
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-purple/10 flex-shrink-0">
          <Layers size={18} className="text-purple" />
        </div>
        <div>
          <h2 className="section-title text-base">Content Pillars Performance</h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Average weighted engagement score by content category
          </p>
        </div>
      </div>

      {/* Chart */}
      <ResponsiveContainer width="100%" height={sortedData.length * 72 + 40}>
        <BarChart
          data={sortedData}
          layout="vertical"
          margin={{ top: 10, right: 60, bottom: 10, left: 140 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="rgba(255,255,255,0.04)"
            horizontal={false}
          />
          <XAxis
            type="number"
            domain={[0, maxScore * 1.15]}
            tick={{ fill: 'var(--color-text-tertiary)', fontSize: 11 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.06)' }}
            tickLine={false}
            tickFormatter={(v: number) => v.toFixed(1)}
          />
          <YAxis
            type="category"
            dataKey="label"
            /* eslint-disable @typescript-eslint/no-explicit-any */
            tick={((props: any) => (
              <CustomYTick
                x={props.x}
                y={props.y}
                payload={props.payload}
                data={sortedData}
              />
            )) as any}
            /* eslint-enable @typescript-eslint/no-explicit-any */
            axisLine={false}
            tickLine={false}
            width={135}
          />
          <Tooltip
            content={<PillarTooltip />}
            cursor={{ fill: 'rgba(255,255,255,0.02)' }}
          />
          <Bar
            dataKey="avgWeightedScoreDisplay"
            name="Avg Weighted Score"
            radius={[0, 6, 6, 0]}
            barSize={28}
            label={{
              position: 'right',
              fill: 'var(--color-text-secondary)',
              fontSize: 12,
              fontFamily: 'var(--font-data)',
              formatter: (v: unknown) => Number(v).toFixed(2),
            }}
          >
            {sortedData.map((entry) => (
              <Cell key={entry.pillar} fill={entry.color} fillOpacity={0.8} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Post count badges */}
      <div className="flex flex-wrap items-center gap-3 mt-4 pt-4 border-t border-border">
        {sortedData.map((pillar) => (
          <div
            key={pillar.pillar}
            className="flex items-center gap-2 px-2.5 py-1 rounded-md"
            style={{ background: `${pillar.color}10` }}
          >
            <div
              className="w-2 h-2 rounded-full"
              style={{ background: pillar.color }}
            />
            <span className="text-[11px] font-data text-text-secondary">
              {pillar.label}
            </span>
            <span
              className="text-[10px] font-data font-semibold px-1.5 py-0 rounded-full"
              style={{
                background: `${pillar.color}20`,
                color: pillar.color,
              }}
            >
              {pillar.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
