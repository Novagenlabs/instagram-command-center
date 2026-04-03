// ============================================================================
// Video Transcription via OpenAI Whisper API
// Downloads video from URL, sends to Whisper, returns transcript
// ============================================================================

export interface TranscriptionResult {
  text: string;
  duration?: number;
  language?: string;
  segments?: { start: number; end: number; text: string }[];
}

/**
 * Download a video from URL and transcribe it using OpenAI Whisper.
 * Handles the full pipeline: fetch video → send to Whisper → return text.
 */
export async function transcribeVideo(
  videoUrl: string,
  openaiApiKey: string
): Promise<TranscriptionResult> {
  // 1. Download the video
  const videoRes = await fetch(videoUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    },
  });

  if (!videoRes.ok) {
    throw new Error(`Failed to download video: ${videoRes.status} ${videoRes.statusText}`);
  }

  const contentType = videoRes.headers.get('content-type') || 'video/mp4';
  const videoBuffer = await videoRes.arrayBuffer();
  const videoSize = videoBuffer.byteLength;

  // Whisper API limit is 25MB
  if (videoSize > 25 * 1024 * 1024) {
    throw new Error(`Video too large for Whisper (${(videoSize / 1024 / 1024).toFixed(1)}MB). Max is 25MB.`);
  }

  // 2. Build multipart form data for Whisper API
  const ext = contentType.includes('mp4') ? 'mp4'
    : contentType.includes('webm') ? 'webm'
    : contentType.includes('mov') ? 'mov'
    : 'mp4';

  const blob = new Blob([videoBuffer], { type: contentType });
  const formData = new FormData();
  formData.append('file', blob, `reel.${ext}`);
  formData.append('model', 'whisper-1');
  formData.append('response_format', 'verbose_json');
  formData.append('timestamp_granularities[]', 'segment');

  // 3. Send to Whisper API
  const whisperRes = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${openaiApiKey}`,
    },
    body: formData,
  });

  if (!whisperRes.ok) {
    const err = await whisperRes.json().catch(() => ({ error: { message: whisperRes.statusText } }));
    throw new Error(err?.error?.message || `Whisper API error: ${whisperRes.status}`);
  }

  const data = await whisperRes.json();

  return {
    text: data.text || '',
    duration: data.duration,
    language: data.language,
    segments: data.segments?.map((s: { start: number; end: number; text: string }) => ({
      start: s.start,
      end: s.end,
      text: s.text,
    })),
  };
}
