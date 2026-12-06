import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  CheckCircle2,
  Download,
  Film,
  Loader2,
  Mic,
  Monitor,
  Pause,
  Play,
  RefreshCw,
  Smartphone,
  Sparkles,
  Terminal,
  VolumeX,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { LivePulseBar } from './LivePulseBar.jsx';

const easeOutExpo = gsap.parseEase('expo.out');
const easeOutCubic = gsap.parseEase('power3.out');

const VOICE_OPTIONS = [
  { id: 'Charon', label: 'Charon (News Anchor)' },
  { id: 'Kore', label: 'Kore (Financial Host)' },
  { id: 'Fenrir', label: 'Fenrir (Market Desk)' },
  { id: 'none', label: 'No Voice (Silent Visual)' },
];

function wrapText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function base64ToArrayBuffer(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function drawBroadcastFrame(ctx, width, height, storyboard, elapsedSec) {
  const scenes = storyboard?.scenes || [];
  if (!scenes.length) return;

  let acc = 0;
  let sceneIndex = scenes.length - 1;
  let sceneElapsed = 0;
  for (let i = 0; i < scenes.length; i++) {
    const dur = scenes[i].durationSec || 6;
    if (elapsedSec < acc + dur || i === scenes.length - 1) {
      sceneIndex = i;
      sceneElapsed = Math.max(0, Math.min(dur, elapsedSec - acc));
      break;
    }
    acc += dur;
  }

  const scene = scenes[sceneIndex];
  const dur = scene.durationSec || 6;
  const enterT = Math.min(1, sceneElapsed / 0.75);
  const exitT = sceneElapsed > dur - 0.35 ? Math.min(1, (sceneElapsed - (dur - 0.35)) / 0.35) : 0;
  const alpha = 1 - exitT * 0.85;
  const easeEnter = easeOutExpo(enterT);
  const isVertical = height > width;
  const padX = isVertical ? 48 : 72;
  const accent = scene.accent === '#0F766E' ? '#0F766E' : '#C2410C';

  // Warm Sunset Light Editorial Broadcast Canvas
  ctx.save();
  ctx.fillStyle = '#FFF8F3';
  ctx.fillRect(0, 0, width, height);

  const grad = ctx.createRadialGradient(
    width * 0.85,
    height * 0.14,
    20,
    width * 0.85,
    height * 0.14,
    Math.max(width, height) * 0.65
  );
  grad.addColorStop(0, 'rgba(245, 158, 11, 0.18)');
  grad.addColorStop(1, 'rgba(255, 248, 243, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle editorial grid
  ctx.strokeStyle = 'rgba(59, 31, 20, 0.05)';
  ctx.lineWidth = 1;
  const step = 48;
  for (let x = 0; x < width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Top broadcast header bar
  const topY = isVertical ? 46 : 42;
  ctx.fillStyle = accent;
  ctx.fillRect(padX, topY, 10, 26);

  ctx.fillStyle = '#3B1F14';
  ctx.font = `700 ${isVertical ? 20 : 18}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText('EFUA', padX + 20, topY + 20);

  ctx.fillStyle = '#7C5444';
  ctx.font = `600 ${isVertical ? 14 : 13}px "JetBrains Mono", monospace`;
  ctx.fillText('SOLANA DATA OBSERVATORY · LIVE BROADCAST', padX + 84, topY + 19);

  // Scene progress pips
  const pipW = isVertical ? 28 : 38;
  const pipGap = 8;
  const totalPipsW = scenes.length * pipW + (scenes.length - 1) * pipGap;
  const pipStartX = width - padX - totalPipsW;
  for (let i = 0; i < scenes.length; i++) {
    ctx.fillStyle = i < sceneIndex ? accent : 'rgba(59, 31, 20, 0.14)';
    ctx.fillRect(pipStartX + i * (pipW + pipGap), topY + 10, pipW, 6);
    if (i === sceneIndex) {
      ctx.fillStyle = accent;
      ctx.fillRect(pipStartX + i * (pipW + pipGap), topY + 10, pipW * Math.min(1, sceneElapsed / dur), 6);
    }
  }

  ctx.globalAlpha = alpha;
  const slideOffset = (1 - easeEnter) * 30;

  const kickerY = isVertical ? 132 : 118;
  ctx.fillStyle = accent;
  ctx.font = `700 ${isVertical ? 16 : 14}px "JetBrains Mono", monospace`;
  ctx.fillText(String(scene.kicker || '').toUpperCase(), padX, kickerY + slideOffset * 0.5);

  const headlineY = kickerY + (isVertical ? 52 : 48);
  const headlineSize = isVertical ? 48 : 50;
  ctx.fillStyle = '#3B1F14';
  ctx.font = `400 ${headlineSize}px "Instrument Serif", Georgia, serif`;
  const headlineMaxW = isVertical ? width - padX * 2 : width * 0.63;
  const hLines = wrapText(ctx, scene.headline, headlineMaxW).slice(0, 3);
  hLines.forEach((line, idx) => {
    ctx.fillText(line, padX, headlineY + idx * (headlineSize * 1.1) + slideOffset);
  });

  const subY = headlineY + hLines.length * (headlineSize * 1.1) + 18;
  ctx.fillStyle = '#6A4537';
  ctx.font = `500 ${isVertical ? 20 : 18}px "Plus Jakarta Sans", sans-serif`;
  const sLines = wrapText(ctx, scene.subline, headlineMaxW).slice(0, 3);
  sLines.forEach((line, idx) => {
    ctx.fillText(line, padX, subY + idx * 28 + slideOffset * 0.8);
  });

  // Hero Stat Card
  const statCardW = isVertical ? width - padX * 2 : width * 0.26;
  const statCardH = isVertical ? 156 : 176;
  const statCardX = isVertical ? padX : width - padX - statCardW;
  const statCardY = isVertical ? subY + sLines.length * 28 + 32 : 124;

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#F0DCD0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(statCardX, statCardY + slideOffset * 0.6, statCardW, statCardH, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.font = `700 12px "JetBrains Mono", monospace`;
  ctx.fillText(
    String(scene.bigStatLabel || 'LIVE COINGECKO METRIC').slice(0, 30),
    statCardX + 22,
    statCardY + 34 + slideOffset * 0.6
  );

  ctx.fillStyle = '#3B1F14';
  ctx.font = `400 ${isVertical ? 64 : 62}px "Instrument Serif", Georgia, serif`;
  ctx.fillText(
    String(scene.bigStat || 'LIVE'),
    statCardX + 22,
    statCardY + 112 + slideOffset * 0.6
  );

  const cites = (scene.citationIds || []).map((c) => `[${c}]`).join(' ');
  if (cites) {
    ctx.fillStyle = '#7C5444';
    ctx.font = `600 12px "JetBrains Mono", monospace`;
    ctx.fillText(`Verified ${cites}`, statCardX + 22, statCardY + statCardH - 18 + slideOffset * 0.6);
  }

  // Animated Data Bars
  const bars = Array.isArray(scene.bars) ? scene.bars : [];
  if (bars.length > 0) {
    const barsStartY = isVertical ? statCardY + statCardH + 46 : Math.max(subY + sLines.length * 28 + 42, 348);
    const barMaxW = width - padX * 2;
    const rowH = isVertical ? 68 : 48;

    bars.slice(0, 5).forEach((bar, idx) => {
      const barDelay = 0.12 + idx * 0.1;
      const barProgress = easeOutCubic(Math.max(0, Math.min(1, (sceneElapsed - barDelay) / 0.85)));
      const y = barsStartY + idx * rowH;

      ctx.fillStyle = '#3B1F14';
      ctx.font = `700 ${isVertical ? 17 : 15}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(String(bar.label || '').slice(0, 28), padX, y);

      ctx.fillStyle = '#6A4537';
      ctx.font = `600 ${isVertical ? 16 : 14}px "JetBrains Mono", monospace`;
      const valText = String(bar.valueLabel || '');
      const valW = ctx.measureText(valText).width;
      ctx.fillText(valText, padX + barMaxW - valW, y);

      const trackY = y + 10;
      const trackH = isVertical ? 14 : 11;
      ctx.fillStyle = '#F0DCD0';
      ctx.beginPath();
      ctx.roundRect(padX, trackY, barMaxW, trackH, 6);
      ctx.fill();

      const targetW = Math.max(12, (Math.min(100, Math.max(5, Number(bar.pct || 20))) / 100) * barMaxW * barProgress);
      ctx.fillStyle = bar.tone === '#0F766E' ? '#0F766E' : '#C2410C';
      ctx.beginPath();
      ctx.roundRect(padX, trackY, targetW, trackH, 6);
      ctx.fill();
    });
  } else {
    const capY = isVertical ? statCardY + statCardH + 64 : 388;
    const capW = width - padX * 2;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#F0DCD0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(padX, capY, capW, isVertical ? 230 : 145, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#3B1F14';
    ctx.font = `500 ${isVertical ? 24 : 22}px "Plus Jakarta Sans", sans-serif`;
    const nLines = wrapText(ctx, `"${scene.narration}"`, capW - 48).slice(0, 5);
    nLines.forEach((line, idx) => {
      ctx.fillText(line, padX + 24, capY + 46 + idx * 34);
    });
  }

  ctx.restore();

  // Persistent Bottom Ticker + Mandatory CoinGecko Attribution Bar
  const footerH = isVertical ? 96 : 64;
  const footerY = height - footerH;
  ctx.fillStyle = '#3B1F14';
  ctx.fillRect(0, footerY, width, footerH);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(0, footerY, width, 3);

  const ticker = storyboard.tickerText || 'DATA BY COINGECKO API';
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, footerY + 3, width, 34);
  ctx.clip();
  ctx.fillStyle = '#FFF8F3';
  ctx.font = `500 13px "JetBrains Mono", monospace`;
  const textW = ctx.measureText(ticker).width + 80;
  const scrollX = -((elapsedSec * 90) % textW);
  ctx.fillText(ticker, scrollX, footerY + 25);
  ctx.fillText(ticker, scrollX + textW, footerY + 25);
  ctx.restore();

  ctx.fillStyle = '#FDE68A';
  ctx.font = `600 12px "JetBrains Mono", monospace`;
  ctx.fillText('DATA BY COINGECKO API (coingecko.com/en/api)', padX, height - 14);
  const rightMeta = `SCENE ${sceneIndex + 1}/${scenes.length} · ${elapsedSec.toFixed(1)}s`;
  const rmW = ctx.measureText(rightMeta).width;
  ctx.fillText(rightMeta, width - padX - rmW, height - 14);
}

