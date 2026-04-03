// ============================================================================
// API Route: /api/instagram
// Proxy for both Instagram Graph API and RapidAPI scraper calls
// ============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { fetchInstagramPosts, fetchAccountInfo, testConnection, fetchAccountInsights } from '@/lib/instagram-api';
import { fetchProfile, fetchPosts, testRapidApiConnection } from '@/lib/rapidapi-instagram';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, source } = body;

    // ── RapidAPI Routes ───────────────────────────────────────────────────
    if (source === 'rapidapi') {
      const { username, rapidApiKey, provider } = body;

      if (!username || !rapidApiKey) {
        return NextResponse.json(
          { error: 'Missing username or rapidApiKey' },
          { status: 400 }
        );
      }

      switch (action) {
        case 'test': {
          const result = await testRapidApiConnection(username, rapidApiKey, provider);
          return NextResponse.json(result);
        }

        case 'profile': {
          const profile = await fetchProfile(username, rapidApiKey, provider);
          return NextResponse.json(profile);
        }

        case 'posts': {
          const posts = await fetchPosts(username, rapidApiKey, provider);
          return NextResponse.json({ posts });
        }

        default:
          return NextResponse.json(
            { error: `Unknown action: ${action}` },
            { status: 400 }
          );
      }
    }

    // ── Meta Graph API Routes ─────────────────────────────────────────────
    const { igUserId, accessToken, limit } = body;

    if (!igUserId || !accessToken) {
      return NextResponse.json(
        { error: 'Missing igUserId or accessToken' },
        { status: 400 }
      );
    }

    switch (action) {
      case 'test': {
        const result = await testConnection(igUserId, accessToken);
        return NextResponse.json(result);
      }

      case 'account': {
        const account = await fetchAccountInfo(igUserId, accessToken);
        return NextResponse.json(account);
      }

      case 'account-insights': {
        const insights = await fetchAccountInsights(igUserId, accessToken);
        return NextResponse.json(insights);
      }

      case 'posts': {
        const posts = await fetchInstagramPosts(igUserId, accessToken, limit || 50);
        return NextResponse.json({ posts });
      }

      default:
        return NextResponse.json(
          { error: `Unknown action: ${action}` },
          { status: 400 }
        );
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
