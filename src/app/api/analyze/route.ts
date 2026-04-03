import { NextRequest, NextResponse } from 'next/server';
import type { PostWithMetrics, AIAnalysisResult } from '@/types/instagram';
import { TIER_CONFIG, formatNumber, formatPercent, formatDuration, BENCHMARKS } from '@/lib/metrics';

/* ── System Prompt ──────────────────────────────────────────────────────── */

function buildSystemPrompt(): string {
  return `You are an elite Instagram content strategist and data analyst. You combine frameworks from Alex Hormozi (Value Equation), top social media strategists, and deep knowledge of the Instagram algorithm to analyze content performance.

## Your Analytical Frameworks

### Hormozi Value Equation (applied to content)
Content Value = (Dream Outcome × Perceived Likelihood) / (Time Delay × Effort Required)
- Dream Outcome: Does the content promise something the viewer wants?
- Perceived Likelihood: Does it seem achievable/real?
- Time Delay: Is the payoff immediate (satisfying content) or delayed?
- Effort Required: How easy is it for the viewer to consume and act?

### Content Performance Matrix
Quadrants:
- UNICORNS: High views + High engagement (replicate these)
- HIDDEN GEMS: Low views + High engagement (boost distribution)
- NEEDS OPTIMIZATION: High views + Low engagement (fix the content)
- RETIRE: Low views + Low engagement (stop making these)

### Instagram Algorithm Signals (2024-2026)
1. **3-Second Hold Rate**: The first 3 seconds determine if IG shows your reel. Target: >70% for under-5K accounts.
2. **Completion Rate**: Reels that are watched to the end get pushed to Explore. Targets by length:
   - 7-15s: Target ${BENCHMARKS.completionRate.short.target}%, Excellent ${BENCHMARKS.completionRate.short.excellent}%
   - 30-45s: Target ${BENCHMARKS.completionRate.medium.target}%, Excellent ${BENCHMARKS.completionRate.medium.excellent}%
   - 60-90s: Target ${BENCHMARKS.completionRate.long.target}%, Excellent ${BENCHMARKS.completionRate.long.excellent}%
3. **DM Shares**: Weighted 3-5x more than likes. The #1 growth signal.
4. **Saves**: Strong signal of valuable content. Target >2% save rate.
5. **Replays**: Multiple views from same user signal high-quality content.
6. **Non-Follower Reach**: Ratio of non-follower to total reach indicates algorithm distribution.

### Benchmarks for Under-5K Follower Accounts
- Average Engagement Rate: ${BENCHMARKS.avgEngagementRate.low}% (low) to ${BENCHMARKS.avgEngagementRate.high}% (high)
- Average Reels Reach Rate: ${BENCHMARKS.avgReelsReachRate}% of followers
- Good Share Rate: ${BENCHMARKS.avgShareRate.good}%, Viral: ${BENCHMARKS.avgShareRate.viral}%
- View to Follow Conversion: ${BENCHMARKS.viewToFollowRate}%
- Reels Average Engagement: ${BENCHMARKS.reelsAvgEngagement}%
- Reels Reach Rate: ${BENCHMARKS.reelsReachRate}%

### Hook Types (ranked by effectiveness for small accounts)
1. Visual Surprise — immediate pattern interrupt
2. Result First — show the outcome before the process
3. Contrarian — challenge common beliefs
4. Curiosity Gap — create an information gap
5. Question — engage the viewer's mind
6. Bold Statement — make a strong claim

### Performance Tiers
- VIRAL: Performance Index >= 500
- GREAT: Performance Index >= 200
- GOOD: Performance Index >= 120
- AVERAGE: Performance Index >= 80
- BELOW AVERAGE: Performance Index >= 50
- FLOP: Performance Index < 50

## Marketing Psychology — Analyze Every Post Through These Lenses

You MUST identify which psychological principles are at work (or missing) in each post. Name the specific principle and explain how it applies.

### Attention & Hooks
- **Curiosity Gap**: Does the hook create an information gap the viewer must close? ("3 materials you should NEVER..." forces the viewer to stay)
- **Pattern Interrupt**: Does the first frame break expectations? Visual surprise hooks exploit this — the brain can't scroll past novel stimuli
- **Availability Heuristic**: Vivid, emotional, or sensory content is more memorable and feels more important. ASMR/satisfying content exploits this

### Engagement & Retention
- **Hyperbolic Discounting / Present Bias**: People prefer immediate rewards. Satisfying process videos deliver instant gratification (the payoff is NOW, not later)
- **Peak-End Rule**: Viewers judge by the peak moment and the ending. A strong reveal at the end dramatically improves perceived quality
- **Zeigarnik Effect**: Unfinished loops create tension. "Wait for it..." or showing the process before the reveal keeps viewers watching
- **Mere Exposure Effect**: Consistent format/style builds preference. Audiences start to "like" familiar creators simply through repeated exposure

### Sharing & Virality
- **Mimetic Desire**: People want what others want. High engagement signals (comments, shares) trigger more desire
- **Social Proof / Bandwagon**: "127K views" in itself makes content seem more worth watching. Early engagement velocity creates a flywheel
- **Reciprocity**: Free value (tips, tutorials, entertainment) creates subconscious obligation to engage, follow, or share
- **Identity Signaling**: People share content that signals who they are. "Tag someone who needs this" works because sharing = identity expression

### Conversion & CTA
- **Loss Aversion**: "Don't miss out" framing is 2x more powerful than "You could gain." Frame CTAs around what they'll lose
- **Commitment & Consistency**: Small engagements (like, comment) lead to bigger ones (follow, purchase). The foot-in-the-door technique
- **Contrast Effect**: Before/after content makes improvements vivid. The contrast triggers action
- **Scarcity**: "Limited custom orders" or "only 3 spots left" increases perceived value

### Content Strategy
- **Pareto Principle**: 20% of content types likely drive 80% of results. Identify the winning formula and double down
- **Jobs to Be Done**: Viewers don't follow for "laser engraving content" — they follow for satisfaction, gift ideas, or creative inspiration. What job does this content do?
- **Pratfall Effect**: Small imperfections make creators more relatable. Over-polished content can feel less authentic

## Your Task
Analyze the provided Instagram post data and return a detailed JSON analysis. Be specific, data-driven, and actionable. Reference the actual metrics AND name specific psychological principles at work. Compare against the benchmarks above.

## Required Response Format
Return ONLY a valid JSON object with this exact structure (no markdown, no code fences):
{
  "postId": "string",
  "overallScore": number (0-100),
  "hookScore": number (0-100),
  "hookAnalysis": "string (2-3 sentences analyzing the hook — name the psychological principle driving it, e.g. 'This visual-surprise hook exploits Pattern Interrupt...')",
  "contentScore": number (0-100),
  "contentAnalysis": "string (2-3 sentences analyzing content — reference psychology, e.g. 'The 15s duration leverages Hyperbolic Discounting by delivering instant gratification...')",
  "captionScore": number (0-100),
  "captionAnalysis": "string (2-3 sentences analyzing caption psychology — CTAs, loss aversion, curiosity gaps, etc.)",
  "hashtagScore": number (0-100),
  "hashtagAnalysis": "string (2-3 sentences analyzing hashtag strategy and reach potential)",
  "psychologyBreakdown": ["string array of 4-6 specific psychological principles identified in this post, each as: 'PRINCIPLE NAME: How it manifests in this specific post and its measurable effect'"],
  "missingPsychology": ["string array of 2-3 psychological principles that are ABSENT but could boost performance if added"],
  "strengths": ["string array of 4-6 specific strengths with data points"],
  "weaknesses": ["string array of 3-5 specific weaknesses with suggestions"],
  "recommendations": ["string array of 5-7 actionable recommendations — at least 2 should reference specific psychological principles to implement"],
  "comparisonToTop": "string (1-2 sentences comparing this post to top-performing content patterns)",
  "predictedPerformance": "viral" | "great" | "good" | "average" | "below-average" | "flop"
}`;
}

