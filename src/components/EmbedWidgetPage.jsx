import React, { useEffect, useRef, useState } from 'react';
import { BadgeCheck, ExternalLink, RefreshCw, ShieldAlert, ShieldCheck, ShieldX } from 'lucide-react';
import { api } from '../lib/api.js';
import { useLivePolling } from '../lib/useLivePolling.js';
import { CoinGeckoBadge } from './CoinGeckoAttribution.jsx';

function fmtUsd(n) {
  const v = Number(n || 0);
  if (v >= 1_000_000_000) return `$${(v / 1_000_000_000).toFixed(2)}B`;
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${Math.round(v)}`;
}

export function EmbedWidgetView({ type = 'survival', mint = '', standalone = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const reqIdRef = useRef(0);

  const loadWidget = async ({ silent = false } = {}) => {
    const reqId = ++reqIdRef.current;
    if (!silent) {
      setLoading(true);
      setError('');
      setData(null);
    }

    try {
      let res;
      if (type === 'survival') res = await api.getSurvival();
      else if (type === 'rotation') res = await api.getRotation();
      else if (type === 'token' && mint) res = await api.getEmbedToken(mint);
      else throw new Error('Specify a valid Solana token mint address.');
      if (reqId !== reqIdRef.current) return false;
      setData(res);
      if (!silent) livePoll.markUpdated();
      return true;
    } catch (err) {
      if (reqId !== reqIdRef.current) return false;
      if (!silent) setError(err.message || 'Failed to load live widget data.');
      return false;
    } finally {
      if (!silent && reqId === reqIdRef.current) {
        setLoading(false);
      }
    }
  };

  const pollMs = type === 'survival' ? 55_000 : 30_000;
  const livePoll = useLivePolling(() => loadWidget({ silent: true }), {
    intervalMs: pollMs,
    enabled: !loading && (type !== 'token' || Boolean(mint)),
  });

  useEffect(() => {
    loadWidget({ silent: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, mint]);

  const wrapperClass = standalone
    ? 'min-h-screen bg-[#FFF8F3] p-4 flex items-start justify-center'
    : '';

  return (
    <div className={wrapperClass}>
      <div className="w-full rounded-2xl border border-[#F0DCD0] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0DCD0] pb-3">
          <div className="flex items-center gap-2">
            <img src="/efua-icon.svg" alt="Efua" className="h-5 w-5 rounded" />
            <span className="font-editorial text-xl text-[#3B1F14]">
              Efua Live{' '}
              {type === 'survival'
                ? 'Launchpad Survival'
                : type === 'rotation'
                  ? 'Sector Rotation'
                  : 'Solana Token Card'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F766E]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0F766E]">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0F766E] opacity-65" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#0F766E]" />
              </span>
              Live
            </span>
          </div>
          <CoinGeckoBadge compact />
        </div>

        {loading && (
          <div className="py-10 text-center text-xs text-[#7C5444]">
            <RefreshCw className="mx-auto mb-2 h-5 w-5 animate-spin text-[#C2410C]" />
            Fetching live CoinGecko market truth...
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-lg bg-[#C2410C]/10 p-3 text-xs text-[#9A3412]">
            {error}
          </div>
        )}

        {!loading && !error && type === 'survival' && data && (
          <div className="mt-4 space-y-3">
            <p className="text-xs font-medium text-[#6A4537]">
              {data.empiricalBenchmarks?.headlineInsight}
            </p>
            <div className="space-y-2.5">
              {(data.launchpads || []).slice(0, 5).map((lp) => (
                <div key={lp.dexId} className="space-y-1">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="font-sans font-bold text-[#3B1F14]">{lp.name}</span>
                    <span className="text-[#0F766E]">
                      7d Survival: <strong>{lp.metrics.survivalRate7dPct}%</strong> · Fresh:{' '}
                      {lp.metrics.freshAbove10kPct}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#FFF1E6]">
                    <div
                      className="h-full rounded-full bg-[#C2410C] transition-all duration-500"
                      style={{ width: `${Math.max(4, lp.metrics.survivalRate7dPct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && !error && type === 'rotation' && data && (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FFF8F3] px-3 py-2 font-mono text-xs">
              <span>Global 24h: <strong>{data.global?.marketCapChange24hPct}%</strong></span>
              <span>SOL Dom: <strong>{data.global?.solDominancePct}%</strong></span>
              {data.global?.fearAndGreedIndex && (
                <span>
                  Fear &amp; Greed:{' '}
                  <strong className="text-[#C2410C]">
                    {data.global.fearAndGreedIndex.value} ({data.global.fearAndGreedIndex.sentiment})
                  </strong>
                </span>
              )}
            </div>
            <div className="space-y-2">
              {(data.sectors || []).slice(0, 6).map((s) => (
                <div key={s.id} className="flex items-center justify-between border-b border-[#FFF1E6] pb-1.5 text-xs last:border-0">
                  <span className="font-semibold text-[#3B1F14]">{s.label}</span>
                  <span
                    className={`font-mono font-bold ${
                      s.marketCapChange24hPct >= 0 ? 'text-[#0F766E]' : 'text-[#C2410C]'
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

        {!loading && !error && type === 'token' && data && (
          <div className="mt-4 space-y-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-editorial text-2xl text-[#3B1F14]">
                    {data.token?.name} ({data.token?.symbol})
                  </h4>
                  {data.token?.isRwa && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#0F766E]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#0F766E]">
                      <BadgeCheck className="h-3 w-3" />
                      VERIFIED RWA · {data.token?.rwaIssuer?.name}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 break-all font-mono text-[10px] text-[#7C5444]">
                  {data.mint || data.token?.mint}
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-xs font-bold ${
                  data.assessment?.verdict === 'SAFE'
                    ? 'bg-[#0F766E] text-white'
                    : data.assessment?.verdict === 'CAUTION'
                      ? 'bg-[#F59E0B] text-white'
                      : 'bg-[#C2410C] text-white'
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

            <div className="grid grid-cols-2 gap-2.5 font-mono text-xs sm:grid-cols-4">
              <div className="rounded-lg bg-[#FFF8F3] p-2.5">
                <div className="text-[10px] text-[#7C5444]">PRICE</div>
                <div className="mt-0.5 font-bold text-[#3B1F14]">
                  ${Number(data.market?.priceUsd || 0) < 0.01 ? Number(data.market?.priceUsd || 0).toExponential(2) : Number(data.market?.priceUsd || 0).toFixed(4)}
                </div>
              </div>
              <div className="rounded-lg bg-[#FFF8F3] p-2.5">
                <div className="text-[10px] text-[#7C5444]">LIQUIDITY</div>
                <div className="mt-0.5 font-bold text-[#3B1F14]">
                  {fmtUsd(data.market?.totalReserveUsd)}
                </div>
              </div>
              <div className="rounded-lg bg-[#FFF8F3] p-2.5">
                <div className="text-[10px] text-[#7C5444]">TOP-10 NON-LP</div>
                <div className="mt-0.5 font-bold text-[#3B1F14]">
                  {data.security?.top10ExclLpPct}%
                </div>
              </div>
              <div className="rounded-lg bg-[#FFF8F3] p-2.5">
                <div className="text-[10px] text-[#7C5444]">GT SCORE</div>
                <div className="mt-0.5 font-bold text-[#0F766E]">
                  {data.security?.gtScore ?? 'N/A'}
                </div>
              </div>
            </div>

            {(data.assessment?.plainEnglishSummary || []).length > 0 && (
              <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-[#6A4537]">
                {data.assessment.plainEnglishSummary.slice(0, 3).map((line, idx) => (
                  <li key={idx}>{line}</li>
                ))}
              </ul>
            )}

            {data.siblingLinks && (
              <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[10px]">
                {data.siblingLinks.talvoPayCheck && (
                  <a
                    href={data.siblingLinks.talvoPayCheck}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#F0DCD0] bg-[#FFF8F3] px-2.5 py-1 font-semibold text-[#0F766E] hover:border-[#0F766E]"
                  >
                    Check in Talvo <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                )}
                {data.siblingLinks.nchedoAudit && (
                  <a
                    href={data.siblingLinks.nchedoAudit}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#F0DCD0] bg-[#FFF8F3] px-2.5 py-1 font-semibold text-[#C2410C] hover:border-[#C2410C]"
                  >
                    Audit in Nchedo <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                )}
                {data.siblingLinks.ojaBacktest && (
                  <a
                    href={data.siblingLinks.ojaBacktest}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#F0DCD0] bg-[#FFF8F3] px-2.5 py-1 font-semibold text-[#B45309] hover:border-[#B45309]"
                  >
                    Backtest in Oja <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0DCD0] pt-2.5 text-[10px] text-[#7C5444]">
          <span>Computed by Efua from live CoinGecko API data (not financial advice).</span>
          <a
            href="https://www.coingecko.com/en/api"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-bold text-[#C2410C] hover:underline"
          >
            Data by CoinGecko API <ExternalLink className="h-2.5 w-2.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
