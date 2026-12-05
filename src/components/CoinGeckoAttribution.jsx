import React from 'react';
import { ExternalLink, Sun } from 'lucide-react';

export function CoinGeckoBadge({ compact = false }) {
  return (
    <a
      href="https://www.coingecko.com/en/api"
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/40 bg-[#FFF1E6] px-3 py-1 text-xs font-semibold text-[#C2410C] transition hover:border-[#C2410C]"
    >
      <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
      <span>{compact ? 'CoinGecko API' : 'Data by CoinGecko API'}</span>
      <ExternalLink className="h-3 w-3 opacity-80" />
    </a>
  );
}

export function AttributionFooter({ disclaimer }) {
  return (
    <footer className="mt-12 border-t border-[#F0DCD0] bg-white py-6 text-xs text-[#7C5444]">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <CoinGeckoBadge />
            <a
              href="https://www.geckoterminal.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[#6A4537] underline decoration-[#F0DCD0] underline-offset-2 hover:text-[#3B1F14]"
            >
              On-chain data by CoinGecko API / GeckoTerminal
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <div className="flex items-center gap-1.5 text-[#6A4537]">
            <Sun className="h-3.5 w-3.5 text-[#F59E0B]" />
            <span>Efua (Esan: Light / Clarity) · Powered by open-source Qelvo analytics engine</span>
          </div>
        </div>
        <p className="mt-3 max-w-5xl leading-relaxed text-[#7C5444]/90">
          {disclaimer ||
            'Safety verdicts, risk scores, survival grades, and policy decisions are computed by Efua from live CoinGecko API market data and are not official CoinGecko fields or financial advice.'}
        </p>
      </div>
    </footer>
  );
}