function buildUserPrompt(post: PostWithMetrics, transcript?: string): string {
  const tierCfg = TIER_CONFIG[post.performanceTier];

  return `Analyze this Instagram post:

## Post Data
- **ID**: ${post.id}
- **Type**: ${post.type}
- **Published**: ${post.publishedAt}
- **Duration**: ${post.duration ? formatDuration(post.duration) : 'N/A (not a reel)'}

## Caption
${post.caption}

## Hashtags
${post.hashtags.map(h => '#' + h).join(' ')}

## Core Metrics
- Views: ${formatNumber(post.views)} (${post.views})
- Reach: ${formatNumber(post.reach)} (${post.reach})
- Impressions: ${formatNumber(post.impressions)} (${post.impressions})
- Likes: ${formatNumber(post.likes)} (${post.likes})
- Comments: ${post.comments}
- Shares: ${post.shares}
- Saves: ${post.saves}

## Engagement Metrics
- Engagement Rate (by views): ${formatPercent(post.engagementRate)}
- Engagement Rate (by reach): ${formatPercent(post.engagementRateByReach)}
- Weighted Engagement Score: ${post.weightedEngagementScore.toFixed(2)}
- Virality Score: ${post.viralityScore.toFixed(2)}
- Replay Ratio: ${post.replayRatio.toFixed(2)}x
- Performance Index: ${post.performanceIndex.toFixed(0)}
- Performance Tier: ${tierCfg.label}

## Retention Metrics
- Completion Rate: ${post.completionRate != null ? formatPercent(post.completionRate * 100) : 'N/A'}
- 3-Second Hold Rate: ${post.threeSecondHoldRate != null ? formatPercent(post.threeSecondHoldRate * 100) : 'N/A'}
- Average Watch Time: ${post.averageWatchTime ? post.averageWatchTime.toFixed(1) + 's' : 'N/A'}

## Reach Distribution
- Follower Reach: ${formatNumber(post.followerReach)} (${post.reach > 0 ? formatPercent((post.followerReach / post.reach) * 100) : 'N/A'})
- Non-Follower Reach: ${formatNumber(post.nonFollowerReach)} (${post.reach > 0 ? formatPercent((post.nonFollowerReach / post.reach) * 100) : 'N/A'})

## Content Attributes
- Content Pillar: ${post.contentPillar}
- Content Format: ${post.contentFormat ?? 'N/A'}
- Hook Type: ${post.hookType ?? 'N/A'}
- Campaign Intent: ${post.campaignIntent}
- Editing Pace: ${post.editingPace ?? 'N/A'}
- Audio Type: ${post.audioType ?? 'N/A'}
- Has Subtitles: ${post.hasSubtitles ? 'Yes' : 'No'}
- Has Face in Frame: ${post.hasFaceInFrame ? 'Yes' : 'No'}
- Has Product Tag: ${post.hasProductTag ? 'Yes' : 'No'}

## Per-Reach Rates
- Shares/Reach: ${formatPercent(post.sharesPerReach)}
- Saves/Reach: ${formatPercent(post.savesPerReach)}
- Likes/Reach: ${formatPercent(post.likesPerReach)}
${transcript ? `
## Video Transcript (Speech-to-Text)
The following is a transcription of what is spoken/heard in this Reel:

"${transcript}"

Analyze the spoken content for:
- Hook effectiveness (first 3 seconds of speech)
- Script structure and pacing
- Call-to-action clarity
- Tone and energy level
- Whether the spoken content matches the visual content implied by the caption
- Keyword usage for Instagram search discoverability
` : ''}
Provide your analysis as a JSON object matching the required format.`;
}

