import React, { useEffect, useState } from 'react';
import { CheckCircle2, Code2, Copy, ExternalLink, Search } from 'lucide-react';
import { EmbedWidgetView } from './EmbedWidgetPage.jsx';

export function EmbedStudioView({ presets = [], initialWidgetType = 'survival', initialMint = '', onStateChange }) {
  const [widgetType, setWidgetType] = useState(initialMint ? 'token' : initialWidgetType || 'survival');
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
    } else if (initialWidgetType) {
      setWidgetType(initialWidgetType);
    }
  }, [initialMint, initialWidgetType]);

  const selectType = (nextType) => {
    setWidgetType(nextType);
    onStateChange?.({ widgetType: nextType, mint: nextType === 'token' ? activeMint : '' });
  };

  const selectMint = (nextMint) => {
    setMintInput(nextMint);
    setActiveMint(nextMint);
    onStateChange?.({ widgetType: 'token', mint: nextMint });
  };

  const hostedOrigin = 'https://efua-solana-observatory.onrender.com';
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : hostedOrigin;
  const isLocalOrigin = /localhost|127\.0\.0\.1/i.test(currentOrigin);
  const publicEmbedOrigin = isLocalOrigin ? hostedOrigin : currentOrigin;

  const embedPath =
    widgetType === 'survival'
      ? '/embed/survival'
      : widgetType === 'rotation'
        ? '/embed/rotation'
        : `/embed/token/${encodeURIComponent(activeMint)}`;
  const embedUrl = `${publicEmbedOrigin}${embedPath}`;
  const iframeHeight = widgetType === 'token' ? 370 : 420;
  const iframeSnippet = `<iframe src="${embedUrl}" width="100%" height="${iframeHeight}" style="border:0;border-radius:16px;overflow:hidden;" loading="lazy" title="Efua Live Solana Widget | Data by CoinGecko API"></iframe>`;

  const codepenData = JSON.stringify({
    title: 'Efua Live Solana Newsletter Embed Demo (Data by CoinGecko API)',
    description: 'External newsletter page rendering a live auto-updating Efua Solana iframe widget.',
    html: `<main style="max-width:760px;margin:32px auto;padding:0 16px;font-family:Georgia,serif;color:#2b1810;line-height:1.6;">
  <p style="font-family:monospace;font-size:12px;letter-spacing:0.08em;color:#c2410c;text-transform:uppercase;margin:0 0 6px;">Sample External Substack / Research Post</p>
  <h1 style="margin:0 0 10px;font-size:30px;">Live Solana On-Chain Data Embedded Directly Inside an Article</h1>
  <p style="margin:0 0 20px;font-family:system-ui,sans-serif;font-size:14px;color:#6a4537;">
    This external page embeds Efua&apos;s live widget via a single iframe tag. Every metric updates automatically from live CoinGecko API data with zero API keys exposed in the browser.
  </p>
  ${iframeSnippet}
</main>`,
    css: 'body { background: #fffaf6; margin: 0; }',
  });

  const handleCopy = async () => {
    await navigator.clipboard.writeText(iframeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <section className="paper-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0DCD0] pb-4">
          <div>
            <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#C2410C]">
              LIVE WRITER &amp; NEWSLETTER EMBED STUDIO
            </div>
            <h2 className="mt-1 font-editorial text-3xl text-[#3B1F14]">
              Drop Live CoinGecko Charts Into Any Substack, Medium, or Research Post
            </h2>
            <p className="mt-1 text-xs text-[#7C5444]">
              Every embed updates live on load and ships with built-in CoinGecko API attribution and RWA-aware safety intelligence.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {[
            { id: 'survival', label: 'Launchpad Survival Widget' },
            { id: 'rotation', label: 'Sector Rotation Widget' },
            { id: 'token', label: 'Live Token Intelligence Card' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => selectType(opt.id)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                widgetType === opt.id
                  ? 'bg-[#C2410C] text-white'
                  : 'border border-[#F0DCD0] bg-[#FFF8F3] text-[#6A4537] hover:border-[#C2410C]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {widgetType === 'token' && (
          <div className="mt-4 space-y-2.5">
            <div className="flex flex-wrap gap-2">
              {presets.map((p) => (
                <button
                  key={p.mint}
                  type="button"
                  onClick={() => selectMint(p.mint)}
                  className={`rounded-lg border px-3 py-1.5 text-xs transition cursor-pointer ${
                    activeMint === p.mint
                      ? 'border-[#C2410C] bg-[#FFF1E6] font-bold text-[#C2410C]'
                      : 'border-[#F0DCD0] bg-[#FFF8F3] text-[#6A4537] hover:border-[#C2410C]'
                  }`}
                >
                  {p.symbol} · <span className="text-[10px] opacity-80">{p.tag}</span>
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (mintInput.trim().length >= 32) selectMint(mintInput.trim());
              }}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <input
                type="text"
                value={mintInput}
                onChange={(e) => setMintInput(e.target.value)}
                placeholder="Paste any Solana SPL token mint address..."
                className="flex-1 rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] px-4 py-2.5 font-mono text-xs text-[#3B1F14] focus:border-[#C2410C] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#C2410C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#9A3412] cursor-pointer"
              >
                <Search className="h-3.5 w-3.5" />
                Load Token Card
              </button>
            </form>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="mb-2 flex items-center justify-between font-mono text-[11px] uppercase text-[#7C5444]">
            <span>LIVE INTERACTIVE WIDGET PREVIEW</span>
            <a
              href={embedPath}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#C2410C] hover:underline"
            >
              Open Standalone Route <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <EmbedWidgetView type={widgetType} mint={activeMint} standalone={false} />
        </div>

        <div className="paper-card space-y-3.5 rounded-2xl p-5 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#F0DCD0] pb-2.5">
            <div className="flex items-center gap-1.5">
              <Code2 className="h-4 w-4 text-[#C2410C]" />
              <h4 className="font-editorial text-2xl text-[#3B1F14]">1-Line Embed Snippet</h4>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-lg bg-[#C2410C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#9A3412] cursor-pointer"
            >
              {copied ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied!' : 'Copy HTML'}
            </button>
          </div>

          <pre className="overflow-x-auto rounded-xl border border-[#F0DCD0] bg-[#FFF8F3] p-4 font-mono text-[11px] leading-relaxed text-[#3B1F14]">
            {iframeSnippet}
          </pre>

          <form action="https://codepen.io/pen/define" method="POST" target="_blank" className="pt-1">
            <input type="hidden" name="data" value={codepenData} />
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#C2410C]/40 bg-[#FFF1E6] px-4 py-2.5 text-xs font-bold text-[#C2410C] transition hover:bg-[#C2410C] hover:text-white cursor-pointer"
            >
              Test Live Embed on External Page (CodePen)
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </form>

          <p className="text-xs leading-relaxed text-[#7C5444]">
            Works in Ghost, Notion, Substack custom HTML blocks, Webflow, and any Markdown blog. Uses Efua&apos;s public HTTPS embed URL so live widgets render cleanly on third-party websites with zero API keys exposed.
          </p>
        </div>
      </div>
    </div>
  );
}
