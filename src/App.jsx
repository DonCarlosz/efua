import React, { useEffect, useRef, useState } from 'react';
import { BarChart3, Code2, Compass, Film, Sun } from 'lucide-react';
import { api } from './lib/api.js';
import { useLivePolling } from './lib/useLivePolling.js';
import { parseEfuaRoute, syncEfuaUrl } from './lib/router.js';
import { AttributionFooter, CoinGeckoBadge } from './components/CoinGeckoAttribution.jsx';
import { SurvivalObservatoryView } from './components/SurvivalObservatoryView.jsx';
import { RotationRadarView } from './components/RotationRadarView.jsx';
import { EmbedStudioView } from './components/EmbedStudioView.jsx';
import { EmbedWidgetView } from './components/EmbedWidgetPage.jsx';
import { BroadcastStudioView } from './components/BroadcastStudioView.jsx';

export default function App() {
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
  const initialRoute = parseEfuaRoute(window.location.pathname, window.location.search);

  const [activeTab, setActiveTab] = useState(initialRoute.tab);
  const [config, setConfig] = useState(null);

  const [survivalData, setSurvivalData] = useState(null);
  const [survivalLoading, setSurvivalLoading] = useState(true);
  const [survivalError, setSurvivalError] = useState('');
  const [selectedDexId, setSelectedDexId] = useState(initialRoute.dex);

  const [rotationData, setRotationData] = useState(null);
  const [rotationLoading, setRotationLoading] = useState(false);
  const [rotationError, setRotationError] = useState('');

  const [embedType, setEmbedType] = useState(initialRoute.embedType);
  const [embedMint, setEmbedMint] = useState(initialRoute.embedMint);

  const [broadcastAspect, setBroadcastAspect] = useState(initialRoute.aspect);
  const [broadcastVoice, setBroadcastVoice] = useState(initialRoute.voice);
  const [encodedBrief, setEncodedBrief] = useState(initialRoute.brief);
  const [incomingBrief, setIncomingBrief] = useState(null);
  const [cachedStoryboard, setCachedStoryboard] = useState(null);
  const [cachedVoiceBundle, setCachedVoiceBundle] = useState(null);

  const survivalReqRef = useRef(0);
  const rotationReqRef = useRef(0);

  // Normalize legacy deep links (/?brief=... or /?embedMint=...) cleanly
  useEffect(() => {
    if (initialRoute.needsNormalize) {
      syncEfuaUrl(initialRoute, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep browser Back/Forward buttons and full refreshes synced to the exact view
  useEffect(() => {
    const handlePopState = () => {
      const next = parseEfuaRoute(window.location.pathname, window.location.search);
      setActiveTab(next.tab);
      if (next.tab === 'survival') {
        setSelectedDexId(next.dex);
      } else if (next.tab === 'embeds') {
        setEmbedType(next.embedType);
        setEmbedMint(next.embedMint);
      } else if (next.tab === 'broadcast') {
        setBroadcastAspect(next.aspect);
        setBroadcastVoice(next.voice);
        setEncodedBrief(next.brief);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const loadSurvival = async ({ silent = false } = {}) => {
    const reqId = ++survivalReqRef.current;
    if (!silent) {
      setSurvivalLoading(true);
      setSurvivalError('');
    }
    try {
      const data = await api.getSurvival();
      if (reqId !== survivalReqRef.current) return false;
      setSurvivalData(data);
      if (!silent) survivalPoll.markUpdated();
      return true;
    } catch (err) {
      if (reqId !== survivalReqRef.current) return false;
      if (!silent) setSurvivalError(err.message || 'Failed to load launchpad survival cohorts.');
      return false;
    } finally {
      if (!silent && reqId === survivalReqRef.current) {
        setSurvivalLoading(false);
      }
    }
  };

  const loadRotation = async ({ silent = false } = {}) => {
    const reqId = ++rotationReqRef.current;
    if (!silent) {
      setRotationLoading(true);
      setRotationError('');
    }
    try {
      const data = await api.getRotation();
      if (reqId !== rotationReqRef.current) return false;
      setRotationData(data);
      if (!silent) rotationPoll.markUpdated();
      return true;
    } catch (err) {
      if (reqId !== rotationReqRef.current) return false;
      if (!silent) setRotationError(err.message || 'Failed to load Solana sector rotation radar.');
      return false;
    } finally {
      if (!silent && reqId === rotationReqRef.current) {
        setRotationLoading(false);
      }
    }
  };

  const survivalPoll = useLivePolling(() => loadSurvival({ silent: true }), {
    intervalMs: 55_000,
    enabled: activeTab === 'survival' && !survivalLoading,
  });

  const rotationPoll = useLivePolling(() => loadRotation({ silent: true }), {
    intervalMs: 30_000,
    enabled: (activeTab === 'rotation' || activeTab === 'broadcast') && !rotationLoading,
  });

  // Catch-up silent sync whenever the user switches to a tab whose snapshot is > 20s old
  useEffect(() => {
    if (activeTab === 'survival' && survivalPoll.lastUpdatedAt && Date.now() - survivalPoll.lastUpdatedAt > 20_000) {
      survivalPoll.triggerSync();
    } else if (
      (activeTab === 'rotation' || activeTab === 'broadcast') &&
      rotationPoll.lastUpdatedAt &&
      Date.now() - rotationPoll.lastUpdatedAt > 20_000
    ) {
      rotationPoll.triggerSync();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  useEffect(() => {
    if (encodedBrief) {
      api
        .decodeBrief(encodedBrief)
        .then((res) => {
          if (res?.brief) setIncomingBrief(res.brief);
        })
        .catch(() => {});
    }
  }, [encodedBrief]);

  useEffect(() => {
    api.getConfig().then(setConfig).catch(() => {});
    loadSurvival();
    loadRotation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const navigateToTab = (nextTab) => {
    setActiveTab(nextTab);
    syncEfuaUrl({
      tab: nextTab,
      dex: selectedDexId,
      embedType,
      embedMint,
      aspect: broadcastAspect,
      voice: broadcastVoice,
      brief: encodedBrief,
    });
  };

  const handleSelectDex = (nextDex) => {
    setSelectedDexId(nextDex);
    syncEfuaUrl({ tab: 'survival', dex: nextDex }, { replace: true });
  };

  const handleOpenEmbedForMint = (mint) => {
    if (!mint) return;
    setEmbedType('token');
    setEmbedMint(mint);
    setActiveTab('embeds');
    syncEfuaUrl({ tab: 'embeds', embedType: 'token', embedMint: mint });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEmbedStateChange = ({ widgetType, mint }) => {
    setEmbedType(widgetType);
    setEmbedMint(mint);
    syncEfuaUrl({ tab: 'embeds', embedType: widgetType, embedMint: mint }, { replace: true });
  };

  const handleBroadcastPrefsChange = ({ aspect, voice }) => {
    setBroadcastAspect(aspect);
    setBroadcastVoice(voice);
    syncEfuaUrl({ tab: 'broadcast', aspect, voice, brief: encodedBrief }, { replace: true });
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
    <div className="min-h-screen flex flex-col bg-[#FFF8F3] text-[#3B1F14]">
      {/* Warm Sunset Editorial Broadsheet Masthead */}
      <header className="sticky top-0 z-30 border-b border-[#F0DCD0] bg-white/95 backdrop-blur-md">
        <div className="mx-auto w-full max-w-[1440px] px-4 py-4 sm:px-6 lg:px-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img src="/efua-icon.svg" alt="Efua Sunburst" className="h-9 w-9 rounded-xl shadow-xs" />
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-editorial text-3xl leading-none tracking-tight text-[#3B1F14]">
                    Efua
                  </h1>
                  <span className="rounded-full border border-[#F59E0B]/40 bg-[#FFF1E6] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#C2410C]">
                    ESAN: LIGHT · CLARITY
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#7C5444]">
                  Solana Launchpad Survival Observatory · Writer Embeds · Automated Broadcast Studio
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="hidden items-center gap-1.5 font-mono text-[11px] text-[#7C5444] md:inline-flex">
                <Sun className="h-3.5 w-3.5 text-[#F59E0B]" />
                {todayLabel}
              </span>
              <CoinGeckoBadge />
            </div>
          </div>

          <nav className="editorial-rule mt-4 flex flex-wrap items-center gap-2 py-2.5">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => navigateToTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#C2410C] text-white shadow-xs'
                      : 'text-[#6A4537] hover:bg-[#FFF1E6] hover:text-[#3B1F14]'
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

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-6 sm:px-6 lg:px-10">
        {activeTab === 'survival' && (
          <SurvivalObservatoryView
            data={survivalData}
            loading={survivalLoading}
            error={survivalError}
            livePoll={survivalPoll}
            siblingUrls={config?.siblingUrls}
            initialDexId={selectedDexId}
            onSelectDex={handleSelectDex}
            onRefresh={() => loadSurvival({ silent: false })}
            onOpenEmbedForMint={handleOpenEmbedForMint}
            onJumpToBroadcast={() => navigateToTab('broadcast')}
          />
        )}

        {activeTab === 'rotation' && (
          <RotationRadarView
            data={rotationData}
            loading={rotationLoading}
            error={rotationError}
            livePoll={rotationPoll}
            onRefresh={() => loadRotation({ silent: false })}
            onOpenEmbedForMint={handleOpenEmbedForMint}
          />
        )}

        {activeTab === 'embeds' && (
          <EmbedStudioView
            presets={config?.embedTokenPresets || []}
            initialWidgetType={embedType}
            initialMint={embedMint}
            onStateChange={handleEmbedStateChange}
          />
        )}

        {activeTab === 'broadcast' && (
          <BroadcastStudioView
            incomingBrief={incomingBrief}
            liveMarket={rotationData}
            livePoll={rotationPoll}
            initialAspect={broadcastAspect}
            initialVoice={broadcastVoice}
            cachedStoryboard={cachedStoryboard}
            cachedVoiceBundle={cachedVoiceBundle}
            onStoryboardChange={setCachedStoryboard}
            onVoiceBundleChange={setCachedVoiceBundle}
            onPrefsChange={handleBroadcastPrefsChange}
          />
        )}
      </main>

      <AttributionFooter disclaimer={config?.computedDisclaimer} />
    </div>
  );
}
