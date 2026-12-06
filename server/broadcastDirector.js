import {
  ProvenanceCollector,
  analyzeLaunchpadSurvival,
  analyzeNarrativeRotation,
  generateGrounded,
  getComputedFieldDisclaimer,
} from './qelvo/index.js';

function formatCompactUsd(n) {
  const num = Number(n || 0);
  if (num >= 1_000_000_000_000) return `$${(num / 1_000_000_000_000).toFixed(2)}T`;
  if (num >= 1_000_000_000) return `$${(num / 1_000_000_000).toFixed(2)}B`;
  if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `$${(num / 1_000).toFixed(1)}K`;
  return `$${Math.round(num)}`;
}

/**
 * Builds deterministic live-data 6-scene Broadcast Storyboard directly from CoinGecko survival + rotation data,
 * then optionally enhances headlines & narration via Gemini 3.5 Flash strictly grounded in the verified context.
 */
export async function generateBroadcastStoryboard(
  cg,
  { incomingBrief = null, aspect = '16:9', byok = null, cachedSurvival = null, cachedRotation = null } = {}
) {
  const provenance = new ProvenanceCollector('Efua');
  const [survival, rotation] = await Promise.all([
    cachedSurvival ? Promise.resolve(cachedSurvival) : analyzeLaunchpadSurvival(cg, { appName: 'Efua', provenance }),
    cachedRotation ? Promise.resolve(cachedRotation) : analyzeNarrativeRotation(cg, { appName: 'Efua', provenance }),
  ]);

  const combinedCitations = [
    ...(survival?.provenance?.citations || []),
    ...(rotation?.provenance?.citations || []),
    ...provenance.toEnvelope().citations,
  ];
  const dedupedCitations = [];
  const seenIds = new Set();
  for (const c of combinedCitations) {
    const key = `${c.callId}-${c.endpoint}`;
    if (!seenIds.has(key)) {
      seenIds.add(key);
      dedupedCitations.push(c);
    }
  }
  const provEnvelope = {
    ...provenance.toEnvelope(),
    totalCalls: dedupedCitations.length,
    citations: dedupedCitations,
  };
  const topLaunchpads = survival.launchpads.slice(0, 5);
  const topSectors = rotation.sectors.slice(0, 5);
  const topPool = rotation.trendingSolanaPools[0] || null;
  const topGainer = rotation.topGainers[0] || null;
  const fg = rotation.global.fearAndGreedIndex;
  const bench = survival.empiricalBenchmarks;

  const baseScenes = [
    {
      id: 'scene-1-cold-open',
      durationSec: 6,
      kicker: incomingBrief ? `SPECIAL BRIEF · FROM ${String(incomingBrief.source || 'QELVO').toUpperCase()}` : 'EFUA SOLANA BROADCAST · LIVE COINGECKO DATA',
      headline: incomingBrief?.title
        ? String(incomingBrief.title).slice(0, 74)
        : `Only ${bench.avgFreshPoolAbove10kPct}% of New Solana Pools Launch With $10K+ Liquidity`,
      subline: incomingBrief?.headline
        ? String(incomingBrief.headline).slice(0, 140)
        : `Global Market Cap ${formatCompactUsd(rotation.global.totalMarketCapUsd)} (${rotation.global.marketCapChange24hPct >= 0 ? '+' : ''}${rotation.global.marketCapChange24hPct}% 24h) · Fear & Greed ${fg ? `${fg.value} (${fg.sentiment})` : 'Live'}`,
      bigStat: incomingBrief?.stats?.[0]?.value || `${bench.avgFreshPoolAbove10kPct}%`,
      bigStatLabel: incomingBrief?.stats?.[0]?.label || 'FRESH POOLS >= $10K RESERVE',
      accent: '#D94E2A',
      bars: (incomingBrief?.stats || []).length >= 2
        ? incomingBrief.stats.slice(0, 4).map((s, idx) => ({
            label: s.label,
            valueLabel: s.value,
            pct: Math.max(22, 92 - idx * 18),
            tone: idx === 0 ? '#D94E2A' : '#0F766E',
          }))
        : [],
      narration: incomingBrief?.headline
        ? `${incomingBrief.title}. ${incomingBrief.headline}`
        : `Welcome to the Efua live Solana intelligence briefing. Right now, only ${bench.avgFreshPoolAbove10kPct} percent of brand-new Solana launchpad pools debut with at least ten thousand dollars in real liquidity.`,
      citationIds: ['CG-1', 'CG-2'],
    },
    {
      id: 'scene-2-mortality',
      durationSec: 8,
      kicker: 'LAUNCHPAD SURVIVAL OBSERVATORY',
      headline: `7-Day Liquidity Survival Across ${survival.launchpads.length} Solana Launchpads`,
      subline: `Highest deep-liquidity survivor venue: ${bench.highestSurvivalVenue} · Average 7-day survival: ${bench.avg7dLiquiditySurvivalPct}%`,
      bigStat: `${bench.avg7dLiquiditySurvivalPct}%`,
      bigStatLabel: 'AVG 7D POOLS >= $10K DEPTH',
      accent: '#0F766E',
      bars: topLaunchpads.map((lp) => ({
        label: lp.name,
        valueLabel: `${lp.metrics.survivalRate7dPct}% (Deep ${lp.metrics.deepSurvival7dPct}%)`,
        pct: Math.max(8, Math.min(100, lp.metrics.survivalRate7dPct)),
        tone: lp.metrics.survivalRate7dPct >= 60 ? '#0F766E' : '#D94E2A',
      })),
      narration: `Across six live Solana launchpads tracked via CoinGecko Megafilter, ${bench.highestSurvivalVenue} leads deep liquidity retention, while average seven-day survival sits at ${bench.avg7dLiquiditySurvivalPct} percent.`,
      citationIds: ['CG-1', 'CG-3'],
    },
    {
      id: 'scene-3-rotation',
      durationSec: 8,
      kicker: 'SECTOR & NARRATIVE ROTATION RADAR',
      headline: rotation.leadingSector
        ? `${rotation.leadingSector.label} Leads 24h Rotation (${rotation.leadingSector.marketCapChange24hPct >= 0 ? '+' : ''}${rotation.leadingSector.marketCapChange24hPct}%)`
        : 'Live Crypto Sector Rotation',
      subline: rotation.laggingSector
        ? `Lagging sector: ${rotation.laggingSector.label} (${rotation.laggingSector.marketCapChange24hPct >= 0 ? '+' : ''}${rotation.laggingSector.marketCapChange24hPct}%) · SOL Dominance ${rotation.global.solDominancePct}%`
        : `SOL Dominance ${rotation.global.solDominancePct}%`,
      bigStat: rotation.leadingSector
        ? `${rotation.leadingSector.marketCapChange24hPct >= 0 ? '+' : ''}${rotation.leadingSector.marketCapChange24hPct}%`
        : 'LIVE',
      bigStatLabel: `${(rotation.leadingSector?.label || 'TOP SECTOR').toUpperCase()} 24H MOVE`,
      accent: '#0F766E',
      bars: topSectors.map((s) => ({
        label: s.label,
        valueLabel: `${s.marketCapChange24hPct >= 0 ? '+' : ''}${s.marketCapChange24hPct}%`,
        pct: Math.max(12, Math.min(100, 50 + s.marketCapChange24hPct * 3)),
        tone: s.marketCapChange24hPct >= 0 ? '#0F766E' : '#D94E2A',
      })),
      narration: rotation.leadingSector
        ? `In sector rotation, ${rotation.leadingSector.label} leads the last 24 hours at ${rotation.leadingSector.marketCapChange24hPct} percent, while ${rotation.laggingSector?.label || 'laggards'} trails at ${rotation.laggingSector?.marketCapChange24hPct ?? 0} percent.`
        : 'Live sector rotation metrics updated directly from CoinGecko categories.',
      citationIds: ['CG-19', 'CG-20'],
    },
    {
      id: 'scene-4-solana-pulse',
      durationSec: 7,
      kicker: 'ON-CHAIN SOLANA LIQUIDITY PULSE',
      headline: topPool
        ? `Top Trending Pool: ${topPool.name}`
        : 'Live Trending Solana Liquidity Pools',
      subline: topPool
        ? `24h Volume ${formatCompactUsd(topPool.volume24hUsd)} · Pool Reserve ${formatCompactUsd(topPool.reserveUsd)} · 24h Move ${topPool.priceChange24hPct >= 0 ? '+' : ''}${topPool.priceChange24hPct}%`
        : 'Tracked live via CoinGecko On-Chain Solana API',
      bigStat: topPool ? formatCompactUsd(topPool.volume24hUsd) : 'SOLANA',
      bigStatLabel: 'TOP TRENDING POOL 24H VOL',
      accent: '#B45309',
      bars: rotation.trendingSolanaPools.slice(0, 4).map((p) => {
        const maxVol = Math.max(1, ...rotation.trendingSolanaPools.slice(0, 4).map((x) => x.volume24hUsd));
        return {
          label: p.name,
          valueLabel: `${formatCompactUsd(p.volume24hUsd)} vol`,
          pct: Math.max(14, Math.round((p.volume24hUsd / maxVol) * 100)),
          tone: '#B45309',
        };
      }),
      narration: topPool
        ? `On-chain on Solana, ${topPool.name} leads trending pool activity with ${formatCompactUsd(topPool.volume24hUsd)} in 24-hour volume against ${formatCompactUsd(topPool.reserveUsd)} in pool reserves.`
        : 'On-chain Solana pools show active liquidity rotation across decentralized exchanges.',
      citationIds: ['CG-22'],
    },
    {
      id: 'scene-5-catalysts',
      durationSec: 7,
      kicker: 'COINGECKO AI COIN INSIGHTS & MOVERS',
      headline: rotation.catalysts[0]?.title
        ? String(rotation.catalysts[0].title).slice(0, 76)
        : topGainer
          ? `Top 24h Gainer: ${topGainer.name} (+${topGainer.change24hPct}%)`
          : 'Live Market Catalysts',
      subline: topGainer
        ? `Top 24h Mover: ${topGainer.symbol} (${topGainer.change24hPct >= 0 ? '+' : ''}${topGainer.change24hPct}%) · Sentiment: ${fg ? `${fg.value}/100 ${fg.sentiment}` : 'Live'}`
        : 'Verified live via CoinGecko AI Insights',
      bigStat: fg ? `${fg.value}/100` : topGainer ? `+${topGainer.change24hPct}%` : 'LIVE',
      bigStatLabel: fg ? `FEAR & GREED · ${fg.sentiment.toUpperCase()}` : '24H TOP MOVER',
      accent: '#D94E2A',
      bars: rotation.topGainers.slice(0, 3).map((g) => ({
        label: `${g.symbol} (${g.name.slice(0, 14)})`,
        valueLabel: `+${g.change24hPct}%`,
        pct: Math.max(18, Math.min(100, Math.abs(g.change24hPct) * 1.4)),
        tone: '#0F766E',
      })),
      narration: rotation.catalysts[0]?.title
        ? `Key catalyst from CoinGecko Insights: ${rotation.catalysts[0].title}. Market sentiment registers ${fg ? `${fg.value} out of 100, ${fg.sentiment}` : 'live volatility'}.`
        : `Top mover over 24 hours is ${topGainer?.name || 'active alts'}, with Fear and Greed at ${fg?.value ?? 'neutral'}.`,
      citationIds: ['CG-21', 'CG-23'],
    },
    {
      id: 'scene-6-outro',
      durationSec: 6,
      kicker: 'EFUA · SOLANA DATA JOURNALISM & EMBEDS',
      headline: 'Verify Every Pool Before You Publish or Trade',
      subline: `Recommended Empirical Floor: >= $${bench.recommendedMinLiquidityUsd.toLocaleString()} Liquidity & >= ${bench.recommendedMinPoolAgeHours}h Pool Age · Data by CoinGecko API`,
      bigStat: `$${(bench.recommendedMinLiquidityUsd / 1000).toFixed(0)}K+`,
      bigStatLabel: 'EMPIRICAL SAFE LIQUIDITY FLOOR',
      accent: '#0F766E',
      bars: [],
      narration: `Based on today's empirical mortality curves, Efua recommends a minimum pool liquidity floor of ${bench.recommendedMinLiquidityUsd.toLocaleString()} dollars and 72 hours of pool age. Embed live charts anytime at Efua. Data by CoinGecko API.`,
      citationIds: ['CG-1'],
    },
  ];

  const compactCitations = provEnvelope.citations.slice(0, 8).map(({ callId, endpoint }) => ({ callId, endpoint }));

  // Optionally polish narration & headlines strictly via Gemini 3.5 Flash (never altering verified numbers!)
  const llmPolished = await generateGrounded({
    taskPrompt: `You are an executive data-journalist producer at Efua (Solana Data Observatory).
Polish the "headline" (max 74 chars) and "narration" (1-2 crisp broadcast sentences, <= 34 words each) for each of the 6 scenes in VERIFIED_DATA_CONTEXT.baseScenes.
STRICT RULES:
- Return ONLY a JSON object: { "scenes": [ { "id": "...", "headline": "...", "narration": "..." } ] } with the exact 6 scene ids.
- NEVER invent, round inconsistently, or fabricate any number not in VERIFIED_DATA_CONTEXT.`,
    verifiedContext: {
      baseScenes: baseScenes.map(({ id, kicker, headline, subline, bigStat, narration }) => ({
        id,
        kicker,
        headline,
        subline,
        bigStat,
        narration,
      })),
      benchmarks: bench,
      provenance: { citations: compactCitations },
    },
    jsonMode: true,
    fast: true,
    temperature: 0.4,
    maxOutputTokens: 850,
    timeoutMs: 12_000,
    byok,
    fallbackFn: () => ({ scenes: baseScenes.map(({ id, headline, narration }) => ({ id, headline, narration })) }),
  });

  const polishedMap = new Map(
    (Array.isArray(llmPolished.output?.scenes) ? llmPolished.output.scenes : []).map((s) => [s.id, s])
  );

  const scenes = baseScenes.map((scene) => {
    const p = polishedMap.get(scene.id);
    return {
      ...scene,
      headline: p?.headline ? String(p.headline).slice(0, 84) : scene.headline,
      narration: p?.narration ? String(p.narration).slice(0, 260) : scene.narration,
    };
  });

  const totalDurationSec = scenes.reduce((sum, s) => sum + s.durationSec, 0);

  return {
    generatedAt: new Date().toISOString(),
    aspect,
    totalDurationSec,
    tickerText: [
      `GLOBAL MCAP ${formatCompactUsd(rotation.global.totalMarketCapUsd)} (${rotation.global.marketCapChange24hPct >= 0 ? '+' : ''}${rotation.global.marketCapChange24hPct}%)`,
      fg ? `FEAR & GREED ${fg.value}/100 (${fg.sentiment.toUpperCase()})` : null,
      `NEW POOL >=$10K RATE ${bench.avgFreshPoolAbove10kPct}%`,
      `7D SURVIVAL AVG ${bench.avg7dLiquiditySurvivalPct}%`,
      rotation.leadingSector ? `TOP SECTOR ${rotation.leadingSector.label.toUpperCase()} ${rotation.leadingSector.marketCapChange24hPct >= 0 ? '+' : ''}${rotation.leadingSector.marketCapChange24hPct}%` : null,
      topPool ? `TOP SOLANA POOL ${topPool.name} (${formatCompactUsd(topPool.volume24hUsd)} 24H VOL)` : null,
      'DATA BY COINGECKO API',
    ]
      .filter(Boolean)
      .join('   •   '),
    scenes,
    incomingBrief: incomingBrief || null,
    directorMeta: {
      mode: llmPolished.mode,
      model: llmPolished.model,
      provider: llmPolished.provider,
    },
    computedDisclaimer: getComputedFieldDisclaimer('Efua'),
    provenance: provEnvelope,
  };
}

