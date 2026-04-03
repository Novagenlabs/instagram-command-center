'use client';

import { useState, useEffect } from 'react';
import {
  Settings, TestTube, CheckCircle, XCircle, RefreshCw,
  ExternalLink, Trash2, Database, Wifi, WifiOff, Eye, EyeOff,
  Zap, AlertTriangle, Mic
} from 'lucide-react';
import {
  getSettings, saveSettings, ICCSettings,
  testRapidApi, clearCache, getCachedPosts,
  getCachedAccountInfo, cacheAccountInfo, fetchRapidApiProfile,
  AccountInfo, cachePosts,
} from '@/lib/data-store';

export default function SettingsPage() {
  const [settings, setSettings] = useState<ICCSettings>(getSettings());
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; username?: string; followers?: number; error?: string } | null>(null);
  const [saved, setSaved] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [fetchResult, setFetchResult] = useState<{ success: boolean; count?: number; error?: string } | null>(null);
  const [accountInfo, setAccountInfo] = useState<AccountInfo | null>(null);
  const [cachedPostCount, setCachedPostCount] = useState(0);
  const [cachedAt, setCachedAt] = useState<string | null>(null);
  const [showRapidKey, setShowRapidKey] = useState(false);
  const [showAiKey, setShowAiKey] = useState(false);
  const [showOpenaiKey, setShowOpenaiKey] = useState(false);

  useEffect(() => {
    const s = getSettings();
    setSettings(s);
    setAccountInfo(getCachedAccountInfo());
    const cached = getCachedPosts();
    if (cached) {
      setCachedPostCount(cached.posts.length);
      setCachedAt(cached.cachedAt);
    }
  }, []);

  const handleSave = () => {
    saveSettings(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      // Save first so the API route has the settings
      saveSettings(settings);
      const result = await testRapidApi(settings);
      setTestResult(result);
      if (result.success) {
        const info = await fetchRapidApiProfile(settings);
        setAccountInfo(info);
        cacheAccountInfo(info);
      }
    } catch {
      setTestResult({ success: false, error: 'Connection failed' });
    }
    setTesting(false);
  };

  const handleClearCache = () => {
    clearCache();
    setCachedPostCount(0);
    setCachedAt(null);
    setAccountInfo(null);
    setFetchResult(null);
  };

  const handleFetchData = async () => {
    setFetching(true);
    setFetchResult(null);
    try {
      saveSettings({ ...settings, dataSource: 'live' });
      const res = await fetch('/api/instagram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'rapidapi',
          action: 'posts',
          username: settings.igUsername,
          rapidApiKey: settings.rapidApiKey,
          provider: settings.rapidApiProvider,
        }),
      });
      const data = await res.json();
      if (data.error) {
        setFetchResult({ success: false, error: data.error });
      } else if (data.posts) {
        cachePosts(data.posts);
        setCachedPostCount(data.posts.length);
        setCachedAt(new Date().toISOString());
        setSettings(prev => ({ ...prev, dataSource: 'live' }));
        saveSettings({ ...settings, dataSource: 'live' });
        setFetchResult({ success: true, count: data.posts.length });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to fetch';
      setFetchResult({ success: false, error: message });
    }
    setFetching(false);
  };

  const update = (field: keyof ICCSettings, value: string) => {
    setSettings(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-lg bg-[#FF3333]/10 flex items-center justify-center">
            <Settings className="w-5 h-5 text-[#FF3333]" />
          </div>
          <h1 className="text-2xl font-bold text-white" style={{ fontFamily: 'var(--font-heading)' }}>
            Settings
          </h1>
        </div>
        <p className="text-[#8888A0]">Connect your Instagram account and configure API access</p>
      </div>

      {/* Data Source Toggle */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-[#00D4FF]" />
            <h2 className="text-lg font-semibold text-white">Data Source</h2>
          </div>
          <div className="flex items-center gap-2 bg-[#1A1A25] rounded-lg p-1">
            <button
              onClick={() => update('dataSource', 'mock')}
              className={`px-4 py-2 rounded-md text-sm transition-all ${settings.dataSource === 'mock' ? 'bg-[#FF3333]/20 text-[#FF3333]' : 'text-[#8888A0] hover:text-white'}`}
            >
              <WifiOff className="w-4 h-4 inline mr-1.5" />Mock Data
            </button>
            <button
              onClick={() => update('dataSource', 'live')}
              className={`px-4 py-2 rounded-md text-sm transition-all ${settings.dataSource === 'live' ? 'bg-[#00FF88]/20 text-[#00FF88]' : 'text-[#8888A0] hover:text-white'}`}
            >
              <Wifi className="w-4 h-4 inline mr-1.5" />Live API
            </button>
          </div>
        </div>

        {settings.dataSource === 'mock' && (
          <p className="text-sm text-[#8888A0]">Using 20 sample posts with realistic laser engraving business data. Switch to Live to use your real Instagram data.</p>
        )}

        {settings.dataSource === 'live' && !settings.rapidApiKey && (
          <p className="text-sm text-[#FFB800]">Set up your RapidAPI connection below to use live data.</p>
        )}

        {accountInfo && (
          <div className="mt-4 p-4 bg-[#00FF88]/5 border border-[#00FF88]/20 rounded-lg flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-[#00FF88]/20 flex items-center justify-center text-[#00FF88] font-bold text-lg">
              {accountInfo.username?.[0]?.toUpperCase() || '?'}
            </div>
            <div>
              <p className="text-white font-medium">@{accountInfo.username}</p>
              <p className="text-sm text-[#8888A0]">
                {accountInfo.followers_count?.toLocaleString()} followers · {accountInfo.media_count} posts
              </p>
            </div>
          </div>
        )}

        {cachedPostCount > 0 && (
          <div className="mt-4 flex items-center justify-between p-3 bg-[#1A1A25] rounded-lg">
            <span className="text-sm text-[#8888A0]">
              {cachedPostCount} posts cached
              {cachedAt && ` · Updated ${new Date(cachedAt).toLocaleString()}`}
            </span>
            <div className="flex gap-2">
              <button
                onClick={handleFetchData}
                disabled={fetching || !settings.rapidApiKey}
                className="text-sm px-3 py-1.5 bg-[#00D4FF]/10 text-[#00D4FF] rounded hover:bg-[#00D4FF]/20 transition-colors disabled:opacity-40"
              >
                <RefreshCw className={`w-3.5 h-3.5 inline mr-1 ${fetching ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                onClick={handleClearCache}
                className="text-sm px-3 py-1.5 bg-[#FF3333]/10 text-[#FF3333] rounded hover:bg-[#FF3333]/20 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5 inline mr-1" />
                Clear
              </button>
            </div>
          </div>
        )}
      </div>

      {/* RapidAPI Setup — Primary */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-3 mb-2">
          <Zap className="w-5 h-5 text-[#FFB800]" />
          <h2 className="text-lg font-semibold text-white">Instagram Data via RapidAPI</h2>
        </div>
        <p className="text-sm text-[#8888A0] mb-6">Fastest way to get your real Instagram data. Takes 2 minutes to set up.</p>

        {/* Setup Steps */}
        <div className="mb-6 p-4 bg-[#1A1A25] rounded-lg border border-[#2A2A3A]">
          <h3 className="text-sm font-semibold text-white mb-3">Quick Setup (2 minutes)</h3>
          <div className="space-y-3 text-sm">
            <div className="flex gap-3">
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-[#FF3333] flex items-center justify-center text-xs font-bold text-white">1</div>
              <div>
                <p className="text-white font-medium">Go to RapidAPI and create a free account</p>
                <a href="https://rapidapi.com/auth/sign-up" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 mt-1 text-xs text-[#00D4FF] hover:underline">
                  Sign up at RapidAPI <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-[#FF3333] flex items-center justify-center text-xs font-bold text-white">2</div>
              <div>
                <p className="text-white font-medium">Subscribe to an Instagram Scraper API (free tier)</p>
                <p className="text-xs text-[#8888A0] mt-0.5">Search &quot;Instagram Scraper&quot; on RapidAPI. Subscribe to the free tier of any of these:</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  <a href="https://rapidapi.com/social-api1-instagram/api/instagram-scraper-api2" target="_blank" rel="noopener noreferrer" className="text-xs px-3 py-1.5 bg-[#00D4FF]/10 text-[#00D4FF] rounded hover:bg-[#00D4FF]/20 transition-colors">
                    Instagram Scraper API2 (recommended) <ExternalLink className="w-3 h-3 inline ml-1" />
                  </a>
                  <a href="https://rapidapi.com/yuananf/api/instagram28" target="_blank" rel="noopener noreferrer" className="text-xs px-3 py-1.5 bg-[#8888A0]/10 text-[#8888A0] rounded hover:bg-[#8888A0]/20 transition-colors">
                    IG (instagram28) <ExternalLink className="w-3 h-3 inline ml-1" />
                  </a>
                  <a href="https://rapidapi.com/junioroangel/api/instagram-scraper" target="_blank" rel="noopener noreferrer" className="text-xs px-3 py-1.5 bg-[#8888A0]/10 text-[#8888A0] rounded hover:bg-[#8888A0]/20 transition-colors">
                    Instagram Scraper <ExternalLink className="w-3 h-3 inline ml-1" />
                  </a>
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-[#FF3333] flex items-center justify-center text-xs font-bold text-white">3</div>
              <div>
                <p className="text-white font-medium">Copy your RapidAPI key</p>
                <p className="text-xs text-[#8888A0] mt-0.5">On any API page, look for &quot;X-RapidAPI-Key&quot; in the code snippets, or go to your Dashboard → Default Application → Security</p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-[#FF3333] flex items-center justify-center text-xs font-bold text-white">4</div>
              <div>
                <p className="text-white font-medium">Paste your key and username below, hit Test Connection</p>
              </div>
            </div>
          </div>
        </div>

        {/* Input Fields */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#8888A0] mb-1.5">Your Instagram Username</label>
            <input
              type="text"
              value={settings.igUsername}
              onChange={e => update('igUsername', e.target.value.replace('@', ''))}
              placeholder="e.g. yourbusiness (without @)"
              className="w-full px-4 py-3 bg-[#1A1A25] border border-[#2A2A3A] rounded-lg text-white placeholder-[#555570] focus:border-[#FF3333] focus:ring-1 focus:ring-[#FF3333]/30 outline-none transition-colors text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#8888A0] mb-1.5">RapidAPI Key</label>
            <div className="relative">
              <input
                type={showRapidKey ? 'text' : 'password'}
                value={settings.rapidApiKey}
                onChange={e => update('rapidApiKey', e.target.value)}
                placeholder="Paste your RapidAPI key here"
                className="w-full px-4 py-3 pr-12 bg-[#1A1A25] border border-[#2A2A3A] rounded-lg text-white placeholder-[#555570] focus:border-[#FF3333] focus:ring-1 focus:ring-[#FF3333]/30 outline-none transition-colors font-mono text-sm"
              />
              <button
                onClick={() => setShowRapidKey(!showRapidKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#555570] hover:text-white transition-colors"
              >
                {showRapidKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-xs text-[#555570] mt-1">Stored locally in your browser only.</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#8888A0] mb-1.5">API Provider</label>
            <select
              value={settings.rapidApiProvider}
              onChange={e => update('rapidApiProvider', e.target.value)}
              className="w-full px-4 py-3 bg-[#1A1A25] border border-[#2A2A3A] rounded-lg text-white focus:border-[#FF3333] focus:ring-1 focus:ring-[#FF3333]/30 outline-none transition-colors text-sm"
            >
              <option value="instagram-looter2">Instagram Looter2 (your existing API)</option>
              <option value="instagram-scraper-api2">Instagram Scraper API2</option>
              <option value="instagram28">IG (instagram28)</option>
              <option value="instagram-scraper">Instagram Scraper (junioroangel)</option>
            </select>
            <p className="text-xs text-[#555570] mt-1">Select the API you subscribed to on RapidAPI.</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleTest}
              disabled={testing || !settings.igUsername || !settings.rapidApiKey}
              className="flex items-center gap-2 px-4 py-2.5 bg-[#A855F7]/10 text-[#A855F7] rounded-lg hover:bg-[#A855F7]/20 transition-colors disabled:opacity-40 text-sm font-medium"
            >
              <TestTube className={`w-4 h-4 ${testing ? 'animate-spin' : ''}`} />
              {testing ? 'Testing...' : 'Test Connection'}
            </button>

            <button
              onClick={handleFetchData}
              disabled={fetching || !settings.igUsername || !settings.rapidApiKey}
              className="flex items-center gap-2 px-4 py-2.5 bg-[#00FF88]/10 text-[#00FF88] rounded-lg hover:bg-[#00FF88]/20 transition-colors disabled:opacity-40 text-sm font-medium"
            >
              <RefreshCw className={`w-4 h-4 ${fetching ? 'animate-spin' : ''}`} />
              {fetching ? 'Fetching Posts...' : 'Fetch My Posts'}
            </button>

            {testResult && (
              <div className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm ${testResult.success ? 'bg-[#00FF88]/10 text-[#00FF88]' : 'bg-[#FF3333]/10 text-[#FF3333]'}`}>
                {testResult.success ? (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Connected! @{testResult.username} · {testResult.followers?.toLocaleString()} followers
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4" />
                    {testResult.error}
                  </>
                )}
              </div>
            )}
          </div>

          {fetchResult && (
            <div className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm ${fetchResult.success ? 'bg-[#00FF88]/10 text-[#00FF88] border border-[#00FF88]/20' : 'bg-[#FF3333]/10 text-[#FF3333] border border-[#FF3333]/20'}`}>
              {fetchResult.success ? (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Fetched {fetchResult.count} posts! Switch to Live mode and go to the Dashboard to see your data.
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4" />
                  {fetchResult.error}
                </>
              )}
            </div>
          )}

          {/* What you get vs what's missing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
            <div className="p-3 bg-[#00FF88]/5 border border-[#00FF88]/10 rounded-lg">
              <p className="text-xs font-semibold text-[#00FF88] mb-2">Available via RapidAPI</p>
              <ul className="text-xs text-[#8888A0] space-y-1">
                <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-[#00FF88]" /> Views / play count</li>
                <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-[#00FF88]" /> Likes &amp; comments</li>
                <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-[#00FF88]" /> Captions &amp; hashtags</li>
                <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-[#00FF88]" /> Post timestamps</li>
                <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-[#00FF88]" /> Video duration</li>
                <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-[#00FF88]" /> Media type (Reel/Carousel/Image)</li>
              </ul>
            </div>
            <div className="p-3 bg-[#FFB800]/5 border border-[#FFB800]/10 rounded-lg">
              <p className="text-xs font-semibold text-[#FFB800] mb-2">Requires Meta Graph API</p>
              <ul className="text-xs text-[#8888A0] space-y-1">
                <li className="flex items-center gap-1.5"><XCircle className="w-3 h-3 text-[#FFB800]" /> Shares (DM sends)</li>
                <li className="flex items-center gap-1.5"><XCircle className="w-3 h-3 text-[#FFB800]" /> Saves</li>
                <li className="flex items-center gap-1.5"><XCircle className="w-3 h-3 text-[#FFB800]" /> Reach &amp; impressions</li>
                <li className="flex items-center gap-1.5"><XCircle className="w-3 h-3 text-[#FFB800]" /> Audience demographics</li>
                <li className="flex items-center gap-1.5"><XCircle className="w-3 h-3 text-[#FFB800]" /> Completion rate</li>
                <li className="flex items-center gap-1.5"><XCircle className="w-3 h-3 text-[#FFB800]" /> 3-second hold rate</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* AI Analysis Config */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-5 h-5 rounded bg-[#A855F7]/20 flex items-center justify-center">
            <span className="text-xs text-[#A855F7]">AI</span>
          </div>
          <h2 className="text-lg font-semibold text-white">AI Analysis</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#8888A0] mb-1.5">Provider</label>
            <div className="flex gap-2">
              <button
                onClick={() => update('aiProvider', 'anthropic')}
                className={`flex-1 px-4 py-3 rounded-lg border text-sm font-medium transition-all ${settings.aiProvider === 'anthropic' ? 'border-[#FF3333] bg-[#FF3333]/10 text-white' : 'border-[#2A2A3A] text-[#8888A0] hover:border-[#555570]'}`}
              >
                Anthropic (Claude)
              </button>
              <button
                onClick={() => update('aiProvider', 'openrouter')}
                className={`flex-1 px-4 py-3 rounded-lg border text-sm font-medium transition-all ${settings.aiProvider === 'openrouter' ? 'border-[#FF3333] bg-[#FF3333]/10 text-white' : 'border-[#2A2A3A] text-[#8888A0] hover:border-[#555570]'}`}
              >
                OpenRouter
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#8888A0] mb-1.5">
              {settings.aiProvider === 'anthropic' ? 'Anthropic API Key' : 'OpenRouter API Key'}
            </label>
            <div className="relative">
              <input
                type={showAiKey ? 'text' : 'password'}
                value={settings.aiApiKey}
                onChange={e => update('aiApiKey', e.target.value)}
                placeholder={settings.aiProvider === 'anthropic' ? 'sk-ant-...' : 'sk-or-...'}
                className="w-full px-4 py-3 pr-12 bg-[#1A1A25] border border-[#2A2A3A] rounded-lg text-white placeholder-[#555570] focus:border-[#FF3333] focus:ring-1 focus:ring-[#FF3333]/30 outline-none transition-colors font-mono text-sm"
              />
              <button
                onClick={() => setShowAiKey(!showAiKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#555570] hover:text-white transition-colors"
              >
                {showAiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-xs text-[#555570] mt-1">
              {settings.aiProvider === 'anthropic'
                ? 'Get your key at console.anthropic.com → API Keys'
                : 'Get your key at openrouter.ai → Keys'}
            </p>
          </div>
        </div>
      </div>

      {/* Video Transcription (Whisper) */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <Mic className="w-5 h-5 text-[#00D4FF]" />
          <h2 className="text-lg font-semibold text-white">Video Transcription (Whisper)</h2>
        </div>
        <p className="text-sm text-[#8888A0] mb-4">
          Transcribe your Reels to analyze spoken content, hooks, and scripts. Uses OpenAI Whisper (~$0.006/min).
        </p>

        <div>
          <label className="block text-sm font-medium text-[#8888A0] mb-1.5">OpenAI API Key</label>
          <div className="relative">
            <input
              type={showOpenaiKey ? 'text' : 'password'}
              value={settings.openaiApiKey}
              onChange={e => update('openaiApiKey', e.target.value)}
              placeholder="sk-..."
              className="w-full px-4 py-3 pr-12 bg-[#1A1A25] border border-[#2A2A3A] rounded-lg text-white placeholder-[#555570] focus:border-[#FF3333] focus:ring-1 focus:ring-[#FF3333]/30 outline-none transition-colors font-mono text-sm"
            />
            <button
              onClick={() => setShowOpenaiKey(!showOpenaiKey)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#555570] hover:text-white transition-colors"
            >
              {showOpenaiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-xs text-[#555570] mt-1">
            Get your key at platform.openai.com → API Keys. Used only for Whisper transcription.
          </p>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end gap-3">
        <button
          onClick={handleSave}
          className="flex items-center gap-2 px-6 py-3 bg-[#FF3333] text-white rounded-lg hover:bg-[#FF3333]/90 transition-colors font-medium"
        >
          {saved ? <CheckCircle className="w-4 h-4" /> : <Settings className="w-4 h-4" />}
          {saved ? 'Saved!' : 'Save Settings'}
        </button>
      </div>
    </div>
  );
}
