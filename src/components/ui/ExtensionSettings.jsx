import React, { useEffect, useState, useRef } from 'react';

/* ExtensionSettings
   A lightweight settings modal for managing extension preferences.
   Persists settings in chrome.storage.sync (with localStorage fallback).
*/
export default function ExtensionSettings({ onClose }) {
  const [settings, setSettings] = useState({
    planetTheme: 'mars',    // mars | moon
    showQuote: true,
    showCalendar: true,
    reduceAnimations: false,
  });
  const [loaded, setLoaded] = useState(false);
  const ref = useRef(null);

  // Load settings
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        if (chrome?.storage?.sync) {
          chrome.storage.sync.get(['extSettings'], (res) => {
            if (!active) return;
            if (res?.extSettings) setSettings(s => ({ ...s, ...res.extSettings }));
            setLoaded(true);
          });
        } else {
          const raw = localStorage.getItem('extSettings');
            if (raw) setSettings(s => ({ ...s, ...JSON.parse(raw) }));
            setLoaded(true);
        }
      } catch (e) {
        console.warn('Settings load failed', e);
        setLoaded(true);
      }
    };
    load();
    return () => { active = false; };
  }, []);

  // Persist settings (debounced minimal)
  useEffect(() => {
    if (!loaded) return;
    const toSave = { ...settings };
    if (chrome?.storage?.sync) {
      chrome.storage.sync.set({ extSettings: toSave });
    } else {
      localStorage.setItem('extSettings', JSON.stringify(toSave));
    }
  }, [settings, loaded]);

  useEffect(() => {
    const handler = (e) => {
      if (!ref.current || ref.current.contains(e.target)) return;
      onClose?.();
    };
    document.addEventListener('pointerdown', handler);
    return () => document.removeEventListener('pointerdown', handler);
  }, [onClose]);

  const setField = (k, v) => setSettings(s => ({ ...s, [k]: v }));

  return (
    <div className="fixed inset-0 z-[12000] flex items-center justify-center">
      <div className="absolute inset-0 backdrop-blur-md bg-black/40" />
      <div ref={ref} className="relative w-[520px] max-w-[90vw] max-h-[85vh] overflow-hidden rounded-2xl border border-white/15 bg-neutral-900/85 backdrop-blur-2xl shadow-[0_12px_48px_-12px_rgba(0,0,0,0.7)] animate-fadeIn">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h2 className="text-white font-semibold tracking-wide text-sm">Extension Settings</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-white/10 text-white/70 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/30"
              aria-label="Close settings"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4"><path d="M6 18 18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-8 overflow-y-auto custom-scrollbar text-[13px] leading-relaxed">
          {/* Personalization */}
          <section>
            <h3 className="text-white/80 font-medium mb-3 text-xs uppercase tracking-wide">Personalization</h3>
            <div className="grid grid-cols-1 gap-3">
              <div className="flex items-center justify-between gap-4">
                <label className="flex flex-col flex-1 min-w-0">
                  <span className="text-white/70 mb-1">Theme</span>
                  <select
                    value={settings.planetTheme}
                    onChange={e => setField('planetTheme', e.target.value)}
                    className="bg-neutral-800/80 border border-white/15 rounded-lg px-3 py-2 text-white/90 focus:outline-none focus:ring-2 focus:ring-white/30"
                    style={{
                      backgroundColor: '#262626',
                      color: '#ffffff'
                    }}
                  >
                    <option value="mars" style={{ backgroundColor: '#262626', color: '#ffffff' }}>Mars Theme</option>
                    <option value="moon" style={{ backgroundColor: '#262626', color: '#ffffff' }}>Moon Theme</option>
                    <option value="earth" style={{ backgroundColor: '#262626', color: '#ffffff' }}>Earth Theme</option>
                  </select>
                </label>
              </div>
            </div>
          </section>

          {/* Appearance */}
          <section>
            <h3 className="text-white/80 font-medium mb-3 text-xs uppercase tracking-wide">Appearance</h3>
            <div className="grid grid-cols-1 gap-3">
              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  className="mt-1 w-4 h-4 accent-emerald-500/80"
                  checked={settings.reduceAnimations}
                  onChange={e => setField('reduceAnimations', e.target.checked)}
                />
                <span className="text-white/70">Reduce motion & subtle animations</span>
              </label>
            </div>
          </section>

          {/* Panels */}
          <section>
            <h3 className="text-white/80 font-medium mb-3 text-xs uppercase tracking-wide">Panels</h3>
            <div className="space-y-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-1 w-4 h-4 accent-emerald-500/80"
                  checked={settings.showQuote}
                  onChange={e => setField('showQuote', e.target.checked)}
                />
                <span className="text-white/70">Show daily quote</span>
              </label>
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-1 w-4 h-4 accent-emerald-500/80"
                  checked={settings.showCalendar}
                  onChange={e => setField('showCalendar', e.target.checked)}
                />
                <span className="text-white/70">Show mini calendar</span>
              </label>
            </div>
          </section>

          {/* Data */}
          <section>
            <h3 className="text-white/80 font-medium mb-3 text-xs uppercase tracking-wide">Data & Privacy</h3>
            <div className="space-y-3">
              <button
                onClick={() => {
                  if (!confirm('Reset all extension settings to default?')) return;
                  setSettings({ planetTheme: 'mars', showQuote: true, showCalendar: true, reduceAnimations: false });
                }}
                className="px-3 py-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 text-[12px]"
              >Reset Settings</button>
              <div className="text-white/40 text-[11px] leading-relaxed">
                Settings persist via chrome.storage.sync (if available) and fallback to localStorage locally.
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-white/10 flex justify-between items-center text-[11px] text-white/40">
          <div>v1.0 settings</div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white/80 text-[12px]"
            >Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}