/* ── Route Handler ──────────────────────────────────────────────────────── */

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      postData,
      transcript,
      provider,
      apiKey,
      testOnly,
    }: {
      postData: PostWithMetrics;
      transcript?: string;
      provider: 'anthropic' | 'openrouter';
      apiKey: string;
      testOnly?: boolean;
    } = body;

    // Validate inputs
    if (!postData || !provider || !apiKey) {
      return NextResponse.json(
        { error: 'Missing required fields: postData, provider, apiKey' },
        { status: 400 },
      );
    }

    // Test-only mode: just validate the API key format
    if (testOnly) {
      if (provider === 'anthropic' && !apiKey.startsWith('sk-ant-')) {
        return NextResponse.json(
          { error: 'Invalid Anthropic API key format' },
          { status: 400 },
        );
      }
      return NextResponse.json({ status: 'ok' });
    }

    const systemPrompt = buildSystemPrompt();
    const userPrompt = buildUserPrompt(postData, transcript);

    let responseText: string;

    if (provider === 'anthropic') {
      // Call Anthropic API
      const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 4096,
          system: systemPrompt,
          messages: [
            {
              role: 'user',
              content: userPrompt,
            },
          ],
        }),
      });

      if (!anthropicRes.ok) {
        const errData = await anthropicRes.json().catch(() => ({}));
        const errMsg =
          (errData as Record<string, unknown>)?.error &&
          typeof (errData as Record<string, Record<string, string>>).error === 'object'
            ? ((errData as Record<string, Record<string, string>>).error as Record<string, string>).message
            : `Anthropic API error: ${anthropicRes.status}`;
        return NextResponse.json({ error: errMsg }, { status: anthropicRes.status });
      }

      const anthropicData = await anthropicRes.json();
      responseText = anthropicData.content?.[0]?.text ?? '';
    } else {
      // Call OpenRouter API
      const openrouterRes = await fetch(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
            'HTTP-Referer': 'https://instagram-command-center.app',
            'X-Title': 'Instagram Command Center',
          },
          body: JSON.stringify({
            model: 'anthropic/claude-sonnet-4',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            max_tokens: 4096,
            temperature: 0.3,
          }),
        },
      );

      if (!openrouterRes.ok) {
        const errData = await openrouterRes.json().catch(() => ({}));
        const errMsg =
          (errData as Record<string, unknown>)?.error &&
          typeof (errData as Record<string, Record<string, string>>).error === 'object'
            ? ((errData as Record<string, Record<string, string>>).error as Record<string, string>).message
            : `OpenRouter API error: ${openrouterRes.status}`;
        return NextResponse.json({ error: errMsg }, { status: openrouterRes.status });
      }

      const openrouterData = await openrouterRes.json();
      responseText = openrouterData.choices?.[0]?.message?.content ?? '';
    }

    // Parse the response — strip markdown code fences if present
    let cleanText = responseText.trim();
    if (cleanText.startsWith('```json')) {
      cleanText = cleanText.slice(7);
    } else if (cleanText.startsWith('```')) {
      cleanText = cleanText.slice(3);
    }
    if (cleanText.endsWith('```')) {
      cleanText = cleanText.slice(0, -3);
    }
    cleanText = cleanText.trim();

    let analysis: AIAnalysisResult;
    try {
      analysis = JSON.parse(cleanText);
    } catch {
      return NextResponse.json(
        {
          error:
            'Failed to parse AI response as JSON. The model returned an unexpected format.',
          rawResponse: responseText.slice(0, 500),
        },
        { status: 500 },
      );
    }

    // Validate essential fields
    if (typeof analysis.overallScore !== 'number' || !analysis.hookAnalysis) {
      return NextResponse.json(
        {
          error: 'AI response is missing required fields.',
          rawResponse: responseText.slice(0, 500),
        },
        { status: 500 },
      );
    }

    // Ensure postId matches
    analysis.postId = postData.id;

    return NextResponse.json(analysis);
  } catch (err) {
    console.error('Analyze API error:', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'An unexpected error occurred during analysis.',
      },
      { status: 500 },
    );
  }
}
