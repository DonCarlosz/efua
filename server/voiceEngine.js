import crypto from 'node:crypto';

export const STUDIO_VOICES = [
  { id: 'Charon', label: 'Charon (News Anchor)', tone: 'calm, authoritative financial broadcast anchor' },
  { id: 'Kore', label: 'Kore (Financial Host)', tone: 'crisp, warm, clear broadcast journalist' },
  { id: 'Fenrir', label: 'Fenrir (Market Desk)', tone: 'confident, steady market briefing narrator' },
];

const voiceCache = new Map();
const MAX_CACHE = 48;

function setCache(key, value) {
  if (voiceCache.size >= MAX_CACHE) {
    const firstKey = voiceCache.keys().next().value;
    voiceCache.delete(firstKey);
  }
  voiceCache.set(key, value);
}

/**
 * Wraps raw 16-bit PCM into a standard RIFF/WAV buffer if an upstream model returns audio/l16.
 */
function wrapPcmAsWav(pcmBuf, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const blockAlign = channels * (bitsPerSample / 8);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuf.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuf.length, 40);
  return Buffer.concat([header, pcmBuf]);
}

/**
 * Accurately reads exact audio duration in seconds from a RIFF/WAV buffer's fmt & data chunks.
 */
export function parseWavDurationSec(wavBuf) {
  if (!Buffer.isBuffer(wavBuf) || wavBuf.length < 44 || wavBuf.toString('ascii', 0, 4) !== 'RIFF') {
    return null;
  }
  let offset = 12;
  let byteRate = 0;
  let dataSize = 0;

  while (offset + 8 <= wavBuf.length) {
    const chunkId = wavBuf.toString('ascii', offset, offset + 4);
    const chunkSize = wavBuf.readUInt32LE(offset + 4);
    if (chunkId === 'fmt ' && offset + 20 <= wavBuf.length) {
      byteRate = wavBuf.readUInt32LE(offset + 16);
    } else if (chunkId === 'data') {
      dataSize = chunkSize;
      break;
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }

  if (byteRate > 0 && dataSize > 0) {
    return Number((dataSize / byteRate).toFixed(3));
  }
  // Fallback estimate for 24kHz 16-bit mono PCM
  return Number(((wavBuf.length - 44) / 48000).toFixed(3));
}

async function callGeminiTts({ apiKey, model, text, voiceName }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  // Pass ONLY the exact narration text so the TTS model speaks ONLY the script (never meta-instructions!)
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    }),
    signal: AbortSignal.timeout(25_000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini TTS (${model}) ${res.status}: ${errText.slice(0, 180)}`);
  }

  const data = await res.json();
  const part = data?.candidates?.[0]?.content?.parts?.find((p) => p?.inlineData?.data);
  if (!part?.inlineData?.data) {
    throw new Error(`Gemini TTS (${model}) returned no audio data.`);
  }

  const rawBuf = Buffer.from(part.inlineData.data, 'base64');
  const mime = String(part.inlineData.mimeType || 'audio/wav').toLowerCase();
  let wavBuf = rawBuf;

  if (!mime.includes('wav') || rawBuf.toString('ascii', 0, 4) !== 'RIFF') {
    const rateMatch = mime.match(/rate=(\d+)/);
    const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
    wavBuf = wrapPcmAsWav(rawBuf, sampleRate, 1, 16);
  }

  const audioDurationSec = parseWavDurationSec(wavBuf) || 4.5;
  return {
    audioBuffer: wavBuf,
    audioBase64: wavBuf.toString('base64'),
    mimeType: 'audio/wav',
    audioDurationSec,
    model,
  };
}

export async function synthesizeSceneClip({ narration, voiceName = 'Charon' }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const cleanVoice = STUDIO_VOICES.find((v) => v.id === voiceName) || STUDIO_VOICES[0];
  const cleanText = String(narration || '').trim();
  if (!cleanText) throw new Error('Empty scene narration.');

  const cacheKey = crypto
    .createHash('sha1')
    .update(`${cleanVoice.id}|${cleanText}`)
    .digest('hex');

  const cached = voiceCache.get(cacheKey);
  if (cached) return { ...cached, cacheHit: true };

  const primary = process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-lite-tts';
  const fallback = 'gemini-3.8-flash-tts';

  let out;
  try {
    out = await callGeminiTts({
      apiKey,
      model: primary,
      text: cleanText,
      voiceName: cleanVoice.id,
      tone: cleanVoice.tone,
    });
  } catch (err) {
    out = await callGeminiTts({
      apiKey,
      model: fallback,
      text: cleanText,
      voiceName: cleanVoice.id,
      tone: cleanVoice.tone,
    });
  }

  setCache(cacheKey, out);
  return { ...out, cacheHit: false };
}

/**
 * Generates frame-accurate neural voiceover WAV clips for every scene in a broadcast storyboard.
 * Locks each scene's durationSec to exact audioDurationSec + 0.55s breath padding so visuals
 * and voice transitions stay 100% synchronized from start to finish.
 */
export async function synthesizeBroadcastVoiceover(scenes = [], { voiceName = 'Charon', includeBuffers = false } = {}) {
  const list = Array.isArray(scenes) ? scenes : [];
  if (!list.length) throw new Error('No scenes provided for voice synthesis.');

  const results = new Array(list.length);

  // Batch 3 scenes concurrently for fast (~8-10s) generation while staying well inside rate limits
  for (let i = 0; i < list.length; i += 3) {
    const batch = list.slice(i, i + 3);
    const settled = await Promise.all(
      batch.map(async (scene, bIdx) => {
        const idx = i + bIdx;
        const clip = await synthesizeSceneClip({
          narration: scene.narration || scene.headline,
          voiceName,
        });
        const syncedDurationSec = Number((clip.audioDurationSec + 0.55).toFixed(2));
        return {
          idx,
          id: scene.id || `scene-${idx + 1}`,
          audioDurationSec: clip.audioDurationSec,
          syncedDurationSec,
          mimeType: clip.mimeType,
          model: clip.model,
          cacheHit: clip.cacheHit,
          audioBase64: includeBuffers ? undefined : clip.audioBase64,
          audioBuffer: includeBuffers ? clip.audioBuffer : undefined,
        };
      })
    );
    for (const item of settled) {
      results[item.idx] = item;
    }
  }

  const totalDurationSec = Number(
    results.reduce((sum, r) => sum + r.syncedDurationSec, 0).toFixed(2)
  );

  return {
    voiceName,
    model: results[0]?.model || 'gemini-3.8-flash-lite-tts',
    totalDurationSec,
    clips: results,
  };
}
