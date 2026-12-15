import React, { useEffect, useState, useRef, useCallback } from 'react';

const SOURCE_LABELS = {
  tab: { label: 'Tab', cls: 'bg-sky-500/20 text-sky-200 border-sky-400/25' },
  bookmark: { label: 'Bookmark', cls: 'bg-amber-500/20 text-amber-200 border-amber-400/25' },
  history: { label: 'History', cls: 'bg-white/10 text-white/65 border-white/15' },
  top: { label: 'Top', cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/25' },
  recent: { label: 'Closed', cls: 'bg-violet-500/20 text-violet-200 border-violet-400/25' },
};

function SuggestionFavicon({ url, title }) {
  const [stage, setStage] = useState(0);
  let host = '';
  try {
    host = new URL(url).hostname;
  } catch {
    host = '';
  }

  const src =
    stage === 0 && host
      ? `https://www.google.com/s2/favicons?sz=32&domain=${encodeURIComponent(host)}`
      : stage === 1 && host
      ? `https://icons.duckduckgo.com/ip3/${encodeURIComponent(host)}.ico`
      : null;

  if (!src) {
    return (
      <span className="text-[10px] font-semibold text-white/75">
        {(host || title || '•').charAt(0).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      className="w-4 h-4 object-contain rounded-sm"
      onError={() => setStage((s) => s + 1)}
    />
  );
}

// Unified search box pulling from history, bookmarks, top sites, open tabs, and sessions.
export default function SearchBox({ className = '', onSuggestionsVisibilityChange, isClove = false, isOmen = false }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const boxRef = useRef(null);
  const inputRef = useRef(null);
  const itemRefs = useRef([]);

  const debounce = (fn, ms = 160) => {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), ms);
    };
  };

  const randomCacheRef = useRef({ time: 0, items: [] });
  const loadRandomSuggestionsRef = useRef(null);

  loadRandomSuggestionsRef.current = async () => {
    const now = Date.now();
    if (now - randomCacheRef.current.time > 90_000) {
      const pool = [];
      try {
        if (typeof chrome !== 'undefined' && chrome.history) {
          const historyItems = await chrome.history.search({ text: '', maxResults: 60 });
          for (const h of historyItems) {
            if (h.url && h.title) pool.push({ type: 'history', title: h.title, url: h.url });
          }
        }
      } catch { /* ignore */ }
      try {
        if (typeof chrome !== 'undefined' && chrome.topSites) {
          const tops = await chrome.topSites.get();
          for (const t of tops) {
            if (t.url) pool.push({ type: 'top', title: t.title || t.url, url: t.url });
          }
        }
      } catch { /* ignore */ }
      try {
        if (typeof chrome !== 'undefined' && chrome.bookmarks) {
          const traverse = (nodes, depth = 0) => {
            if (depth > 3) return;
            for (const n of nodes) {
              if (n.url) pool.push({ type: 'bookmark', title: n.title || n.url, url: n.url });
              if (n.children) traverse(n.children, depth + 1);
            }
          };
          const roots = await chrome.bookmarks.getTree();
          traverse(roots);
        }
      } catch { /* ignore */ }
      randomCacheRef.current = { time: now, items: pool };
    }

    const poolItems = randomCacheRef.current.items;
    if (!poolItems.length) return;
    const picked = [];
    const used = new Set();
    while (picked.length < 4 && used.size < poolItems.length) {
      const idx = Math.floor(Math.random() * poolItems.length);
      if (used.has(idx)) continue;
      used.add(idx);
      picked.push({ ...poolItems[idx], random: true });
    }
    setSuggestions(picked);
    setActive(-1);
    setOpen(true);
  };

  const fetchData = useCallback(async (q) => {
    if (!q) {
      setSuggestions([]);
      setActive(-1);
      if (document.activeElement === inputRef.current) {
        loadRandomSuggestionsRef.current?.();
      } else {
        setOpen(false);
      }
      return;
    }

    const lower = q.toLowerCase();
    const results = [];

    try {
      if (typeof chrome !== 'undefined' && chrome.history) {
        const historyItems = await chrome.history.search({ text: q, maxResults: 50 });
        for (const item of historyItems) {
          if (item.url && item.title) {
            results.push({ type: 'history', title: item.title, url: item.url, score: item.visitCount || 0 });
          }
        }
      }
    } catch { /* ignore */ }

    try {
      if (typeof chrome !== 'undefined' && chrome.bookmarks) {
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
      }
    } catch { /* ignore */ }

    try {
      if (typeof chrome !== 'undefined' && chrome.topSites) {
        const t = await chrome.topSites.get();
        for (const s of t) {
          results.push({ type: 'top', title: s.title || s.url, url: s.url, score: 80 });
        }
      }
    } catch { /* ignore */ }

    try {
      if (typeof chrome !== 'undefined' && chrome.tabs) {
        const tabs = await chrome.tabs.query({});
        for (const tab of tabs) {
          if (tab.url && !tab.url.startsWith('chrome://')) {
            results.push({ type: 'tab', title: tab.title || tab.url, url: tab.url, score: 120 });
          }
        }
      }
    } catch { /* ignore */ }

    try {
      if (typeof chrome !== 'undefined' && chrome.sessions) {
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
    } catch { /* ignore */ }

    const seenUrls = new Set();
    const ranked = results
      .filter((r) => (r.title && r.title.toLowerCase().includes(lower)) || (r.url && r.url.toLowerCase().includes(lower)))
      .map((r, idx) => {
        const t = (r.title || '').toLowerCase();
        const u = (r.url || '').toLowerCase();
        let bonus = 0;
        if (t.startsWith(lower) || u.startsWith(lower)) bonus += 140;
        else if (t.includes(lower) || u.includes(lower)) bonus += 50;
        return { ...r, score: r.score + bonus - idx * 0.5 };
      })
      .sort((a, b) => b.score - a.score)
      .filter((r) => {
        if (!r.url || seenUrls.has(r.url)) return false;
        seenUrls.add(r.url);
        return true;
      })
      .slice(0, 60);

    setSuggestions(ranked);
    setOpen(ranked.length > 0 || Boolean(q.trim()));
    setActive(-1);
  }, []);

  const debouncedFetch = useCallback(debounce(fetchData, 160), [fetchData]);

  useEffect(() => {
    debouncedFetch(query);
  }, [query, debouncedFetch]);

  useEffect(() => {
    if (typeof onSuggestionsVisibilityChange === 'function') {
      onSuggestionsVisibilityChange(open && (suggestions.length > 0 || Boolean(query.trim())));
    }
  }, [open, suggestions.length, query, onSuggestionsVisibilityChange]);

  // Press '/' outside inputs to focus search
  useEffect(() => {
    const onGlobalKey = (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    document.addEventListener('keydown', onGlobalKey);
    return () => document.removeEventListener('keydown', onGlobalKey);
  }, []);

  // Close on outside click
  useEffect(() => {
    const onDoc = (e) => {
      if (!boxRef.current || boxRef.current.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', onDoc);
    return () => document.removeEventListener('pointerdown', onDoc);
  }, []);

  useEffect(() => {
    if (active >= 0 && itemRefs.current[active]) {
      itemRefs.current[active].scrollIntoView({ block: 'nearest' });
    }
  }, [active]);

  const visit = (url) => {
    if (!url) return;
    window.open(url, '_blank');
    setOpen(false);
  };

  const searchGoogle = () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    window.open(`https://www.google.com/search?q=${encodeURIComponent(trimmed)}`, '_blank');
    setOpen(false);
  };

  const onKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!suggestions.length) return;
      setActive((a) => Math.min(a + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!suggestions.length) return;
      setActive((a) => Math.max(a - 1, -1));
    } else if (e.key === 'Enter') {
      if (active >= 0 && suggestions[active]) visit(suggestions[active].url);
      else searchGoogle();
    } else if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  const showDropdown = open && (suggestions.length > 0 || Boolean(query.trim()));

  return (
    <div ref={boxRef} className={`pointer-events-auto relative w-full ${className}`}>
      <div className="relative group">
        <div
          className={`clove-surface clove-surface-interactive relative flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 backdrop-blur-xl transition-all duration-200 ${
            focused
              ? 'bg-neutral-900/75 border-white/35 shadow-[0_12px_36px_rgba(0,0,0,0.45)] ring-1 ring-white/15'
              : 'bg-neutral-900/45 border-white/20 shadow-[0_8px_24px_rgba(0,0,0,0.3)] hover:bg-neutral-900/60 hover:border-white/30'
          }`}
        >
          {/* Search icon */}
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`shrink-0 transition-colors ${
              isClove
                ? focused ? 'text-teal-300' : 'text-fuchsia-300/80'
                : isOmen
                ? focused ? 'text-cyan-300' : 'text-indigo-300/85'
                : focused ? 'text-white/85' : 'text-white/50'
            }`}
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>

          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => {
              setFocused(true);
              if (!query) {
                loadRandomSuggestionsRef.current?.();
              } else {
                setOpen(true);
              }
            }}
            onBlur={() => setFocused(false)}
            onKeyDown={onKey}
            placeholder="Search web, bookmarks, tabs, history…"
            className="w-full bg-transparent border-0 outline-none text-[13px] text-white placeholder-white/45 tracking-wide"
          />

          {query ? (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSuggestions([]);
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="p-1 rounded-lg text-white/45 hover:text-white hover:bg-white/10 transition"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
              <button
                type="button"
                onClick={searchGoogle}
                aria-label="Search on Google"
                title="Search on Google (Enter)"
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white transition"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </button>
            </div>
          ) : (
            !focused && (
              <kbd
                className={`hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-mono rounded-md shrink-0 border ${
                  isClove
                    ? 'text-teal-200/85 bg-fuchsia-500/15 border-fuchsia-300/25'
                    : isOmen
                    ? 'text-cyan-200/85 bg-cyan-500/15 border-cyan-300/25'
                    : 'text-white/45 bg-white/10 border-white/15'
                }`}
              >
                /
              </kbd>
            )
          )}
        </div>
      </div>

      {showDropdown && (
        <div className="clove-surface absolute left-0 top-full w-full mt-2 z-50 max-h-64 overflow-y-auto custom-thin-scrollbar bg-neutral-900/90 backdrop-blur-2xl border border-white/15 rounded-2xl shadow-[0_16px_48px_rgba(0,0,0,0.6)] p-1.5 space-y-1">
          {query.trim() && (
            <button
              type="button"
              onClick={searchGoogle}
              className="w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 transition"
            >
              <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center shrink-0 text-white/80">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.35-4.35" />
                </svg>
              </div>
              <div className="flex-1 min-w-0 text-[12px] text-white/90 truncate">
                Search Google for <span className="font-semibold text-white">“{query.trim()}”</span>
              </div>
              <span className="text-[10px] text-white/40 font-mono shrink-0">Enter</span>
            </button>
          )}

          {suggestions.map((s, i) => {
            const badge = SOURCE_LABELS[s.type];
            return (
              <button
                key={(s.url || s.title) + i}
                ref={(el) => {
                  itemRefs.current[i] = el;
                }}
                type="button"
                onClick={() => visit(s.url)}
                className={`w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition border ${
                  i === active
                    ? 'bg-white/15 border-white/25 shadow-sm'
                    : 'border-transparent hover:bg-white/[0.08]'
                }`}
              >
                <div className="w-6 h-6 rounded-lg overflow-hidden shrink-0 bg-white/10 border border-white/10 flex items-center justify-center">
                  <SuggestionFavicon url={s.url} title={s.title} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-white/95 truncate font-medium leading-tight text-[12px]">
                    {s.title}
                  </div>
                  {s.url && (
                    <div className="text-white/45 truncate text-[10px] leading-tight mt-0.5">
                      {s.url}
                    </div>
                  )}
                </div>
                {badge && (
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-md border font-medium shrink-0 ${badge.cls}`}>
                    {badge.label}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
