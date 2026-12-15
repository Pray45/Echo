import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'echoSideNotes';

function makeNoteId() {
  return `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function sortNotes(notes) {
  return [...notes].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) {
      return a.pinned ? -1 : 1;
    }
    return (b.updatedAt || 0) - (a.updatedAt || 0);
  });
}

export function useSideNotes() {
  const [notes, setNotes] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    const load = () => {
      try {
        if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
          chrome.storage.local.get([STORAGE_KEY], (res) => {
            if (!active) return;
            if (Array.isArray(res?.[STORAGE_KEY])) {
              setNotes(sortNotes(res[STORAGE_KEY]));
            }
            setLoaded(true);
          });
        } else {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) setNotes(sortNotes(parsed));
          }
          setLoaded(true);
        }
      } catch (err) {
        console.warn('Side notes load failed', err);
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
        chrome.storage.local.set({ [STORAGE_KEY]: notes });
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
      }
    } catch (err) {
      console.warn('Side notes save failed', err);
    }
  }, [notes, loaded]);

  const createNote = useCallback((initial = {}) => {
    const now = Date.now();
    const note = {
      id: makeNoteId(),
      title: typeof initial.title === 'string' ? initial.title : '',
      content: typeof initial.content === 'string' ? initial.content : '',
      pinned: Boolean(initial.pinned),
      createdAt: now,
      updatedAt: now,
    };
    setNotes((prev) => sortNotes([note, ...prev]));
    return note;
  }, []);

  const updateNote = useCallback((id, patch) => {
    setNotes((prev) => {
      const updated = prev.map((note) => {
        if (note.id !== id) return note;
        return {
          ...note,
          ...patch,
          updatedAt: Date.now(),
        };
      });
      return sortNotes(updated);
    });
  }, []);

  const deleteNote = useCallback((id) => {
    setNotes((prev) => prev.filter((note) => note.id !== id));
  }, []);

  const togglePin = useCallback((id) => {
    setNotes((prev) => {
      const updated = prev.map((note) =>
        note.id === id ? { ...note, pinned: !note.pinned } : note
      );
      return sortNotes(updated);
    });
  }, []);

  return {
    notes,
    loaded,
    createNote,
    updateNote,
    deleteNote,
    togglePin,
  };
}
