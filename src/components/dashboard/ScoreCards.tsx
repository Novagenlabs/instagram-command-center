'use client';

import {
  Eye,
  Percent,
  TrendingUp,
  Send,
  Clock,
  Zap,
  ArrowUp,
  ArrowDown,
  type LucideProps,
} from 'lucide-react';
import type { AccountMetrics } from '@/types/instagram';
import { formatNumber, formatPercent } from '@/lib/metrics';

/* ── Types ──────────────────────────────────────────────────────────────── */

interface ScoreCardsProps {
  metrics: AccountMetrics;
  previousMetrics?: AccountMetrics;
}

interface CardDef {
  key: string;
  label: string;
  icon: React.ComponentType<LucideProps>;
  getValue: (m: AccountMetrics) => string;
  getDelta: (current: AccountMetrics, prev: AccountMetrics) => number;
}

/* ── Card Definitions ──────────────────────────────────────────────────── */

const CARDS: CardDef[] = [
  {
    key: 'views',
    label: 'Total Views',
    icon: Eye,
    getValue: (m) => formatNumber(m.totalViews),
    getDelta: (c, p) =>
      p.totalViews > 0 ? ((c.totalViews - p.totalViews) / p.totalViews) * 100 : 0,
  },
  {
    key: 'engagement',
    label: 'Avg Engagement',
    icon: Percent,
    getValue: (m) => formatPercent(m.avgEngagementRate),
    getDelta: (c, p) =>
      p.avgEngagementRate > 0
        ? ((c.avgEngagementRate - p.avgEngagementRate) / p.avgEngagementRate) * 100
        : 0,
  },
  {
    key: 'followers',
    label: 'Follower Growth',
    icon: TrendingUp,
    getValue: (m) => `+${formatNumber(m.followerGrowth)}`,
    getDelta: (c) => c.followerGrowthRate,
  },
  {
    key: 'shares',
    label: 'Total Shares',
    icon: Send,
    getValue: (m) => formatNumber(m.totalShares),
    getDelta: (c, p) =>
      p.totalShares > 0 ? ((c.totalShares - p.totalShares) / p.totalShares) * 100 : 0,
  },
  {
    key: 'completion',
    label: 'Avg Completion',
    icon: Clock,
    getValue: (m) => formatPercent(m.avgCompletionRate * 100, 0),
    getDelta: (c, p) =>
      p.avgCompletionRate > 0
        ? ((c.avgCompletionRate - p.avgCompletionRate) / p.avgCompletionRate) * 100
        : 0,
  },
  {
    key: 'weighted',
    label: 'Weighted Score',
    icon: Zap,
    getValue: (m) => m.avgWeightedScore.toFixed(1),
    getDelta: (c, p) =>
      p.avgWeightedScore > 0
        ? ((c.avgWeightedScore - p.avgWeightedScore) / p.avgWeightedScore) * 100
        : 0,
  },
];

/* ── Delta Pill ────────────────────────────────────────────────────────── */

function DeltaPill({ value }: { value: number }) {
  if (value === 0) return null;

  const positive = value > 0;
  const Icon = positive ? ArrowUp : ArrowDown;

  return (
    <span
      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-data font-medium leading-none ${
        positive
          ? 'bg-emerald-500/10 text-emerald-400'
          : 'bg-red-500/10 text-red-400'
      }`}
    >
      <Icon size={10} />
      {Math.abs(value).toFixed(1)}%
    </span>
  );
}

/* ── Component ──────────────────────────────────────────────────────────── */

export function ScoreCards({ metrics, previousMetrics }: ScoreCardsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
      {CARDS.map((card) => {
        const Icon = card.icon;
        const delta = previousMetrics
          ? card.getDelta(metrics, previousMetrics)
          : card.key === 'followers'
            ? metrics.followerGrowthRate
            : 0;

        return (
          <div
            key={card.key}
            className="flex flex-col justify-between px-3 py-3"
            style={{
              background: '#111113',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 8,
              maxHeight: 80,
            }}
          >
            {/* Top line: icon + label */}
            <div className="flex items-center gap-1.5">
              <Icon size={16} className="text-[#A0A0AB] shrink-0" />
              <span className="text-xs text-[#A0A0AB] uppercase tracking-wide truncate">
                {card.label}
              </span>
            </div>

            {/* Bottom line: number + delta */}
            <div className="flex items-center gap-2 mt-1">
              <span className="font-data text-xl text-white leading-none" style={{ fontVariantNumeric: 'tabular-nums' }}>
                {card.getValue(metrics)}
              </span>
              <DeltaPill value={delta} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