export function BroadcastStudioView({
  incomingBrief = null,
  liveMarket = null,
  livePoll = null,
  initialAspect = '16:9',
  initialVoice = 'Charon',
  cachedStoryboard = null,
  cachedVoiceBundle = null,
  onStoryboardChange,
  onVoiceBundleChange,
  onPrefsChange,
}) {
  const [aspect, setAspect] = useState(initialAspect || '16:9');
  const [storyboard, setStoryboard] = useState(cachedStoryboard);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Studio Neural Voice state (Gemini 3.8 Flash TTS, baked into downloaded video & frame-synced!)
  const [voiceName, setVoiceName] = useState(initialVoice || 'Charon');
  const [voiceBundle, setVoiceBundle] = useState(cachedVoiceBundle);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceError, setVoiceError] = useState('');

  const [playing, setPlaying] = useState(false);
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [downloadUrl, setDownloadUrl] = useState('');
  const [downloadName, setDownloadName] = useState('');

  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const audioCtxRef = useRef(null);
  const activeSourcesRef = useRef([]);
  const recorderRef = useRef(null);
  const scriptReqIdRef = useRef(0);
  const voiceReqIdRef = useRef(0);

  const width = aspect === '9:16' ? 720 : 1280;
  const height = aspect === '9:16' ? 1280 : 720;

  const stopPlayback = () => {
    setPlaying(false);
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // already ended
      }
    }
    activeSourcesRef.current = [];
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
    setRecording(false);
  };

  const generateScript = async (targetAspect = aspect) => {
    const reqId = ++scriptReqIdRef.current;
    voiceReqIdRef.current += 1;
    stopPlayback();
    setLoading(true);
    setError('');
    setVoiceError('');
    setVoiceBundle(null);
    onVoiceBundleChange?.(null);
    setElapsedSec(0);
    setDownloadUrl('');
    try {
      const data = await api.generateBroadcastScript({
        aspect: targetAspect,
        brief: incomingBrief || null,
      });
      if (reqId !== scriptReqIdRef.current) return;
      setStoryboard(data);
      onStoryboardChange?.(data);
    } catch (err) {
      if (reqId !== scriptReqIdRef.current) return;
      setError(err.message || 'Failed to generate broadcast storyboard.');
    } finally {
      if (reqId === scriptReqIdRef.current) setLoading(false);
    }
  };

  const synthesizeStudioVoice = async (targetStoryboard = storyboard, targetVoice = voiceName) => {
    if (!targetStoryboard?.scenes?.length || targetVoice === 'none') {
      setVoiceBundle(null);
      return null;
    }
    const reqId = ++voiceReqIdRef.current;
    setVoiceLoading(true);
    setVoiceError('');
    try {
      const bundle = await api.generateBroadcastVoice({
        scenes: targetStoryboard.scenes.map((s) => ({ id: s.id, narration: s.narration })),
        voiceName: targetVoice,
      });
      if (reqId !== voiceReqIdRef.current) return null;

      // Lock every scene's duration strictly to exact neural audio duration + 0.55s breath pause
      const clipById = new Map((bundle.clips || []).map((c) => [c.id, c]));
      const syncedScenes = targetStoryboard.scenes.map((sc) => {
        const clip = clipById.get(sc.id);
        return clip ? { ...sc, durationSec: clip.syncedDurationSec, audioDurationSec: clip.audioDurationSec } : sc;
      });
      const syncedTotal = Number(
        syncedScenes.reduce((sum, s) => sum + (s.durationSec || 6), 0).toFixed(2)
      );

      const updatedStoryboard = {
        ...targetStoryboard,
        scenes: syncedScenes,
        totalDurationSec: syncedTotal,
      };
      setStoryboard(updatedStoryboard);
      setVoiceBundle(bundle);
      onStoryboardChange?.(updatedStoryboard);
      onVoiceBundleChange?.(bundle);
      return { bundle, updatedStoryboard };
    } catch (err) {
      if (reqId !== voiceReqIdRef.current) return null;
      setVoiceError(err.message || 'Studio voice unavailable right now. You can still preview or download in Silent Visual mode.');
      return null;
    } finally {
      if (reqId === voiceReqIdRef.current) setVoiceLoading(false);
    }
  };

  useEffect(() => {
    if (!storyboard || (incomingBrief && storyboard?.incomingBriefTitle !== incomingBrief.title)) {
      generateScript(aspect);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomingBrief]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !storyboard) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawBroadcastFrame(ctx, width, height, storyboard, elapsedSec);
  }, [storyboard, width, height, elapsedSec]);

  useEffect(() => {
    return () => {
      stopPlayback();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleVoiceSelect = (nextVoice) => {
    stopPlayback();
    setVoiceName(nextVoice);
    setVoiceBundle(null);
    onVoiceBundleChange?.(null);
    setVoiceError('');
    onPrefsChange?.({ aspect, voice: nextVoice });
  };

  const startPlayback = async ({ record = false, startOffsetSec = 0 } = {}) => {
    if (!storyboard?.scenes?.length || !canvasRef.current) return;
    stopPlayback();
    setError('');
    setDownloadUrl('');

    let activeStoryboard = storyboard;
    let activeVoice = voiceBundle;

    // If a studio voice is chosen and not synthesized yet, generate & frame-sync it first!
    if (voiceName !== 'none' && (!activeVoice || activeVoice.voiceName !== voiceName)) {
      const res = await synthesizeStudioVoice(storyboard, voiceName);
      if (res) {
        activeVoice = res.bundle;
        activeStoryboard = res.updatedStoryboard;
      } else {
        // Do not silently fall back to sloppy browser speech; let the user see the error or switch to Silent
        return;
      }
    }

    const totalDur = activeStoryboard.totalDurationSec || 42;
    const seekFrom = record ? 0 : Math.min(Math.max(0, startOffsetSec), Math.max(0, totalDur - 0.2));

    // Set up sample-accurate Web Audio timeline so preview AND recorded .webm stay 100% locked to visuals
    const AC = window.AudioContext || window.webkitAudioContext;
    let audioCtx = null;
    let mediaDest = null;

    if (voiceName !== 'none' && activeVoice?.clips?.length && AC) {
      audioCtx = new AC();
      audioCtxRef.current = audioCtx;
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      if (record) {
        mediaDest = audioCtx.createMediaStreamDestination();
      }

      const clipMap = new Map(activeVoice.clips.map((c) => [c.id, c]));
      const decodedBuffers = await Promise.all(
        activeStoryboard.scenes.map(async (sc) => {
          const clip = clipMap.get(sc.id);
          if (!clip?.audioBase64) return null;
          return audioCtx.decodeAudioData(base64ToArrayBuffer(clip.audioBase64));
        })
      );

      // Schedule every scene's studio voice WAV at its exact frame-synced timestamp
      const baseAudioTime = audioCtx.currentTime + 0.08;
      let cursor = 0;
      const scheduled = [];

      activeStoryboard.scenes.forEach((sc, idx) => {
        const dur = sc.durationSec || 6;
        const buf = decodedBuffers[idx];
        const voiceStartInTimeline = cursor + 0.15;
        const voiceEndInTimeline = voiceStartInTimeline + (buf ? buf.duration : 0);

        if (buf && voiceEndInTimeline > seekFrom) {
          const src = audioCtx.createBufferSource();
          src.buffer = buf;
          src.connect(audioCtx.destination);
          if (mediaDest) src.connect(mediaDest);

          if (seekFrom <= voiceStartInTimeline) {
            src.start(baseAudioTime + (voiceStartInTimeline - seekFrom));
          } else {
            const trimOffset = seekFrom - voiceStartInTimeline;
            src.start(baseAudioTime, trimOffset);
          }
          scheduled.push(src);
        }
        cursor += dur;
      });
      activeSourcesRef.current = scheduled;
    }

    if (record) {
      try {
        const stream = canvasRef.current.captureStream(30);
        if (mediaDest) {
          mediaDest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
        }

        const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
          ? 'video/webm;codecs=vp9,opus'
          : MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
            ? 'video/webm;codecs=vp8,opus'
            : 'video/webm';

        const rec = new MediaRecorder(stream, {
          mimeType: mime,
          videoBitsPerSecond: 5_000_000,
          audioBitsPerSecond: 128_000,
        });
        const chunks = [];
        rec.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };
        rec.onstop = () => {
          const blob = new Blob(chunks, { type: mime });
          const url = URL.createObjectURL(blob);
          const suffix = voiceName === 'none' ? 'silent' : voiceName.toLowerCase();
          const fname = `efua-solana-broadcast-${aspect.replace(':', 'x')}-${suffix}.webm`;
          setDownloadUrl(url);
          setDownloadName(fname);
          setRecording(false);
          const a = document.createElement('a');
          a.href = url;
          a.download = fname;
          a.click();
        };
        recorderRef.current = rec;
        rec.start(250);
        setRecording(true);
      } catch (err) {
        stopPlayback();
        setError(`Browser video recording unavailable here: ${err.message}. Use local CLI: npm run render:broadcast.`);
        return;
      }
    }

    setPlaying(true);
    const startAudioClock = audioCtx ? audioCtx.currentTime + 0.08 : null;
    const startPerfClock = performance.now();

    const tick = (now) => {
      const elapsedSinceStart =
        audioCtx && startAudioClock !== null
          ? Math.max(0, audioCtx.currentTime - startAudioClock)
          : (now - startPerfClock) / 1000;
      const currentPos = seekFrom + elapsedSinceStart;

      if (currentPos >= totalDur) {
        setElapsedSec(totalDur);
        setPlaying(false);
        if (recorderRef.current && recorderRef.current.state === 'recording') {
          recorderRef.current.stop();
        }
        if (audioCtxRef.current) {
          audioCtxRef.current.close().catch(() => {});
          audioCtxRef.current = null;
        }
        return;
      }

      setElapsedSec(currentPos);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const totalDur = storyboard?.totalDurationSec || 42;
  const isVoiceReady = Boolean(voiceBundle && voiceBundle.voiceName === voiceName && voiceName !== 'none');

  return (
    <div className="space-y-6">
      <section className="paper-card rounded-2xl p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F0DCD0] pb-4">
          <div className="min-w-0">
            <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#C2410C]">
              DUAL-MODE AUTOMATED BROADCAST VIDEO STUDIO · FRAME-SYNCED NEURAL VOICE
            </div>
            <h2 className="mt-1 font-editorial text-2xl text-[#3B1F14] sm:text-3xl">
              Turn Live Solana CoinGecko Cohorts Into Ready-to-Post Broadcast Video
            </h2>
            <p className="mt-1 text-xs text-[#7C5444]">
              Every scene duration locks to the exact millisecond of its studio neural voiceover (Gemini 3.8 Flash TTS) and bakes directly into your downloaded video. Or switch to Silent Visual for clean voiceless motion graphics.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                stopPlayback();
                setAspect('16:9');
                onPrefsChange?.({ aspect: '16:9', voice: voiceName });
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                aspect === '16:9'
                  ? 'bg-[#C2410C] text-white'
                  : 'border border-[#F0DCD0] bg-[#FFF8F3] text-[#6A4537]'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" /> 16:9 X / YouTube
            </button>
            <button
              type="button"
              onClick={() => {
                stopPlayback();
                setAspect('9:16');
                onPrefsChange?.({ aspect: '9:16', voice: voiceName });
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                aspect === '9:16'
                  ? 'bg-[#C2410C] text-white'
                  : 'border border-[#F0DCD0] bg-[#FFF8F3] text-[#6A4537]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" /> 9:16 Reels / Shorts
            </button>
            <button
              type="button"
              disabled={loading || recording || voiceLoading}
              onClick={() => generateScript(aspect)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] px-3.5 py-2 text-xs font-semibold text-[#3B1F14] hover:border-[#C2410C] disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#C2410C]' : ''}`} />
              {loading ? 'Regenerating...' : 'Regenerate Script'}
            </button>
          </div>
        </div>

        {/* Studio Voice Selector Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3B1F14]">
              {voiceName === 'none' ? (
                <VolumeX className="h-4 w-4 text-[#7C5444]" />
              ) : (
                <Mic className="h-4 w-4 text-[#C2410C]" />
              )}
              Broadcast Audio:
            </span>
            {VOICE_OPTIONS.map((v) => (
              <button
                key={v.id}
                type="button"
                disabled={recording || voiceLoading}
                onClick={() => handleVoiceSelect(v.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  voiceName === v.id
                    ? 'bg-[#3B1F14] text-white'
                    : 'border border-[#F0DCD0] bg-white text-[#6A4537] hover:border-[#C2410C]'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {voiceName !== 'none' && (
              isVoiceReady ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F766E]/15 px-3 py-1 font-mono text-[11px] font-bold text-[#0F766E]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Frame-Synced ({totalDur}s · {voiceBundle.model})
                </span>
              ) : (
                <button
                  type="button"
                  disabled={voiceLoading || !storyboard}
                  onClick={() => synthesizeStudioVoice()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F59E0B] px-3 py-1.5 text-xs font-bold text-[#3B1F14] transition hover:bg-[#D97706] hover:text-white disabled:opacity-50 cursor-pointer"
                >
                  {voiceLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Synthesizing 6 Studio Scenes...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      Sync Studio Voice Now
                    </>
                  )}
                </button>
              )
            )}
          </div>
        </div>

        {liveMarket?.global && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#F0DCD0] bg-white px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-[#3B1F14] tabular-nums">
              <span>
                Global 24h:{' '}
                <strong className={(liveMarket.global.marketCapChange24hPct || 0) >= 0 ? 'text-[#0F766E]' : 'text-[#C2410C]'}>
                  {(liveMarket.global.marketCapChange24hPct || 0) >= 0 ? '+' : ''}
                  {liveMarket.global.marketCapChange24hPct}%
                </strong>
              </span>
              <span>
                SOL Dom: <strong className="text-[#0F766E]">{liveMarket.global.solDominancePct}%</strong>
              </span>
              {liveMarket.global.fearAndGreedIndex && (
                <span>
                  Fear &amp; Greed:{' '}
                  <strong className="text-[#C2410C]">
                    {liveMarket.global.fearAndGreedIndex.value} ({liveMarket.global.fearAndGreedIndex.sentiment})
                  </strong>
                </span>
              )}
              {liveMarket.leadingSector && (
                <span>
                  Leader:{' '}
                  <strong className="text-[#0F766E]">
                    {liveMarket.leadingSector.label} ({liveMarket.leadingSector.marketCapChange24hPct >= 0 ? '+' : ''}
                    {liveMarket.leadingSector.marketCapChange24hPct}%)
                  </strong>
                </span>
              )}
            </div>
            {livePoll && (
              <LivePulseBar
                label="Live Market Ticker"
                intervalSec={30}
                isSyncing={livePoll.isSyncing}
                paused={livePoll.paused}
                secondsAgo={livePoll.secondsAgo}
                onTogglePause={livePoll.togglePaused}
                onRefreshNow={livePoll.triggerSync}
              />
            )}
          </div>
        )}

        {incomingBrief && (
          <div className="mt-4 rounded-xl border border-[#0F766E]/35 bg-[#0F766E]/10 px-4 py-2.5 text-xs text-[#0B534D]">
            <strong>Cross-App Evidence Brief Loaded:</strong> &ldquo;{incomingBrief.title}&rdquo; (from{' '}
            <span className="capitalize">{incomingBrief.source || 'Qelvo'}</span>). Embedded automatically into Scene 1!
          </div>
        )}

        {(error || voiceError) && (
          <div className="mt-4 rounded-xl bg-[#C2410C]/10 p-3.5 text-xs font-medium text-[#9A3412]">
            {error || voiceError}
          </div>
        )}

        <div className="mt-5 flex flex-col items-center">
          <div
            className={`w-full overflow-hidden rounded-2xl border border-[#E7CFC0] bg-[#FFF8F3] shadow-lg ${
              aspect === '9:16' ? 'max-w-[380px]' : 'max-w-5xl'
            }`}
          >
            {loading && !storyboard ? (
              <div className="flex aspect-video items-center justify-center text-xs text-[#7C5444]">
                <Sparkles className="mr-2 h-4 w-4 animate-spin text-[#C2410C]" />
                Directing 6-scene CoinGecko broadcast storyboard...
              </div>
            ) : (
              <canvas
                ref={canvasRef}
                width={width}
                height={height}
                className="block h-auto w-full"
              />
            )}
          </div>

          {storyboard && (
            <div className="mt-4 w-full max-w-5xl space-y-3">
              <div className="flex items-center gap-3">
                <span className="w-12 font-mono text-xs text-[#7C5444]">{elapsedSec.toFixed(1)}s</span>
                <input
                  type="range"
                  min="0"
                  max={totalDur}
                  step="0.1"
                  value={elapsedSec}
                  onChange={(e) => {
                    stopPlayback();
                    setElapsedSec(Number(e.target.value));
                  }}
                  className="flex-1 accent-[#C2410C]"
                />
                <span className="w-12 text-right font-mono text-xs text-[#7C5444]">{totalDur}s</span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {playing ? (
                    <button
                      type="button"
                      onClick={stopPlayback}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B1F14] px-4 py-2.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Pause className="h-3.5 w-3.5" />
                      {recording ? 'Stop Recording' : 'Pause'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={voiceLoading}
                      onClick={() => startPlayback({ record: false, startOffsetSec: elapsedSec >= totalDur - 0.3 ? 0 : elapsedSec })}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B1F14] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#522D1E] disabled:opacity-50 cursor-pointer"
                    >
                      {voiceLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                      {voiceLoading
                        ? 'Syncing Studio Voice...'
                        : voiceName === 'none'
                          ? `Preview Silent Visual (${totalDur}s)`
                          : `Preview With ${voiceName} Voice (${totalDur}s)`}
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={recording || voiceLoading}
                    onClick={() => startPlayback({ record: true, startOffsetSec: 0 })}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#C2410C] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#9A3412] disabled:opacity-60 cursor-pointer"
                  >
                    <Film className="h-3.5 w-3.5" />
                    {recording
                      ? `Recording Synced Video (${Math.round((elapsedSec / totalDur) * 100)}%)...`
                      : voiceName === 'none'
                        ? `Download ${aspect} Silent Video (.webm)`
                        : `Record & Download ${aspect} With ${voiceName} Audio (.webm)`}
                  </button>

                  {downloadUrl && (
                    <a
                      href={downloadUrl}
                      download={downloadName}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F766E] bg-[#0F766E]/10 px-3.5 py-2.5 text-xs font-semibold text-[#0F766E]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Save Again
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {storyboard && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="paper-card rounded-2xl p-5 lg:col-span-8">
            <div className="mb-3 flex items-center justify-between border-b border-[#F0DCD0] pb-2.5">
              <h3 className="font-editorial text-2xl text-[#3B1F14]">
                Grounded 6-Scene Storyboard ({storyboard.directorMeta?.model})
              </h3>
              <span className="font-mono text-[10px] font-bold uppercase text-[#C2410C]">
                {storyboard.provenance?.totalCalls || 0} LIVE COINGECKO CALLS
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {storyboard.scenes.map((sc, idx) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    stopPlayback();
                    const offset = storyboard.scenes
                      .slice(0, idx)
                      .reduce((s, x) => s + (x.durationSec || 6), 0);
                    setElapsedSec(offset);
                  }}
                  className="rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] p-3.5 text-left transition hover:border-[#C2410C] cursor-pointer"
                >
                  <div className="flex items-center justify-between font-mono text-[10px] font-bold text-[#C2410C]">
                    <span>
                      SCENE {idx + 1} · {sc.durationSec}s{sc.audioDurationSec ? ` (voice ${sc.audioDurationSec}s)` : ''}
                    </span>
                    <span className="text-[#0F766E]">{(sc.citationIds || []).map((c) => `[${c}]`).join(' ')}</span>
                  </div>
                  <div className="mt-1 text-xs font-bold text-[#3B1F14]">{sc.headline}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#6A4537]">{sc.narration}</p>
                </button>
              ))}
            </div>
          </section>

          <section className="paper-card space-y-3 rounded-2xl p-5 lg:col-span-4">
            <div className="flex items-center gap-2 border-b border-[#F0DCD0] pb-2.5">
              <Terminal className="h-4 w-4 text-[#C2410C]" />
              <h3 className="font-editorial text-2xl text-[#3B1F14]">
                Mode 2: Local 1080p MP4 CLI
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-[#6A4537]">
              Render a broadcast-grade H.264 1080p <code>.mp4</code> locally via FFmpeg with frame-locked Gemini 3.8 studio voice (or silent visual):
            </p>
            <pre className="overflow-x-auto rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] p-3.5 font-mono text-[11px] leading-relaxed text-[#3B1F14]">
{`# 1080p MP4 with synced Charon studio voice
npm run render:broadcast

# 9:16 Reels/Shorts with Kore host voice
npm run render:broadcast -- --aspect=9:16 --voice=Kore

# Clean silent motion-graphic MP4
npm run render:broadcast -- --voice=none`}
            </pre>
            <p className="text-[11px] text-[#7C5444]">
              Uses your existing Gemini API key for neural voiceovers (zero ElevenLabs credits required).
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
