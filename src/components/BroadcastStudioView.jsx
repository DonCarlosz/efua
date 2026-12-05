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
  const slideOffset = (1 - easeEnter) * 32;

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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !storyboard) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawBroadcastFrame(ctx, width, height, storyboard, elapsedSec);
  }, [storyboard, width, height, elapsedSec]);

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
      <section className="paper-card rounded-2xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F0DCD0] pb-4">
          <div>
            <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#C2410C]">
              DUAL-MODE AUTOMATED BROADCAST VIDEO STUDIO ($0 CREDITS DEFAULT)
            </div>
            <h2 className="mt-1 font-editorial text-3xl text-[#3B1F14]">
              Turn Live Solana CoinGecko Cohorts Into Ready-to-Post Broadcast Video
            </h2>
            <p className="mt-1 text-xs text-[#7C5444]">
              Mode 1 renders and downloads animated broadcast video directly in your browser (works live on Vercel and Render). Mode 2 exports local 1080p H.264 MP4 via FFmpeg CLI.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                stopPlayback();
                setAspect('16:9');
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
              disabled={loading || recording}
              onClick={() => generateScript(aspect)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] px-3.5 py-2 text-xs font-semibold text-[#3B1F14] hover:border-[#C2410C] disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Regenerate Script
            </button>
          </div>
        </div>

        {incomingBrief && (
          <div className="mt-4 rounded-xl border border-[#0F766E]/35 bg-[#0F766E]/10 px-4 py-2.5 text-xs text-[#0B534D]">
            <strong>Cross-App Evidence Brief Loaded:</strong> &ldquo;{incomingBrief.title}&rdquo; (from{' '}
            <span className="capitalize">{incomingBrief.source || 'Qelvo'}</span>). Embedded automatically into Scene 1!
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl bg-[#C2410C]/10 p-3.5 text-xs text-[#9A3412]">
            {error}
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
                      onClick={() => startPlayback({ record: false })}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B1F14] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#522D1E] cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Preview Broadcast ({totalDur}s)
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setVoicePreview((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold cursor-pointer ${
                      voicePreview
                        ? 'border-[#C2410C] bg-[#FFF1E6] text-[#C2410C]'
                        : 'border-[#F0DCD0] bg-[#FFF8F3] text-[#6A4537]'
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
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#C2410C] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#9A3412] disabled:opacity-60 cursor-pointer"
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
                    setElapsedSec(offset + 1.2);
                  }}
                  className="rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] p-3.5 text-left transition hover:border-[#C2410C] cursor-pointer"
                >
                  <div className="flex items-center justify-between font-mono text-[10px] font-bold text-[#C2410C]">
                    <span>SCENE {idx + 1} · {sc.durationSec}s</span>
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
              Want a studio-grade H.264 1080p <code>.mp4</code> rendered locally via FFmpeg? Run Efua&apos;s local renderer directly from the repository:
            </p>
            <pre className="overflow-x-auto rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] p-3.5 font-mono text-[11px] leading-relaxed text-[#3B1F14]">
{`# Landscape 1080p MP4 ($0 default audio)
npm run render:broadcast

# Vertical 9:16 Reels/Shorts MP4
npm run render:broadcast -- --aspect=9:16

# Opt-in ElevenLabs voiceover ONLY if key set
npm run render:broadcast -- --voice=elevenlabs`}
            </pre>
            <p className="text-[11px] text-[#7C5444]">
              ElevenLabs is strictly opt-in and never spends credits unless both <code>--voice=elevenlabs</code> and <code>ELEVENLABS_API_KEY</code> are explicitly supplied.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
