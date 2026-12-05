import React from 'react';
import { ExternalLink, Sun } from 'lucide-react';

export function CoinGeckoBadge({ compact = false }) {
  return (
    <a
      href="https://www.coingecko.com/en/api"
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 rounded-full border border-[#0F766E]/30 bg-[#0F766E]/10 px-3 py-1 text-xs font-semibold text-[#0F766E] transition hover:bg-[#0F766E]/15"
    >
      <span className="h-2 w-2 rounded-full bg-[#0F766E]" />
      <span>{compact ? 'CoinGecko API' : 'Data by CoinGecko API'}</span>
      <ExternalLink className="h-3 w-3 opacity-80" />
    </a>
  );
}

export function AttributionFooter({ disclaimer }) {
  return (
    <footer className="mt-12 border-t border-[#E5DFD5] pt-6 pb-10 text-xs text-[#6B645B]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <CoinGeckoBadge />
          <a
            href="https://www.geckoterminal.com"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[#5A534B] hover:text-[#161412] underline decoration-[#D7CFC3] underline-offset-2"
          >
            On-chain data by CoinGecko API / GeckoTerminal
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <div className="flex items-center gap-1.5 text-[#5A534B]">
          <Sun className="h-3.5 w-3.5 text-[#D94E2A]" />
          <span>Efua (Esan: Light / Clarity) · Powered by open-source Qelvo analytics engine</span>
        </div>
      </div>
      <p className="mt-3 max-w-4xl leading-relaxed text-[#7A7268]">
        {disclaimer ||
          'Safety verdicts, risk scores, survival grades, and policy decisions are computed by Efua from live CoinGecko API market data and are not official CoinGecko fields or financial advice.'}
      </p>
    </footer>
  );
}
