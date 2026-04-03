'use client';

import { useMemo, useState, useEffect, useCallback } from 'react';
import { RefreshCw, Wifi, WifiOff, AlertTriangle } from 'lucide-react';
import {
  computeAllPostMetrics,
  computeAccountMetrics,
  computePillarStats,
  computePostingHeatmap,
  computeTrendData,
} from '@/lib/metrics';
import { loadPosts } from '@/lib/data-store';
import { InstagramPost } from '@/types/instagram';
import { MOCK_POSTS } from '@/lib/mock-data';
import { ScoreCards } from '@/components/dashboard/ScoreCards';
import { PerformanceMatrix } from '@/components/dashboard/PerformanceMatrix';
import { EngagementTrends } from '@/components/dashboard/EngagementTrends';
import { PostingHeatmap } from '@/components/dashboard/PostingHeatmap';
import { ContentPillarChart } from '@/components/dashboard/ContentPillarChart';
import { TopPosts } from '@/components/dashboard/TopPosts';

export default function DashboardPage() {
  const [posts, setPosts] = useState<InstagramPost[]>(MOCK_POSTS);
  const [dataSource, setDataSource] = useState<'live' | 'cache' | 'mock'>('mock');
  const [cachedAt, setCachedAt] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async (forceRefresh = false) => {
    try {
      const result = await loadPosts(forceRefresh);
      setPosts(result.posts);
      setDataSource(result.source);
      setCachedAt(result.cachedAt);
      setError(result.error);
    } catch {
      setPosts(MOCK_POSTS);
      setDataSource('mock');
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData(true);
  };

  const postsWithMetrics = useMemo(() => computeAllPostMetrics(posts), [posts]);
  const accountMetrics = useMemo(() => computeAccountMetrics(postsWithMetrics), [postsWithMetrics]);
  const pillarStats = useMemo(() => computePillarStats(postsWithMetrics), [postsWithMetrics]);
  const heatmapData = useMemo(() => computePostingHeatmap(postsWithMetrics), [postsWithMetrics]);
  const trendData = useMemo(() => computeTrendData(postsWithMetrics), [postsWithMetrics]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw className="w-8 h-8 text-[#FF3333] animate-spin" />
          <p className="text-[#8888A0]">Loading data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Page Header — single line */}
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-xl font-bold text-text-primary tracking-tight">
          Command Center
        </h1>

        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${
            dataSource === 'live'
              ? 'bg-[#34D399]/10 text-[#34D399]'
              : dataSource === 'cache'
              ? 'bg-[#60A5FA]/10 text-[#60A5FA]'
              : 'bg-[#FBBF24]/10 text-[#FBBF24]'
          }`}>
            {dataSource === 'live' ? <Wifi className="w-3 h-3" /> : dataSource === 'cache' ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            {dataSource === 'live' ? 'Live' : dataSource === 'cache' ? 'Cached' : 'Mock Data'}
            {posts.length > 0 && <span className="opacity-60">· {posts.length} posts</span>}
          </div>

          {cachedAt && (
            <span className="text-xs text-[#555570]">
              {new Date(cachedAt).toLocaleTimeString()}
            </span>
          )}

          <button
            onClick={handleRefresh}
            disabled={refreshing || dataSource === 'mock'}
            className="p-2 text-[#8888A0] hover:text-white rounded-lg hover:bg-[#1A1A25] transition-colors disabled:opacity-30"
            title="Refresh data"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="flex items-center gap-2 px-4 py-3 bg-[#FFB800]/10 border border-[#FFB800]/20 rounded-lg text-sm text-[#FFB800]">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          {error} — showing {dataSource === 'cache' ? 'cached' : 'mock'} data
        </div>
      )}

      {/* Row 1: ScoreCards — full width */}
      <ScoreCards metrics={accountMetrics} />

      {/* Row 2: Performance Matrix (2/3) + Content Pillar Chart (1/3) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
        <div className="xl:col-span-2">
          <PerformanceMatrix posts={postsWithMetrics} />
        </div>
        <div className="xl:col-span-1">
          <ContentPillarChart data={pillarStats} />
        </div>
      </div>

      {/* Row 3: Engagement Trends (1/2) + Posting Heatmap (1/2) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <EngagementTrends data={trendData} />
        <PostingHeatmap data={heatmapData} />
      </div>

      {/* Row 4: Top Posts — full width */}
      <TopPosts posts={postsWithMetrics} />
    </div>
  );
}
