'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Brain, Key, ChevronDown, ChevronUp, Zap, CheckCircle2, XCircle,
  Loader2, ToggleLeft, ToggleRight, Sparkles, Shield, MessageSquare,
  Hash, Star, ListOrdered, AlertTriangle,
} from 'lucide-react';
import { MOCK_POSTS } from '@/lib/mock-data';
import { loadPosts, getSettings, saveSettings as saveToStore, getCachedTranscript, cacheTranscript } from '@/lib/data-store';
import type { InstagramPost } from '@/types/instagram';
import { computeAllPostMetrics, TIER_CONFIG, formatNumber } from '@/lib/metrics';
import type { PostWithMetrics, AIAnalysisResult } from '@/types/instagram';

/* ── Demo Analysis ──────────────────────────────────────────────────────── */

function getDemoAnalysis(post: PostWithMetrics): AIAnalysisResult {
  return {
    postId: post.id,
    overallScore: 92,
    hookScore: 95,
    hookAnalysis: 'Outstanding visual-surprise hook. The immediate reveal of the laser cutting into walnut creates an instant pattern interrupt. The first frame shows the laser beam in action, which is inherently mesmerizing and stops the scroll.',
    contentScore: 90,
    contentAnalysis: 'Excellent use of process-focused ASMR format. The 15-second duration is optimized for high completion rates. The content follows the "satisfying transformation" framework.',
    captionScore: 85,
    captionAnalysis: 'Strong caption with emotional trigger and direct question CTA. Could improve by adding a stronger value proposition or urgency element.',
    hashtagScore: 88,
    hashtagAnalysis: 'Good mix of niche (#laserengrave) and broad (#satisfying, #asmr) hashtags. The 5-hashtag count is within the optimal range.',
    psychologyBreakdown: [
      'Pattern Interrupt: Laser firing in first frame breaks scroll behavior — the brain cannot ignore novel visual stimuli, driving the 78% 3-second hold rate',
      'Hyperbolic Discounting: 15-second satisfying transformation delivers instant gratification with zero effort, exploiting present bias perfectly',
      'Availability Heuristic: The vivid sensory experience (sound + visual) makes laser engraving feel more memorable and desirable than abstract alternatives',
      'Mimetic Desire: High engagement signals (8.5K likes, 1.4K shares) trigger social proof cascade — people want what others clearly want',
      'Zeigarnik Effect: The process-reveal format creates an open loop — viewers must see the finished result, driving completion to 85%',
    ],
    missingPsychology: [
      'Loss Aversion: No "limited availability" or urgency framing in caption — adding "only 3 custom slots this month" could boost conversion',
      'Identity Signaling: The share trigger is satisfying content, but adding "tag someone who deserves a custom gift" would add identity-driven sharing',
    ],
    strengths: [
      'Visual-surprise hook creates immediate engagement (78% 3-second hold rate)',
      'ASMR format drives high completion (85%) and replay ratio',
      'Short duration (15s) maximizes completion rate potential',
      'Strong non-follower reach (97%) indicates algorithm distribution',
    ],
    weaknesses: [
      'No face in frame limits personal connection and brand recall',
      'Caption could include a stronger CTA for saves',
      'Missing location tags that could boost local discoverability',
    ],
    recommendations: [
      'Create a series of similar ASMR process videos with different materials',
      'Add a "Save for later" CTA in the caption to boost save rate',
      'Test a version with a 2-second "result first" opening before the process',
      'Post similar content on Saturdays between 5-7pm (highest engagement window)',
    ],
    comparisonToTop: 'This post exemplifies the winning formula: ASMR process content + visual-surprise hook + short duration. Apply this blueprint to other materials.',
    predictedPerformance: 'viral',
  };
}

/* ── Inline Score Bar ──────────────────────────────────────────────────── */

