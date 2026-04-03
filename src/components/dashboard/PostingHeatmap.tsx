'use client';

import { useMemo, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import type { HeatmapCell } from '@/types/instagram';

/* ── Types ──────────────────────────────────────────────────────────────── */

interface PostingHeatmapProps {
  data: HeatmapCell[];
}

/* ── Constants ──────────────────────────────────────────────────────────── */

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const HOUR_LABELS = [
  '12am', '', '', '3am', '', '', '6am', '', '', '9am', '', '',
  '12pm', '', '', '3pm', '', '', '6pm', '', '', '9pm', '', '',
];

/* ── Helpers ────────────────────────────────────────────────────────────── */

function getHeatColor(value: number, max: number): string {
  if (max === 0 || value === 0) return 'rgba(255, 51, 51, 0.03)';
  const intensity = value / max;
  // Scale from very dim to full laser-red
  if (intensity < 0.1) return 'rgba(255, 51, 51, 0.04)';
  if (intensity < 0.2) return 'rgba(255, 51, 51, 0.10)';
  if (intensity < 0.3) return 'rgba(255, 51, 51, 0.18)';
  if (intensity < 0.4) return 'rgba(255, 51, 51, 0.28)';
  if (intensity < 0.5) return 'rgba(255, 51, 51, 0.38)';
  if (intensity < 0.6) return 'rgba(255, 51, 51, 0.50)';
  if (intensity < 0.7) return 'rgba(255, 51, 51, 0.62)';
  if (intensity < 0.8) return 'rgba(255, 51, 51, 0.74)';
  if (intensity < 0.9) return 'rgba(255, 51, 51, 0.85)';
  return 'rgba(255, 51, 51, 0.95)';
}

function formatHour(hour: number): string {
  if (hour === 0) return '12:00 AM';
  if (hour === 12) return '12:00 PM';
  if (hour < 12) return `${hour}:00 AM`;
  return `${hour - 12}:00 PM`;
}

/* ── Component ──────────────────────────────────────────────────────────── */

export function PostingHeatmap({ data }: PostingHeatmapProps) {
  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  const { maxValue, bestCells } = useMemo(() => {
    const max = Math.max(...data.map((c) => c.value), 0.01);
    // Find top 3 performing cells
    const sorted = [...data].filter(c => c.count > 0).sort((a, b) => b.value - a.value);
    const top3 = sorted.slice(0, 3).map((c) => `${c.day}-${c.hour}`);
    return { maxValue: max, bestCells: new Set(top3) };
  }, [data]);

  // Build grid: rows = days (0-6), cols = hours (0-23)
  const grid = useMemo(() => {
    const map = new Map<string, HeatmapCell>();
    data.forEach((c) => map.set(`${c.day}-${c.hour}`, c));
    return map;
  }, [data]);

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
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-amber/10 flex-shrink-0">
          <CalendarClock size={18} className="text-amber" />
        </div>
        <div>
          <h2 className="section-title text-base">Best Times to Post</h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Average weighted engagement by day and hour
          </p>
        </div>
      </div>

      {/* Heatmap Grid */}
      <div className="overflow-x-auto">
        <div className="min-w-[640px]">
          {/* Hour labels */}
          <div className="flex mb-1">
            {/* Spacer for day labels */}
            <div className="w-10 flex-shrink-0" />
            <div className="flex-1 grid grid-cols-24 gap-[2px]" style={{ gridTemplateColumns: 'repeat(24, 1fr)' }}>
              {HOUR_LABELS.map((label, i) => (
                <div
                  key={i}
                  className="text-center text-[9px] font-data text-text-tertiary leading-tight"
                >
                  {label}
                </div>
              ))}
            </div>
          </div>

          {/* Grid rows */}
          {DAY_LABELS.map((dayLabel, dayIdx) => (
            <div key={dayIdx} className="flex items-center mb-[2px]">
              {/* Day label */}
              <div className="w-10 flex-shrink-0 text-[11px] font-data text-text-secondary pr-2 text-right">
                {dayLabel}
              </div>

              {/* Hour cells */}
              <div
                className="flex-1 grid gap-[2px]"
                style={{ gridTemplateColumns: 'repeat(24, 1fr)' }}
              >
                {Array.from({ length: 24 }, (_, hourIdx) => {
                  const cell = grid.get(`${dayIdx}-${hourIdx}`);
                  const value = cell?.value ?? 0;
                  const isBest = bestCells.has(`${dayIdx}-${hourIdx}`);
                  const bg = getHeatColor(value, maxValue);

                  return (
                    <div
                      key={hourIdx}
                      className="heatmap-cell relative aspect-square cursor-pointer"
                      style={{
                        background: bg,
                        boxShadow: isBest
                          ? '0 0 8px rgba(255, 51, 51, 0.5), 0 0 16px rgba(255, 51, 51, 0.25)'
                          : 'none',
                        border: isBest
                          ? '1px solid rgba(255, 51, 51, 0.6)'
                          : '1px solid transparent',
                        borderRadius: '3px',
                        minHeight: '20px',
                      }}
                      onMouseEnter={(e) => {
                        setHoveredCell(cell ?? { day: dayIdx, hour: hourIdx, value: 0, count: 0 });
                        const rect = e.currentTarget.getBoundingClientRect();
                        const parentRect = e.currentTarget.closest('.glass-card')?.getBoundingClientRect();
                        if (parentRect) {
                          setTooltipPos({
                            x: rect.left - parentRect.left + rect.width / 2,
                            y: rect.top - parentRect.top - 8,
                          });
                        }
                      }}
                      onMouseLeave={() => setHoveredCell(null)}
                    >
                      {/* Best cell indicator */}
                      {isBest && (
                        <div className="absolute inset-0 rounded-[3px] animate-pulse opacity-30 bg-laser" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tooltip */}
      {hoveredCell && (
        <div
          className="chart-tooltip absolute z-20 pointer-events-none whitespace-nowrap"
          style={{
            left: tooltipPos.x,
            top: tooltipPos.y,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <div className="text-[10px] text-text-tertiary uppercase tracking-wider mb-1">
            {DAY_LABELS[hoveredCell.day]} at {formatHour(hoveredCell.hour)}
          </div>
          <div className="flex items-center gap-4">
            <div>
              <div className="text-[10px] text-text-tertiary">Avg Engagement</div>
              <div className="font-data text-sm text-laser font-medium">
                {hoveredCell.value.toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-text-tertiary">Posts</div>
              <div className="font-data text-sm text-text-primary font-medium">
                {hoveredCell.count}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Color scale legend */}
      <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
        <span className="text-[10px] text-text-tertiary font-data uppercase tracking-wider">
          Low engagement
        </span>
        <div className="flex items-center gap-0.5">
          {[0.04, 0.12, 0.22, 0.35, 0.50, 0.65, 0.80, 0.92].map((opacity, i) => (
            <div
              key={i}
              className="w-5 h-2.5 rounded-sm"
              style={{ background: `rgba(255, 51, 51, ${opacity})` }}
            />
          ))}
        </div>
        <span className="text-[10px] text-text-tertiary font-data uppercase tracking-wider">
          High engagement
        </span>
      </div>
    </div>
  );
}
