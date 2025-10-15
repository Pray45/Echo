import { useState, useEffect, useCallback } from 'react';

/**
 * Custom hook for managing extension settings
 * Provides settings state and methods to update settings
 * Persists settings in chrome.storage.sync with localStorage fallback
 */
export function useSettings() {
  const [settings, setSettings] = useState({
    planetTheme: 'mars',    // mars | moon | earth | countdown
    showQuote: true,
    showCalendar: true,
    reduceAnimations: false,
  });
  
  const [loaded, setLoaded] = useState(false);

  // Load settings on mount
  useEffect(() => {
    let active = true;
    
    const loadSettings = async () => {
      try {
        if (chrome?.storage?.sync) {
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
        if (chrome?.storage?.sync) {
          chrome.storage.sync.set({ extSettings: toSave });
        } else {
          localStorage.setItem('extSettings', JSON.stringify(toSave));
        }
      } catch (e) {
        console.warn('Settings save failed', e);
      }
    };

    saveSettings();
  }, [settings, loaded]);

  // Listen for storage changes from other tabs/instances
  useEffect(() => {
    if (!chrome?.storage?.onChanged) return;

    const handleStorageChange = (changes) => {
      if (changes.extSettings?.newValue) {
        setSettings(prevSettings => ({ ...prevSettings, ...changes.extSettings.newValue }));
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => chrome.storage.onChanged.removeListener(handleStorageChange);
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
    const defaultSettings = {
      planetTheme: 'mars', // or 'countdown' for default countdown
      showQuote: true,
      showCalendar: true,
      reduceAnimations: false,
    };
    setSettings(defaultSettings);
  }, []);

  return {
    settings,
    loaded,
    updateSetting,
    updateSettings,
    resetSettings
  };
}