import React, { useEffect, useState, useRef, useCallback } from 'react';

// Unified search box pulling from history, bookmarks, top sites.
// Requires permissions: history, bookmarks, topSites (added in manifest).
export default function SearchBox({ className = '', onSuggestionsVisibilityChange }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef({});

  // Debounce logic
  const debounce = (fn, ms = 160) => {
    let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  };

  // Load deterministic suggestions for a non-empty query
  const fetchData = useCallback(async (q) => {
    if (!q) {
      // When query is cleared we don't instantly close; random suggestions handler will populate if focused.
      setSuggestions([]);
      setActive(-1);
      if (document.activeElement === inputRef.current) {
        // trigger random load lazily
        loadRandomSuggestionsRef.current?.();
      } else {
        setOpen(false);
      }
      return;
    }

    const lower = q.toLowerCase();
    const results = [];

    // 1. History
    try {
      const historyItems = await chrome.history.search({ text: q, maxResults: 50 });
      for (const item of historyItems) {
        if (item.url && item.title) {
          results.push({ type: 'history', title: item.title, url: item.url, score: item.visitCount || 0 });
        }
      }
    } catch (e) { /* ignore */ }

    // 2. Bookmarks (recursive)
    try {
      const traverse = (nodes) => {
        for (const n of nodes) {
          if (n.url) {
            results.push({ type: 'bookmark', title: n.title || n.url, url: n.url, score: 100 });
          }
          if (n.children) traverse(n.children);
        }
      };
      const roots = await chrome.bookmarks.getTree();
      traverse(roots);
    } catch (e) { /* ignore */ }

    // 3. TopSites
    try {
      if (chrome.topSites) {
        const t = await chrome.topSites.get();
        for (const s of t) {
          results.push({ type: 'top', title: s.title || s.url, url: s.url, score: 80 });
        }
      }
    } catch (e) { /* ignore */ }

    // 4. Open Tabs
    try {
      if (chrome.tabs) {
        const tabs = await chrome.tabs.query({});
        for (const tab of tabs) {
          if (tab.url && !tab.url.startsWith('chrome://')) {
            results.push({ type: 'tab', title: tab.title || tab.url, url: tab.url, score: 120 });
          }
        }
      }
    } catch (e) { /* ignore */ }

    // 5. Recently Closed Sessions
    try {
      if (chrome.sessions) {
        const sessions = await chrome.sessions.getRecentlyClosed({ maxResults: 20 });
        for (const s of sessions) {
          if (s.tab && s.tab.url && !s.tab.url.startsWith('chrome://')) {
            results.push({ type: 'recent', title: s.tab.title || s.tab.url, url: s.tab.url, score: 90 });
          } else if (s.window && s.window.tabs) {
            for (const t of s.window.tabs) {
              if (t.url && !t.url.startsWith('chrome://')) {
                results.push({ type: 'recent', title: t.title || t.url, url: t.url, score: 85 });
              }
            }
          }
        }
      }
    } catch (e) { /* ignore */ }

    // Basic ranking: contains start > contains anywhere > fallback
    const ranked = results
      .filter(r => (r.title && r.title.toLowerCase().includes(lower)) || (r.url && r.url.toLowerCase().includes(lower)))
      .map((r, idx) => {
        const t = (r.title || '').toLowerCase();
        const u = (r.url || '').toLowerCase();
        let bonus = 0;
        if (t.startsWith(lower) || u.startsWith(lower)) bonus += 140;
        else if (t.includes(lower) || u.includes(lower)) bonus += 50;
        // Slight deterministic tie-breaker using original index
        return { ...r, score: r.score + bonus - idx * 0.5 };
      })
      .sort((a,b) => b.score - a.score)
  .slice(0, 120); // expanded cap to include broader browser sources

    setSuggestions(ranked);
    setOpen(ranked.length > 0);
    setActive(-1);
  }, []);

  // Random suggestions cache + loader (similar to Google's empty box trending/randomized items)
  const randomCacheRef = useRef({ time: 0, items: [] });
  const loadRandomSuggestionsRef = useRef(null);

  loadRandomSuggestionsRef.current = async () => {
    const now = Date.now();
    // Refresh cache every 90 seconds
    if (now - randomCacheRef.current.time > 90_000) {
      const pool = [];
      try {
        // History (recent)
        const historyItems = await chrome.history.search({ text: '', maxResults: 60 });
        for (const h of historyItems) {
          if (h.url && h.title) pool.push({ title: h.title, url: h.url });
        }
      } catch (e) { /* ignore */ }
      try {
        // Top sites
        if (chrome.topSites) {
          const tops = await chrome.topSites.get();
            for (const t of tops) if (t.url) pool.push({ title: t.title || t.url, url: t.url });
        }
      } catch (e) { /* ignore */ }
      try {
        // Bookmarks (shallow traversal to avoid huge trees)
        const traverse = (nodes, depth = 0) => {
          if (depth > 3) return;
          for (const n of nodes) {
            if (n.url) pool.push({ title: n.title || n.url, url: n.url });
            if (n.children) traverse(n.children, depth + 1);
          }
        };
        const roots = await chrome.bookmarks.getTree();
        traverse(roots);
      } catch (e) { /* ignore */ }
      randomCacheRef.current = { time: now, items: pool };
    }
    const poolItems = randomCacheRef.current.items;
    if (!poolItems.length) return;
    // Random unique selection (up to 3 to match existing limit)
    const picked = [];
    const used = new Set();
    while (picked.length < 3 && used.size < poolItems.length) {
      const idx = Math.floor(Math.random() * poolItems.length);
      if (used.has(idx)) continue;
      used.add(idx);
      picked.push({ ...poolItems[idx], random: true });
    }
    setSuggestions(picked);
    setActive(-1);
    setOpen(true);
  };

  const debouncedFetch = useCallback(debounce(fetchData, 180), [fetchData]);

  useEffect(() => { debouncedFetch(query); }, [query, debouncedFetch]);

  // Notify parent when visibility changes
  useEffect(() => {
    if (typeof onSuggestionsVisibilityChange === 'function') {
      onSuggestionsVisibilityChange(open && suggestions.length > 0);
    }
  }, [open, suggestions.length, onSuggestionsVisibilityChange]);

  // Close on outside click
  useEffect(() => {
    const onDoc = (e) => {
      if (!boxRef.current || boxRef.current.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', onDoc);
    return () => document.removeEventListener('pointerdown', onDoc);
  }, []);

  const visit = (url) => {
    if (!url) return;
    window.open(url, '_blank');
    setOpen(false);
  };

  const onKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive(a => Math.min(a + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(a => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      if (active >= 0 && suggestions[active]) visit(suggestions[active].url);
      else if (query.trim()) {
        // fallback web search
        const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query.trim())}`;
        window.open(searchUrl, '_blank');
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div ref={boxRef} className={`pointer-events-auto relative inline-block w-full max-w-[30rem] ${className}`}>
      <div className="relative group">
        {/* Modern glassmorphism container */}
        <div className="relative bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.3)] transition-all duration-300 group-focus-within:bg-white/15 group-focus-within:border-white/30 group-focus-within:shadow-[0_12px_40px_rgba(0,0,0,0.4)]">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => {
              if (!query) {
                loadRandomSuggestionsRef.current?.();
              } else if (suggestions.length) {
                setOpen(true);
              }
            }}
            onKeyDown={onKey}
            placeholder="Search history, bookmarks, web..."
            className="w-full px-6 py-4 bg-transparent border-0 outline-none text-base text-white placeholder-white/50 tracking-wide font-light rounded-2xl"
          />
          
          {/* Search icon */}
          <div className="absolute right-6 top-1/2 -translate-y-1/2 text-white/40 group-focus-within:text-white/70 transition-colors duration-300">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/>
              <path d="m21 21-4.35-4.35"/>
            </svg>
          </div>
        </div>
      </div>
      {open && suggestions.length > 0 && (
        <div className="absolute left-0 top-full w-full mt-3 z-50 max-h-80 overflow-y-auto bg-black/40 backdrop-blur-xl border border-white/20 rounded-2xl shadow-[0_12px_48px_rgba(0,0,0,0.4)] p-2">
          <div className="space-y-1">
            {suggestions.map((s, i) => {
              let primary = null;
              let altHost = null;
              try {
                const u = new URL(s.url);
                altHost = u.hostname;
                primary = `https://www.google.com/s2/favicons?sz=32&domain=${u.hostname}`;
              } catch { /* ignore */ }
              return (
                <button
                  key={(s.url || s.title) + i}
                  onClick={() => visit(s.url)}
                  className={`w-full text-left flex items-center gap-4 text-sm px-4 py-3 rounded-xl transition-all duration-200 ${
                    i === active 
                      ? 'bg-white/20 border-white/30 shadow-lg' 
                      : 'hover:bg-white/10 hover:border-white/20'
                  } border border-transparent`}
                >
                  <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 bg-white/15 backdrop-blur-sm flex items-center justify-center text-xs font-medium text-white/80 shadow-sm">
                    {primary ? (
                      <img
                        src={primary}
                        alt=""
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          if (!altHost) return;
                          if (!e.currentTarget.dataset.fallback) {
                            e.currentTarget.dataset.fallback = 'ddg';
                            e.currentTarget.src = `https://icons.duckduckgo.com/ip3/${altHost}.ico`;
                          } else {
                            const parent = e.currentTarget.parentElement;
                            if (parent) parent.innerHTML = `<span style=\"line-height:1; font-size: 14px; font-weight: 600;\">${altHost[0]?.toUpperCase() || '•'}</span>`;
                          }
                        }}
                      />
                    ) : (
                      <span>{(s.title || '•').charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-white/95 truncate font-medium leading-snug mb-1">{s.title}</div>
                    {s.url && <div className="text-white/50 truncate text-xs leading-snug">{s.url}</div>}
                  </div>
                  
                  {/* Type indicator */}
                  <div className="text-xs text-white/40 font-medium uppercase tracking-wider opacity-60">
                    {s.type === 'bookmark' ? '★' : s.type === 'history' ? '🕒' : s.type === 'tab' ? '📑' : s.type === 'top' ? '🔝' : '⏮️'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
