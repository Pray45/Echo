import React, { useMemo, useState, useCallback, useEffect } from 'react';
import PlanetScene from './components/PlanetScene.jsx';
import { FloatingDock } from './components/ui/floating-dock.jsx';
import Clock from './components/ui/Clock.jsx';
import SearchBox from './components/ui/SearchBox.jsx';
import TodoList from './components/ui/TodoList.jsx';
import AccountAvatar from './components/ui/AccountAvatar.jsx';
import ExtensionSettings from './components/ui/ExtensionSettings.jsx';
import DailyQuote from './components/ui/DailyQuote.jsx';
import MiniCalendar from './components/ui/MiniCalendar.jsx';
import FrequentSites from './components/ui/FrequentSites.jsx';

function App() {
  const [planetLoaded, setPlanetLoaded] = useState(false);
  const [iconsRemaining, setIconsRemaining] = useState(6);
  const [searchShowingSuggestions, setSearchShowingSuggestions] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [visibleSites, setVisibleSites] = useState(6); // responsive count for frequent sites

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

  const handleIconDone = useCallback(() => {
    setIconsRemaining((n) => (n > 0 ? n - 1 : 0));
  }, []);

  const appLoading = useMemo(() => {
    return !(planetLoaded && iconsRemaining === 0);
  }, [planetLoaded, iconsRemaining]);

  const dockItems = [
    { title: 'Instagram', href: 'https://instagram.com/', icon: <img alt="Instagram" src="https://cdn.simpleicons.org/instagram/ffffff" className="w-full h-full object-contain" onLoad={handleIconDone} onError={handleIconDone} /> },
    { title: 'ChatGPT', href: 'https://chat.openai.com/', icon: <img alt="ChatGPT" src="https://cdn.simpleicons.org/openai/ffffff" className="w-full h-full object-contain" onLoad={handleIconDone} onError={handleIconDone} /> },
    { title: 'Perplexity', href: 'https://www.perplexity.ai/', icon: <img alt="Perplexity" src="https://cdn.simpleicons.org/perplexity/ffffff" className="w-full h-full object-contain" onLoad={handleIconDone} onError={handleIconDone} /> },
    { title: 'Claude', href: 'https://claude.ai/', icon: <img alt="Claude" src="https://cdn.simpleicons.org/anthropic/ffffff" className="w-full h-full object-contain" onLoad={handleIconDone} onError={handleIconDone} /> },
    { title: 'GitHub', href: 'https://github.com/', icon: <img alt="GitHub" src="https://cdn.simpleicons.org/github/ffffff" className="w-full h-full object-contain" onLoad={handleIconDone} onError={handleIconDone} /> },
    { title: 'YouTube', href: 'https://www.youtube.com/', icon: <img alt="YouTube" src="https://cdn.simpleicons.org/youtube/ffffff" className="w-full h-full object-contain" onLoad={handleIconDone} onError={handleIconDone} /> },
  ];



  return (
    <div className="bg-black text-white overflow-hidden" style={{ margin: 0, padding: 0 }}>
  {/* Daily Quote top-left */}
      <DailyQuote />
      {/* Top center frequent sites (responsive visible count) */}
      <FrequentSites visible={visibleSites} />


      {/* Account avatar top-right */}
      <div className="fixed top-4 right-4 z-[10000] flex items-center gap-3">
        <button
          onClick={() => window.open('https://mail.google.com/', '_blank')}
          title="Gmail"
          className="w-11 h-11 md:w-[2.75rem] md:h-[2.75rem] rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center backdrop-blur-md border border-white/20 shadow-sm transition overflow-hidden"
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
          className="w-11 h-11 md:w-[2.75rem] md:h-[2.75rem] rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center backdrop-blur-md border border-white/20 shadow-sm transition overflow-hidden"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 text-white/85">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 8 18.6a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H2a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 3.6 8a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 8 3.6a1.65 1.65 0 0 0 1-1.51V2a2 2 0 1 1 4 0v.09c0 .67.39 1.27 1 1.51.61.24 1.31.1 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 20.4 8c.67 0 1.27.39 1.51 1H22a2 2 0 0 1 0 4h-.09c-.67 0-1.27.39-1.51 1Z" />
          </svg>
        </button>
        <AccountAvatar />
      </div>
      {/* Left half overlay container for clock + search */}
  <div className="fixed left-0 inset-y-0 w-full md:w-1/2 flex flex-col items-center md:items-center justify-center gap-6 px-4 md:px-6 pointer-events-none" style={{ zIndex: 30 }}>
        <Clock />
        {/* Search + Todo wrapper uses fluid clamp width for various resolutions / zoom levels */}
  <div className="pointer-events-auto flex flex-col gap-2 w-full max-w-[clamp(16.25rem,48vw,33.75rem)]">
          <SearchBox onSuggestionsVisibilityChange={setSearchShowingSuggestions} />
          <div className={`transition-opacity duration-200 ${searchShowingSuggestions ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
            <TodoList />
          </div>
        </div>
      </div>
      
      {/* 3D Scene */}
      <PlanetScene onLoadingChange={handlePlanetLoading} />

  {/* Bottom left mini calendar */}
  <MiniCalendar />

  {/* Bottom center dock - improved centering & spacing */}
      <div className="fixed inset-x-0 bottom-4 flex justify-center pointer-events-none" style={{ zIndex: 9998 }}>
        <div className="pointer-events-auto flex justify-center items-end">
          <FloatingDock
            items={dockItems}
            desktopClassName="shadow-lg shadow-black/40 backdrop-blur-md border border-white/15 bg-neutral-800/55 px-6"
            mobileClassName="shadow-lg shadow-black/40 backdrop-blur-md border border-white/15 bg-neutral-800/70"
          />
        </div>
      </div>


      {/* Settings modal */}
      {showSettings && (
        <ExtensionSettings onClose={() => setShowSettings(false)} />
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