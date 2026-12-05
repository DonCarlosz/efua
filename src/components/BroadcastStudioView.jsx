import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  Download,
  Film,
  Monitor,
  Pause,
  Play,
  RefreshCw,
  Smartphone,
  Sparkles,
  Terminal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { api } from '../lib/api.js';

const easeOutExpo = gsap.parseEase('expo.out');
const easeOutCubic = gsap.parseEase('power3.out');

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

function drawBroadcastFrame(ctx, width, height, storyboard, elapsedSec) {
  const scenes = storyboard?.scenes || [];
  if (!scenes.length) return;

  // Locate current scene and local progress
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
  const enterT = Math.min(1, sceneElapsed / 0.9);
  const exitT = sceneElapsed > dur - 0.45 ? Math.min(1, (sceneElapsed - (dur - 0.45)) / 0.45) : 0;
  const alpha = 1 - exitT * 0.85;
  const easeEnter = easeOutExpo(enterT);
  const isVertical = height > width;
  const padX = isVertical ? 48 : 72;
  const accent = scene.accent || '#D94E2A';

  // Background studio slate with subtle editorial glow
  ctx.save();
  ctx.fillStyle = '#111216';
  ctx.fillRect(0, 0, width, height);

  const grad = ctx.createRadialGradient(
    width * 0.82,
    height * 0.16,
    20,
    width * 0.82,
    height * 0.16,
    Math.max(width, height) * 0.72
  );
  grad.addColorStop(0, `${accent}30`);
  grad.addColorStop(1, 'rgba(17,18,22,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural grid
  ctx.strokeStyle = 'rgba(250,248,244,0.04)';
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

  ctx.fillStyle = '#FAF8F4';
  ctx.font = `700 ${isVertical ? 20 : 18}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText('EFUA', padX + 20, topY + 20);

  ctx.fillStyle = 'rgba(250,248,244,0.6)';
  ctx.font = `500 ${isVertical ? 14 : 13}px "JetBrains Mono", monospace`;
  ctx.fillText('SOLANA DATA OBSERVATORY · LIVE BROADCAST', padX + 84, topY + 19);

  // Scene progress pips (top right)
  const pipW = isVertical ? 28 : 38;
  const pipGap = 8;
  const totalPipsW = scenes.length * pipW + (scenes.length - 1) * pipGap;
  const pipStartX = width - padX - totalPipsW;
  for (let i = 0; i < scenes.length; i++) {
    ctx.fillStyle = i < sceneIndex ? accent : i === sceneIndex ? 'rgba(250,248,244,0.22)' : 'rgba(250,248,244,0.12)';
    ctx.fillRect(pipStartX + i * (pipW + pipGap), topY + 10, pipW, 6);
    if (i === sceneIndex) {
      ctx.fillStyle = accent;
      ctx.fillRect(pipStartX + i * (pipW + pipGap), topY + 10, pipW * Math.min(1, sceneElapsed / dur), 6);
    }
  }

  ctx.globalAlpha = alpha;
  const slideOffset = (1 - easeEnter) * 32;

  // Kicker badge
  const kickerY = isVertical ? 132 : 118;
  ctx.fillStyle = accent;
  ctx.font = `600 ${isVertical ? 16 : 14}px "JetBrains Mono", monospace`;
  ctx.fillText(String(scene.kicker || '').toUpperCase(), padX, kickerY + slideOffset * 0.5);

  // Display Headline
  const headlineY = kickerY + (isVertical ? 52 : 48);
  const headlineSize = isVertical ? 48 : 50;
  ctx.fillStyle = '#FAF8F4';
  ctx.font = `400 ${headlineSize}px "Instrument Serif", Georgia, serif`;
  const headlineMaxW = isVertical ? width - padX * 2 : width * 0.63;
  const hLines = wrapText(ctx, scene.headline, headlineMaxW).slice(0, 3);
  hLines.forEach((line, idx) => {
    ctx.fillText(line, padX, headlineY + idx * (headlineSize * 1.1) + slideOffset);
  });

  // Subline
  const subY = headlineY + hLines.length * (headlineSize * 1.1) + 18;
  ctx.fillStyle = 'rgba(250,248,244,0.75)';
  ctx.font = `400 ${isVertical ? 20 : 18}px "Plus Jakarta Sans", sans-serif`;
  const sLines = wrapText(ctx, scene.subline, headlineMaxW).slice(0, 3);
  sLines.forEach((line, idx) => {
    ctx.fillText(line, padX, subY + idx * 28 + slideOffset * 0.8);
  });

  // Hero Stat Card
  const statCardW = isVertical ? width - padX * 2 : width * 0.25;
  const statCardH = isVertical ? 156 : 176;
  const statCardX = isVertical ? padX : width - padX - statCardW;
  const statCardY = isVertical ? subY + sLines.length * 28 + 32 : 124;

  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.strokeStyle = `${accent}90`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(statCardX, statCardY + slideOffset * 0.6, statCardW, statCardH, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.font = `600 12px "JetBrains Mono", monospace`;
  ctx.fillText(
    String(scene.bigStatLabel || 'LIVE COINGECKO METRIC').slice(0, 30),
    statCardX + 22,
    statCardY + 34 + slideOffset * 0.6
  );

  ctx.fillStyle = '#FAF8F4';
  ctx.font = `400 ${isVertical ? 64 : 62}px "Instrument Serif", Georgia, serif`;
  ctx.fillText(
    String(scene.bigStat || 'LIVE'),
    statCardX + 22,
    statCardY + 112 + slideOffset * 0.6
  );

  const cites = (scene.citationIds || []).map((c) => `[${c}]`).join(' ');
  if (cites) {
    ctx.fillStyle = 'rgba(250,248,244,0.55)';
    ctx.font = `500 12px "JetBrains Mono", monospace`;
    ctx.fillText(`Verified ${cites}`, statCardX + 22, statCardY + statCardH - 18 + slideOffset * 0.6);
  }

  // Animated Data Bars (if present in scene)
  const bars = Array.isArray(scene.bars) ? scene.bars : [];
  if (bars.length > 0) {
    const barsStartY = isVertical ? statCardY + statCardH + 46 : Math.max(subY + sLines.length * 28 + 42, 348);
    const barMaxW = isVertical ? width - padX * 2 : width - padX * 2;
    const rowH = isVertical ? 68 : 48;

    bars.slice(0, 5).forEach((bar, idx) => {
      const barDelay = 0.12 + idx * 0.1;
      const barProgress = easeOutCubic(Math.max(0, Math.min(1, (sceneElapsed - barDelay) / 0.85)));
      const y = barsStartY + idx * rowH;

      ctx.fillStyle = '#FAF8F4';
      ctx.font = `600 ${isVertical ? 17 : 15}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(String(bar.label || '').slice(0, 28), padX, y);

      ctx.fillStyle = 'rgba(250,248,244,0.85)';
      ctx.font = `600 ${isVertical ? 16 : 14}px "JetBrains Mono", monospace`;
      const valText = String(bar.valueLabel || '');
      const valW = ctx.measureText(valText).width;
      ctx.fillText(valText, padX + barMaxW - valW, y);

      // Track
      const trackY = y + 10;
      const trackH = isVertical ? 14 : 11;
      ctx.fillStyle = 'rgba(250,248,244,0.1)';
      ctx.beginPath();
      ctx.roundRect(padX, trackY, barMaxW, trackH, 6);
      ctx.fill();

      // Animated Fill
      const targetW = Math.max(12, (Math.min(100, Math.max(5, Number(bar.pct || 20))) / 100) * barMaxW * barProgress);
      ctx.fillStyle = bar.tone || accent;
      ctx.beginPath();
      ctx.roundRect(padX, trackY, targetW, trackH, 6);
      ctx.fill();
    });
  } else {
    // Narration caption card when no bar chart is on screen
    const capY = isVertical ? statCardY + statCardH + 64 : 388;
    const capW = width - padX * 2;
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.strokeStyle = 'rgba(250,248,244,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(padX, capY, capW, isVertical ? 230 : 145, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(250,248,244,0.88)';
    ctx.font = `400 ${isVertical ? 24 : 22}px "Plus Jakarta Sans", sans-serif`;
    const nLines = wrapText(ctx, `"${scene.narration}"`, capW - 48).slice(0, 5);
    nLines.forEach((line, idx) => {
      ctx.fillText(line, padX + 24, capY + 46 + idx * 34);
    });
  }

  ctx.restore();

  // Persistent Bottom Ticker + Mandatory CoinGecko Attribution Bar
  const footerH = isVertical ? 96 : 64;
  const footerY = height - footerH;
  ctx.fillStyle = '#0B0C0F';
  ctx.fillRect(0, footerY, width, footerH);
  ctx.fillStyle = accent;
  ctx.fillRect(0, footerY, width, 3);

  // Scrolling live CoinGecko ticker tape
  const ticker = storyboard.tickerText || 'DATA BY COINGECKO API';
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, footerY + 3, width, 34);
  ctx.clip();
  ctx.fillStyle = '#FAF8F4';
  ctx.font = `500 13px "JetBrains Mono", monospace`;
  const textW = ctx.measureText(ticker).width + 80;
  const scrollX = -((elapsedSec * 90) % textW);
  ctx.fillText(ticker, scrollX, footerY + 25);
  ctx.fillText(ticker, scrollX + textW, footerY + 25);
  ctx.restore();

  // Bottom attribution strip
  ctx.fillStyle = 'rgba(250,248,244,0.68)';
  ctx.font = `600 12px "JetBrains Mono", monospace`;
  ctx.fillText('DATA BY COINGECKO API (coingecko.com/en/api)', padX, height - 14);
  const rightMeta = `SCENE ${sceneIndex + 1}/${scenes.length} · ${elapsedSec.toFixed(1)}s`;
  const rmW = ctx.measureText(rightMeta).width;
  ctx.fillText(rightMeta, width - padX - rmW, height - 14);
}

