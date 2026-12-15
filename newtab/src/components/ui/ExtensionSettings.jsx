import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_SETTINGS, useSettings } from '../../hooks/useSettings.js';
import QuickDockEditor from './QuickDockEditor.jsx';

const TABS = [
  { id: 'appearance', label: 'Appearance' },
  { id: 'widgets', label: 'Clock & Widgets' },
  { id: 'dock', label: 'Quick Dock' },
  { id: 'backup', label: 'Backup & Reset' },
];

const THEME_OPTIONS = [
  {
    id: 'mars',
    name: 'Mars',
    subtitle: 'Warm red horizon',
    swatch: 'from-orange-500 via-amber-700 to-stone-900',
  },
  {
    id: 'moon',
    name: 'Moon',
    subtitle: 'Lunar monochrome',
    swatch: 'from-zinc-200 via-zinc-500 to-zinc-900',
  },
  {
    id: 'earth',
    name: 'Earth',
    subtitle: 'Orbital blue & emerald',
    swatch: 'from-sky-400 via-blue-600 to-emerald-900',
  },
  {
    id: 'countdown',
    name: 'Countdown',
    subtitle: 'Focus timer view',
    swatch: 'from-zinc-700 via-zinc-800 to-black',
    isTimer: true,
  },
  {
    id: 'clove',
    name: 'Clove',
    subtitle: 'Valorant slow-motion backdrop',
    swatch: 'from-fuchsia-500 via-purple-700 to-teal-400',
    exclusive: true,
    isClove: true,
  },
  {
    id: 'omen',
    name: 'Omen',
    subtitle: 'Sage & Omen shadow backdrop',
    swatch: 'from-slate-900 via-indigo-950 to-cyan-500',
    exclusive: true,
    isOmen: true,
  },
];

const CLOVE_SPEEDS = [
  { value: 0.35, label: '0.35× Extra Slow' },
  { value: 0.5, label: '0.5× Slow' },
  { value: 0.7, label: '0.7× Gentle' },
  { value: 1, label: '1× Normal' },
];

const OMEN_SPEEDS = [
  { value: 0.5, label: '0.5× Slow' },
  { value: 0.75, label: '0.75× Gentle' },
  { value: 1, label: '1× Normal' },
];