function ScoreBar({ label, score, icon: Icon }: { label: string; score: number; icon: typeof Brain }) {
  const color = score >= 90 ? '#34D399' : score >= 75 ? '#60A5FA' : score >= 60 ? '#FBBF24' : '#FF3333';
  return (
    <div className="flex items-center gap-3 py-2">
      <Icon size={14} className="text-[#52525B] flex-shrink-0" />
      <span className="text-xs text-[#A0A0AB] w-16 flex-shrink-0">{label}</span>
      <div className="flex-1 h-1.5 bg-white/[0.04] rounded-full overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${score}%`, background: color }} />
      </div>
      <span className="font-data text-xs font-semibold tabular-nums w-7 text-right" style={{ color }}>{score}</span>
    </div>
  );
}

/* ── Main Component ─────────────────────────────────────────────────────── */

export default function AnalyzePage() {
  const [rawPosts, setRawPosts] = useState<InstagramPost[]>(MOCK_POSTS);
  useEffect(() => { loadPosts().then(result => setRawPosts(result.posts)); }, []);

  const allPosts = useMemo(() => {
    const posts = computeAllPostMetrics(rawPosts);
    return [...posts].sort((a, b) => b.performanceIndex - a.performanceIndex);
  }, [rawPosts]);

  const [configOpen, setConfigOpen] = useState(false);
  const [provider, setProvider] = useState<'anthropic' | 'openrouter'>('openrouter');
  const [apiKey, setApiKey] = useState('');
  const [selectedPostId, setSelectedPostId] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AIAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);

  useEffect(() => {
    const s = getSettings();
    if (s.aiApiKey) setApiKey(s.aiApiKey);
    if (s.aiProvider) setProvider(s.aiProvider);
  }, []);

  useEffect(() => {
    if (allPosts.length > 0 && !selectedPostId) setSelectedPostId(allPosts[0]?.id ?? '');
  }, [allPosts, selectedPostId]);

  useEffect(() => { setTranscript(getCachedTranscript(selectedPostId)); }, [selectedPostId]);

  const saveSettingsLocal = useCallback(() => {
    const current = getSettings();
    saveToStore({ ...current, aiApiKey: apiKey, aiProvider: provider });
  }, [apiKey, provider]);

  const selectedPost = useMemo(
    () => allPosts.find(p => p.id === selectedPostId) ?? allPosts[0],
    [allPosts, selectedPostId],
  );

  const handleTranscribe = useCallback(async () => {
    if (!selectedPost?.videoUrl) { setError('No video URL available for this post.'); return; }
    const settings = getSettings();
    if (!settings.openaiApiKey) { setError('OpenAI API key not set. Go to Settings.'); return; }
    setIsTranscribing(true); setError(null);
    try {
      const res = await fetch('/api/transcribe', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoUrl: selectedPost.videoUrl, openaiApiKey: settings.openaiApiKey }),
      });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error || `Failed: ${res.status}`); }
      const data = await res.json();
      setTranscript(data.text);
      cacheTranscript(selectedPost.id, data.text);
    } catch (err) { setError(err instanceof Error ? err.message : 'Transcription failed'); }
    finally { setIsTranscribing(false); }
  }, [selectedPost]);

  const handleAnalyze = useCallback(async () => {
    setError(null);
    if (demoMode) {
      setIsAnalyzing(true);
      await new Promise(r => setTimeout(r, 800));
      setResult(getDemoAnalysis(selectedPost));
      setIsAnalyzing(false);
      return;
    }
    if (!apiKey.trim()) { setError('Enter an API key or enable Demo Mode.'); return; }
    saveSettingsLocal(); setIsAnalyzing(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postData: selectedPost, transcript: transcript || undefined, provider, apiKey: apiKey.trim() }),
      });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error || `API returned ${res.status}`); }
      setResult(await res.json());
    } catch (err) { setError(err instanceof Error ? err.message : 'Analysis failed.'); }
    finally { setIsAnalyzing(false); }
  }, [demoMode, apiKey, selectedPost, provider, saveSettingsLocal, transcript]);

  const tierCfg = result ? TIER_CONFIG[result.predictedPerformance] : null;

  return (
    <div className="space-y-3">
      {/* Header — single line */}
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-xl font-bold text-text-primary">AI Analysis</h1>
        {demoMode && <span className="text-[10px] font-data text-[#FBBF24] bg-[#FBBF24]/10 px-2 py-0.5 rounded">DEMO</span>}
      </div>

      {/* Controls — all in one compact card */}
      <div className="glass-card p-3">
        <div className="flex flex-col gap-3">
          {/* Row 1: Post selector + actions */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <select
                value={selectedPostId}
                onChange={e => { setSelectedPostId(e.target.value); setResult(null); setError(null); }}
                className="w-full pl-3 pr-8 py-2 rounded-md bg-[#09090B] border border-border text-xs text-text-primary font-sans appearance-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#FF3333]/30"
              >
                {allPosts.map(p => {
                  const tier = TIER_CONFIG[p.performanceTier];
                  const cap = p.caption.length > 50 ? p.caption.slice(0, 50).trim() + '...' : p.caption;
                  return <option key={p.id} value={p.id}>[{tier.label}] {formatNumber(p.views)} views - {cap}</option>;
                })}
              </select>
              <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#52525B] pointer-events-none" />
            </div>

            <button onClick={() => setDemoMode(!demoMode)} className="flex items-center gap-1.5 px-2.5 py-2 rounded-md border border-border text-xs hover:bg-white/[0.02]" aria-label="Toggle demo mode">
              {demoMode ? <ToggleRight size={14} className="text-[#FBBF24]" /> : <ToggleLeft size={14} className="text-[#52525B]" />}
              <span className={`font-data text-[11px] ${demoMode ? 'text-[#FBBF24]' : 'text-[#A0A0AB]'}`}>Demo</span>
            </button>

            {selectedPost?.type === 'reel' && (
              <button onClick={handleTranscribe} disabled={isTranscribing} className="flex items-center gap-1.5 px-3 py-2 rounded-md border border-border text-xs text-[#A0A0AB] hover:text-text-primary hover:bg-white/[0.02] disabled:opacity-40" aria-label="Transcribe audio">
                {isTranscribing ? <Loader2 size={12} className="animate-spin" /> : transcript ? <CheckCircle2 size={12} className="text-[#34D399]" /> : <MessageSquare size={12} />}
                <span className="font-data text-[11px]">{isTranscribing ? 'Transcribing' : transcript ? 'Transcribed' : 'Transcribe'}</span>
              </button>
            )}

            <button onClick={handleAnalyze} disabled={isAnalyzing || (!demoMode && !apiKey.trim())} className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#FF3333] text-white text-xs font-semibold hover:bg-[#FF3333]/90 disabled:opacity-40" aria-label="Analyze post">
              {isAnalyzing ? <Loader2 size={12} className="animate-spin" /> : <Zap size={12} />}
              <span>{isAnalyzing ? 'Analyzing...' : 'Analyze'}</span>
            </button>

            <button onClick={() => setConfigOpen(!configOpen)} className="p-2 rounded-md border border-border text-[#52525B] hover:text-text-primary hover:bg-white/[0.02]" aria-label="API settings">
              <Key size={14} />
            </button>
          </div>

          {/* API Config — collapsible */}
          {configOpen && (
            <div className="flex items-center gap-2 pt-2 border-t border-border">
              <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-white/[0.03] border border-border">
                <button onClick={() => setProvider('openrouter')} className={`px-2.5 py-1 rounded text-[11px] font-data ${provider === 'openrouter' ? 'bg-white/[0.08] text-text-primary' : 'text-[#52525B]'}`}>OpenRouter</button>
                <button onClick={() => setProvider('anthropic')} className={`px-2.5 py-1 rounded text-[11px] font-data ${provider === 'anthropic' ? 'bg-white/[0.08] text-text-primary' : 'text-[#52525B]'}`}>Anthropic</button>
              </div>
              <input
                type="password" value={apiKey} onChange={e => setApiKey(e.target.value)}
                placeholder={provider === 'openrouter' ? 'sk-or-...' : 'sk-ant-...'}
                className="flex-1 px-2.5 py-1.5 rounded-md bg-[#09090B] border border-border text-xs text-text-primary font-data placeholder:text-[#52525B] focus:outline-none focus:ring-1 focus:ring-[#FF3333]/30"
              />
              {apiKey && <span className="text-[10px] font-data text-[#34D399]">SET</span>}
            </div>
          )}

          {/* Transcript preview — inline */}
          {transcript && (
            <div className="flex items-start gap-2 pt-2 border-t border-border">
              <MessageSquare size={12} className="text-[#60A5FA] flex-shrink-0 mt-0.5" />
              <p className="text-[11px] text-[#A0A0AB] leading-relaxed line-clamp-2 flex-1">{transcript}</p>
              <button onClick={() => setTranscript(null)} className="text-[10px] text-[#52525B] hover:text-[#A0A0AB] flex-shrink-0">Clear</button>
            </div>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-[#FF3333]/5 border border-[#FF3333]/20 text-xs text-[#FF3333]">
          <XCircle size={14} className="flex-shrink-0" /> {error}
        </div>
      )}

      {/* Loading */}
      {isAnalyzing && (
        <div className="glass-card p-8 flex items-center justify-center gap-3">
          <Loader2 size={16} className="text-[#A78BFA] animate-spin" />
          <span className="text-sm text-[#A0A0AB] font-data">Analyzing with AI...</span>
        </div>
      )}

      {/* Results */}
      {result && !isAnalyzing && (
        <div className="space-y-3">
          {/* Scores — compact card */}
          <div className="glass-card p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <span className="font-data text-2xl font-bold tabular-nums" style={{ color: tierCfg?.color }}>{result.overallScore}</span>
                <span className="text-xs text-[#52525B]">/100 overall</span>
              </div>
              {tierCfg && (
                <span className="text-[10px] font-data font-semibold uppercase px-2 py-0.5 rounded" style={{ color: tierCfg.color, background: tierCfg.bgColor }}>
                  <Star size={10} className="inline mr-1" />{tierCfg.label}
                </span>
              )}
            </div>
            <div className="space-y-0">
              <ScoreBar label="Hook" score={result.hookScore} icon={Sparkles} />
              <ScoreBar label="Content" score={result.contentScore} icon={Shield} />
              <ScoreBar label="Caption" score={result.captionScore} icon={MessageSquare} />
              <ScoreBar label="Hashtags" score={result.hashtagScore} icon={Hash} />
            </div>
          </div>

          {/* Analysis detail — expandable sections in one card */}
          <div className="glass-card divide-y divide-border">
            <AnalysisSection title="Hook Analysis" text={result.hookAnalysis} icon={Sparkles} />
            <AnalysisSection title="Content Analysis" text={result.contentAnalysis} icon={Shield} />
            <AnalysisSection title="Caption Analysis" text={result.captionAnalysis} icon={MessageSquare} />
            <AnalysisSection title="Hashtag Analysis" text={result.hashtagAnalysis} icon={Hash} />
          </div>

          {/* Psychology Breakdown — the key differentiator */}
          {(result.psychologyBreakdown?.length || result.missingPsychology?.length) ? (
            <div className="glass-card p-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {result.psychologyBreakdown && result.psychologyBreakdown.length > 0 && (
                  <div>
                    <h3 className="text-[11px] font-data text-[#A78BFA] uppercase tracking-wider mb-2">
                      <Brain size={12} className="inline mr-1" />Psychology at Work
                    </h3>
                    <div className="space-y-1.5">
                      {result.psychologyBreakdown.map((p, i) => {
                        const colonIdx = p.indexOf(':');
                        const principle = colonIdx > -1 ? p.slice(0, colonIdx) : p;
                        const explanation = colonIdx > -1 ? p.slice(colonIdx + 1).trim() : '';
                        return (
                          <div key={i} className="text-xs leading-relaxed">
                            <span className="font-semibold text-[#A78BFA]">{principle}</span>
                            {explanation && <span className="text-[#A0A0AB]">: {explanation}</span>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                {result.missingPsychology && result.missingPsychology.length > 0 && (
                  <div>
                    <h3 className="text-[11px] font-data text-[#FBBF24] uppercase tracking-wider mb-2">
                      <AlertTriangle size={12} className="inline mr-1" />Missing Psychology
                    </h3>
                    <div className="space-y-1.5">
                      {result.missingPsychology.map((p, i) => {
                        const colonIdx = p.indexOf(':');
                        const principle = colonIdx > -1 ? p.slice(0, colonIdx) : p;
                        const explanation = colonIdx > -1 ? p.slice(colonIdx + 1).trim() : '';
                        return (
                          <div key={i} className="text-xs leading-relaxed">
                            <span className="font-semibold text-[#FBBF24]">{principle}</span>
                            {explanation && <span className="text-[#A0A0AB]">: {explanation}</span>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {/* Strengths + Weaknesses — side by side in one card */}
          <div className="glass-card p-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <h3 className="text-[11px] font-data text-[#34D399] uppercase tracking-wider mb-2">Strengths</h3>
                <div className="space-y-1.5">
                  {result.strengths.map((s, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <CheckCircle2 size={12} className="text-[#34D399] flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-[#A0A0AB] leading-relaxed">{s}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-[11px] font-data text-[#FF3333] uppercase tracking-wider mb-2">Weaknesses</h3>
                <div className="space-y-1.5">
                  {result.weaknesses.map((w, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <XCircle size={12} className="text-[#FF3333] flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-[#A0A0AB] leading-relaxed">{w}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Recommendations — compact numbered list */}
          <div className="glass-card p-4">
            <h3 className="text-[11px] font-data text-[#FBBF24] uppercase tracking-wider mb-2">
              <ListOrdered size={12} className="inline mr-1" />Recommendations
            </h3>
            <div className="space-y-1.5">
              {result.recommendations.map((r, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <span className="font-data text-[10px] font-bold text-[#FBBF24] bg-[#FBBF24]/10 size-4 rounded flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                  <p className="text-xs text-[#A0A0AB] leading-relaxed">{r}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Comparison — minimal */}
          {result.comparisonToTop && (
            <div className="glass-card p-4">
              <div className="flex items-start gap-2.5">
                <Brain size={14} className="text-[#60A5FA] flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-[11px] font-data text-[#60A5FA] uppercase tracking-wider mb-1">vs Top Performers</h3>
                  <p className="text-xs text-[#A0A0AB] leading-relaxed">{result.comparisonToTop}</p>
                </div>
              </div>
            </div>
          )}

          {demoMode && (
            <p className="text-center text-[10px] text-[#52525B] font-data py-1">
              Demo mode — connect an API key for real AI analysis
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Expandable Analysis Section ──────────────────────────────────────── */

function AnalysisSection({ title, text, icon: Icon }: { title: string; text: string; icon: typeof Brain }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-white/[0.02] text-left">
        <div className="flex items-center gap-2">
          <Icon size={13} className="text-[#52525B]" />
          <span className="text-xs font-medium text-text-primary">{title}</span>
        </div>
        {open ? <ChevronUp size={12} className="text-[#52525B]" /> : <ChevronDown size={12} className="text-[#52525B]" />}
      </button>
      {open && (
        <div className="px-4 pb-3">
          <p className="text-xs text-[#A0A0AB] leading-relaxed pl-5">{text}</p>
        </div>
      )}
    </div>
  );
}
