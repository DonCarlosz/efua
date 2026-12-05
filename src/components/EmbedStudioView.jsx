import React, { useEffect, useState } from 'react';
import { CheckCircle2, Code2, Copy, ExternalLink, Search } from 'lucide-react';
import { EmbedWidgetView } from './EmbedWidgetPage.jsx';

export function EmbedStudioView({ presets = [], initialMint = '' }) {
  const [widgetType, setWidgetType] = useState(initialMint ? 'token' : 'survival');
  const [mintInput, setMintInput] = useState(
    initialMint || presets[0]?.mint || 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'
  );
  const [activeMint, setActiveMint] = useState(
    initialMint || presets[0]?.mint || 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialMint) {
      setWidgetType('token');
      setMintInput(initialMint);
      setActiveMint(initialMint);
    }
  }, [initialMint]);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://efua.vercel.app';
  const embedPath =
    widgetType === 'survival'
      ? '/embed/survival'
      : widgetType === 'rotation'
        ? '/embed/rotation'
        : `/embed/token/${encodeURIComponent(activeMint)}`;
  const embedUrl = `${origin}${embedPath}`;
  const iframeSnippet = `<iframe src="${embedUrl}" width="100%" height="${
    widgetType === 'token' ? 370 : 420
  }" style="border:0;border-radius:16px;overflow:hidden;" loading="lazy" title="Efua Live Solana Widget — Data by CoinGecko API"></iframe>`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(iframeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <section className="paper-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DFD5] pb-4">
          <div>
            <div className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#D94E2A]">
              LIVE WRITER &amp; NEWSLETTER EMBED STUDIO
            </div>
            <h2 className="mt-1 font-editorial text-3xl text-[#161412]">
              Drop Live CoinGecko Charts Into Any Substack, Medium, or Research Post
            </h2>
            <p className="mt-1 text-xs text-[#6B645B]">
              Every embed updates live on load and ships with built-in CoinGecko API attribution and RWA-aware safety intelligence.
            </p>
          </div>
        </div>

        {/* Widget Type Switcher */}
        <div className="mt-4 flex flex-wrap gap-2">
          {[
            { id: 'survival', label: 'Launchpad Survival Widget' },
            { id: 'rotation', label: 'Sector Rotation Widget' },
            { id: 'token', label: 'Live Token Intelligence Card' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setWidgetType(opt.id)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                widgetType === opt.id
                  ? 'bg-[#161412] text-[#FAF8F4]'
                  : 'border border-[#D7CFC3] bg-[#FAF8F4] text-[#4A443D] hover:border-[#161412]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Token Picker when Token Card selected */}
        {widgetType === 'token' && (
          <div className="mt-4 space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {presets.map((p) => (
                <button
                  key={p.mint}
                  type="button"
                  onClick={() => {
                    setMintInput(p.mint);
                    setActiveMint(p.mint);
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs transition ${
                    activeMint === p.mint
                      ? 'border-[#0F766E] bg-[#0F766E]/10 font-semibold text-[#0F766E]'
                      : 'border-[#E5DFD5] bg-[#FAF8F4] text-[#5A534B] hover:border-[#161412]'
                  }`}
                >
                  {p.symbol} · <span className="text-[10px] opacity-75">{p.tag}</span>
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (mintInput.trim().length >= 32) setActiveMint(mintInput.trim());
              }}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <input
                type="text"
                value={mintInput}
                onChange={(e) => setMintInput(e.target.value)}
                placeholder="Paste any Solana SPL token mint address..."
                className="flex-1 rounded-xl border border-[#D7CFC3] bg-[#FAF8F4] px-3.5 py-2 font-mono text-xs text-[#161412] focus:border-[#0F766E] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D625B]"
              >
                <Search className="h-3.5 w-3.5" />
                Load Token Card
              </button>
            </form>
          </div>
        )}
      </section>

      {/* Live Preview + Copy-Paste Iframe Snippet */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7">
          <div className="mb-2 flex items-center justify-between font-mono text-[11px] uppercase text-[#6B645B]">
            <span>LIVE INTERACTIVE WIDGET PREVIEW</span>
            <a
              href={embedPath}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[#0F766E] hover:underline"
            >
              Open Standalone Route <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <EmbedWidgetView type={widgetType} mint={activeMint} standalone={false} />
        </div>

        <div className="paper-card rounded-2xl p-5 lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between border-b border-[#E5DFD5] pb-2.5">
            <div className="flex items-center gap-1.5">
              <Code2 className="h-4 w-4 text-[#D94E2A]" />
              <h4 className="font-editorial text-xl text-[#161412]">1-Line Embed Snippet</h4>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-lg bg-[#161412] px-3 py-1.5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#2B2723]"
            >
              {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied!' : 'Copy HTML'}
            </button>
          </div>

          <pre className="overflow-x-auto rounded-xl bg-[#161412] p-3.5 font-mono text-[11px] leading-relaxed text-[#FAF8F4]">
            {iframeSnippet}
          </pre>

          <p className="text-xs leading-relaxed text-[#6B645B]">
            Works in Ghost, Notion, Substack custom HTML blocks, Webflow, and any Markdown blog. Renders directly from live CoinGecko API data with zero API keys exposed in the browser.
          </p>
        </div>
      </div>
    </div>
  );
}
