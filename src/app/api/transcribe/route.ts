// ============================================================================
// API Route: /api/transcribe
// Downloads Instagram Reel video and transcribes via OpenAI Whisper
// ============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { transcribeVideo } from '@/lib/transcribe';

export async function POST(request: NextRequest) {
  try {
    const { videoUrl, openaiApiKey } = await request.json();

    if (!videoUrl) {
      return NextResponse.json({ error: 'Missing videoUrl' }, { status: 400 });
    }

    if (!openaiApiKey) {
      return NextResponse.json({ error: 'Missing OpenAI API key. Add it in Settings.' }, { status: 400 });
    }

    const result = await transcribeVideo(videoUrl, openaiApiKey);

    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Transcription failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
