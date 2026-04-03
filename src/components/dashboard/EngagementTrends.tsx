'use client';

import { useState, useMemo } from 'react';
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { Activity } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import type { TrendDataPoint } from '@/types/instagram';
import { formatNumber } from '@/lib/metrics';

/* ── Types ──────────────────────────────────────────────────────────────── */

interface EngagementTrendsProps {
  data: TrendDataPoint[];
}

type TimeRange = 30 | 60 | 90;

/* ── Custom Tooltip ─────────────────────────────────────────────────────── */

interface TooltipPayloadItem {
  name: string;
  value: number;
  color: string;
  dataKey: string;
}

function TrendsTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  let formattedDate = label || '';
  try {
    if (label) formattedDate = format(parseISO(label), 'MMM d, yyyy');
  } catch {
    // keep raw label
  }

  return (
    <div className="chart-tooltip">
      <div className="text-[10px] text-text-tertiary uppercase tracking-wider mb-2">
        {formattedDate}
      </div>
      <div className="space-y-1.5">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div
                className="w-2 h-2 rounded-full"
                style={{ background: entry.color }}
              />
              <span className="text-xs text-text-secondary">
                {entry.name}
              </span>
            </div>
            <span
              className="font-data text-xs font-medium"
              style={{ color: entry.color }}
            >
              {entry.dataKey === 'views'
                ? formatNumber(entry.value)
                : entry.value.toFixed(2)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Component ──────────────────────────────────────────────────────────── */

export function EngagementTrends({ data }: EngagementTrendsProps) {
  const [activeRange, setActiveRange] = useState<TimeRange>(90);

  const filteredData = useMemo(() => {
    if (data.length === 0) return [];
    // Sort by date ascending
    const sorted = [...data].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );
    // Slice to the last N days of data
    return sorted.slice(-activeRange);
  }, [data, activeRange]);

  const chartData = useMemo(
    () =>
      filteredData.map((d) => ({
        ...d,
        dateLabel: (() => {
          try {
            return format(parseISO(d.date), 'MMM d');
          } catch {
            return d.date;
          }
        })(),
      })),
    [filteredData],
  );

  const ranges: TimeRange[] = [30, 60, 90];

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
      <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
        <div className="flex items-start gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-cyan/10 flex-shrink-0">
            <Activity size={18} className="text-cyan" />
          </div>
          <div>
            <h2 className="section-title text-base">Engagement Trends</h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Views and weighted engagement over time
            </p>
          </div>
        </div>

        {/* Time range toggles */}
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.04] border border-border">
          {ranges.map((range) => (
            <button
              key={range}
              onClick={() => setActiveRange(range)}
              className={`
                px-3 py-1.5 rounded-md text-xs font-data font-medium transition-all duration-150
                ${
                  activeRange === range
                    ? 'bg-laser/20 text-laser shadow-sm'
                    : 'text-text-secondary hover:text-text-primary hover:bg-white/[0.04]'
                }
              `}
            >
              {range}d
            </button>
          ))}
        </div>
      </div>

      {/* Chart */}
      <ResponsiveContainer width="100%" height={360}>
        <ComposedChart data={chartData} margin={{ top: 10, right: 10, bottom: 10, left: 0 }}>
          <defs>
            <linearGradient id="viewsGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-cyan)" stopOpacity={0.25} />
              <stop offset="50%" stopColor="var(--color-cyan)" stopOpacity={0.08} />
              <stop offset="100%" stopColor="var(--color-cyan)" stopOpacity={0} />
            </linearGradient>
          </defs>

          <CartesianGrid
            strokeDasharray="3 3"
            stroke="rgba(255,255,255,0.04)"
            vertical={false}
          />

          <XAxis
            dataKey="dateLabel"
            tick={{ fill: 'var(--color-text-tertiary)', fontSize: 11 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.06)' }}
            tickLine={false}
            interval="preserveStartEnd"
          />

          {/* Left Y axis: Views */}
          <YAxis
            yAxisId="views"
            orientation="left"
            tickFormatter={(v: number) => formatNumber(v)}
            tick={{ fill: 'var(--color-text-tertiary)', fontSize: 11 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.06)' }}
            tickLine={false}
            label={{
              value: 'Views',
              angle: -90,
              position: 'insideLeft',
              offset: 10,
              fill: 'var(--color-cyan-dim)',
              fontSize: 10,
              style: { textAnchor: 'middle' },
            }}
          />

          {/* Right Y axis: Engagement */}
          <YAxis
            yAxisId="engagement"
            orientation="right"
            tickFormatter={(v: number) => v.toFixed(1)}
            tick={{ fill: 'var(--color-text-tertiary)', fontSize: 11 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.06)' }}
            tickLine={false}
            label={{
              value: 'Weighted Score',
              angle: 90,
              position: 'insideRight',
              offset: 10,
              fill: 'var(--color-laser-dim)',
              fontSize: 10,
              style: { textAnchor: 'middle' },
            }}
          />

          <Tooltip content={<TrendsTooltip />} />

          <Legend
            verticalAlign="top"
            height={36}
            iconType="circle"
            iconSize={8}
            formatter={(value: string) => (
              <span className="text-xs text-text-secondary font-data ml-1">
                {value}
              </span>
            )}
          />

          {/* Views area */}
          <Area
            yAxisId="views"
            type="monotone"
            dataKey="views"
            name="Views"
            stroke="var(--color-cyan)"
            strokeWidth={2}
            fill="url(#viewsGradient)"
            dot={false}
            activeDot={{
              r: 5,
              stroke: 'var(--color-cyan)',
              strokeWidth: 2,
              fill: 'var(--color-bg-card)',
            }}
          />

          {/* Engagement line */}
          <Line
            yAxisId="engagement"
            type="monotone"
            dataKey="engagement"
            name="Weighted Engagement"
            stroke="var(--color-laser)"
            strokeWidth={2}
            dot={false}
            activeDot={{
              r: 5,
              stroke: 'var(--color-laser)',
              strokeWidth: 2,
              fill: 'var(--color-bg-card)',
            }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