export function BroadcastStudioView({ incomingBrief = null }) {
  const [aspect, setAspect] = useState('16:9');
  const [storyboard, setStoryboard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [playing, setPlaying] = useState(false);
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [voicePreview, setVoicePreview] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState('');
  const [downloadName, setDownloadName] = useState('');

  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const startTimeRef = useRef(0);
  const spokenSceneRef = useRef(-1);
  const recorderRef = useRef(null);

  const width = aspect === '9:16' ? 720 : 1280;
  const height = aspect === '9:16' ? 1280 : 720;

  const generateScript = async (targetAspect = aspect) => {
    setLoading(true);
    setError('');
    setPlaying(false);
    setElapsedSec(0);
    setDownloadUrl('');
    try {
      const data = await api.generateBroadcastScript({
        aspect: targetAspect,
        brief: incomingBrief || null,
      });
      setStoryboard(data);
    } catch (err) {
      setError(err.message || 'Failed to generate broadcast storyboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generateScript(aspect);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomingBrief]);

  // Draw static/scrubbed frame whenever storyboard, aspect, or elapsedSec changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !storyboard) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawBroadcastFrame(ctx, width, height, storyboard, elapsedSec);
  }, [storyboard, width, height, elapsedSec]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    };
  }, []);

  const stopPlayback = () => {
    setPlaying(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
    setRecording(false);
  };

  const startPlayback = ({ record = false } = {}) => {
    if (!storyboard?.scenes?.length || !canvasRef.current) return;
    stopPlayback();

    const totalDur = storyboard.totalDurationSec || 42;
    spokenSceneRef.current = -1;
    setDownloadUrl('');

    let audioCtx = null;
    if (record) {
      try {
        const stream = canvasRef.current.captureStream(30);
        // Add subtle $0 browser-synthesized low broadcast tone so recorded WebM has clean audio track
        if (window.AudioContext || window.webkitAudioContext) {
          const AC = window.AudioContext || window.webkitAudioContext;
          audioCtx = new AC();
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          const dest = audioCtx.createMediaStreamDestination();
          osc.type = 'sine';
          osc.frequency.value = 110;
          gain.gain.value = 0.015;
          osc.connect(gain);
          gain.connect(dest);
          osc.start();
          dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
        }

        const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : 'video/webm';
        const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_500_000 });
        const chunks = [];
        rec.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };
        rec.onstop = () => {
          if (audioCtx) audioCtx.close().catch(() => {});
          const blob = new Blob(chunks, { type: mime });
          const url = URL.createObjectURL(blob);
          const fname = `efua-solana-broadcast-${aspect.replace(':', 'x')}.webm`;
          setDownloadUrl(url);
          setDownloadName(fname);
          setRecording(false);
          // Auto-trigger clean download
          const a = document.createElement('a');
          a.href = url;
          a.download = fname;
          a.click();
        };
        recorderRef.current = rec;
        rec.start(250);
        setRecording(true);
      } catch (err) {
        setError(`Browser video recording unavailable here: ${err.message}. Use local CLI: npm run render:broadcast.`);
        return;
      }
    }

    setPlaying(true);
    startTimeRef.current = performance.now();

    const tick = (now) => {
      const sec = (now - startTimeRef.current) / 1000;
      if (sec >= totalDur) {
        setElapsedSec(totalDur);
        setPlaying(false);
        if (recorderRef.current && recorderRef.current.state === 'recording') {
          recorderRef.current.stop();
        }
        return;
      }

      setElapsedSec(sec);

      // Optional $0 browser speechSynthesis preview when playing (not during silent capture)
      if (voicePreview && !record && window.speechSynthesis) {
        let acc = 0;
        let idx = 0;
        for (let i = 0; i < storyboard.scenes.length; i++) {
          if (sec < acc + storyboard.scenes[i].durationSec) {
            idx = i;
            break;
          }
          acc += storyboard.scenes[i].durationSec;
        }
        if (idx !== spokenSceneRef.current) {
          spokenSceneRef.current = idx;
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(storyboard.scenes[idx].narration);
          u.rate = 1.06;
          window.speechSynthesis.speak(u);
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const totalDur = storyboard?.totalDurationSec || 42;

  return (
    <div className="space-y-6">
      {/* Studio Control Header */}
      <section className="paper-card rounded-2xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5DFD5] pb-4">
          <div>
            <div className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#D94E2A]">
              DUAL-MODE AUTOMATED BROADCAST VIDEO STUDIO ($0 CREDITS DEFAULT)
            </div>
            <h2 className="mt-1 font-editorial text-3xl text-[#161412]">
              Turn Live Solana CoinGecko Cohorts Into Ready-to-Post Broadcast Video
            </h2>
            <p className="mt-1 text-xs text-[#6B645B]">
              Mode 1 renders &amp; downloads animated broadcast video directly in your browser (works live on Vercel/Render). Mode 2 exports local 1080p H.264 MP4 via FFmpeg CLI.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                stopPlayback();
                setAspect('16:9');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                aspect === '16:9'
                  ? 'bg-[#161412] text-[#FAF8F4]'
                  : 'border border-[#D7CFC3] bg-[#FAF8F4] text-[#4A443D]'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" /> 16:9 X / YouTube
            </button>
            <button
              type="button"
              onClick={() => {
                stopPlayback();
                setAspect('9:16');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                aspect === '9:16'
                  ? 'bg-[#161412] text-[#FAF8F4]'
                  : 'border border-[#D7CFC3] bg-[#FAF8F4] text-[#4A443D]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" /> 9:16 Reels / Shorts
            </button>
            <button
              type="button"
              disabled={loading || recording}
              onClick={() => generateScript(aspect)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D7CFC3] bg-[#FAF8F4] px-3 py-2 text-xs font-semibold text-[#161412] hover:border-[#161412] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Regenerate Script
            </button>
          </div>
        </div>

        {incomingBrief && (
          <div className="mt-4 rounded-xl border border-[#0F766E]/35 bg-[#0F766E]/10 px-4 py-2.5 text-xs text-[#0B534D]">
            <strong>Cross-App Evidence Brief Loaded:</strong> &ldquo;{incomingBrief.title}&rdquo; (from{' '}
            <span className="capitalize">{incomingBrief.source || 'Qelvo'}</span>) — embedded automatically into Scene 1!
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl bg-[#D94E2A]/10 p-3.5 text-xs text-[#8F2A11]">
            {error}
          </div>
        )}

        {/* Canvas Monitor + Transport Controls */}
        <div className="mt-5 flex flex-col items-center">
          <div
            className={`w-full overflow-hidden rounded-2xl border border-[#161412] bg-[#111216] shadow-xl ${
              aspect === '9:16' ? 'max-w-[360px]' : 'max-w-4xl'
            }`}
          >
            {loading && !storyboard ? (
              <div className="flex aspect-video items-center justify-center text-xs text-[#FAF8F4]/70">
                <Sparkles className="mr-2 h-4 w-4 animate-spin text-[#D94E2A]" />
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

          {/* Scrubber & Playback Controls */}
          {storyboard && (
            <div className="mt-4 w-full max-w-4xl space-y-3">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-[#6B645B] w-12">{elapsedSec.toFixed(1)}s</span>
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
                  className="flex-1 accent-[#D94E2A]"
                />
                <span className="font-mono text-xs text-[#6B645B] w-12 text-right">{totalDur}s</span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {playing ? (
                    <button
                      type="button"
                      onClick={stopPlayback}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#161412] px-4 py-2.5 text-xs font-semibold text-white"
                    >
                      <Pause className="h-3.5 w-3.5" />
                      {recording ? 'Stop Recording' : 'Pause'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startPlayback({ record: false })}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#161412] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2B2723]"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Preview Broadcast ({totalDur}s)
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setVoicePreview((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                      voicePreview
                        ? 'border-[#0F766E] bg-[#0F766E]/10 text-[#0F766E]'
                        : 'border-[#D7CFC3] bg-[#FAF8F4] text-[#5A534B]'
                    }`}
                    title="Uses free built-in browser speechSynthesis ($0 cost)"
                  >
                    {voicePreview ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                    {voicePreview ? 'Free Browser Voice: ON' : 'Voice Preview: OFF'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={recording}
                    onClick={() => startPlayback({ record: true })}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#D94E2A] px-4 py-2.5 text-xs font-semibold text-white shadow-md transition hover:bg-[#BE4020] disabled:opacity-60"
                  >
                    <Film className="h-3.5 w-3.5" />
                    {recording
                      ? `Recording Live Canvas (${Math.round((elapsedSec / totalDur) * 100)}%)...`
                      : `Record & Download ${aspect} Video (.webm)`}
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

      {/* 6-Scene Storyboard Inspector + Mode 2 Local FFmpeg CLI Card */}
      {storyboard && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <section className="paper-card rounded-2xl p-5 lg:col-span-8">
            <div className="flex items-center justify-between border-b border-[#E5DFD5] pb-2.5 mb-3">
              <h3 className="font-editorial text-2xl text-[#161412]">
                Grounded 6-Scene Storyboard ({storyboard.directorMeta?.model})
              </h3>
              <span className="font-mono text-[10px] text-[#0F766E] uppercase">
                {storyboard.provenance?.totalCalls || 0} LIVE COINGECKO CALLS
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {storyboard.scenes.map((sc, idx) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    stopPlayback();
                    const offset = storyboard.scenes
                      .slice(0, idx)
                      .reduce((s, x) => s + (x.durationSec || 6), 0);
                    setElapsedSec(offset + 1.2);
                  }}
                  className="rounded-xl border border-[#ECE6DC] bg-[#FAF8F4] p-3.5 text-left transition hover:border-[#161412]"
                >
                  <div className="flex items-center justify-between font-mono text-[10px] text-[#D94E2A]">
                    <span>SCENE {idx + 1} · {sc.durationSec}s</span>
                    <span className="text-[#0F766E]">{(sc.citationIds || []).map((c) => `[${c}]`).join(' ')}</span>
                  </div>
                  <div className="mt-1 font-semibold text-xs text-[#161412]">{sc.headline}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#5A534B]">{sc.narration}</p>
                </button>
              ))}
            </div>
          </section>

          <section className="paper-card rounded-2xl p-5 lg:col-span-4 space-y-3">
            <div className="flex items-center gap-2 border-b border-[#E5DFD5] pb-2.5">
              <Terminal className="h-4 w-4 text-[#0F766E]" />
              <h3 className="font-editorial text-2xl text-[#161412]">
                Mode 2: Local 1080p MP4 CLI
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-[#5A534B]">
              Want a studio-grade H.264 1080p <code>.mp4</code> rendered locally via FFmpeg? Run Efua&apos;s local renderer directly from the repository:
            </p>
            <pre className="overflow-x-auto rounded-xl bg-[#161412] p-3 font-mono text-[11px] text-[#FAF8F4] leading-relaxed">
{`# Landscape 1080p MP4 ($0 default audio)
npm run render:broadcast

# Vertical 9:16 Reels/Shorts MP4
npm run render:broadcast -- --aspect=9:16

# Opt-in ElevenLabs voiceover ONLY if key set
npm run render:broadcast -- --voice=elevenlabs`}
            </pre>
            <p className="text-[11px] text-[#7A7268]">
              ElevenLabs is strictly opt-in and never spends credits unless both <code>--voice=elevenlabs</code> and <code>ELEVENLABS_API_KEY</code> are explicitly supplied.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
