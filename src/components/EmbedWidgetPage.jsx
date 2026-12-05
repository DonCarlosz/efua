import React, { useEffect, useState } from 'react';
import { BadgeCheck, ExternalLink, RefreshCw, ShieldAlert, ShieldCheck, ShieldX } from 'lucide-react';
import { api } from '../lib/api.js';
import { CoinGeckoBadge } from './CoinGeckoAttribution.jsx';

function fmtUsd(n) {
  const v = Number(n || 0);
  if (v >= 1_000_000_000) return `$${(v / 1_000_000_000).toFixed(2)}B`;
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${Math.round(v)}`;
}

/**
 * Clean frameless live widget rendered both inside /embed/* iframe routes
 * and directly inside Efua's Embed Studio preview pane.
 */
export function EmbedWidgetView({ type = 'survival', mint = '', standalone = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setData(null);

    const load = async () => {
      try {
        let res;
        if (type === 'survival') res = await api.getSurvival();
        else if (type === 'rotation') res = await api.getRotation();
        else if (type === 'token' && mint) res = await api.getEmbedToken(mint);
        else throw new Error('Specify a valid Solana token mint address.');
        if (active) setData(res);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load live widget data.');
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [type, mint]);

  const wrapperClass = standalone
    ? 'min-h-screen bg-[#FAF8F4] p-4 flex items-start justify-center'
    : '';

  return (
    <div className={wrapperClass}>
      <div className="w-full max-w-2xl rounded-2xl border border-[#D7CFC3] bg-white p-5 shadow-sm">
        {/* Widget Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE6DC] pb-3">
          <div className="flex items-center gap-2">
            <img src="/efua-icon.svg" alt="Efua" className="h-5 w-5 rounded" />
            <span className="font-editorial text-xl text-[#161412]">
              Efua Live{' '}
              {type === 'survival'
                ? 'Launchpad Survival'
                : type === 'rotation'
                  ? 'Sector Rotation'
                  : 'Solana Token Card'}
            </span>
          </div>
          <CoinGeckoBadge compact />
        </div>

        {loading && (
          <div className="py-10 text-center text-xs text-[#6B645B]">
            <RefreshCw className="mx-auto h-5 w-5 animate-spin text-[#0F766E] mb-2" />
            Fetching live CoinGecko market truth...
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-lg bg-[#D94E2A]/10 p-3 text-xs text-[#8F2A11]">
            {error}
          </div>
        )}

        {/* Type 1: Launchpad Survival Widget */}
        {!loading && !error && type === 'survival' && data && (
          <div className="mt-4 space-y-3">
            <p className="text-xs font-medium text-[#4A443D]">
              {data.empiricalBenchmarks?.headlineInsight}
            </p>
            <div className="space-y-2.5">
              {(data.launchpads || []).slice(0, 5).map((lp) => (
                <div key={lp.dexId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-sans font-semibold text-[#161412]">{lp.name}</span>
                    <span className="text-[#0F766E]">
                      7d Survival: <strong>{lp.metrics.survivalRate7dPct}%</strong> · Fresh:{' '}
                      {lp.metrics.freshAbove10kPct}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#EFEAE2] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0F766E]"
                      style={{ width: `${Math.max(4, lp.metrics.survivalRate7dPct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Type 2: Sector Rotation Widget */}
        {!loading && !error && type === 'rotation' && data && (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FAF8F4] px-3 py-2 font-mono text-xs">
              <span>Global 24h: <strong>{data.global?.marketCapChange24hPct}%</strong></span>
              <span>SOL Dom: <strong>{data.global?.solDominancePct}%</strong></span>
              {data.global?.fearAndGreedIndex && (
                <span>
                  Fear &amp; Greed:{' '}
                  <strong className="text-[#D94E2A]">
                    {data.global.fearAndGreedIndex.value} ({data.global.fearAndGreedIndex.sentiment})
                  </strong>
                </span>
              )}
            </div>
            <div className="space-y-2">
              {(data.sectors || []).slice(0, 6).map((s) => (
                <div key={s.id} className="flex items-center justify-between text-xs border-b border-[#F1ECE4] pb-1.5 last:border-0">
                  <span className="font-medium text-[#161412]">{s.label}</span>
                  <span
                    className={`font-mono font-semibold ${
                      s.marketCapChange24hPct >= 0 ? 'text-[#0F766E]' : 'text-[#D94E2A]'
                    }`}
                  >
                    {s.marketCapChange24hPct >= 0 ? '+' : ''}
                    {s.marketCapChange24hPct}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Type 3: Token Intelligence Card */}
        {!loading && !error && type === 'token' && data && (
          <div className="mt-4 space-y-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-editorial text-2xl text-[#161412]">
                    {data.token?.name} ({data.token?.symbol})
                  </h4>
                  {data.token?.isRwa && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#0F766E]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0F766E]">
                      <BadgeCheck className="h-3 w-3" />
                      VERIFIED RWA · {data.token?.rwaIssuer?.name}
                    </span>
                  )}
                </div>
                <div className="font-mono text-[10px] text-[#7A7268] break-all mt-0.5">
                  {data.mint || data.token?.mint}
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-xs font-bold ${
                  data.assessment?.verdict === 'SAFE'
                    ? 'bg-[#0F766E] text-white'
                    : data.assessment?.verdict === 'CAUTION'
                      ? 'bg-[#B45309] text-white'
                      : 'bg-[#D94E2A] text-white'
                }`}
              >
                {data.assessment?.verdict === 'SAFE' ? (
                  <ShieldCheck className="h-3.5 w-3.5" />
                ) : data.assessment?.verdict === 'CAUTION' ? (
                  <ShieldAlert className="h-3.5 w-3.5" />
                ) : (
                  <ShieldX className="h-3.5 w-3.5" />
                )}
                {data.assessment?.verdict} ({data.assessment?.score}/100)
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 font-mono text-xs">
              <div className="rounded-lg bg-[#FAF8F4] p-2.5">
                <div className="text-[10px] text-[#7A7268]">PRICE</div>
                <div className="mt-0.5 font-semibold text-[#161412]">
                  ${Number(data.market?.priceUsd || 0) < 0.01 ? Number(data.market?.priceUsd || 0).toExponential(2) : Number(data.market?.priceUsd || 0).toFixed(4)}
                </div>
              </div>
              <div className="rounded-lg bg-[#FAF8F4] p-2.5">
                <div className="text-[10px] text-[#7A7268]">LIQUIDITY</div>
                <div className="mt-0.5 font-semibold text-[#161412]">
                  {fmtUsd(data.market?.totalReserveUsd)}
                </div>
              </div>
              <div className="rounded-lg bg-[#FAF8F4] p-2.5">
                <div className="text-[10px] text-[#7A7268]">TOP-10 NON-LP</div>
                <div className="mt-0.5 font-semibold text-[#161412]">
                  {data.security?.top10ExclLpPct}%
                </div>
              </div>
              <div className="rounded-lg bg-[#FAF8F4] p-2.5">
                <div className="text-[10px] text-[#7A7268]">GT SCORE</div>
                <div className="mt-0.5 font-semibold text-[#0F766E]">
                  {data.security?.gtScore ?? 'N/A'}
                </div>
              </div>
            </div>

            {(data.assessment?.plainEnglishSummary || []).length > 0 && (
              <ul className="space-y-1 text-xs leading-relaxed text-[#4A443D] list-disc pl-4">
                {data.assessment.plainEnglishSummary.slice(0, 3).map((line, idx) => (
                  <li key={idx}>{line}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Mandatory Embed Footer Attribution */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#ECE6DC] pt-2.5 text-[10px] text-[#7A7268]">
          <span>Computed by Efua from live CoinGecko API data (not financial advice).</span>
          <a
            href="https://www.coingecko.com/en/api"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:underline"
          >
            Data by CoinGecko API <ExternalLink className="h-2.5 w-2.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