/**
 * Generates a ready-to-publish 5-tweet Solana data-journalism X / Substack thread
 * grounded strictly in live CoinGecko cohort mortality & narrative rotation data.
 */
export async function generateResearchThread(
  cg,
  { byok = null, cachedSurvival = null, cachedRotation = null } = {}
) {
  const provenance = new ProvenanceCollector('Efua');
  const [survival, rotation] = await Promise.all([
    cachedSurvival ? Promise.resolve(cachedSurvival) : analyzeLaunchpadSurvival(cg, { appName: 'Efua', provenance }),
    cachedRotation ? Promise.resolve(cachedRotation) : analyzeNarrativeRotation(cg, { appName: 'Efua', provenance }),
  ]);

  const combinedCitations = [
    ...(survival?.provenance?.citations || []),
    ...(rotation?.provenance?.citations || []),
    ...provenance.toEnvelope().citations,
  ];
  const provEnvelope = {
    ...provenance.toEnvelope(),
    totalCalls: combinedCitations.length,
    citations: combinedCitations,
  };
  const bench = survival.empiricalBenchmarks;
  const fg = rotation.global.fearAndGreedIndex;
  const topLp = survival.launchpads[0];
  const topPool = rotation.trendingSolanaPools[0];

  const fallbackTweets = [
    `1/ Live Solana Launchpad Mortality Report (via @coingecko API): Only ${bench.avgFreshPoolAbove10kPct}% of brand-new pools launch with >=$10K liquidity, while ${bench.avg7dLiquiditySurvivalPct}% of top 7-day-old pools maintain >=$10K depth [CG-1].`,
    `2/ Venue leaderboard: ${bench.highestSurvivalVenue} leads deep-liquidity survival. ${topLp ? `${topLp.name} drives ${formatCompactUsd(topLp.metrics.totalAged24hVolumeUsd)} in aged 24h volume with ${topLp.metrics.survivalRate7dPct}% 7d survival.` : ''} [CG-2]`,
    `3/ Sector Rotation Radar: ${rotation.leadingSector ? `${rotation.leadingSector.label} leads at ${rotation.leadingSector.marketCapChange24hPct >= 0 ? '+' : ''}${rotation.leadingSector.marketCapChange24hPct}%` : 'Sectors shifting'}, while ${rotation.laggingSector ? `${rotation.laggingSector.label} lags at ${rotation.laggingSector.marketCapChange24hPct}%` : 'broad risk-off continues'}. Fear & Greed: ${fg ? `${fg.value}/100 (${fg.sentiment})` : 'live'} [CG-19].`,
    `4/ On-chain pulse: ${topPool ? `${topPool.name} leads trending Solana pools with ${formatCompactUsd(topPool.volume24hUsd)} 24h volume against ${formatCompactUsd(topPool.reserveUsd)} reserves` : 'Trending Solana pools updating live'} [CG-22].`,
    `5/ Empirical safety floor computed by Efua: require >= $${bench.recommendedMinLiquidityUsd.toLocaleString()} pool liquidity & >= ${bench.recommendedMinPoolAgeHours}h pool age. Embed live charts or render a 60s video brief in Efua. Data by CoinGecko API.`,
  ];

  const compactCitations = provEnvelope.citations.slice(0, 8).map(({ callId, endpoint }) => ({ callId, endpoint }));

  const llmRes = await generateGrounded({
    taskPrompt: `You are a sharp Solana data journalist writing a 5-tweet research thread for X/Substack.
Return ONLY valid JSON: { "tweets": ["1/ ...", "2/ ...", "3/ ...", "4/ ...", "5/ ..."] }.
STRICT RULES:
- Each tweet <= 275 characters.
- Cite ONLY exact numbers from VERIFIED_DATA_CONTEXT and attach [CG-x] tags from provenance.citations.
- Final tweet must credit "Data by CoinGecko API" and note survival grades are computed by Efua.`,
    verifiedContext: {
      benchmarks: {
        avgFreshPoolAbove10kPct: bench.avgFreshPoolAbove10kPct,
        avg7dLiquiditySurvivalPct: bench.avg7dLiquiditySurvivalPct,
        highestSurvivalVenue: bench.highestSurvivalVenue,
        recommendedMinLiquidityUsd: bench.recommendedMinLiquidityUsd,
      },
      topVenues: survival.launchpads.slice(0, 4).map((l) => ({
        name: l.name,
        survival7dPct: l.metrics.survivalRate7dPct,
        fresh10kPct: l.metrics.freshAbove10kPct,
        vol24hUsd: l.metrics.totalAged24hVolumeUsd,
      })),
      fearAndGreed: fg,
      leadingSector: rotation.leadingSector ? { label: rotation.leadingSector.label, change24hPct: rotation.leadingSector.marketCapChange24hPct } : null,
      laggingSector: rotation.laggingSector ? { label: rotation.laggingSector.label, change24hPct: rotation.laggingSector.marketCapChange24hPct } : null,
      topPool: topPool ? { name: topPool.name, volume24hUsd: topPool.volume24hUsd, reserveUsd: topPool.reserveUsd } : null,
      provenance: { citations: compactCitations.slice(0, 4) },
    },
    jsonMode: true,
    fast: true,
    temperature: 0.35,
    maxOutputTokens: 700,
    timeoutMs: 12_000,
    byok,
    fallbackFn: () => ({ tweets: fallbackTweets }),
  });

  const tweets =
    Array.isArray(llmRes.output?.tweets) && llmRes.output.tweets.length >= 3
      ? llmRes.output.tweets.map((t) => String(t))
      : fallbackTweets;

  return {
    generatedAt: new Date().toISOString(),
    tweets,
    mode: llmRes.mode,
    model: llmRes.model,
    computedDisclaimer: getComputedFieldDisclaimer('Efua'),
    provenance: provEnvelope,
  };
}