function ToggleRow({ label, description, checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] px-4 py-3 text-left transition cursor-pointer"
    >
      <div className="min-w-0">
        <div className="text-[13px] font-medium text-white/90">{label}</div>
        {description && (
          <div className="text-[11px] text-white/45 mt-0.5 leading-snug">{description}</div>
        )}
      </div>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
          checked
            ? 'bg-emerald-500/85 border-emerald-400/50'
            : 'bg-white/15 border-white/15'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-4.5' : 'translate-x-0.5'
          }`}
        />
      </span>
    </button>
  );
}

function TabIcon({ id }) {
  switch (id) {
    case 'appearance':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-4 h-4 shrink-0">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" />
        </svg>
      );
    case 'widgets':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-4 h-4 shrink-0">
          <rect x="3" y="3" width="8" height="8" rx="2" />
          <rect x="13" y="3" width="8" height="8" rx="2" />
          <rect x="3" y="13" width="8" height="8" rx="2" />
          <rect x="13" y="13" width="8" height="8" rx="2" />
        </svg>
      );
    case 'dock':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-4 h-4 shrink-0">
          <rect x="3" y="14" width="18" height="6" rx="2" />
          <circle cx="8" cy="17" r="1" fill="currentColor" />
          <circle cx="12" cy="17" r="1" fill="currentColor" />
          <circle cx="16" cy="17" r="1" fill="currentColor" />
          <path d="M8 7h8M12 3v8" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-4 h-4 shrink-0">
          <path d="M12 3v12m0 0-4-4m4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" strokeLinecap="round" />
        </svg>
      );
  }
}

export default function ExtensionSettings({ onClose }) {
  const { settings, updateSetting, updateSettings, resetSettings } = useSettings();
  const [activeTab, setActiveTab] = useState('appearance');
  const [confirmReset, setConfirmReset] = useState(false);
  const [backupMessage, setBackupMessage] = useState('');
  const ref = useRef(null);
  const fileInputRef = useRef(null);

  const isChromeSync = typeof chrome !== 'undefined' && Boolean(chrome?.storage?.sync);

  useEffect(() => {
    const handlePointerDown = (e) => {
      if (!ref.current || ref.current.contains(e.target)) return;
      onClose?.();
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const storageBytes = useMemo(() => {
    try {
      return new Blob([JSON.stringify(settings)]).size;
    } catch {
      return JSON.stringify(settings).length;
    }
  }, [settings]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'echo-settings.json';
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage('Exported echo-settings.json');
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setBackupMessage('Invalid settings file format.');
        return;
      }
      const allowedKeys = Object.keys(DEFAULT_SETTINGS);
      const filtered = {};
      for (const key of allowedKeys) {
        if (key in parsed) {
          filtered[key] = parsed[key];
        }
      }
      updateSettings(filtered);
      setBackupMessage('Settings imported successfully.');
    } catch {
      setBackupMessage('Could not parse JSON settings file.');
    }
  };

  const handleConfirmReset = () => {
    resetSettings();
    setConfirmReset(false);
    setBackupMessage('All settings restored to defaults.');
  };

  return (
    <div className="fixed inset-0 z-[12000] flex items-center justify-center p-4">
      <div className="absolute inset-0 backdrop-blur-md bg-black/50" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Echo Settings"
        className="clove-surface relative w-[760px] max-w-[95vw] h-[560px] max-h-[88vh] flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-neutral-900/90 backdrop-blur-2xl shadow-[0_20px_64px_-16px_rgba(0,0,0,0.85)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white/85">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-4 h-4">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 8 18.6a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H2a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 3.6 8a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 8 3.6a1.65 1.65 0 0 0 1-1.51V2a2 2 0 1 1 4 0v.09c0 .67.39 1.27 1 1.51.61.24 1.31.1 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 20.4 8c.67 0 1.27.39 1.51 1H22a2 2 0 0 1 0 4h-.09c-.67 0-1.27.39-1.51 1Z" />
              </svg>
            </div>
            <div>
              <h2 className="text-white font-semibold tracking-wide text-sm">Echo Settings</h2>
              <p className="text-[11px] text-white/45">Customize appearance, widgets, and quick dock</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/10 text-white/70 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/30"
            aria-label="Close settings"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
              <path d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Main Split Layout */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          {/* Sidebar Navigation */}
          <nav
            aria-label="Settings sections"
            className="flex md:flex-col gap-1 p-2.5 md:p-3 border-b md:border-b-0 md:border-r border-white/10 md:w-48 shrink-0 overflow-x-auto md:overflow-x-visible"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12px] font-medium transition whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white/15 text-white border border-white/15 shadow-sm'
                      : 'text-white/60 hover:text-white hover:bg-white/[0.06] border border-transparent'
                  }`}
                >
                  <TabIcon id={tab.id} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Tab Content */}
          <div className="flex-1 min-h-0 overflow-y-auto custom-thin-scrollbar p-5 space-y-6">
            {activeTab === 'appearance' && (
              <>
                <section className="space-y-3">
                  <div>
                    <h3 className="text-xs font-medium uppercase tracking-wide text-white/75">Background Theme</h3>
                    <p className="text-[11px] text-white/45 mt-0.5">Choose a 3D planetary backdrop or focus countdown</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {THEME_OPTIONS.map((theme) => {
                      const selected = settings.planetTheme === theme.id;
                      const cardStyle = selected
                        ? theme.isOmen
                          ? 'border-cyan-400/70 bg-gradient-to-r from-indigo-950/60 to-cyan-500/15 ring-1 ring-cyan-400/35'
                          : theme.exclusive
                          ? 'border-fuchsia-400/70 bg-gradient-to-r from-fuchsia-500/15 to-teal-400/10 ring-1 ring-fuchsia-400/35'
                          : 'border-emerald-400/60 bg-emerald-500/10 ring-1 ring-emerald-400/30'
                        : theme.isOmen
                        ? 'border-cyan-400/25 bg-gradient-to-r from-indigo-950/35 to-cyan-500/[0.06] hover:from-indigo-950/50 hover:to-cyan-500/12'
                        : theme.exclusive
                        ? 'border-fuchsia-400/25 bg-gradient-to-r from-fuchsia-500/[0.06] to-teal-400/[0.05] hover:from-fuchsia-500/12 hover:to-teal-400/10'
                        : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]';

                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => updateSetting('planetTheme', theme.id)}
                          className={`flex items-center gap-3 rounded-xl border p-3 text-left transition cursor-pointer ${cardStyle}`}
                        >
                          <div className={`w-10 h-10 shrink-0 rounded-full bg-gradient-to-br ${theme.swatch} border border-white/20 flex items-center justify-center shadow-inner`}>
                            {theme.isTimer && (
                              <span className="font-mono text-[9px] font-bold text-white/85">00:00</span>
                            )}
                            {theme.isClove && (
                              <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-white drop-shadow">
                                <path d="M12 10.5c-1.5-3.2-5.5-5.5-7.8-4-2 1.3-1.2 4.8 1.5 6.3-2 1.2-2.2 3.8-.5 4.9 1.8 1.1 4.8-.5 6.3-3.2v4.5h1v-4.5c1.5 2.7 4.5 4.3 6.3 3.2 1.7-1.1 1.5-3.7-.5-4.9 2.7-1.5 3.5-5 1.5-6.3-2.3-1.5-6.3.8-7.8 4Z" />
                              </svg>
                            )}
                            {theme.isOmen && (
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" className="w-5 h-5 text-cyan-200 drop-shadow">
                                <path d="M5 18c1.5-7 3.5-12 7-12s5.5 5 7 12" />
                                <path d="M9.5 11.5v3M12 10.5v4M14.5 11.5v3" className="text-cyan-300" />
                              </svg>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[13px] font-medium text-white/95">{theme.name}</span>
                              {theme.exclusive && (
                                <span
                                  className={`text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full border ${
                                    theme.isOmen
                                      ? 'bg-gradient-to-r from-indigo-500/30 to-cyan-500/25 border-cyan-300/35 text-cyan-100'
                                      : 'bg-gradient-to-r from-fuchsia-500/25 to-teal-400/25 border-fuchsia-300/35 text-fuchsia-100'
                                  }`}
                                >
                                  Exclusive
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-white/45 truncate">{theme.subtitle}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {settings.planetTheme === 'omen' && (
                  <section className="rounded-xl border border-cyan-400/20 bg-cyan-500/[0.04] p-4 space-y-2.5">
                    <h3 className="text-xs font-medium uppercase tracking-wide text-cyan-100/80">Omen Playback Speed</h3>
                    <div className="flex flex-wrap gap-2">
                      {OMEN_SPEEDS.map((opt) => {
                        const active = (settings.omenSpeed ?? 1) === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => updateSetting('omenSpeed', opt.value)}
                            className={`px-3 py-1.5 rounded-xl text-[12px] border transition cursor-pointer ${
                              active
                                ? 'bg-white/15 border-cyan-300/50 text-white font-medium'
                                : 'bg-white/[0.03] border-white/10 text-white/65 hover:text-white hover:bg-white/[0.07]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {settings.planetTheme === 'clove' && (
                  <section className="rounded-xl border border-fuchsia-400/20 bg-fuchsia-500/[0.04] p-4 space-y-2.5">
                    <h3 className="text-xs font-medium uppercase tracking-wide text-fuchsia-100/80">Clove Playback Speed</h3>
                    <div className="flex flex-wrap gap-2">
                      {CLOVE_SPEEDS.map((opt) => {
                        const active = (settings.cloveSpeed ?? 0.5) === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => updateSetting('cloveSpeed', opt.value)}
                            className={`px-3 py-1.5 rounded-xl text-[12px] border transition cursor-pointer ${
                              active
                                ? 'bg-white/15 border-fuchsia-300/50 text-white font-medium'
                                : 'bg-white/[0.03] border-white/10 text-white/65 hover:text-white hover:bg-white/[0.07]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {settings.planetTheme === 'countdown' && (
                  <section className="rounded-xl border border-white/10 bg-white/[0.04] p-4 space-y-3">
                    <h3 className="text-xs font-medium uppercase tracking-wide text-white/75">Countdown Target</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="flex flex-col gap-1">
                        <span className="text-[11px] text-white/60">Target Date & Time</span>
                        <input
                          type="datetime-local"
                          value={settings.countdownTarget || ''}
                          onChange={(e) => updateSetting('countdownTarget', e.target.value)}
                          className="bg-neutral-800/90 border border-white/15 rounded-lg px-3 py-2 text-[12px] text-white focus:outline-none focus:ring-2 focus:ring-white/30"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="text-[11px] text-white/60">Label (optional)</span>
                        <input
                          type="text"
                          value={settings.countdownLabel || ''}
                          onChange={(e) => updateSetting('countdownLabel', e.target.value)}
                          placeholder="e.g. Launch Day"
                          className="bg-neutral-800/90 border border-white/15 rounded-lg px-3 py-2 text-[12px] text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-white/30"
                        />
                      </label>
                    </div>
                  </section>
                )}

                <section className="space-y-2.5">
                  <h3 className="text-xs font-medium uppercase tracking-wide text-white/75">Motion & Performance</h3>
                  <ToggleRow
                    label="Reduce motion & animations"
                    description="Disables planet mouse-tracking parallax and subtle motion effects"
                    checked={settings.reduceAnimations}
                    onChange={(val) => updateSetting('reduceAnimations', val)}
                  />
                </section>
              </>
            )}

            {activeTab === 'widgets' && (
              <>
                <section className="space-y-2.5">
                  <h3 className="text-xs font-medium uppercase tracking-wide text-white/75">Clock Display</h3>
                  <ToggleRow
                    label="24-hour clock"
                    description="Display time in 24-hour format instead of 12-hour"
                    checked={settings.clock24h}
                    onChange={(val) => updateSetting('clock24h', val)}
                  />
                  <ToggleRow
                    label="Show seconds"
                    description="Include live seconds in the main clock"
                    checked={settings.clockSeconds}
                    onChange={(val) => updateSetting('clockSeconds', val)}
                  />
                </section>

                <section className="space-y-2.5">
                  <h3 className="text-xs font-medium uppercase tracking-wide text-white/75">Dashboard Widgets</h3>
                  <ToggleRow
                    label="Frequent sites bar"
                    description="Show your top visited sites along the top center"
                    checked={settings.showFrequentSites}
                    onChange={(val) => updateSetting('showFrequentSites', val)}
                  />
                  <ToggleRow
                    label="Daily quote"
                    description="Show an inspirational quote in the top-left corner"
                    checked={settings.showQuote}
                    onChange={(val) => updateSetting('showQuote', val)}
                  />
                  <ToggleRow
                    label="To-do list"
                    description="Show quick tasks directly under the search box"
                    checked={settings.showTodo}
                    onChange={(val) => updateSetting('showTodo', val)}
                  />
                  <ToggleRow
                    label="Mini calendar"
                    description="Show the monthly calendar in the bottom-left corner"
                    checked={settings.showCalendar}
                    onChange={(val) => updateSetting('showCalendar', val)}
                  />
                  <ToggleRow
                    label="Quick Dock"
                    description="Show the floating shortcut dock at the bottom"
                    checked={settings.showDock}
                    onChange={(val) => updateSetting('showDock', val)}
                  />
                  {settings.showDock && (
                    <ToggleRow
                      label="Show edit button on Quick Dock"
                      description="Keep the quick-edit pencil button directly on the dock"
                      checked={settings.showDockEditButton}
                      onChange={(val) => updateSetting('showDockEditButton', val)}
                    />
                  )}
                </section>
              </>
            )}

            {activeTab === 'dock' && (
              <QuickDockEditor listMaxHeightClass="max-h-[220px]" showResetInline />
            )}

            {activeTab === 'backup' && (
              <>
                <section className="space-y-3">
                  <div>
                    <h3 className="text-xs font-medium uppercase tracking-wide text-white/75">Export & Import</h3>
                    <p className="text-[11px] text-white/45 mt-0.5">
                      Save your theme, widget layout, and Quick Dock links as JSON
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleExport}
                      className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white/90 text-[12px] font-medium border border-white/10 transition cursor-pointer"
                    >
                      Export Settings JSON
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white/90 text-[12px] font-medium border border-white/10 transition cursor-pointer"
                    >
                      Import Settings JSON
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/json,.json"
                      onChange={handleImportFile}
                      className="hidden"
                    />
                  </div>
                  {backupMessage && (
                    <p className="text-[12px] text-emerald-300/90">{backupMessage}</p>
                  )}
                </section>

                <section className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-white/70">Sync Backend</span>
                    <span className="text-white/90 font-medium">
                      {isChromeSync ? 'chrome.storage.sync' : 'localStorage (local fallback)'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-white/70">Payload Size</span>
                    <span className="text-white/60 font-mono">
                      {storageBytes} / 8192 bytes
                    </span>
                  </div>
                </section>

                <section className="rounded-xl border border-red-500/25 bg-red-500/[0.06] p-4 space-y-3">
                  <div>
                    <h3 className="text-xs font-medium uppercase tracking-wide text-red-200/90">Reset Settings</h3>
                    <p className="text-[11px] text-red-200/60 mt-0.5">
                      Restores default Mars theme, widget visibility, and default Quick Dock links
                    </p>
                  </div>
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="px-3.5 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-200 border border-red-500/35 text-[12px] font-medium transition cursor-pointer"
                    >
                      Reset All Settings
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleConfirmReset}
                        className="px-3.5 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white text-[12px] font-medium transition cursor-pointer"
                      >
                        Confirm Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white/80 text-[12px] transition cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-white/10 flex justify-between items-center text-[11px] text-white/45 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400/80" />
            <span>Changes saved automatically</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-medium text-[12px] transition cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
