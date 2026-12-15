import React, { useEffect, useMemo, useRef, useState } from 'react';

function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getLocalTimeString(date = new Date()) {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function makeTodoId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `todo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function parseManualDue(raw) {
  if (!raw) return null;
  const s = raw.trim().toLowerCase();
  const now = new Date();
  const m1 = s.match(/^(today|tomorrow)(?:\s+(\d{1,2})(?::(\d{2}))?)?$/);
  if (m1) {
    const base = new Date();
    if (m1[1] === 'tomorrow') base.setDate(base.getDate() + 1);
    const hh = m1[2] ? parseInt(m1[2], 10) : 9;
    const mm = m1[3] ? parseInt(m1[3], 10) : 0;
    base.setHours(hh, mm, 0, 0);
    return { date: getLocalDateString(base), time: getLocalTimeString(base) };
  }
  const m2 = s.match(/^in\s+(\d+)\s*(hour|hours|hr|hrs|minute|minutes|min|mins)$/);
  if (m2) {
    const n = parseInt(m2[1], 10);
    const future = new Date(now);
    if (m2[2].startsWith('h')) future.setHours(future.getHours() + n);
    else future.setMinutes(future.getMinutes() + n);
    return { date: getLocalDateString(future), time: getLocalTimeString(future) };
  }
  const m3 = s.match(/^(\d{4}-\d{2}-\d{2})[t\s](\d{2}:\d{2})$/);
  if (m3) return { date: m3[1], time: m3[2] };
  const m4 = s.match(/^(\d{4}-\d{2}-\d{2})$/);
  if (m4) return { date: m4[1], time: '09:00' };
  return null;
}

function getDueBadgeStyle(dueIso, done) {
  if (!dueIso || done) {
    return 'bg-white/5 border-white/10 text-white/45';
  }
  const dueMs = new Date(dueIso).getTime();
  const nowMs = Date.now();
  if (dueMs < nowMs) {
    return 'bg-rose-500/15 border-rose-400/25 text-rose-200/90';
  }
  if (dueMs - nowMs < 24 * 60 * 60 * 1000) {
    return 'bg-amber-500/15 border-amber-400/25 text-amber-200/90';
  }
  return 'bg-white/10 border-white/15 text-white/65';
}

export default function TodoList({ className = '', isClove = false, isOmen = false }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quickTitle, setQuickTitle] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTodoId, setEditingTodoId] = useState(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formTime, setFormTime] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formDueText, setFormDueText] = useState('');
  const [detailsItem, setDetailsItem] = useState(null);

  const [draggingId, setDraggingId] = useState(null);
  const [placeholderIndex, setPlaceholderIndex] = useState(-1);
  const [dragOffset, setDragOffset] = useState(0);

  const draggingIdRef = useRef(null);
  const draggingIndexRef = useRef(-1);
  const placeholderIndexRef = useRef(-1);
  const dragStartYRef = useRef(0);
  const dragPositionsRef = useRef([]);
  const itemRefs = useRef({});

  // Load persisted todos
  useEffect(() => {
    let cancelled = false;
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.sync) {
        chrome.storage.sync.get(['__todos'], (res) => {
          if (cancelled) return;
          if (Array.isArray(res?.__todos)) setItems(res.__todos);
          setLoading(false);
        });
      } else {
        const raw = localStorage.getItem('__todos');
        if (raw) setItems(JSON.parse(raw));
        setLoading(false);
      }
    } catch (e) {
      console.warn(e);
      setLoading(false);
    }
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist todos
  useEffect(() => {
    if (loading) return;
    const t = setTimeout(() => {
      try {
        if (typeof chrome !== 'undefined' && chrome?.storage?.sync) {
          chrome.storage.sync.set({ __todos: items });
        } else {
          localStorage.setItem('__todos', JSON.stringify(items));
        }
      } catch (e) {
        console.warn(e);
      }
    }, 220);
    return () => clearTimeout(t);
  }, [items, loading]);

  useEffect(() => {
    if (formDate && formTime) {
      const combo = `${formDate} ${formTime}`;
      if (!formDueText || parseManualDue(formDueText)) setFormDueText(combo);
    }
  }, [formDate, formTime]);

  const remainingCount = useMemo(() => items.filter((i) => !i.done).length, [items]);
  const completedCount = items.length - remainingCount;

  const openNewModal = () => {
    setEditingTodoId(null);
    setFormTitle(quickTitle.trim());
    setFormDate(getLocalDateString());
    setFormTime(getLocalTimeString());
    setFormDesc('');
    setFormDueText('');
    setModalOpen(true);
  };

  const openEditModal = (todo) => {
    setDetailsItem(null);
    setEditingTodoId(todo.id);
    setFormTitle(todo.text || '');
    setFormDesc(todo.desc || '');
    if (todo.due) {
      const d = new Date(todo.due);
      if (!Number.isNaN(d.getTime())) {
        setFormDate(getLocalDateString(d));
        setFormTime(getLocalTimeString(d));
        setFormDueText(`${getLocalDateString(d)} ${getLocalTimeString(d)}`);
      }
    } else {
      setFormDate('');
      setFormTime('');
      setFormDueText('');
    }
    setModalOpen(true);
  };

  const handleQuickAdd = (e) => {
    e.preventDefault();
    const text = quickTitle.trim();
    if (!text) return;
    setItems((prev) => [
      { id: makeTodoId(), text, desc: '', done: false, ts: Date.now(), due: null, cal: null },
      ...prev,
    ]);
    setQuickTitle('');
  };

  const saveModalTodo = () => {
    const text = formTitle.trim();
    if (!text) return;
    let dueISO = null;
    if (formDate) {
      const iso = new Date(`${formDate}T${formTime || '09:00'}:00`);
      if (!Number.isNaN(iso.getTime())) dueISO = iso.toISOString();
    } else if (formDueText) {
      const parsed = parseManualDue(formDueText);
      if (parsed) {
        const iso = new Date(`${parsed.date}T${parsed.time || '09:00'}:00`);
        if (!Number.isNaN(iso.getTime())) dueISO = iso.toISOString();
      }
    }

    if (editingTodoId) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === editingTodoId
            ? { ...item, text, desc: formDesc.trim(), due: dueISO }
            : item
        )
      );
    } else {
      setItems((prev) => [
        { id: makeTodoId(), text, desc: formDesc.trim(), done: false, ts: Date.now(), due: dueISO, cal: null },
        ...prev,
      ]);
      setQuickTitle('');
    }

    setEditingTodoId(null);
    setFormTitle('');
    setFormDate('');
    setFormTime('');
    setFormDesc('');
    setFormDueText('');
    setModalOpen(false);
  };

  const toggleItem = (id) => setItems((p) => p.map((i) => (i.id === id ? { ...i, done: !i.done } : i)));
  const removeItem = (id) => setItems((p) => p.filter((i) => i.id !== id));
  const clearCompleted = () => setItems((p) => p.filter((i) => !i.done));

  const finalizeReorder = (dragId, toIndex) => {
    if (!dragId || toIndex < 0) return;
    setItems((p) => {
      const arr = [...p];
      const fromIdx = arr.findIndex((i) => i.id === dragId);
      if (fromIdx === -1) return p;
      const [moved] = arr.splice(fromIdx, 1);
      const insertAt = Math.min(Math.max(0, toIndex > fromIdx ? toIndex - 1 : toIndex), arr.length);
      arr.splice(insertAt, 0, moved);
      return arr;
    });
  };

  const onPointerMove = (e) => {
    const activeId = draggingIdRef.current;
    if (!activeId) return;
    e.preventDefault();
    const dy = e.clientY - dragStartYRef.current;
    setDragOffset(dy);

    const y = e.clientY;
    const positions = dragPositionsRef.current;
    const original = draggingIndexRef.current;
    let newIndex = original;

    for (let i = 0; i < positions.length; i += 1) {
      const p = positions[i];
      if (p.id === activeId) continue;
      if (dy > 0 && i > original && y > p.mid) newIndex = i;
      if (dy < 0 && i < original && y < p.mid) newIndex = i;
    }
    if (dy > 0) newIndex += 1;

    if (newIndex !== placeholderIndexRef.current) {
      placeholderIndexRef.current = newIndex;
      setPlaceholderIndex(newIndex);
    }
  };

  const onPointerUp = () => {
    const activeId = draggingIdRef.current;
    const targetIdx = placeholderIndexRef.current;
    if (activeId) finalizeReorder(activeId, targetIdx);

    draggingIdRef.current = null;
    draggingIndexRef.current = -1;
    placeholderIndexRef.current = -1;
    setDraggingId(null);
    setPlaceholderIndex(-1);
    setDragOffset(0);
    document.body.style.userSelect = '';
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
  };

  const startPointerDrag = (e, id) => {
    e.preventDefault();
    const idx = items.findIndex((i) => i.id === id);
    if (idx === -1) return;

    draggingIdRef.current = id;
    draggingIndexRef.current = idx;
    placeholderIndexRef.current = idx;
    dragStartYRef.current = e.clientY;

    setDraggingId(id);
    setPlaceholderIndex(idx);
    setDragOffset(0);

    dragPositionsRef.current = items.map((it) => {
      const el = itemRefs.current[it.id];
      const r = el?.getBoundingClientRect();
      return {
        id: it.id,
        top: r?.top || 0,
        mid: r ? r.top + r.height / 2 : 0,
      };
    });

    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp, { passive: false });
    document.body.style.userSelect = 'none';
  };

  const onModalKey = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      saveModalTodo();
    } else if (e.key === 'Escape') {
      setModalOpen(false);
    }
  };

  const onDueTextBlur = () => {
    const parsed = parseManualDue(formDueText);
    if (parsed) {
      setFormDate(parsed.date);
      setFormTime(parsed.time);
    }
  };

  return (
    <div className={`w-full ${className}`}>
      <div className="clove-surface rounded-2xl bg-neutral-900/45 backdrop-blur-xl border border-white/15 shadow-[0_8px_32px_rgba(0,0,0,0.35)] p-3.5 space-y-2.5">
        {/* Card Header */}
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2">
            {isClove && (
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 text-fuchsia-300">
                <path d="M12 10.5c-1.5-3.2-5.5-5.5-7.8-4-2 1.3-1.2 4.8 1.5 6.3-2 1.2-2.2 3.8-.5 4.9 1.8 1.1 4.8-.5 6.3-3.2v4.5h1v-4.5c1.5 2.7 4.5 4.3 6.3 3.2 1.7-1.1 1.5-3.7-.5-4.9 2.7-1.5 3.5-5 1.5-6.3-2.3-1.5-6.3.8-7.8 4Z" />
              </svg>
            )}
            {isOmen && (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" className="w-3.5 h-3.5 text-cyan-300">
                <path d="M5 18c1.5-7 3.5-12 7-12s5.5 5 7 12" />
                <path d="M9.5 11.5v3M12 10.5v4M14.5 11.5v3" className="text-indigo-300" />
              </svg>
            )}
            <span className={`text-[11px] font-semibold uppercase tracking-wider ${isClove ? 'text-fuchsia-100/90' : isOmen ? 'text-cyan-100/90' : 'text-white/75'}`}>
              Tasks
            </span>
            {items.length > 0 && (
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${
                  isClove
                    ? 'bg-fuchsia-500/15 border-fuchsia-300/30 text-fuchsia-100'
                    : isOmen
                    ? 'bg-cyan-500/15 border-cyan-300/30 text-cyan-100'
                    : 'bg-white/10 border-white/10 text-white/65'
                }`}
              >
                {remainingCount} left
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {completedCount > 0 && (
              <button
                type="button"
                onClick={clearCompleted}
                className="text-[11px] text-white/45 hover:text-white/85 transition cursor-pointer"
              >
                Clear done
              </button>
            )}
            <button
              type="button"
              onClick={openNewModal}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition cursor-pointer ${
                isClove
                  ? 'bg-teal-400/15 hover:bg-teal-400/25 border-teal-300/30 text-teal-100'
                  : isOmen
                  ? 'bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-300/30 text-cyan-100'
                  : 'bg-white/10 hover:bg-white/20 border-white/10 text-white/85'
              }`}
              title="Add task with due date & notes"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3 h-3">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
              </svg>
              <span>Details</span>
            </button>
          </div>
        </div>

        {/* Inline Quick Add */}
        <form onSubmit={handleQuickAdd} className="flex items-center gap-2">
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="Add a task… (Press Enter)"
            maxLength={160}
            className="flex-1 min-w-0 bg-white/[0.06] focus:bg-white/[0.1] border border-white/10 focus:border-white/30 rounded-xl px-3 py-1.5 text-[12px] text-white placeholder:text-white/35 outline-none transition"
          />
          {quickTitle.trim() && (
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-white/85 hover:bg-white text-neutral-900 text-[11px] font-semibold transition shrink-0 cursor-pointer"
            >
              Add
            </button>
          )}
        </form>

        {/* Task List */}
        {items.length === 0 && !loading ? (
          <div className="py-3 text-center text-[11px] text-white/40 select-none">
            No tasks yet — type above or click Details
          </div>
        ) : (
          <ul
            className={`space-y-1 ${
              items.length > 4 ? 'max-h-[188px] overflow-y-auto pr-1 custom-thin-scrollbar' : ''
            }`}
          >
            {items.map((item, idx) => {
              const isDragging = draggingId === item.id;
              const showPlaceholder = placeholderIndex === idx && draggingId != null;
              return (
                <React.Fragment key={item.id}>
                  {showPlaceholder && (
                    <li className="h-1.5 -my-0.5 rounded-full bg-gradient-to-r from-transparent via-white/45 to-transparent" />
                  )}
                  <li
                    ref={(el) => {
                      itemRefs.current[item.id] = el;
                    }}
                    className={`group flex items-center gap-2 px-2 py-1.5 rounded-xl text-[12px] select-none transition ${
                      isDragging
                        ? 'shadow-[0_8px_24px_rgba(0,0,0,0.6)] ring-1 ring-white/25 bg-neutral-800/90 cursor-grabbing'
                        : 'hover:bg-white/[0.07] border border-transparent hover:border-white/10'
                    }`}
                    style={isDragging ? { transform: `translateY(${dragOffset}px)`, zIndex: 50, position: 'relative' } : undefined}
                  >
                    <button
                      type="button"
                      onPointerDown={(e) => startPointerDrag(e, item.id)}
                      className="text-white/25 hover:text-white/65 shrink-0 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition"
                      title="Drag to reorder"
                      aria-label={`Reorder ${item.text}`}
                    >
                      <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
                        <circle cx="9" cy="6" r="1.5" />
                        <circle cx="15" cy="6" r="1.5" />
                        <circle cx="9" cy="12" r="1.5" />
                        <circle cx="15" cy="12" r="1.5" />
                        <circle cx="9" cy="18" r="1.5" />
                        <circle cx="15" cy="18" r="1.5" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition cursor-pointer ${
                        item.done
                          ? isClove
                            ? 'bg-gradient-to-br from-fuchsia-500 to-teal-400 border-fuchsia-300/70 text-white'
                            : 'bg-emerald-500/80 border-emerald-400 text-white'
                          : isClove
                          ? 'border-fuchsia-300/45 hover:border-teal-300/80 bg-white/[0.03]'
                          : 'border-white/35 hover:border-white/75 bg-white/[0.03]'
                      }`}
                      title={item.done ? 'Mark incomplete' : 'Mark complete'}
                      aria-label={item.done ? `Mark ${item.text} incomplete` : `Mark ${item.text} complete`}
                    >
                      {item.done && (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-2.5 h-2.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
                        </svg>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setDetailsItem(item)}
                      className={`flex-1 min-w-0 text-left leading-snug cursor-pointer ${
                        item.done ? 'line-through text-white/35' : 'text-white/90'
                      }`}
                      title="View or edit task"
                    >
                      <span className="truncate block">{item.text}</span>
                    </button>

                    {item.due && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-md border shrink-0 ${getDueBadgeStyle(
                          item.due,
                          item.done
                        )}`}
                      >
                        {new Date(item.due).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                      </span>
                    )}

                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="p-1 rounded-md text-white/45 hover:text-white hover:bg-white/10 cursor-pointer"
                        title="Edit task"
                        aria-label={`Edit ${item.text}`}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3 h-3">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 3.487a2.1 2.1 0 1 1 2.97 2.97L7.5 18.79l-4 1 1-4L16.862 3.487Z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="p-1 rounded-md text-white/45 hover:text-red-300 hover:bg-red-500/15 cursor-pointer"
                        title="Delete task"
                        aria-label={`Delete ${item.text}`}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3 h-3">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </li>
                </React.Fragment>
              );
            })}
            {placeholderIndex === items.length && draggingId && (
              <li className="h-1.5 -my-0.5 rounded-full bg-gradient-to-r from-transparent via-white/45 to-transparent" />
            )}
          </ul>
        )}
      </div>

      {/* Add / Edit Task Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[12000] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setModalOpen(false)} />
          <div
            className="relative w-full max-w-md rounded-2xl bg-neutral-900/90 backdrop-blur-2xl border border-white/15 shadow-[0_20px_64px_-16px_rgba(0,0,0,0.85)] p-6 text-white"
            onKeyDown={onModalKey}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold tracking-wide">
                {editingTodoId ? 'Edit Task' : 'New Task'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white/60 hover:text-white"
                aria-label="Close modal"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-3.5 text-[13px]">
              <label className="block">
                <span className="text-[11px] uppercase tracking-wider text-white/50">Title</span>
                <input
                  autoFocus
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-neutral-800/80 border border-white/15 focus:border-white/35 outline-none text-white placeholder-white/35 transition"
                  placeholder="What do you need to do?"
                  maxLength={160}
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-white/50">Date</span>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-neutral-800/80 border border-white/15 focus:border-white/35 outline-none text-[12px] text-white transition"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-white/50">Time</span>
                  <input
                    type="time"
                    value={formTime}
                    onChange={(e) => setFormTime(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-neutral-800/80 border border-white/15 focus:border-white/35 outline-none text-[12px] text-white transition"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-[11px] uppercase tracking-wider text-white/50">Quick Due (optional)</span>
                <input
                  value={formDueText}
                  onChange={(e) => setFormDueText(e.target.value)}
                  onBlur={onDueTextBlur}
                  placeholder="e.g. tomorrow 14:00, in 2 hours, 2026-12-20 09:30"
                  className="mt-1 w-full px-3.5 py-2 rounded-xl bg-neutral-800/80 border border-white/15 focus:border-white/35 outline-none text-[12px] text-white placeholder-white/35 font-mono transition"
                />
              </label>

              <label className="block">
                <span className="text-[11px] uppercase tracking-wider text-white/50">Notes (optional)</span>
                <textarea
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  rows={3}
                  className="mt-1 w-full resize-none px-3.5 py-2.5 rounded-xl bg-neutral-800/80 border border-white/15 focus:border-white/35 outline-none text-[12px] leading-relaxed text-white placeholder-white/35 transition"
                  placeholder="Extra details, steps, links…"
                  maxLength={600}
                />
              </label>
            </div>

            <div className="flex items-center justify-between text-[11px] text-white/40 mt-4 mb-4">
              <span>Ctrl/⌘ + Enter to save</span>
              <span>{formTitle.length}/160</span>
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white/75 text-[12px] transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!formTitle.trim()}
                onClick={saveModalTodo}
                className="px-4 py-2 rounded-xl bg-white/90 hover:bg-white text-neutral-900 text-[12px] font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                {editingTodoId ? 'Save Changes' : 'Add Task'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Task Details Modal */}
      {detailsItem && (
        <div className="fixed inset-0 z-[12050] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setDetailsItem(null)} />
          <div className="relative w-full max-w-md rounded-2xl bg-neutral-900/90 backdrop-blur-2xl border border-white/15 shadow-[0_20px_64px_-16px_rgba(0,0,0,0.85)] p-6 text-white">
            <div className="flex justify-between items-start gap-3 mb-4">
              <h4 className="text-base font-semibold tracking-wide flex items-center gap-2.5">
                <span
                  className={`inline-flex w-6 h-6 rounded-full items-center justify-center text-[11px] shrink-0 ${
                    detailsItem.done ? 'bg-emerald-500/30 text-emerald-200' : 'bg-white/10 text-white/75'
                  }`}
                >
                  {detailsItem.done ? '✓' : '•'}
                </span>
                <span>{detailsItem.text}</span>
              </h4>
              <button
                type="button"
                onClick={() => setDetailsItem(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white/60 hover:text-white"
                aria-label="Close details"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {detailsItem.due && (
              <div className="mb-4 text-[12px] flex items-center gap-2 text-white/75">
                <span className={`px-2.5 py-1 rounded-lg border ${getDueBadgeStyle(detailsItem.due, detailsItem.done)}`}>
                  Due {new Date(detailsItem.due).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                </span>
              </div>
            )}

            {detailsItem.desc?.trim() ? (
              <div className="mb-5 text-[13px] leading-relaxed whitespace-pre-wrap text-white/80 rounded-xl bg-white/[0.04] border border-white/10 p-3.5">
                {detailsItem.desc}
              </div>
            ) : (
              <div className="mb-5 text-[12px] italic text-white/35">No additional notes</div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => openEditModal(detailsItem)}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white/85 text-[12px]"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleItem(detailsItem.id);
                  setDetailsItem((prev) => (prev ? { ...prev, done: !prev.done } : prev));
                }}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white/85 text-[12px]"
              >
                {detailsItem.done ? 'Mark Incomplete' : 'Mark Complete'}
              </button>
              <button
                type="button"
                onClick={() => setDetailsItem(null)}
                className="px-4 py-2 rounded-xl bg-white/90 hover:bg-white text-neutral-900 font-semibold text-[12px]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
