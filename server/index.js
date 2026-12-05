import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';

import {
  COINGECKO_ATTRIBUTION,
  CoinGeckoClient,
  RwaMintIndex,
  SOLANA_LAUNCHPADS,
  analyzeLaunchpadSurvival,
  analyzeNarrativeRotation,
  analyzeTokenSafety,
  buildSiblingLinks,
  decodeEvidenceBrief,
  getComputedFieldDisclaimer,
  loadLocalEnv,
} from './qelvo/index.js';
import { generateBroadcastStoryboard, generateResearchThread } from './broadcastDirector.js';
import { STUDIO_VOICES, synthesizeBroadcastVoiceover } from './voiceEngine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

loadLocalEnv(path.join(repoRoot, '.env'));
loadLocalEnv(path.resolve(repoRoot, '../.env'));

const PORT = Number(process.env.PORT || 4003);
const cg = new CoinGeckoClient();
const rwaIndex = new RwaMintIndex(cg);

rwaIndex.ensureLoaded().catch((err) => {
  console.warn('[Efua] Initial RWA index pre-warm skipped:', err.message);
});

const EMBED_TOKEN_PRESETS = [
  {
    symbol: 'BONK',
    name: 'Bonk',
    mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    tag: 'Blue-Chip Meme',
  },
  {
    symbol: 'NVDAx',
    name: 'NVIDIA xStock (RWA)',
    mint: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh',
    tag: 'Verified RWA',
  },
  {
    symbol: 'JUP',
    name: 'Jupiter',
    mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
    tag: 'DeFi Infra',
  },
  {
    symbol: 'WIF',
    name: 'dogwifhat',
    mint: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
    tag: 'Solana Meme',
  },
];

function extractSafeByok(raw) {
  if (!raw || typeof raw !== 'object' || !raw.apiKey) return null;
  const provider = String(raw.provider || 'gemini').toLowerCase();
  if (!['gemini', 'openai', 'anthropic', 'openrouter'].includes(provider)) return null;
  return {
    provider,
    apiKey: String(raw.apiKey).trim(),
    model: raw.model ? String(raw.model).trim() : undefined,
  };
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Allow clean iframe embedding for /embed/* writer widgets on Substack/Medium/blogs
app.use((req, res, next) => {
  if (req.path.startsWith('/embed') || req.path.startsWith('/api/embed') || req.path.startsWith('/api/public')) {
    res.setHeader('X-Frame-Options', 'ALLOWALL');
  }
  next();
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'efua',
    port: PORT,
    hasCoinGeckoKey: Boolean(process.env.COINGECKO_API_KEY),
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/config', (req, res) => {
  res.json({
    appName: 'Efua',
    tagline: 'Solana Launchpad Survival Observatory, Sector Rotation Radar & Broadcast Studio',
    launchpads: SOLANA_LAUNCHPADS,
    embedTokenPresets: EMBED_TOKEN_PRESETS,
    studioVoices: STUDIO_VOICES,
    attribution: COINGECKO_ATTRIBUTION,
    computedDisclaimer: getComputedFieldDisclaimer('Efua'),
  });
});

app.get('/api/survival', async (req, res) => {
  try {
    const data = await analyzeLaunchpadSurvival(cg, { appName: 'Efua' });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to compute launchpad survival cohorts.' });
  }
});

// Public empirical benchmarks endpoint consumed by sibling apps (Talvo / Nchedo) or community builders
app.get('/api/public/benchmarks', async (req, res) => {
  try {
    const data = await analyzeLaunchpadSurvival(cg, { appName: 'Efua' });
    res.json({
      source: 'Efua Live Solana Launchpad Observatory',
      attribution: COINGECKO_ATTRIBUTION,
      benchmarks: data.empiricalBenchmarks,
      venueSummary: data.launchpads.map((lp) => ({
        dexId: lp.dexId,
        name: lp.name,
        freshAbove10kPct: lp.metrics.freshAbove10kPct,
        survivalRate7dPct: lp.metrics.survivalRate7dPct,
        deepSurvival7dPct: lp.metrics.deepSurvival7dPct,
        medianAgedReserveUsd: lp.metrics.medianAgedReserveUsd,
        totalAged24hVolumeUsd: lp.metrics.totalAged24hVolumeUsd,
      })),
      computedDisclaimer: data.computedDisclaimer,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to export empirical benchmarks.' });
  }
});

app.get('/api/rotation', async (req, res) => {
  try {
    const data = await analyzeNarrativeRotation(cg, { appName: 'Efua' });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load Solana sector rotation radar.' });
  }
});

app.get('/api/embed/token/:mint', async (req, res) => {
  try {
    const mint = String(req.params.mint || '').trim();
    if (!mint || mint.length < 32) {
      return res.status(400).json({ error: 'Invalid Solana token mint address.' });
    }
    const safety = await analyzeTokenSafety(cg, rwaIndex, mint, { appName: 'Efua' });
    const siblingLinks = buildSiblingLinks({ mint, source: 'efua' });
    res.json({
      ...safety,
      siblingLinks,
      attribution: COINGECKO_ATTRIBUTION,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to build live token intelligence card.' });
  }
});

app.post('/api/brief/decode', (req, res) => {
  const { encoded = '' } = req.body || {};
  const decoded = decodeEvidenceBrief(encoded);
  if (!decoded) {
    return res.status(400).json({ error: 'Invalid or corrupted Evidence Brief payload.' });
  }
  res.json({ brief: decoded });
});

app.post('/api/editorial/thread', async (req, res) => {
  try {
    const byok = extractSafeByok(req.body?.byok || null);
    const data = await generateResearchThread(cg, { byok });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to generate cited research thread.' });
  }
});

app.post('/api/broadcast/script', async (req, res) => {
  try {
    const { aspect = '16:9', encodedBrief = null, brief = null, byok = null } = req.body || {};
    const incomingBrief = brief || (encodedBrief ? decodeEvidenceBrief(encodedBrief) : null);
    const storyboard = await generateBroadcastStoryboard(cg, {
      incomingBrief,
      aspect: aspect === '9:16' ? '9:16' : '16:9',
      byok: extractSafeByok(byok),
    });
    res.json(storyboard);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to generate broadcast storyboard.' });
  }
});

app.post('/api/broadcast/voice', async (req, res) => {
  try {
    const { scenes = [], voiceName = 'Charon' } = req.body || {};
    if (!Array.isArray(scenes) || scenes.length === 0) {
      return res.status(400).json({ error: 'scenes array is required.' });
    }
    const voiceBundle = await synthesizeBroadcastVoiceover(scenes.slice(0, 8), { voiceName });
    res.json(voiceBundle);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Studio voice synthesis failed.' });
  }
});

const distDir = path.join(repoRoot, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`[Efua] Observatory & Broadcast API running at http://localhost:${PORT}`);
});
