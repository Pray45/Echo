import { useState, useEffect, useCallback } from 'react';
import { normalizeDockUrl, suggestTitleFromUrl } from '../lib/dockLinks.js';

const STORAGE_KEY = 'echoBookmarkVault';

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function collectDescendantIds(items, folderId) {
  const toDelete = new Set([folderId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const item of items) {
      if (item.parentId && toDelete.has(item.parentId) && !toDelete.has(item.id)) {
        toDelete.add(item.id);
        changed = true;
      }
    }
  }
  return toDelete;
}

export function useBookmarksVault() {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    const load = () => {
      try {
        if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
          chrome.storage.local.get([STORAGE_KEY], (res) => {
            if (!active) return;
            if (Array.isArray(res?.[STORAGE_KEY])) {
              setItems(res[STORAGE_KEY]);
            }
            setLoaded(true);
          });
        } else {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) setItems(parsed);
          }
          setLoaded(true);
        }
      } catch (err) {
        console.warn('Bookmarks vault load failed', err);
        setLoaded(true);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        chrome.storage.local.set({ [STORAGE_KEY]: items });
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      }
    } catch (err) {
      console.warn('Bookmarks vault save failed', err);
    }
  }, [items, loaded]);

  const createFolder = useCallback((name, parentId = null) => {
    const trimmed = (name || '').trim();
    if (!trimmed) return null;
    const folder = {
      id: makeId('fld'),
      type: 'folder',
      name: trimmed,
      parentId: parentId || null,
      expanded: true,
      createdAt: Date.now(),
    };
    setItems((prev) => [...prev, folder]);
    return folder;
  }, []);

  const createSite = useCallback((name, rawUrl, parentId = null) => {
    const url = normalizeDockUrl(rawUrl);
    if (!url) return null;
    const resolvedName = (name || '').trim() || suggestTitleFromUrl(url);
    const site = {
      id: makeId('site'),
      type: 'site',
      name: resolvedName,
      url,
      parentId: parentId || null,
      createdAt: Date.now(),
    };
    setItems((prev) => [...prev, site]);
    return site;
  }, []);

  const updateItem = useCallback((id, patch) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = { ...item };
        if (typeof patch.name === 'string') {
          const trimmed = patch.name.trim();
          if (trimmed) next.name = trimmed;
        }
        if (item.type === 'site' && typeof patch.url === 'string') {
          const normalized = normalizeDockUrl(patch.url);
          if (normalized) next.url = normalized;
        }
        if ('parentId' in patch) {
          // Prevent moving a folder into itself or its own descendant
          if (item.type === 'folder' && patch.parentId) {
            const invalid = collectDescendantIds(prev, item.id);
            if (!invalid.has(patch.parentId)) {
              next.parentId = patch.parentId;
            }
          } else {
            next.parentId = patch.parentId || null;
          }
        }
        return next;
      })
    );
  }, []);

  const deleteItem = useCallback((id) => {
    setItems((prev) => {
      const target = prev.find((x) => x.id === id);
      if (!target) return prev;
      if (target.type === 'folder') {
        const removeIds = collectDescendantIds(prev, id);
        return prev.filter((x) => !removeIds.has(x.id));
      }
      return prev.filter((x) => x.id !== id);
    });
  }, []);

  const toggleFolder = useCallback((id) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id && item.type === 'folder'
          ? { ...item, expanded: !item.expanded }
          : item
      )
    );
  }, []);

  const expandFolder = useCallback((id) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id && item.type === 'folder' ? { ...item, expanded: true } : item
      )
    );
  }, []);

  const setAllExpanded = useCallback((expanded) => {
    setItems((prev) =>
      prev.map((item) => (item.type === 'folder' ? { ...item, expanded } : item))
    );
  }, []);

  return {
    items,
    loaded,
    createFolder,
    createSite,
    updateItem,
    deleteItem,
    toggleFolder,
    expandFolder,
    setAllExpanded,
  };
}
