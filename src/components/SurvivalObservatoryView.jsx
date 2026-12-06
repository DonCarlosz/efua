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
import { LivePulseBar } from './LivePulseBar.jsx';

const TALVO_BASE = (import.meta.env.VITE_TALVO_URL || 'https://talvo-pay.onrender.com').replace(/\/+$/, '');
const NCHEDO_BASE = (import.meta.env.VITE_NCHEDO_URL || 'https://nchedo-solana-agent.onrender.com').replace(/\/+$/, '');
const OJA_BASE = (import.meta.env.VITE_OJA_URL || 'https://oja-solana-desk.onrender.com').replace(/\/+$/, '');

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
  livePoll,
  siblingUrls,
  initialDexId = '',
  onSelectDex,
  onRefresh,
  onOpenEmbedForMint,
  onJumpToBroadcast,
}) {
  const [selectedDexId, setSelectedDexId] = useState(initialDexId || null);
  const [showProvenance, setShowProvenance] = useState(false);

  const talvoBase = (siblingUrls?.talvo || TALVO_BASE).replace(/\/+$/, '');
  const nchedoBase = (siblingUrls?.nchedo || NCHEDO_BASE).replace(/\/+$/, '');
  const ojaBase = (siblingUrls?.oja || OJA_BASE).replace(/\/+$/, '');

  const launchpads = data?.launchpads || [];
  const activeLp =
    launchpads.find((l) => l.dexId === selectedDexId) || launchpads[0] || null;
  const bench = data?.empiricalBenchmarks;

  if (loading && !data) {
    return (
      <div className="paper-card rounded-2xl p-10 text-center">
        <RefreshCw className="mx-auto h-6 w-6 animate-spin text-[#C2410C]" />
        <p className="mt-3 font-editorial text-2xl text-[#3B1F14]">
          Querying 6 live Solana launchpads via CoinGecko Megafilter...
        </p>
        <p className="mt-1 text-xs text-[#7C5444]">
          Computing real fresh-pool liquidity rates, 7-day survival curves, and 30-day depth benchmarks.
        </p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-xl border border-[#C2410C]/40 bg-[#C2410C]/10 p-5 text-sm text-[#9A3412]">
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
          <div className="max-w-4xl">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest text-[#C2410C]">
              <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
              <span>LIVE EMPIRICAL COHORT STUDY · {launchpads.length} SOLANA LAUNCHPADS</span>
            </div>
            <h2 className="mt-2 font-editorial text-3xl leading-tight text-[#3B1F14] sm:text-4xl">
              {bench?.headlineInsight}
            </h2>
            <p className="mt-2 text-xs text-[#7C5444]">
              Measured live via CoinGecko On-Chain Megafilter across Pump.fun, PumpSwap, Raydium LaunchLab, Meteora DBC, Boop.fun, and Daos.fun.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {livePoll && (
              <LivePulseBar
                label="Live Cohorts"
                intervalSec={55}
                isSyncing={livePoll.isSyncing}
                paused={livePoll.paused}
                secondsAgo={livePoll.secondsAgo}
                onTogglePause={livePoll.togglePaused}
                onRefreshNow={livePoll.triggerSync}
              />
            )}
            <button
              type="button"
              disabled={loading}
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] px-3.5 py-2 text-xs font-semibold text-[#3B1F14] transition hover:border-[#C2410C] disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh Cohorts
            </button>
            <button
              type="button"
              onClick={onJumpToBroadcast}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C2410C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#9A3412] cursor-pointer"
            >
              Turn Into 60s Video
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3.5 border-t border-[#F0DCD0] pt-5 lg:grid-cols-4">
          <div className="rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] p-4">
            <div className="font-mono text-[10px] font-semibold uppercase text-[#7C5444]">Fresh Launch &gt;=$10K Rate</div>
            <div className="mt-1 font-editorial text-4xl text-[#C2410C]">
              {bench?.avgFreshPoolAbove10kPct}%
            </div>
            <div className="mt-0.5 text-[11px] text-[#7C5444]">Newest Solana pools sampled</div>
          </div>

          <div className="rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] p-4">
            <div className="font-mono text-[10px] font-semibold uppercase text-[#7C5444]">Avg 7d Liquidity Survival</div>
            <div className="mt-1 font-editorial text-4xl text-[#0F766E]">
              {bench?.avg7dLiquiditySurvivalPct}%
            </div>
            <div className="mt-0.5 text-[11px] text-[#7C5444]">Aged 7d+ pools &gt;=$10K reserve</div>
          </div>

          <div className="rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] p-4">
            <div className="font-mono text-[10px] font-semibold uppercase text-[#7C5444]">Top Deep-Survival Venue</div>
            <div className="mt-1 truncate font-editorial text-4xl text-[#3B1F14]">
              {bench?.highestSurvivalVenue}
            </div>
            <div className="mt-0.5 text-[11px] text-[#7C5444]">Leads &gt;=$50K 7d retention</div>
          </div>

          <div className="rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] p-4">
            <div className="font-mono text-[10px] font-semibold uppercase text-[#7C5444]">Empirical Safe Floor</div>
            <div className="mt-1 font-editorial text-4xl text-[#3B1F14]">
              ${Number(bench?.recommendedMinLiquidityUsd || 25000).toLocaleString()}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2.5">
              <a
                href="/api/public/benchmarks"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#C2410C] hover:underline"
              >
                Open JSON API <ExternalLink className="h-2.5 w-2.5" />
              </a>
              <span className="text-[#E0C8BC]">·</span>
              <a
                href={`${ojaBase}/backtest?strategy=liquidity_guarded_trend&from=efua`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#B45309] hover:underline"
              >
                Test in Oja <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Launchpad Survival Bar Matrix */}
      <section className="paper-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0DCD0] pb-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#C2410C]" />
            <h3 className="font-editorial text-2xl text-[#3B1F14]">
              Launchpad Mortality &amp; 7-Day Liquidity Retention Comparison
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono text-[10px] text-[#7C5444]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#0F766E]" /> 7d &gt;=$10K Survival
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#F59E0B]" /> 7d &gt;=$50K Deep
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#C2410C]" /> Fresh &gt;=$10K
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 xl:grid-cols-2">
          {launchpads.map((lp) => {
            const isSelected = activeLp?.dexId === lp.dexId;
            return (
              <button
                key={lp.dexId}
                type="button"
                onClick={() => {
                  setSelectedDexId(lp.dexId);
                  onSelectDex?.(lp.dexId);
                }}
                className={`w-full rounded-xl border p-4 text-left transition cursor-pointer ${
                  isSelected
                    ? 'border-[#C2410C] bg-[#FFF8F3] ring-1 ring-[#C2410C]/20'
                    : 'border-[#F0DCD0] bg-white hover:border-[#C2410C]/50'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-bold text-[#3B1F14]">{lp.name}</span>
                    <span className="rounded-full bg-[#FFF1E6] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#C2410C]">
                      {lp.category}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-[#6A4537]">
                    <span>7d Vol: <strong className="text-[#3B1F14]">{fmtUsd(lp.metrics.totalAged24hVolumeUsd)}</strong></span>
                    <span>Median: <strong className="text-[#3B1F14]">{fmtUsd(lp.metrics.medianAgedReserveUsd)}</strong></span>
                    <span>30d: <strong className="text-[#3B1F14]">{lp.metrics.survivors30dOver10kCount}</strong></span>
                  </div>
                </div>

                <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3 font-mono text-[11px]">
                  <div>
                    <div className="mb-1 flex justify-between text-[#7C5444]">
                      <span>7d (&gt;=$10K)</span>
                      <strong className="text-[#0F766E]">{lp.metrics.survivalRate7dPct}%</strong>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#FFF1E6]">
                      <div
                        className="h-full rounded-full bg-[#0F766E] transition-all duration-500"
                        style={{ width: `${Math.max(3, lp.metrics.survivalRate7dPct)}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex justify-between text-[#7C5444]">
                      <span>7d Deep (&gt;=$50K)</span>
                      <strong className="text-[#B45309]">{lp.metrics.deepSurvival7dPct}%</strong>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#FFF1E6]">
                      <div
                        className="h-full rounded-full bg-[#F59E0B] transition-all duration-500"
                        style={{ width: `${Math.max(3, lp.metrics.deepSurvival7dPct)}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex justify-between text-[#7C5444]">
                      <span>Fresh (&gt;=$10K)</span>
                      <strong className="text-[#C2410C]">{lp.metrics.freshAbove10kPct}%</strong>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#FFF1E6]">
                      <div
                        className="h-full rounded-full bg-[#C2410C] transition-all duration-500"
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

      {/* Selected Launchpad Drilldown */}
      {activeLp && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="paper-card rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0DCD0] pb-2.5">
              <h4 className="font-editorial text-xl text-[#3B1F14] sm:text-2xl">
                {activeLp.name}: Top 7d+ Active Survivors
              </h4>
              <span className="font-mono text-[10px] font-bold text-[#0F766E]">SORTED BY 24H VOL</span>
            </div>
            <div className="mt-3 space-y-2.5">
              {(activeLp.topSurvivors || []).map((pool) => (
                <div
                  key={pool.poolAddress}
                  className="flex flex-col gap-2 rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="truncate font-bold text-[#3B1F14]">{pool.name}</div>
                    <div className="font-mono text-[11px] text-[#7C5444]">
                      Liq {fmtUsd(pool.reserveUsd)} · 24h Vol {fmtUsd(pool.volume24hUsd)} · Age {pool.ageHours ? `${Math.round(pool.ageHours / 24)}d` : '7d+'}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`font-mono font-bold ${
                        pool.priceChange24hPct >= 0 ? 'text-[#0F766E]' : 'text-[#C2410C]'
                      }`}
                    >
                      {pool.priceChange24hPct >= 0 ? '+' : ''}
                      {pool.priceChange24hPct}%
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenEmbedForMint?.(pool.baseTokenMint)}
                      title="Create live embed card for this token"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#F0DCD0] bg-white px-2.5 py-1 font-mono text-[10px] font-semibold text-[#3B1F14] hover:border-[#C2410C] hover:text-[#C2410C] cursor-pointer"
                    >
                      <Code2 className="h-3 w-3" />
                      Embed
                    </button>
                    {pool.baseTokenMint && (
                      <>
                        <a
                          href={`${nchedoBase}/firewall?out=${encodeURIComponent(pool.baseTokenMint)}&from=efua`}
                          target="_blank"
                          rel="noreferrer"
                          title="Audit in Nchedo Firewall"
                          className="inline-flex items-center gap-0.5 rounded-lg border border-[#F0DCD0] bg-white px-2 py-1 font-mono text-[10px] font-semibold text-[#0F766E] hover:border-[#0F766E]"
                        >
                          Nchedo
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                        <a
                          href={`${ojaBase}/backtest?mint=${encodeURIComponent(pool.baseTokenMint)}&from=efua`}
                          target="_blank"
                          rel="noreferrer"
                          title="Backtest pool in Oja"
                          className="inline-flex items-center gap-0.5 rounded-lg border border-[#F0DCD0] bg-white px-2 py-1 font-mono text-[10px] font-semibold text-[#B45309] hover:border-[#B45309]"
                        >
                          Oja
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="paper-card rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0DCD0] pb-2.5">
              <h4 className="font-editorial text-xl text-[#3B1F14] sm:text-2xl">
                {activeLp.name}: Newest Cohort Launches
              </h4>
              <span className="font-mono text-[10px] font-bold text-[#C2410C]">REAL-TIME LAUNCHES</span>
            </div>
            <div className="mt-3 space-y-2.5">
              {(activeLp.newestLaunches || []).map((pool) => (
                <div
                  key={pool.poolAddress}
                  className="flex flex-col gap-2 rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="truncate font-bold text-[#3B1F14]">{pool.name}</div>
                    <div className="font-mono text-[11px] text-[#7C5444]">
                      Liq {fmtUsd(pool.reserveUsd)} · Txns {pool.tx24h} · Age {pool.ageHours != null ? `${pool.ageHours}h` : 'New'}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                        pool.reserveUsd >= 10000
                          ? 'bg-[#0F766E]/15 text-[#0F766E]'
                          : 'bg-[#C2410C]/15 text-[#C2410C]'
                      }`}
                    >
                      {pool.reserveUsd >= 10000 ? '>=$10K' : 'THIN'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenEmbedForMint?.(pool.baseTokenMint)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#F0DCD0] bg-white px-2.5 py-1 font-mono text-[10px] font-semibold text-[#3B1F14] hover:border-[#C2410C] cursor-pointer"
                    >
                      <ShieldCheck className="h-3 w-3" />
                      Inspect
                    </button>
                    {pool.baseTokenMint && (
                      <a
                        href={`${talvoBase}/check?mint=${encodeURIComponent(pool.baseTokenMint)}&from=efua`}
                        target="_blank"
                        rel="noreferrer"
                        title="Check in Talvo Token Shield"
                        className="inline-flex items-center gap-0.5 rounded-lg border border-[#F0DCD0] bg-white px-2 py-1 font-mono text-[10px] font-semibold text-[#0F766E] hover:border-[#0F766E]"
                      >
                        Talvo
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#F0DCD0] pt-3 text-xs">
              <span className="font-mono text-[11px] text-[#7C5444]">
                Verified from {data.provenance?.totalCalls || 0} live CoinGecko Megafilter calls
              </span>
              <button
                type="button"
                onClick={() => setShowProvenance((v) => !v)}
                className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#C2410C] hover:underline cursor-pointer"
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
          <h4 className="mb-3 font-mono text-xs font-bold uppercase text-[#7C5444]">
            CoinGecko API Provenance Log ({data.provenance.citations.length} Calls)
          </h4>
          <div className="grid grid-cols-1 gap-2 font-mono text-[11px] sm:grid-cols-2 lg:grid-cols-3">
            {data.provenance.citations.map((c) => (
              <div key={c.callId} className="rounded-lg border border-[#F0DCD0] bg-[#FFF8F3] px-3 py-2">
                <div className="flex items-center justify-between">
                  <strong className="text-[#C2410C]">{c.callId}</strong>
                  <span className="text-[#7C5444]">{c.latencyMs}ms · {c.cacheHit ? 'HIT' : 'LIVE'}</span>
                </div>
                <div className="mt-0.5 truncate text-[#3B1F14]">{c.endpoint}</div>
                {c.params?.dexes && <div className="text-[10px] text-[#7C5444]">dex={c.params.dexes}</div>}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
