import React, { useMemo, useState, useCallback, useEffect } from 'react';
import PlanetScene from './components/PlanetScene.jsx';
import CloveScene from './components/CloveScene.jsx';
import OmenScene from './components/OmenScene.jsx';
import CountdownBG from './components/CountdownBG.jsx';
import { FloatingDock } from './components/ui/floating-dock.jsx';
import Clock from './components/ui/Clock.jsx';
import SearchBox from './components/ui/SearchBox.jsx';
import TodoList from './components/ui/TodoList.jsx';
import AccountAvatar from './components/ui/AccountAvatar.jsx';
import ExtensionSettings from './components/ui/ExtensionSettings.jsx';
import QuickDockManager from './components/ui/QuickDockManager.jsx';
import DockIcon from './components/ui/DockIcon.jsx';
import DailyQuote from './components/ui/DailyQuote.jsx';
import MiniCalendar from './components/ui/MiniCalendar.jsx';
import FrequentSites from './components/ui/FrequentSites.jsx';
import { useSettings } from './hooks/useSettings.js';
import { DEFAULT_DOCK_LINKS } from './lib/dockLinks.js';

function App() {
  const [planetLoaded, setPlanetLoaded] = useState(false);
  const [searchShowingSuggestions, setSearchShowingSuggestions] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showDockManager, setShowDockManager] = useState(false);
  const [visibleSites, setVisibleSites] = useState(6); // responsive count for frequent sites
  
  // Use settings hook
  const { settings, loaded: settingsLoaded } = useSettings();

  // Load planet theme from settings
  useEffect(() => {
    // Theme is now handled by the useSettings hook
    console.log('[App] Current settings:', settings);
  }, [settings]);

  // Responsive recalculation based on window width (covers different resolutions & OS scale)
  useEffect(() => {
    function calc() {
      const w = window.innerWidth;
      let v = 6;
      if (w >= 1720) v = 8; // very wide
      else if (w >= 1440) v = 7;
      else if (w >= 1280) v = 6;
      else if (w >= 1100) v = 5;
      else if (w >= 880) v = 4;
      else if (w >= 660) v = 3;
      else v = 2; // narrow desktop windows or high zoom
      setVisibleSites(v);
    }
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);

  const handlePlanetLoading = useCallback((isLoading) => {
    setPlanetLoaded(!isLoading);
  }, []);

  // If theme is 'countdown', show countdown background and no planet/space
  const isCountdownTheme = settings.planetTheme === 'countdown';
  const isCloveTheme = settings.planetTheme === 'clove';
  const isOmenTheme = settings.planetTheme === 'omen';

  const appLoading = useMemo(() => {
    if (!settingsLoaded) return true;
    if (isCountdownTheme) return false;
    return !planetLoaded;
  }, [settingsLoaded, isCountdownTheme, planetLoaded]);

  const dockLinks = useMemo(
    () => (Array.isArray(settings.dockLinks) ? settings.dockLinks : DEFAULT_DOCK_LINKS),
    [settings.dockLinks]
  );

  const dockItems = useMemo(
    () =>
      dockLinks.map((link) => ({
        id: link.id,
        title: link.title,
        href: link.href,
        icon: <DockIcon title={link.title} href={link.href} iconUrl={link.iconUrl} />,
      })),
    [dockLinks]
  );

  return (
  <div data-theme={settings.planetTheme} className="text-white overflow-hidden" style={{ margin: 0, padding: 0, background: isCountdownTheme ? '#18181b' : isCloveTheme ? '#080312' : isOmenTheme ? '#040812' : 'black' }}>
      {/* Countdown background if selected */}
  {/* In countdown theme, render countdown as a normal component above search bar */}
  {isCountdownTheme && null}

      {/* Daily Quote top-left - conditionally rendered */}
      {settings.showQuote && <DailyQuote isClove={isCloveTheme} isOmen={isOmenTheme} />}

      {/* Top center frequent sites (responsive visible count) */}
      {settings.showFrequentSites !== false && <FrequentSites visible={visibleSites} />}

      {/* Account avatar top-right */}
      <div className="fixed top-4 right-4 z-[10000] flex items-center gap-3">
        <button
          onClick={() => window.open('https://mail.google.com/', '_blank')}
          title="Gmail"
          className="clove-surface clove-surface-interactive w-11 h-11 md:w-[2.75rem] md:h-[2.75rem] rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center backdrop-blur-md border border-white/20 shadow-sm transition overflow-hidden"
        >
          <img
            src="https://www.gstatic.com/images/branding/product/1x/gmail_2020q4_48dp.png"
            alt="Gmail"
            className="w-7 h-7 object-contain"
            loading="lazy"
          />
        </button>
        <button
          onClick={() => setShowSettings(true)}
          title="Extension Settings"
          className="clove-surface clove-surface-interactive w-11 h-11 md:w-[2.75rem] md:h-[2.75rem] rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center backdrop-blur-md border border-white/20 shadow-sm transition overflow-hidden"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`w-6 h-6 ${isCloveTheme ? 'text-fuchsia-200' : isOmenTheme ? 'text-cyan-200' : 'text-white/85'}`}>
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 8 18.6a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H2a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 3.6 8a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 8 3.6a1.65 1.65 0 0 0 1-1.51V2a2 2 0 1 1 4 0v.09c0 .67.39 1.27 1 1.51.61.24 1.31.1 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 20.4 8c.67 0 1.27.39 1.51 1H22a2 2 0 0 1 0 4h-.09c-.67 0-1.27.39-1.51 1Z" />
          </svg>
        </button>
        <AccountAvatar isClove={isCloveTheme} isOmen={isOmenTheme} />
      </div>

      {/* Centered SearchBox and TodoList for countdown theme, else normal layout */}
      {isCountdownTheme ? (
        <div className="w-full flex flex-col items-center px-4" style={{ zIndex: 30, position: 'relative', minHeight: '100vh', justifyContent: 'center' }}>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 'min(10vw, 4rem)' }}>
            <CountdownBG
              hideLabel
              targetDate={settings.countdownTarget}
              label={settings.countdownLabel}
            />
          </div>
          <div className="pointer-events-auto flex flex-col gap-3.5 w-full max-w-[27rem]" style={{ marginTop: '2.5rem' }}>
            <SearchBox onSuggestionsVisibilityChange={setSearchShowingSuggestions} />
            {settings.showTodo !== false && (
              <div className={`transition-opacity duration-200 ${searchShowingSuggestions ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
                <TodoList />
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="fixed left-0 inset-y-0 w-full md:w-1/2 flex flex-col items-center md:items-center justify-center gap-6 px-4 md:px-6 pointer-events-none" style={{ zIndex: 30 }}>
          <Clock
            use24Hour={Boolean(settings.clock24h)}
            showSeconds={Boolean(settings.clockSeconds)}
            isClove={isCloveTheme}
            isOmen={isOmenTheme}
          />
          {/* Search + Todo wrapper under the clock */}
          <div className="pointer-events-auto flex flex-col gap-3.5 w-full max-w-[27rem]">
            <SearchBox onSuggestionsVisibilityChange={setSearchShowingSuggestions} isClove={isCloveTheme} isOmen={isOmenTheme} />
            {settings.showTodo !== false && (
              <div className={`transition-opacity duration-200 ${searchShowingSuggestions ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
                <TodoList isClove={isCloveTheme} isOmen={isOmenTheme} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3D / Video Scene - pass settings for mouse tracking control */}
      {isCloveTheme ? (
        <CloveScene
          speed={settings.cloveSpeed ?? 0.5}
          onLoadingChange={handlePlanetLoading}
          reduceAnimations={settings.reduceAnimations}
        />
      ) : isOmenTheme ? (
        <OmenScene
          speed={settings.omenSpeed ?? 1}
          onLoadingChange={handlePlanetLoading}
          reduceAnimations={settings.reduceAnimations}
        />
      ) : !isCountdownTheme && (
        <PlanetScene 
          key={settings.planetTheme} 
          planetTheme={settings.planetTheme} 
          onLoadingChange={handlePlanetLoading}
          reduceAnimations={settings.reduceAnimations}
        />
      )}

      {/* Bottom left mini calendar - conditionally rendered */}
      {settings.showCalendar && <MiniCalendar isClove={isCloveTheme} isOmen={isOmenTheme} />}

      {/* Bottom center dock - improved centering & spacing */}
      {settings.showDock !== false && (
        <div className="fixed inset-x-0 bottom-4 flex justify-center pointer-events-none" style={{ zIndex: 9998 }}>
          <div className="pointer-events-auto flex justify-center items-end">
            <FloatingDock
              items={dockItems}
              isClove={isCloveTheme}
              isOmen={isOmenTheme}
              onEdit={settings.showDockEditButton !== false ? () => setShowDockManager(true) : undefined}
              desktopClassName="clove-surface shadow-lg shadow-black/40 backdrop-blur-md border border-white/15 bg-neutral-800/55 px-6"
              mobileClassName="clove-surface shadow-lg shadow-black/40 backdrop-blur-md border border-white/15 bg-neutral-800/70"
            />
          </div>
        </div>
      )}

      {/* Settings modal */}
      {showSettings && (
        <ExtensionSettings onClose={() => setShowSettings(false)} />
      )}

      {/* Quick Dock manager modal */}
      {showDockManager && (
        <QuickDockManager onClose={() => setShowDockManager(false)} />
      )}

      {/* Global loading overlay (solid black, hides everything except dock) */}
      {appLoading && (
        <div className="fixed inset-0 flex items-center justify-center bg-black" style={{ zIndex: 99999 }}>
          <div className="text-white text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white mx-auto mb-6"></div>
            <p className="text-xl font-light tracking-wider">Loading…</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;