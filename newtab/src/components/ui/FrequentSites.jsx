import React, { useEffect, useState, useCallback } from 'react';

/* FrequentSites
   Displays a centered bar of frequently visited / top sites using chrome.topSites.
   Falls back gracefully if the API is unavailable or empty.
*/
export default function FrequentSites({ limit = 20, visible = 6 }) {
  const [sites, setSites] = useState([]); // all fetched top sites (filtered)
  const [loaded, setLoaded] = useState(false);
  const [index, setIndex] = useState(0); // paging offset

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (chrome?.topSites?.get) {
          chrome.topSites.get(list => {
            if (!active) return;
            if (Array.isArray(list) && list.length) {
              const filtered = list
                .filter(s => !s.url.startsWith('chrome://'))
                .slice(0, limit);
              setSites(filtered);
            }
            setLoaded(true);
          });
        } else {
          setLoaded(true);
        }
      } catch (e) {
        console.warn('FrequentSites load failed', e);
        setLoaded(true);
      }
    }
    load();
    return () => { active = false; };
  }, [limit]);

  function domainFromUrl(url) {
    try { return new URL(url).hostname.replace(/^www\./,''); } catch { return url; }
  }

  const showLoading = !loaded && sites.length === 0;
  const showEmpty = loaded && sites.length === 0;

  const maxIndex = Math.max(0, sites.length - visible);
  const canPrev = index > 0;
  const canNext = index < maxIndex;

  // Clamp index ONLY when sites or visible changes to avoid repeated adjustments in render cycles.
  useEffect(() => {
    setIndex(i => Math.min(Math.max(0, i), maxIndex));
  }, [sites, visible, maxIndex]);

  const paged = sites.slice(index, index + visible);

  const goPrev = useCallback(() => { if (canPrev) setIndex(i => Math.max(0, i - visible)); }, [canPrev, visible]);
  const goNext = useCallback(() => { if (canNext) setIndex(i => Math.min(maxIndex, i + visible)); }, [canNext, maxIndex, visible]);

  if (showLoading) {
    return (
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[9000] pointer-events-none">
        <div className="px-4 py-2 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 text-[11px] text-white/50 tracking-wide">Loading sites…</div>
      </div>
    );
  }

  if (showEmpty) return null;

  return (
    <div className="fixed top-2 sm:top-3 md:top-4 left-1/2 -translate-x-1/2 z-[9000] pointer-events-none max-w-[98vw]">
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Prev button */}
        {sites.length > visible && (
          <button
            onClick={goPrev}
            disabled={!canPrev}
            className={`clove-surface pointer-events-auto w-8 h-12 md:w-[2.1rem] md:h-[3rem] rounded-xl flex items-center justify-center border bg-neutral-900/60 backdrop-blur-xl transition text-white/60 hover:text-white/90 hover:bg-neutral-800/70 active:scale-95 ${canPrev ? 'border-white/15 hover:border-white/30' : 'opacity-30 border-white/10 cursor-default'}`}
            aria-label="Previous sites"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
        )}
        <div className="clove-surface flex items-stretch gap-1.5 px-1.5 sm:px-2 py-1 rounded-2xl bg-neutral-900/65 backdrop-blur-xl border border-white/15 shadow-[0_4px_24px_-6px_rgba(0,0,0,0.55)] pointer-events-auto">
          {paged.map(site => {
            const d = domainFromUrl(site.url);
            const favicon = `https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(d)}`;
            return (
              <button
                key={site.url}
                onClick={() => window.open(site.url, '_blank')}
                className="group relative flex flex-col items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-xl hover:bg-white/10 active:scale-[0.96] transition select-none"
                title={site.title || d}
              >
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-white/10 flex items-center justify-center overflow-hidden mb-1 ring-1 ring-white/10 group-hover:ring-white/25 transition">
                  <img src={favicon} alt="" className="w-4 h-4 sm:w-5 sm:h-5 opacity-80 group-hover:opacity-100 transition" loading="lazy" />
                </div>
                <span className="text-[9px] sm:text-[10px] leading-tight text-white/60 group-hover:text-white/90 line-clamp-2 text-center px-1 max-w-full">
                  {d.split('.')[0].length > 10 ? d.slice(0,10) + '…' : d.split('.')[0]}
                </span>
              </button>
            );
          })}
        </div>
        {/* Next button */}
        {sites.length > visible && (
          <button
            onClick={goNext}
            disabled={!canNext}
            className={`clove-surface pointer-events-auto w-8 h-12 md:w-[2.1rem] md:h-[3rem] rounded-xl flex items-center justify-center border bg-neutral-900/60 backdrop-blur-xl transition text-white/60 hover:text-white/90 hover:bg-neutral-800/70 active:scale-95 ${canNext ? 'border-white/15 hover:border-white/30' : 'opacity-30 border-white/10 cursor-default'}`}
            aria-label="Next sites"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
          </button>
        )}
      </div>
      {sites.length > visible && (
        <div className="mt-0.5 sm:mt-1 text-center text-[9px] tracking-wide text-white/40 select-none">
          {index/visible + 1}/{Math.ceil(sites.length / visible)}
        </div>
      )}
    </div>
  );
}
