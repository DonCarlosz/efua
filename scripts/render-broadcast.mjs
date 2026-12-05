#!/usr/bin/env node
/**
 * Efua Mode 2: Local Studio 1080p MP4 Broadcast Renderer (powered by local FFmpeg + Gemini 3.8 Neural TTS).
 *
 * Usage:
 *   npm run render:broadcast                              (16:9 1080p with frame-synced Charon neural voice)
 *   npm run render:broadcast -- --aspect=9:16 --voice=Kore (9:16 Vertical with Kore neural voice)
 *   npm run render:broadcast -- --voice=none              (Clean silent motion-graphic MP4)
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { CoinGeckoClient, loadLocalEnv } from '../server/qelvo/index.js';
import { generateBroadcastStoryboard } from '../server/broadcastDirector.js';
import { STUDIO_VOICES, synthesizeBroadcastVoiceover } from '../server/voiceEngine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

loadLocalEnv(path.join(repoRoot, '.env'));
loadLocalEnv(path.resolve(repoRoot, '../.env'));

function parseArgs(argv) {
  const args = { aspect: '16:9', voice: 'Charon', out: '' };
  for (const a of argv) {
    if (a.startsWith('--aspect=')) args.aspect = a.slice('--aspect='.length) === '9:16' ? '9:16' : '16:9';
    if (a.startsWith('--voice=')) args.voice = a.slice('--voice='.length);
    if (a.startsWith('--out=')) args.out = a.slice('--out='.length);
  }
  return args;
}

function findSystemFont(preferSerif = false) {
  const candidates = preferSerif
    ? [
        'C:/Windows/Fonts/georgia.ttf',
        'C:/Windows/Fonts/times.ttf',
        'C:/Windows/Fonts/arial.ttf',
        '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf',
        '/System/Library/Fonts/Supplemental/Georgia.ttf',
      ]
    : [
        'C:/Windows/Fonts/segoeuib.ttf',
        'C:/Windows/Fonts/segoeui.ttf',
        'C:/Windows/Fonts/arial.ttf',
        '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
        '/System/Library/Fonts/Supplemental/Arial.ttf',
      ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function escapeFfmpegPath(p) {
  return String(p).replace(/\\/g, '/').replace(/:/g, '\\:');
}

function wrapLines(text, maxChars) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > maxChars && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = (cur + ' ' + w).trim();
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

const args = parseArgs(process.argv.slice(2));
const width = args.aspect === '9:16' ? 1080 : 1920;
const height = args.aspect === '9:16' ? 1920 : 1080;

const outDir = path.join(repoRoot, 'output');
fs.mkdirSync(outDir, { recursive: true });
const outMp4 = args.out
  ? path.resolve(repoRoot, args.out)
  : path.join(outDir, `efua-solana-broadcast-${args.aspect.replace(':', 'x')}.mp4`);

const ffCheck = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
if (ffCheck.status !== 0) {
  console.error('[Efua CLI] ffmpeg was not found in PATH. Install FFmpeg to render local 1080p MP4s.');
  process.exit(1);
}

console.log(`[Efua CLI] Fetching live Solana CoinGecko cohorts & directing ${args.aspect} (${width}x${height}) broadcast...`);
const cg = new CoinGeckoClient();
const storyboard = await generateBroadcastStoryboard(cg, { aspect: args.aspect });

// Synthesize frame-synced studio neural voice per scene via Gemini 3.8 Flash TTS unless --voice=none
let voiceClipsById = new Map();
const wantVoice = String(args.voice || 'Charon').toLowerCase() !== 'none';
const matchedVoice = STUDIO_VOICES.find((v) => v.id.toLowerCase() === String(args.voice).toLowerCase())?.id || 'Charon';

if (wantVoice && process.env.GEMINI_API_KEY) {
  try {
    console.log(`[Efua CLI] Synthesizing frame-locked studio voice (${matchedVoice}) across ${storyboard.scenes.length} scenes...`);
    const voiceBundle = await synthesizeBroadcastVoiceover(storyboard.scenes, {
      voiceName: matchedVoice,
      includeBuffers: true,
    });
    for (const clip of voiceBundle.clips) {
      voiceClipsById.set(clip.id, clip);
    }
    storyboard.scenes = storyboard.scenes.map((sc) => {
      const c = voiceClipsById.get(sc.id);
      return c ? { ...sc, durationSec: c.syncedDurationSec, audioDurationSec: c.audioDurationSec } : sc;
    });
    storyboard.totalDurationSec = voiceBundle.totalDurationSec;
    console.log(`[Efua CLI] Studio voice locked (${voiceBundle.model}, exact synced total: ${storyboard.totalDurationSec}s).`);
  } catch (err) {
    console.warn(`[Efua CLI] Studio voice synthesis failed (${err.message}). Rendering clean silent visual MP4.`);
    voiceClipsById = new Map();
  }
}

const storyboardPath = path.join(outDir, `efua-storyboard-${args.aspect.replace(':', 'x')}.json`);
fs.writeFileSync(storyboardPath, JSON.stringify(storyboard, null, 2), 'utf8');

// Warm Sunset editorial theme in FFmpeg matching the web Broadcast Studio
const sceneClips = [];
const tempFiles = [];
const padX = args.aspect === '9:16' ? 76 : 120;
const maxHeadlineChars = args.aspect === '9:16' ? 24 : 38;
const maxSubChars = args.aspect === '9:16' ? 38 : 66;
const sansFont = findSystemFont(false);
const serifFont = findSystemFont(true);
const sansFontArg = sansFont ? `fontfile='${escapeFfmpegPath(sansFont)}':` : '';
const serifFontArg = serifFont ? `fontfile='${escapeFfmpegPath(serifFont)}':` : '';

function makeTextFilter({ text, x, y, fontsize, fontcolor, serif = false, tag }) {
  const tf = path.join(outDir, `_txt_${tag}.txt`);
  fs.writeFileSync(tf, String(text || '').replace(/\r?\n/g, ' '), 'utf8');
  tempFiles.push(tf);
  return `drawtext=${serif ? serifFontArg : sansFontArg}textfile='${escapeFfmpegPath(tf)}':expansion=none:x=${x}:y=${y}:fontsize=${fontsize}:fontcolor=${fontcolor}`;
}

const hasAudio = voiceClipsById.size === storyboard.scenes.length;

for (let i = 0; i < storyboard.scenes.length; i++) {
  const sc = storyboard.scenes[i];
  const dur = sc.durationSec || 6;
  const clipPath = path.join(outDir, `_scene_${i + 1}.mp4`);
  const accentHex = sc.accent === '#0F766E' ? '0x0F766E' : '0xC2410C';

  const hLines = wrapLines(sc.headline, maxHeadlineChars).slice(0, 3);
  const sLines = wrapLines(sc.subline, maxSubChars).slice(0, 2);

  const filters = [
    `drawbox=x=0:y=0:w=${width}:h=12:color=${accentHex}:t=fill`,
    `drawbox=x=0:y=${height - 76}:w=${width}:h=76:color=0x3B1F14:t=fill`,
    `drawbox=x=0:y=${height - 79}:w=${width}:h=3:color=0xF59E0B:t=fill`,
    `drawbox=x=${padX}:y=120:w=14:h=36:color=${accentHex}:t=fill`,
    makeTextFilter({ text: 'EFUA  |  SOLANA DATA OBSERVATORY', x: padX + 28, y: 126, fontsize: 28, fontcolor: '0x3B1F14', tag: `s${i}_hdr` }),
    makeTextFilter({ text: String(sc.kicker || '').toUpperCase(), x: padX, y: 220, fontsize: 26, fontcolor: accentHex, tag: `s${i}_kick` }),
    ...hLines.map((line, idx) =>
      makeTextFilter({
        text: line,
        x: padX,
        y: 285 + idx * 78,
        fontsize: args.aspect === '9:16' ? 60 : 64,
        fontcolor: '0x3B1F14',
        serif: true,
        tag: `s${i}_h${idx}`,
      })
    ),
    ...sLines.map((line, idx) =>
      makeTextFilter({
        text: line,
        x: padX,
        y: 555 + idx * 42,
        fontsize: 28,
        fontcolor: '0x6A4537',
        tag: `s${i}_sub${idx}`,
      })
    ),
    `drawbox=x=${padX}:y=${args.aspect === '9:16' ? 760 : 680}:w=${args.aspect === '9:16' ? width - padX * 2 : 580}:h=200:color=0xFFFFFF:t=fill`,
    `drawbox=x=${padX}:y=${args.aspect === '9:16' ? 760 : 680}:w=${args.aspect === '9:16' ? width - padX * 2 : 580}:h=200:color=0xF0DCD0:t=3`,
    makeTextFilter({
      text: sc.bigStatLabel || 'LIVE METRIC',
      x: padX + 28,
      y: args.aspect === '9:16' ? 790 : 710,
      fontsize: 22,
      fontcolor: accentHex,
      tag: `s${i}_lbl`,
    }),
    makeTextFilter({
      text: sc.bigStat || 'LIVE',
      x: padX + 28,
      y: args.aspect === '9:16' ? 845 : 765,
      fontsize: 82,
      fontcolor: '0x3B1F14',
      serif: true,
      tag: `s${i}_stat`,
    }),
    makeTextFilter({
      text: `DATA BY COINGECKO API (coingecko.com/en/api)  |  SCENE ${i + 1}/${storyboard.scenes.length}`,
      x: padX,
      y: height - 48,
      fontsize: 22,
      fontcolor: '0xFDE68A',
      tag: `s${i}_ftr`,
    }),
  ];

  let ffArgs;
  if (hasAudio) {
    const clip = voiceClipsById.get(sc.id);
    const wavPath = path.join(outDir, `_scene_${i + 1}.wav`);
    fs.writeFileSync(wavPath, clip.audioBuffer);
    tempFiles.push(wavPath);

    // Pad audio with 150ms lead-in and exact breath tail matching dur so every scene stays 100% synced
    ffArgs = [
      '-y',
      '-f', 'lavfi', '-i', `color=c=0xFFF8F3:s=${width}x${height}:d=${dur}:r=30`,
      '-i', wavPath,
      '-vf', filters.join(','),
      '-af', `adelay=150|150,apad=whole_dur=${dur}`,
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'fast',
      '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2',
      '-t', String(dur),
      clipPath,
    ];
  } else {
    ffArgs = [
      '-y',
      '-f', 'lavfi', '-i', `color=c=0xFFF8F3:s=${width}x${height}:d=${dur}:r=30`,
      '-vf', filters.join(','),
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'fast',
      clipPath,
    ];
  }

  const r = spawnSync('ffmpeg', ffArgs, { encoding: 'utf8' });
  if (r.status !== 0) {
    console.error(`[Efua CLI] FFmpeg failed on scene ${i + 1}:`, r.stderr);
    process.exit(1);
  }
  sceneClips.push(clipPath);
}

const concatListPath = path.join(outDir, '_concat.txt');
fs.writeFileSync(
  concatListPath,
  sceneClips.map((p) => `file '${p.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'),
  'utf8'
);

const finalRun = spawnSync(
  'ffmpeg',
  ['-y', '-f', 'concat', '-safe', '0', '-i', concatListPath, '-c', 'copy', outMp4],
  { encoding: 'utf8' }
);

for (const p of [...sceneClips, ...tempFiles, concatListPath]) {
  fs.rmSync(p, { force: true });
}

if (finalRun.status !== 0) {
  console.error('[Efua CLI] Final FFmpeg concat failed:', finalRun.stderr);
  process.exit(1);
}

const stat = fs.statSync(outMp4);
console.log(
  `[Efua CLI] Rendered 1080p ${hasAudio ? `synced ${matchedVoice} voice` : 'silent'} MP4 (${(stat.size / 1024).toFixed(1)} KB, ${storyboard.totalDurationSec}s) -> ${outMp4}`
);
