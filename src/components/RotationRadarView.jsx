import React, { useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Compass,
  Copy,
  Flame,
  Newspaper,
  RefreshCw,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { LivePulseBar } from './LivePulseBar.jsx';

function fmtUsd(n) {
  const v = Number(n || 0);
  if (v >= 1_000_000_000_000) return `$${(v / 1_000_000_000_000).toFixed(2)}T`;
  if (v >= 1_000_000_000) return `$${(v / 1_000_000_000).toFixed(2)}B`;
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${Math.round(v)}`;
}

export function RotationRadarView({ data, loading, error, livePoll, onRefresh, onOpenEmbedForMint }) {
  const [thread, setThread] = useState(null);
  const [loadingThread, setLoadingThread] = useState(false);
  const [threadError, setThreadError] = useState('');
  const [copiedThread, setCopiedThread] = useState(false);

  const handleGenerateThread = async () => {
    setLoadingThread(true);
    setThreadError('');
    setCopiedThread(false);
    try {
      const res = await api.generateThread();
      setThread(res);
    } catch (err) {
      setThreadError(err.message || 'Could not generate X research thread.');
    } finally {
      setLoadingThread(false);
    }
  };

  const handleCopyThread = async () => {
    if (!thread?.tweets) return;
    await navigator.clipboard.writeText(thread.tweets.join('\n\n'));
    setCopiedThread(true);
    setTimeout(() => setCopiedThread(false), 2000);
  };

  if (loading && !data) {
    return (
      <div className="paper-card rounded-2xl p-10 text-center">
        <RefreshCw className="mx-auto h-6 w-6 animate-spin text-[#C2410C]" />
        <p className="mt-3 font-editorial text-2xl text-[#3B1F14]">
          Loading Solana Sector Rotation &amp; Global Sentiment...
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

  const fg = data.global?.fearAndGreedIndex;
  const maxAbsSector = Math.max(
    5,
    ...(data.sectors || []).map((s) => Math.abs(s.marketCapChange24hPct || 0))
  );

  return (
    <div className="space-y-6">
      {/* Global Sentiment & Macro Strip */}
      <section className="paper-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0DCD0] pb-4">
          <div className="max-w-4xl">
            <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#C2410C]">
              SOLANA NARRATIVE &amp; SECTOR ROTATION RADAR
            </div>
            <h2 className="mt-1 font-editorial text-3xl text-[#3B1F14]">
              {data.leadingSector
                ? `${data.leadingSector.label} leads 24h rotation (${data.leadingSector.marketCapChange24hPct >= 0 ? '+' : ''}${data.leadingSector.marketCapChange24hPct}%), while ${data.laggingSector?.label || 'laggards'} trails (${data.laggingSector?.marketCapChange24hPct ?? 0}%)`
                : 'Live Crypto Sector Rotation'}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {livePoll && (
              <LivePulseBar
                label="Live Sector Radar"
                intervalSec={30}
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] px-3.5 py-2 text-xs font-semibold text-[#3B1F14] hover:border-[#C2410C] cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh Radar
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] p-4">
            <div className="font-mono text-[10px] font-semibold uppercase text-[#7C5444]">Global Crypto Market Cap</div>
            <div className="mt-1 font-editorial text-4xl text-[#3B1F14]">
              {fmtUsd(data.global?.totalMarketCapUsd)}
            </div>
            <div
              className={`font-mono text-xs font-bold ${
                (data.global?.marketCapChange24hPct || 0) >= 0 ? 'text-[#0F766E]' : 'text-[#C2410C]'
              }`}
            >
              {(data.global?.marketCapChange24hPct || 0) >= 0 ? '+' : ''}
              {data.global?.marketCapChange24hPct}% (24h)
            </div>
          </div>

          <div className="rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] p-4">
            <div className="font-mono text-[10px] font-semibold uppercase text-[#7C5444]">24h Global Volume</div>
            <div className="mt-1 font-editorial text-4xl text-[#3B1F14]">
              {fmtUsd(data.global?.totalVolume24hUsd)}
            </div>
            <div className="font-mono text-xs text-[#7C5444]">
              BTC Dom {data.global?.btcDominancePct}%
            </div>
          </div>

          <div className="rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] p-4">
            <div className="font-mono text-[10px] font-semibold uppercase text-[#7C5444]">SOL Market Dominance</div>
            <div className="mt-1 font-editorial text-4xl text-[#0F766E]">
              {data.global?.solDominancePct}%
            </div>
            <div className="font-mono text-xs text-[#7C5444]">Live CoinGecko /global</div>
          </div>

          <div className="rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] p-4">
            <div className="font-mono text-[10px] font-semibold uppercase text-[#7C5444]">CoinGecko Fear &amp; Greed</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-editorial text-4xl text-[#C2410C]">
                {fg ? fg.value : 'N/A'}
              </span>
              <span className="font-mono text-xs font-semibold uppercase text-[#6A4537]">
                {fg ? fg.sentiment : ''}
              </span>
            </div>
            {fg && (
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F0DCD0]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#C2410C] via-[#F59E0B] to-[#0F766E] transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(4, fg.value))}%` }}
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Sector Performance Chart + Cited X Thread Generator */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="paper-card rounded-2xl p-6 lg:col-span-7">
          <div className="flex items-center gap-2 border-b border-[#F0DCD0] pb-3">
            <Compass className="h-4 w-4 text-[#C2410C]" />
            <h3 className="font-editorial text-2xl text-[#3B1F14]">
              24h Sector Performance Leaderboard
            </h3>
          </div>

          <div className="mt-4 space-y-3.5">
            {(data.sectors || []).map((s) => {
              const positive = s.marketCapChange24hPct >= 0;
              const widthPct = Math.max(8, Math.min(100, (Math.abs(s.marketCapChange24hPct) / maxAbsSector) * 100));
              return (
                <div key={s.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#3B1F14]">{s.label}</span>
                      <span className="font-mono text-[11px] text-[#7C5444]">
                        MCap {fmtUsd(s.marketCapUsd)} · Vol {fmtUsd(s.volume24hUsd)}
                      </span>
                    </div>
                    <span
                      className={`font-mono font-bold ${
                        positive ? 'text-[#0F766E]' : 'text-[#C2410C]'
                      }`}
                    >
                      {positive ? '+' : ''}
                      {s.marketCapChange24hPct}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#FFF1E6]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${positive ? 'bg-[#0F766E]' : 'bg-[#C2410C]'}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="paper-card flex flex-col rounded-2xl p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#F0DCD0] pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#F59E0B]" />
              <h3 className="font-editorial text-2xl text-[#3B1F14]">
                Cited X / Substack Thread
              </h3>
            </div>
            {thread && (
              <button
                type="button"
                onClick={handleCopyThread}
                className="inline-flex items-center gap-1 rounded-lg border border-[#F0DCD0] bg-[#FFF8F3] px-2.5 py-1 text-xs font-semibold text-[#3B1F14] hover:border-[#C2410C] cursor-pointer"
              >
                {copiedThread ? <CheckCircle2 className="h-3.5 w-3.5 text-[#0F766E]" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedThread ? 'Copied!' : 'Copy All'}
              </button>
            )}
          </div>

          <p className="mt-2.5 text-xs text-[#7C5444]">
            Synthesizes live CoinGecko survival cohorts and sector rotation into a publish-ready 5-post research thread with inline <code>[CG-x]</code> provenance.
          </p>

          <button
            type="button"
            disabled={loadingThread}
            onClick={handleGenerateThread}
            className="mt-3.5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#C2410C] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#9A3412] disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className={`h-3.5 w-3.5 ${loadingThread ? 'animate-spin' : ''}`} />
            {loadingThread ? 'Drafting Cited Thread via Gemini 3.5 Flash...' : 'Generate Live Cited Research Thread'}
          </button>

          {threadError && (
            <div className="mt-3 rounded-lg bg-[#C2410C]/10 p-2.5 text-xs text-[#9A3412]">
              {threadError}
            </div>
          )}

          {thread?.tweets && (
            <div className="mt-4 max-h-[380px] space-y-2.5 overflow-y-auto pr-1">
              {thread.tweets.map((t, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] p-3.5 text-xs leading-relaxed text-[#3B1F14]"
                >
                  <p>{t}</p>
                  <div className="mt-1.5 text-right font-mono text-[10px] text-[#7C5444]">
                    {t.length} chars · {thread.model}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Trending Solana Pools + Top Movers + CoinGecko AI Insights */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="paper-card rounded-2xl p-5">
          <div className="flex items-center gap-2 border-b border-[#F0DCD0] pb-2.5">
            <Flame className="h-4 w-4 text-[#C2410C]" />
            <h4 className="font-editorial text-2xl text-[#3B1F14]">Trending Solana Pools</h4>
          </div>
          <div className="mt-3 space-y-2">
            {(data.trendingSolanaPools || []).slice(0, 6).map((p) => (
              <div
                key={p.poolAddress}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="truncate font-bold text-[#3B1F14]">{p.name}</div>
                  <div className="font-mono text-[10px] text-[#7C5444]">
                    Vol {fmtUsd(p.volume24hUsd)} · Liq {fmtUsd(p.reserveUsd)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenEmbedForMint?.(p.baseTokenMint)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#F0DCD0] bg-white px-2.5 py-1 font-mono text-[10px] font-semibold text-[#3B1F14] hover:border-[#C2410C] cursor-pointer"
                >
                  <Code2 className="h-3 w-3" />
                  Embed
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="paper-card rounded-2xl p-5">
          <div className="flex items-center gap-2 border-b border-[#F0DCD0] pb-2.5">
            <TrendingUp className="h-4 w-4 text-[#0F766E]" />
            <h4 className="font-editorial text-2xl text-[#3B1F14]">24h Market Movers</h4>
          </div>
          <div className="mt-3 space-y-3">
            <div>
              <div className="mb-1.5 font-mono text-[10px] font-bold uppercase text-[#0F766E]">Top Gainers</div>
              <div className="space-y-1.5">
                {(data.topGainers || []).slice(0, 4).map((g) => (
                  <div key={g.id} className="flex items-center justify-between font-mono text-xs">
                    <span className="truncate font-bold text-[#3B1F14]">
                      {g.symbol} <span className="font-sans font-normal text-[#7C5444]">{g.name}</span>
                    </span>
                    <span className="font-bold text-[#0F766E]">+{g.change24hPct}%</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="border-t border-[#F0DCD0] pt-2.5">
              <div className="mb-1.5 flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-[#C2410C]">
                <TrendingDown className="h-3 w-3" /> Top Losers
              </div>
              <div className="space-y-1.5">
                {(data.topLosers || []).slice(0, 4).map((l) => (
                  <div key={l.id} className="flex items-center justify-between font-mono text-xs">
                    <span className="truncate font-bold text-[#3B1F14]">
                      {l.symbol} <span className="font-sans font-normal text-[#7C5444]">{l.name}</span>
                    </span>
                    <span className="font-bold text-[#C2410C]">{l.change24hPct}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="paper-card rounded-2xl p-5">
          <div className="flex items-center gap-2 border-b border-[#F0DCD0] pb-2.5">
            <Newspaper className="h-4 w-4 text-[#F59E0B]" />
            <h4 className="font-editorial text-2xl text-[#3B1F14]">CoinGecko AI Coin Insights</h4>
          </div>
          <div className="mt-3 space-y-2.5">
            {(data.catalysts || []).slice(0, 5).map((cat, idx) => (
              <div key={idx} className="border-b border-[#F0DCD0] pb-2.5 last:border-0 last:pb-0">
                <div className="text-xs font-semibold leading-snug text-[#3B1F14]">{cat.title}</div>
                <div className="mt-1 font-mono text-[10px] uppercase text-[#7C5444]">
                  Source: CoinGecko {cat.source}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
