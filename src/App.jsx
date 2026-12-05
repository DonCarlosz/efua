import React, { useEffect, useState } from 'react';
import { BarChart3, Code2, Compass, Film, Sun } from 'lucide-react';
import { api } from './lib/api.js';
import { AttributionFooter, CoinGeckoBadge } from './components/CoinGeckoAttribution.jsx';
import { SurvivalObservatoryView } from './components/SurvivalObservatoryView.jsx';
import { RotationRadarView } from './components/RotationRadarView.jsx';
import { EmbedStudioView } from './components/EmbedStudioView.jsx';
import { EmbedWidgetView } from './components/EmbedWidgetPage.jsx';
import { BroadcastStudioView } from './components/BroadcastStudioView.jsx';

export default function App() {
  // Detect standalone frameless /embed/* routes for iframe embedding in blogs/Substack
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  if (pathname === '/embed/survival') {
    return <EmbedWidgetView type="survival" standalone />;
  }
  if (pathname === '/embed/rotation') {
    return <EmbedWidgetView type="rotation" standalone />;
  }
  if (pathname.startsWith('/embed/token/')) {
    const mint = decodeURIComponent(pathname.slice('/embed/token/'.length));
    return <EmbedWidgetView type="token" mint={mint} standalone />;
  }

  return <EfuaMainApp />;
}

function EfuaMainApp() {
  const [activeTab, setActiveTab] = useState('survival');
  const [config, setConfig] = useState(null);

  const [survivalData, setSurvivalData] = useState(null);
  const [survivalLoading, setSurvivalLoading] = useState(true);
  const [survivalError, setSurvivalError] = useState('');

  const [rotationData, setRotationData] = useState(null);
  const [rotationLoading, setRotationLoading] = useState(false);
  const [rotationError, setRotationError] = useState('');

  const [embedMint, setEmbedMint] = useState('');
  const [incomingBrief, setIncomingBrief] = useState(null);

  const loadSurvival = async () => {
    setSurvivalLoading(true);
    setSurvivalError('');
    try {
      const data = await api.getSurvival();
      setSurvivalData(data);
    } catch (err) {
      setSurvivalError(err.message || 'Failed to load launchpad survival cohorts.');
    } finally {
      setSurvivalLoading(false);
    }
  };

  const loadRotation = async () => {
    setRotationLoading(true);
    setRotationError('');
    try {
      const data = await api.getRotation();
      setRotationData(data);
    } catch (err) {
      setRotationError(err.message || 'Failed to load Solana sector rotation radar.');
    } finally {
      setRotationLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const briefParam = params.get('brief');
    const embedMintParam = params.get('embedMint');

    if (briefParam) {
      api
        .decodeBrief(briefParam)
        .then((res) => {
          if (res?.brief) {
            setIncomingBrief(res.brief);
            setActiveTab('broadcast');
          }
        })
        .catch(() => {});
    } else if (embedMintParam) {
      setEmbedMint(embedMintParam);
      setActiveTab('embeds');
    }

    api.getConfig().then(setConfig).catch(() => {});
    loadSurvival();
    loadRotation();
  }, []);

  const handleOpenEmbedForMint = (mint) => {
    if (!mint) return;
    setEmbedMint(mint);
    setActiveTab('embeds');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const tabs = [
    { id: 'survival', label: 'Launchpad Survival Observatory', icon: BarChart3 },
    { id: 'rotation', label: 'Sector Rotation & X Threads', icon: Compass },
    { id: 'embeds', label: 'Live Writer Embed Studio', icon: Code2 },
    { id: 'broadcast', label: '60s Broadcast Video Studio', icon: Film },
  ];

  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#161412]">
      {/* Editorial Broadsheet Masthead */}
      <header className="border-b border-[#E5DFD5] bg-white/90 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img src="/efua-icon.svg" alt="Efua Sunburst" className="h-9 w-9 rounded-xl" />
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-editorial text-3xl leading-none tracking-tight text-[#161412]">
                    Efua
                  </h1>
                  <span className="rounded-full border border-[#D94E2A]/30 bg-[#D94E2A]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#D94E2A]">
                    ESAN: LIGHT · CLARITY
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#6B645B]">
                  Solana Launchpad Survival Observatory · Writer Embeds · Automated Broadcast Studio
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="hidden md:inline-flex items-center gap-1.5 font-mono text-[11px] text-[#7A7268]">
                <Sun className="h-3.5 w-3.5 text-[#D94E2A]" />
                {todayLabel}
              </span>
              <CoinGeckoBadge />
            </div>
          </div>

          {/* Editorial Navigation Strip */}
          <nav className="mt-4 flex flex-wrap items-center gap-2 editorial-rule py-2.5">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#161412] text-[#FAF8F4]'
                      : 'text-[#4A443D] hover:bg-[#F1ECE4] hover:text-[#161412]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {activeTab === 'survival' && (
          <SurvivalObservatoryView
            data={survivalData}
            loading={survivalLoading}
            error={survivalError}
            onRefresh={loadSurvival}
            onOpenEmbedForMint={handleOpenEmbedForMint}
            onJumpToBroadcast={() => setActiveTab('broadcast')}
          />
        )}

        {activeTab === 'rotation' && (
          <RotationRadarView
            data={rotationData}
            loading={rotationLoading}
            error={rotationError}
            onRefresh={loadRotation}
            onOpenEmbedForMint={handleOpenEmbedForMint}
          />
        )}

        {activeTab === 'embeds' && (
          <EmbedStudioView
            presets={config?.embedTokenPresets || []}
            initialMint={embedMint}
          />
        )}

        {activeTab === 'broadcast' && (
          <BroadcastStudioView incomingBrief={incomingBrief} />
        )}

        <AttributionFooter disclaimer={config?.computedDisclaimer} />
      </main>
    </div>
  );
}
