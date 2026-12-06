import React, { useEffect, useRef, useState } from 'react';
import { BarChart3, Code2, Compass, Film, Menu, X } from 'lucide-react';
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
    setMobileMenuOpen(false);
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

  const handleLogoHome = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setMobileMenuOpen(false);
    setActiveTab('survival');
    setSelectedDexId('');
    syncEfuaUrl({ tab: 'survival', dex: '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    { id: 'survival', label: 'Survival', fullLabel: 'Launchpad Survival Observatory', icon: BarChart3 },
    { id: 'rotation', label: 'Rotation', fullLabel: 'Sector Rotation & X Threads', icon: Compass },
    { id: 'embeds', label: 'Embeds', fullLabel: 'Live Writer Embed Studio', icon: Code2 },
    { id: 'broadcast', label: 'Broadcast', fullLabel: '60s Broadcast Video Studio', icon: Film },
  ];

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-[#FFF8F3] text-[#3B1F14]">
      {/* Compact Warm Sunset Editorial Masthead */}
      <header className="sticky top-0 z-30 border-b border-[#F0DCD0] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-[1440px] items-center justify-between gap-2 px-3.5 sm:h-16 sm:px-6 lg:px-10">
          <a
            href="/survival"
            onClick={handleLogoHome}
            className="group flex shrink-0 items-center gap-2.5 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
            title="Return to Efua Survival Observatory"
          >
            <img
              src="/efua-icon.svg"
              alt="Efua"
              className="h-8 w-8 rounded-lg shadow-2xs transition-transform group-hover:scale-[1.03] sm:h-9 sm:w-9"
            />
            <span className="font-editorial text-[26px] leading-none tracking-tight text-[#3B1F14] sm:text-3xl">
              Efua
            </span>
          </a>

          <nav className="hidden items-center rounded-2xl border border-[#F0DCD0] bg-[#FFF8F3] p-1 lg:flex">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => navigateToTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#C2410C] text-white shadow-xs'
                      : 'text-[#6A4537] hover:bg-white hover:text-[#3B1F14]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden sm:block">
              <CoinGeckoBadge compact />
            </div>

            <button
              type="button"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#F0DCD0] bg-white text-[#3B1F14] transition hover:border-[#C2410C] lg:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Clean Collapsible Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#F0DCD0] bg-white px-3.5 py-3 shadow-sm lg:hidden">
            <nav className="grid grid-cols-1 gap-1.5">
              {tabs.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => navigateToTab(t.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-[#C2410C] text-white'
                        : 'bg-[#FFF8F3] text-[#6A4537] hover:bg-[#FFF1E6]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {t.fullLabel}
                  </button>
                );
              })}
            </nav>

            <div className="mt-3 flex items-center justify-end border-t border-[#F0DCD0] pt-3 sm:hidden">
              <CoinGeckoBadge compact />
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-3.5 pt-4 sm:px-6 sm:pt-6 lg:px-10">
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
