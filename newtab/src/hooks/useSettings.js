import { useState, useEffect, useCallback } from 'react';
import { DEFAULT_DOCK_LINKS } from '../lib/dockLinks.js';

const SETTINGS_EVENT = 'echo:settings-updated';

export const DEFAULT_SETTINGS = {
  planetTheme: 'mars',    // mars | moon | earth | countdown | clove | omen
  colorMode: 'dark',      // dark | light (for mars, moon, earth, countdown)
  cloveSpeed: 0.5,
  omenSpeed: 1,
  profileName: '',
  showQuote: true,
  showCalendar: true,
  showFrequentSites: true,
  showTodo: true,
  showDock: true,
  showDockEditButton: true,
  clock24h: false,
  clockSeconds: false,
  countdownTarget: '',
  countdownLabel: '',
  reduceAnimations: false,
  dockLinks: DEFAULT_DOCK_LINKS,
};

/**
 * Custom hook for managing extension settings
 * Provides settings state and methods to update settings
 * Persists settings in chrome.storage.sync with localStorage fallback
 */
export function useSettings() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  
  const [loaded, setLoaded] = useState(false);

  // Load settings on mount
  useEffect(() => {
    let active = true;
    
    const loadSettings = async () => {
      try {
        if (typeof chrome !== 'undefined' && chrome?.storage?.sync) {
          chrome.storage.sync.get(['extSettings'], (res) => {
            if (!active) return;
            if (res?.extSettings) {
              setSettings(prevSettings => ({ ...prevSettings, ...res.extSettings }));
            }
            setLoaded(true);
          });
        } else {
          const raw = localStorage.getItem('extSettings');
          if (raw) {
            const storedSettings = JSON.parse(raw);
            setSettings(prevSettings => ({ ...prevSettings, ...storedSettings }));
          }
          setLoaded(true);
        }
      } catch (e) {
        console.warn('Settings load failed', e);
        setLoaded(true);
      }
    };

    loadSettings();
    return () => { active = false; };
  }, []);

  // Save settings whenever they change (only after initial load)
  useEffect(() => {
    if (!loaded) return;
    
    const saveSettings = async () => {
      try {
        const toSave = { ...settings };
        if (typeof chrome !== 'undefined' && chrome?.storage?.sync) {
          chrome.storage.sync.set({ extSettings: toSave });
        } else {
          localStorage.setItem('extSettings', JSON.stringify(toSave));
        }
        window.dispatchEvent(new CustomEvent(SETTINGS_EVENT, { detail: toSave }));
      } catch (e) {
        console.warn('Settings save failed', e);
      }
    };

    saveSettings();
  }, [settings, loaded]);

  // Listen for storage changes from other tabs/instances and same-tab hooks
  useEffect(() => {
    const handleLocalSync = (e) => {
      if (e?.detail) {
        setSettings(prevSettings => {
          const next = { ...prevSettings, ...e.detail };
          if (JSON.stringify(prevSettings) === JSON.stringify(next)) return prevSettings;
          return next;
        });
      }
    };
    window.addEventListener(SETTINGS_EVENT, handleLocalSync);

    if (typeof chrome === 'undefined' || !chrome?.storage?.onChanged) {
      return () => window.removeEventListener(SETTINGS_EVENT, handleLocalSync);
    }

    const handleStorageChange = (changes) => {
      if (changes.extSettings?.newValue) {
        setSettings(prevSettings => ({ ...prevSettings, ...changes.extSettings.newValue }));
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => {
      window.removeEventListener(SETTINGS_EVENT, handleLocalSync);
      chrome.storage.onChanged.removeListener(handleStorageChange);
    };
  }, []);

  // Update a specific setting
  const updateSetting = useCallback((key, value) => {
    setSettings(prevSettings => ({ ...prevSettings, [key]: value }));
  }, []);

  // Update multiple settings at once
  const updateSettings = useCallback((newSettings) => {
    setSettings(prevSettings => ({ ...prevSettings, ...newSettings }));
  }, []);

  // Reset all settings to defaults
  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  return {
    settings,
    loaded,
    updateSetting,
    updateSettings,
    resetSettings
  };
}