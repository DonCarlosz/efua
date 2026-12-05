#!/usr/bin/env node
/**
 * Efua Mode 2 — Local Studio 1080p MP4 Broadcast Renderer (powered by local FFmpeg).
 *
 * Usage:
 *   npm run render:broadcast
 *   npm run render:broadcast -- --aspect=9:16
 *   npm run render:broadcast -- --voice=elevenlabs   (STRICTLY OPT-IN; requires ELEVENLABS_API_KEY)
 *
 * Audio policy: Defaults to $0 subtle FFmpeg-synthesized broadcast pulse.
 * Never consumes ElevenLabs credits unless BOTH --voice=elevenlabs AND ELEVENLABS_API_KEY are set.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { CoinGeckoClient, loadLocalEnv } from '../server/qelvo/index.js';
import { generateBroadcastStoryboard } from '../server/broadcastDirector.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

loadLocalEnv(path.join(repoRoot, '.env'));
loadLocalEnv(path.resolve(repoRoot, '../.env'));

function parseArgs(argv) {
  const args = { aspect: '16:9', voice: 'none', out: '' };
  for (const a of argv) {
    if (a.startsWith('--aspect=')) args.aspect = a.slice('--aspect='.length) === '9:16' ? '9:16' : '16:9';
    if (a.startsWith('--voice=')) args.voice = a.slice('--voice='.length).toLowerCase();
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

async function synthesizeOptionalElevenLabs(narrationText, outMp3Path) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    console.log('[Efua CLI] ELEVENLABS_API_KEY not set — falling back to $0 ambient audio track.');
    return null;
  }
  const voiceId = process.env.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM';
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text: narrationText,
      model_id: 'eleven_turbo_v2_5',
    }),
  });
  if (!res.ok) {
    console.warn(`[Efua CLI] ElevenLabs returned ${res.status} — falling back to $0 ambient audio.`);
    return null;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outMp3Path, buf);
  return outMp3Path;
}

const args = parseArgs(process.argv.slice(2));
const width = args.aspect === '9:16' ? 1080 : 1920;
const height = args.aspect === '9:16' ? 1920 : 1080;

const outDir = path.join(repoRoot, 'output');
fs.mkdirSync(outDir, { recursive: true });
const outMp4 = args.out
  ? path.resolve(repoRoot, args.out)
  : path.join(outDir, `efua-solana-broadcast-${args.aspect.replace(':', 'x')}.mp4`);

// Verify ffmpeg exists on PATH
const ffCheck = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
if (ffCheck.status !== 0) {
  console.error('[Efua CLI] ffmpeg was not found in PATH. Install FFmpeg to render local 1080p MP4s.');
  process.exit(1);
}

console.log(`[Efua CLI] Fetching live Solana CoinGecko cohorts & directing ${args.aspect} (${width}x${height}) broadcast...`);
const cg = new CoinGeckoClient();
const storyboard = await generateBroadcastStoryboard(cg, { aspect: args.aspect });

const storyboardPath = path.join(outDir, `efua-storyboard-${args.aspect.replace(':', 'x')}.json`);
fs.writeFileSync(storyboardPath, JSON.stringify(storyboard, null, 2), 'utf8');
console.log(`[Efua CLI] Saved grounded storyboard (${storyboard.scenes.length} scenes, ${storyboard.totalDurationSec}s) -> ${storyboardPath}`);

// Render each scene clip with clean editorial drawtext (using textfile + expansion=none so %, :, ', $ never break)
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

for (let i = 0; i < storyboard.scenes.length; i++) {
  const sc = storyboard.scenes[i];
  const dur = sc.durationSec || 6;
  const clipPath = path.join(outDir, `_scene_${i + 1}.mp4`);
  const accentHex = String(sc.accent || '#D94E2A').replace('#', '0x');

  const hLines = wrapLines(sc.headline, maxHeadlineChars).slice(0, 3);
  const sLines = wrapLines(sc.subline, maxSubChars).slice(0, 2);

  const filters = [
    `drawbox=x=0:y=0:w=${width}:h=12:color=${accentHex}:t=fill`,
    `drawbox=x=0:y=${height - 76}:w=${width}:h=76:color=0x0B0C0F:t=fill`,
    `drawbox=x=0:y=${height - 79}:w=${width}:h=3:color=${accentHex}:t=fill`,
    `drawbox=x=${padX}:y=120:w=14:h=36:color=${accentHex}:t=fill`,
    makeTextFilter({ text: 'EFUA  |  SOLANA DATA OBSERVATORY', x: padX + 28, y: 126, fontsize: 28, fontcolor: '0xFAF8F4', tag: `s${i}_hdr` }),
    makeTextFilter({ text: String(sc.kicker || '').toUpperCase(), x: padX, y: 220, fontsize: 26, fontcolor: accentHex, tag: `s${i}_kick` }),
    ...hLines.map((line, idx) =>
      makeTextFilter({
        text: line,
        x: padX,
        y: 285 + idx * 78,
        fontsize: args.aspect === '9:16' ? 60 : 64,
        fontcolor: '0xFAF8F4',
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
        fontcolor: '0xC8C2B8',
        tag: `s${i}_sub${idx}`,
      })
    ),
    `drawbox=x=${padX}:y=${args.aspect === '9:16' ? 760 : 680}:w=${args.aspect === '9:16' ? width - padX * 2 : 560}:h=200:color=0x1C1E26:t=fill`,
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
      fontcolor: '0xFAF8F4',
      serif: true,
      tag: `s${i}_stat`,
    }),
    makeTextFilter({
      text: `DATA BY COINGECKO API (coingecko.com/en/api)  |  SCENE ${i + 1}/${storyboard.scenes.length}`,
      x: padX,
      y: height - 48,
      fontsize: 22,
      fontcolor: '0xD7CFC3',
      tag: `s${i}_ftr`,
    }),
  ];

  const r = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-f',
      'lavfi',
      '-i',
      `color=c=0x111216:s=${width}x${height}:d=${dur}:r=30`,
      '-vf',
      filters.join(','),
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-preset',
      'fast',
      clipPath,
    ],
    { encoding: 'utf8' }
  );

  if (r.status !== 0) {
    console.error(`[Efua CLI] FFmpeg failed on scene ${i + 1}:`, r.stderr);
    process.exit(1);
  }
  sceneClips.push(clipPath);
}

// Concat all scene clips + attach $0 subtle ambient audio (or opt-in ElevenLabs narration)
const concatListPath = path.join(outDir, '_concat.txt');
fs.writeFileSync(
  concatListPath,
  sceneClips.map((p) => `file '${p.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'),
  'utf8'
);

let audioInputArgs = ['-f', 'lavfi', '-i', `sine=frequency=110:duration=${storyboard.totalDurationSec}`];
let audioFilterArgs = ['-af', 'volume=0.02'];

if (args.voice === 'elevenlabs') {
  const fullNarration = storyboard.scenes.map((s) => s.narration).join(' ');
  const mp3Path = path.join(outDir, '_voiceover.mp3');
  const generated = await synthesizeOptionalElevenLabs(fullNarration, mp3Path);
  if (generated) {
    audioInputArgs = ['-i', generated];
    audioFilterArgs = [];
    console.log('[Efua CLI] Attached opt-in ElevenLabs narration audio.');
  }
}

const finalRun = spawnSync(
  'ffmpeg',
  [
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    concatListPath,
    ...audioInputArgs,
    ...audioFilterArgs,
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '128k',
    '-shortest',
    outMp4,
  ],
  { encoding: 'utf8' }
);

// Clean temporary scene clips & text files
for (const p of [...sceneClips, ...tempFiles, concatListPath]) {
  fs.rmSync(p, { force: true });
}

if (finalRun.status !== 0) {
  console.error('[Efua CLI] Final FFmpeg mux failed:', finalRun.stderr);
  process.exit(1);
}

const stat = fs.statSync(outMp4);
console.log(`[Efua CLI] Rendered 1080p broadcast MP4 (${(stat.size / 1024).toFixed(1)} KB) -> ${outMp4}`);
