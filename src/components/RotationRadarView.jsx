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

function fmtUsd(n) {
  const v = Number(n || 0);
  if (v >= 1_000_000_000_000) return `$${(v / 1_000_000_000_000).toFixed(2)}T`;
  if (v >= 1_000_000_000) return `$${(v / 1_000_000_000).toFixed(2)}B`;
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${Math.round(v)}`;
}

export function RotationRadarView({ data, loading, error, onRefresh, onOpenEmbedForMint }) {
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
        <RefreshCw className="mx-auto h-6 w-6 animate-spin text-[#0F766E]" />
        <p className="mt-3 font-editorial text-2xl text-[#161412]">
          Loading Solana Sector Rotation &amp; Global Sentiment...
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

  const fg = data.global?.fearAndGreedIndex;
  const maxAbsSector = Math.max(
    5,
    ...(data.sectors || []).map((s) => Math.abs(s.marketCapChange24hPct || 0))
  );

  return (
    <div className="space-y-6">
      {/* Global Sentiment & Macro Strip */}
      <section className="paper-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DFD5] pb-4">
          <div>
            <div className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#0F766E]">
              SOLANA NARRATIVE &amp; SECTOR ROTATION RADAR
            </div>
            <h2 className="mt-1 font-editorial text-3xl text-[#161412]">
              {data.leadingSector
                ? `${data.leadingSector.label} leads 24h rotation (${data.leadingSector.marketCapChange24hPct >= 0 ? '+' : ''}${data.leadingSector.marketCapChange24hPct}%), while ${data.laggingSector?.label || 'laggards'} trails (${data.laggingSector?.marketCapChange24hPct ?? 0}%)`
                : 'Live Crypto Sector Rotation'}
            </h2>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D7CFC3] bg-[#FAF8F4] px-3 py-2 text-xs font-semibold text-[#161412] hover:border-[#161412]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Radar
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-[#ECE6DC] bg-[#FAF8F4] p-3.5">
            <div className="font-mono text-[10px] uppercase text-[#6B645B]">Global Crypto Market Cap</div>
            <div className="mt-1 font-editorial text-3xl text-[#161412]">
              {fmtUsd(data.global?.totalMarketCapUsd)}
            </div>
            <div
              className={`font-mono text-xs font-semibold ${
                (data.global?.marketCapChange24hPct || 0) >= 0 ? 'text-[#0F766E]' : 'text-[#D94E2A]'
              }`}
            >
              {(data.global?.marketCapChange24hPct || 0) >= 0 ? '+' : ''}
              {data.global?.marketCapChange24hPct}% (24h)
            </div>
          </div>

          <div className="rounded-xl border border-[#ECE6DC] bg-[#FAF8F4] p-3.5">
            <div className="font-mono text-[10px] uppercase text-[#6B645B]">24h Global Volume</div>
            <div className="mt-1 font-editorial text-3xl text-[#161412]">
              {fmtUsd(data.global?.totalVolume24hUsd)}
            </div>
            <div className="font-mono text-xs text-[#6B645B]">
              BTC Dom {data.global?.btcDominancePct}%
            </div>
          </div>

          <div className="rounded-xl border border-[#ECE6DC] bg-[#FAF8F4] p-3.5">
            <div className="font-mono text-[10px] uppercase text-[#6B645B]">SOL Market Dominance</div>
            <div className="mt-1 font-editorial text-3xl text-[#0F766E]">
              {data.global?.solDominancePct}%
            </div>
            <div className="font-mono text-xs text-[#6B645B]">Live CoinGecko /global</div>
          </div>

          <div className="rounded-xl border border-[#ECE6DC] bg-[#FAF8F4] p-3.5">
            <div className="font-mono text-[10px] uppercase text-[#6B645B]">CoinGecko Fear &amp; Greed</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-editorial text-3xl text-[#D94E2A]">
                {fg ? fg.value : '—'}
              </span>
              <span className="font-mono text-xs uppercase text-[#5A534B]">
                {fg ? fg.sentiment : 'N/A'}
              </span>
            </div>
            {fg && (
              <div className="mt-2 h-1.5 w-full rounded-full bg-[#E5DFD5] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#D94E2A] via-[#B45309] to-[#0F766E]"
                  style={{ width: `${Math.min(100, Math.max(4, fg.value))}%` }}
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Sector Performance Chart + Cited X Thread Generator */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="paper-card rounded-2xl p-6 lg:col-span-7">
          <div className="flex items-center gap-2 border-b border-[#E5DFD5] pb-3">
            <Compass className="h-4 w-4 text-[#0F766E]" />
            <h3 className="font-editorial text-2xl text-[#161412]">
              24h Sector Performance Leaderboard
            </h3>
          </div>

          <div className="mt-4 space-y-3">
            {(data.sectors || []).map((s) => {
              const positive = s.marketCapChange24hPct >= 0;
              const widthPct = Math.max(8, Math.min(100, (Math.abs(s.marketCapChange24hPct) / maxAbsSector) * 100));
              return (
                <div key={s.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#161412]">{s.label}</span>
                      <span className="font-mono text-[10px] text-[#7A7268]">
                        MCap {fmtUsd(s.marketCapUsd)} · Vol {fmtUsd(s.volume24hUsd)}
                      </span>
                    </div>
                    <span
                      className={`font-mono font-semibold ${
                        positive ? 'text-[#0F766E]' : 'text-[#D94E2A]'
                      }`}
                    >
                      {positive ? '+' : ''}
                      {s.marketCapChange24hPct}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#F1ECE4] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${positive ? 'bg-[#0F766E]' : 'bg-[#D94E2A]'}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Auto-Generated Cited X / Substack Research Thread */}
        <section className="paper-card rounded-2xl p-6 lg:col-span-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-[#E5DFD5] pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#D94E2A]" />
              <h3 className="font-editorial text-2xl text-[#161412]">
                Cited X / Substack Thread
              </h3>
            </div>
            {thread && (
              <button
                type="button"
                onClick={handleCopyThread}
                className="inline-flex items-center gap-1 rounded-md border border-[#D7CFC3] bg-[#FAF8F4] px-2.5 py-1 text-xs font-semibold text-[#161412] hover:border-[#0F766E]"
              >
                {copiedThread ? <CheckCircle2 className="h-3.5 w-3.5 text-[#0F766E]" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedThread ? 'Copied!' : 'Copy All'}
              </button>
            )}
          </div>

          <p className="mt-2.5 text-xs text-[#6B645B]">
            Synthesizes today&apos;s live CoinGecko survival cohorts &amp; sector rotation into a publish-ready 5-post research thread with inline <code>[CG-x]</code> provenance.
          </p>

          <button
            type="button"
            disabled={loadingThread}
            onClick={handleGenerateThread}
            className="mt-3 inline-flex items-center justify-center gap-2 rounded-xl bg-[#161412] px-4 py-2.5 text-xs font-semibold text-[#FAF8F4] transition hover:bg-[#2B2723] disabled:opacity-50"
          >
            <Sparkles className={`h-3.5 w-3.5 ${loadingThread ? 'animate-spin' : ''}`} />
            {loadingThread ? 'Drafting Cited Thread via Gemini 3.5 Flash...' : 'Generate Live Cited Research Thread'}
          </button>

          {threadError && (
            <div className="mt-3 rounded-lg bg-[#D94E2A]/10 p-2.5 text-xs text-[#8F2A11]">
              {threadError}
            </div>
          )}

          {thread?.tweets && (
            <div className="mt-4 space-y-2.5 overflow-y-auto max-h-[360px] pr-1">
              {thread.tweets.map((t, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-[#ECE6DC] bg-[#FAF8F4] p-3 text-xs leading-relaxed text-[#161412]"
                >
                  <p>{t}</p>
                  <div className="mt-1.5 text-right font-mono text-[10px] text-[#7A7268]">
                    {t.length} chars · {thread.model}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Trending Solana Pools + Top Movers + CoinGecko AI Insights */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Trending Solana Pools */}
        <section className="paper-card rounded-2xl p-5">
          <div className="flex items-center gap-2 border-b border-[#E5DFD5] pb-2.5">
            <Flame className="h-4 w-4 text-[#D94E2A]" />
            <h4 className="font-editorial text-xl text-[#161412]">Trending Solana Pools</h4>
          </div>
          <div className="mt-3 space-y-2">
            {(data.trendingSolanaPools || []).slice(0, 6).map((p) => (
              <div
                key={p.poolAddress}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#ECE6DC] bg-[#FAF8F4] px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[#161412] truncate">{p.name}</div>
                  <div className="font-mono text-[10px] text-[#6B645B]">
                    Vol {fmtUsd(p.volume24hUsd)} · Liq {fmtUsd(p.reserveUsd)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenEmbedForMint?.(p.baseTokenMint)}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[#D7CFC3] bg-white px-2 py-1 font-mono text-[10px] font-semibold text-[#161412] hover:border-[#0F766E]"
                >
                  <Code2 className="h-3 w-3" />
                  Embed
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Top 24h Gainers & Losers */}
        <section className="paper-card rounded-2xl p-5">
          <div className="flex items-center gap-2 border-b border-[#E5DFD5] pb-2.5">
            <TrendingUp className="h-4 w-4 text-[#0F766E]" />
            <h4 className="font-editorial text-xl text-[#161412]">24h Market Movers</h4>
          </div>
          <div className="mt-3 space-y-3">
            <div>
              <div className="font-mono text-[10px] uppercase text-[#0F766E] mb-1.5">Top Gainers</div>
              <div className="space-y-1.5">
                {(data.topGainers || []).slice(0, 4).map((g) => (
                  <div key={g.id} className="flex items-center justify-between text-xs font-mono">
                    <span className="font-semibold text-[#161412] truncate">
                      {g.symbol} <span className="font-sans font-normal text-[#6B645B]">{g.name}</span>
                    </span>
                    <span className="text-[#0F766E] font-semibold">+{g.change24hPct}%</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="border-t border-[#E5DFD5] pt-2.5">
              <div className="flex items-center gap-1 font-mono text-[10px] uppercase text-[#D94E2A] mb-1.5">
                <TrendingDown className="h-3 w-3" /> Top Losers
              </div>
              <div className="space-y-1.5">
                {(data.topLosers || []).slice(0, 4).map((l) => (
                  <div key={l.id} className="flex items-center justify-between text-xs font-mono">
                    <span className="font-semibold text-[#161412] truncate">
                      {l.symbol} <span className="font-sans font-normal text-[#6B645B]">{l.name}</span>
                    </span>
                    <span className="text-[#D94E2A] font-semibold">{l.change24hPct}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* CoinGecko AI Coin Insights */}
        <section className="paper-card rounded-2xl p-5">
          <div className="flex items-center gap-2 border-b border-[#E5DFD5] pb-2.5">
            <Newspaper className="h-4 w-4 text-[#B45309]" />
            <h4 className="font-editorial text-xl text-[#161412]">CoinGecko AI Coin Insights</h4>
          </div>
          <div className="mt-3 space-y-2.5">
            {(data.catalysts || []).slice(0, 5).map((cat, idx) => (
              <div key={idx} className="border-b border-[#ECE6DC] pb-2.5 last:border-0 last:pb-0">
                <div className="text-xs font-semibold text-[#161412] leading-snug">{cat.title}</div>
                <div className="mt-1 font-mono text-[10px] text-[#7A7268] uppercase">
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
