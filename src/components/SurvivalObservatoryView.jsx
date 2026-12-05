import React, { useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  Code2,
  Database,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';

function fmtUsd(n) {
  const v = Number(n || 0);
  if (v >= 1_000_000_000) return `$${(v / 1_000_000_000).toFixed(2)}B`;
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${Math.round(v)}`;
}

export function SurvivalObservatoryView({
  data,
  loading,
  error,
  onRefresh,
  onOpenEmbedForMint,
  onJumpToBroadcast,
}) {
  const [selectedDexId, setSelectedDexId] = useState(null);
  const [showProvenance, setShowProvenance] = useState(false);

  const launchpads = data?.launchpads || [];
  const activeLp =
    launchpads.find((l) => l.dexId === selectedDexId) || launchpads[0] || null;
  const bench = data?.empiricalBenchmarks;

  if (loading && !data) {
    return (
      <div className="paper-card rounded-2xl p-10 text-center">
        <RefreshCw className="mx-auto h-6 w-6 animate-spin text-[#D94E2A]" />
        <p className="mt-3 font-editorial text-2xl text-[#161412]">
          Querying 6 live Solana launchpads via CoinGecko Megafilter...
        </p>
        <p className="mt-1 text-xs text-[#6B645B]">
          Computing real fresh-pool liquidity rates, 7-day survival curves, and 30-day depth benchmarks.
        </p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-xl border border-[#D94E2A]/40 bg-[#D94E2A]/10 p-5 text-sm text-[#8F2A11]">
        {error}
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      {/* Lead Editorial Headline & Empirical Benchmarks */}
      <section className="paper-card rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-widest text-[#D94E2A]">
              <span>LIVE EMPIRICAL COHORT STUDY · {launchpads.length} SOLANA LAUNCHPADS</span>
            </div>
            <h2 className="mt-2 font-editorial text-3xl sm:text-4xl leading-tight text-[#161412]">
              {bench?.headlineInsight}
            </h2>
            <p className="mt-2 text-xs text-[#6B645B]">
              Measured live via CoinGecko On-Chain Megafilter across Pump.fun, PumpSwap, Raydium LaunchLab, Meteora DBC, Boop.fun, and Daos.fun.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D7CFC3] bg-[#FAF8F4] px-3 py-2 text-xs font-semibold text-[#161412] transition hover:border-[#161412] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh Cohorts
            </button>
            <button
              type="button"
              onClick={onJumpToBroadcast}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D94E2A] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#BE4020]"
            >
              Turn Into 60s Video
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* 4 Key Benchmark Strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#E5DFD5] pt-5 lg:grid-cols-4">
          <div className="rounded-xl bg-[#FAF8F4] p-3.5 border border-[#ECE6DC]">
            <div className="font-mono text-[10px] uppercase text-[#6B645B]">Fresh Launch &gt;=$10K Rate</div>
            <div className="mt-1 font-editorial text-3xl text-[#D94E2A]">
              {bench?.avgFreshPoolAbove10kPct}%
            </div>
            <div className="mt-0.5 text-[11px] text-[#7A7268]">Newest Solana pools sampled</div>
          </div>

          <div className="rounded-xl bg-[#FAF8F4] p-3.5 border border-[#ECE6DC]">
            <div className="font-mono text-[10px] uppercase text-[#6B645B]">Avg 7d Liquidity Survival</div>
            <div className="mt-1 font-editorial text-3xl text-[#0F766E]">
              {bench?.avg7dLiquiditySurvivalPct}%
            </div>
            <div className="mt-0.5 text-[11px] text-[#7A7268]">Aged 7d+ pools &gt;=$10K reserve</div>
          </div>

          <div className="rounded-xl bg-[#FAF8F4] p-3.5 border border-[#ECE6DC]">
            <div className="font-mono text-[10px] uppercase text-[#6B645B]">Top Deep-Survival Venue</div>
            <div className="mt-1 font-editorial text-3xl text-[#161412] truncate">
              {bench?.highestSurvivalVenue}
            </div>
            <div className="mt-0.5 text-[11px] text-[#7A7268]">Leads &gt;=$50K 7d retention</div>
          </div>

          <div className="rounded-xl bg-[#FAF8F4] p-3.5 border border-[#ECE6DC]">
            <div className="font-mono text-[10px] uppercase text-[#6B645B]">Empirical Safe Floor</div>
            <div className="mt-1 font-editorial text-3xl text-[#161412]">
              ${Number(bench?.recommendedMinLiquidityUsd || 25000).toLocaleString()}
            </div>
            <a
              href="/api/public/benchmarks"
              target="_blank"
              rel="noreferrer"
              className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] text-[#0F766E] hover:underline"
            >
              Open JSON API <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>
        </div>
      </section>

      {/* Launchpad Survival Bar Matrix */}
      <section className="paper-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DFD5] pb-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#0F766E]" />
            <h3 className="font-editorial text-2xl text-[#161412]">
              Launchpad Mortality &amp; 7-Day Liquidity Retention Comparison
            </h3>
          </div>
          <div className="flex items-center gap-4 font-mono text-[10px] text-[#6B645B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#0F766E]" /> 7d &gt;=$10K Survival
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#161412]" /> 7d &gt;=$50K Deep
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#D94E2A]" /> Fresh &gt;=$10K
            </span>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {launchpads.map((lp) => {
            const isSelected = activeLp?.dexId === lp.dexId;
            return (
              <button
                key={lp.dexId}
                type="button"
                onClick={() => setSelectedDexId(lp.dexId)}
                className={`w-full rounded-xl border p-4 text-left transition cursor-pointer ${
                  isSelected
                    ? 'border-[#161412] bg-[#FAF8F4]'
                    : 'border-[#ECE6DC] bg-white hover:border-[#C5BCB0]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-semibold text-sm text-[#161412]">{lp.name}</span>
                    <span className="rounded-full bg-[#F1ECE4] px-2 py-0.5 font-mono text-[10px] text-[#5A534B]">
                      {lp.category}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-[#4A443D]">
                    <span>7d Vol: <strong>{fmtUsd(lp.metrics.totalAged24hVolumeUsd)}</strong></span>
                    <span>Median 7d Liq: <strong>{fmtUsd(lp.metrics.medianAgedReserveUsd)}</strong></span>
                    <span>30d &gt;=$10K: <strong>{lp.metrics.survivors30dOver10kCount}</strong></span>
                  </div>
                </div>

                {/* Triple Comparison Bars */}
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3 font-mono text-[11px]">
                  <div>
                    <div className="flex justify-between text-[#5A534B] mb-1">
                      <span>7d Survival (&gt;=$10K)</span>
                      <strong className="text-[#0F766E]">{lp.metrics.survivalRate7dPct}%</strong>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#EFEAE2] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0F766E]"
                        style={{ width: `${Math.max(3, lp.metrics.survivalRate7dPct)}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[#5A534B] mb-1">
                      <span>7d Deep (&gt;=$50K)</span>
                      <strong className="text-[#161412]">{lp.metrics.deepSurvival7dPct}%</strong>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#EFEAE2] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#161412]"
                        style={{ width: `${Math.max(3, lp.metrics.deepSurvival7dPct)}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[#5A534B] mb-1">
                      <span>Fresh Launch (&gt;=$10K)</span>
                      <strong className="text-[#D94E2A]">{lp.metrics.freshAbove10kPct}%</strong>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#EFEAE2] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#D94E2A]"
                        style={{ width: `${Math.max(3, lp.metrics.freshAbove10kPct)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Launchpad Drilldown: Top 7d Survivors & Newest Launches */}
      {activeLp && (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="paper-card rounded-2xl p-5">
            <div className="flex items-center justify-between border-b border-[#E5DFD5] pb-2.5">
              <h4 className="font-editorial text-xl text-[#161412]">
                {activeLp.name} — Top 7d+ Active Survivors
              </h4>
              <span className="font-mono text-[10px] text-[#0F766E]">SORTED BY 24H VOL</span>
            </div>
            <div className="mt-3 space-y-2.5">
              {(activeLp.topSurvivors || []).map((pool) => (
                <div
                  key={pool.poolAddress}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4] px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#161412] truncate">{pool.name}</div>
                    <div className="font-mono text-[11px] text-[#6B645B]">
                      Liq {fmtUsd(pool.reserveUsd)} · 24h Vol {fmtUsd(pool.volume24hUsd)} · Age {pool.ageHours ? `${Math.round(pool.ageHours / 24)}d` : '7d+'}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`font-mono font-semibold ${
                        pool.priceChange24hPct >= 0 ? 'text-[#0F766E]' : 'text-[#D94E2A]'
                      }`}
                    >
                      {pool.priceChange24hPct >= 0 ? '+' : ''}
                      {pool.priceChange24hPct}%
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenEmbedForMint?.(pool.baseTokenMint)}
                      title="Create live embed card for this token"
                      className="inline-flex items-center gap-1 rounded-md border border-[#D7CFC3] bg-white px-2 py-1 font-mono text-[10px] font-semibold text-[#161412] hover:border-[#0F766E] hover:text-[#0F766E]"
                    >
                      <Code2 className="h-3 w-3" />
                      Embed
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="paper-card rounded-2xl p-5">
            <div className="flex items-center justify-between border-b border-[#E5DFD5] pb-2.5">
              <h4 className="font-editorial text-xl text-[#161412]">
                {activeLp.name} — Newest Cohort Launches
              </h4>
              <span className="font-mono text-[10px] text-[#D94E2A]">REAL-TIME LAUNCHES</span>
            </div>
            <div className="mt-3 space-y-2.5">
              {(activeLp.newestLaunches || []).map((pool) => (
                <div
                  key={pool.poolAddress}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4] px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#161412] truncate">{pool.name}</div>
                    <div className="font-mono text-[11px] text-[#6B645B]">
                      Liq {fmtUsd(pool.reserveUsd)} · Txns {pool.tx24h} · Age {pool.ageHours != null ? `${pool.ageHours}h` : 'New'}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                        pool.reserveUsd >= 10000
                          ? 'bg-[#0F766E]/15 text-[#0F766E]'
                          : 'bg-[#D94E2A]/15 text-[#D94E2A]'
                      }`}
                    >
                      {pool.reserveUsd >= 10000 ? '>=$10K' : 'THIN'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenEmbedForMint?.(pool.baseTokenMint)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#D7CFC3] bg-white px-2 py-1 font-mono text-[10px] font-semibold text-[#161412] hover:border-[#D94E2A]"
                    >
                      <ShieldCheck className="h-3 w-3" />
                      Inspect
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Provenance Drawer Trigger */}
            <div className="mt-4 border-t border-[#E5DFD5] pt-3 flex items-center justify-between text-xs">
              <span className="font-mono text-[11px] text-[#6B645B]">
                Verified from {data.provenance?.totalCalls || 0} live CoinGecko Megafilter calls
              </span>
              <button
                type="button"
                onClick={() => setShowProvenance((v) => !v)}
                className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#0F766E] hover:underline"
              >
                <Database className="h-3 w-3" />
                {showProvenance ? 'Hide API Trace' : 'Inspect Provenance'}
              </button>
            </div>
          </div>
        </section>
      )}

      {showProvenance && data.provenance?.citations && (
        <section className="paper-card rounded-2xl p-5">
          <h4 className="font-mono text-xs font-semibold uppercase text-[#5A534B] mb-3">
            CoinGecko API Provenance Log ({data.provenance.citations.length} Calls)
          </h4>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 font-mono text-[11px]">
            {data.provenance.citations.map((c) => (
              <div key={c.callId} className="rounded-lg border border-[#ECE6DC] bg-[#FAF8F4] px-3 py-2">
                <div className="flex items-center justify-between">
                  <strong className="text-[#0F766E]">{c.callId}</strong>
                  <span className="text-[#6B645B]">{c.latencyMs}ms · {c.cacheHit ? 'HIT' : 'LIVE'}</span>
                </div>
                <div className="mt-0.5 truncate text-[#161412]">{c.endpoint}</div>
                {c.params?.dexes && <div className="text-[10px] text-[#7A7268]">dex={c.params.dexes}</div>}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
