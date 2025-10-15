import React, { useState, useEffect, useRef } from 'react';

export default function TodoList({ className = '' }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formTime, setFormTime] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formDueText, setFormDueText] = useState('');
  const [detailsItem, setDetailsItem] = useState(null);
  const [creating, setCreating] = useState(false);
  const [draggingId, setDraggingId] = useState(null);
  const [placeholderIndex, setPlaceholderIndex] = useState(-1);
  const [dragOffset, setDragOffset] = useState(0);
  const draggingIndexRef = useRef(-1);
  const dragStartYRef = useRef(0);
  const dragPositionsRef = useRef([]); // {id, top, mid, height}
  const itemRefs = useRef({});

  // Load
  useEffect(() => {
    let cancelled = false;
    const load = () => {
      try {
        if (chrome?.storage?.sync) {
            chrome.storage.sync.get(['__todos'], (res) => {
              if (cancelled) return;
              if (Array.isArray(res.__todos)) setItems(res.__todos);
              setLoading(false);
            });
        } else {
          const raw = localStorage.getItem('__todos');
          if (raw) setItems(JSON.parse(raw));
          setLoading(false);
        }
      } catch (e) { console.warn(e); setLoading(false); }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  // Persist
  useEffect(() => {
    if (loading) return;
    const t = setTimeout(() => {
      try {
        if (chrome?.storage?.sync) chrome.storage.sync.set({ '__todos': items });
        else localStorage.setItem('__todos', JSON.stringify(items));
      } catch (e) { console.warn(e); }
    }, 250);
    return () => clearTimeout(t);
  }, [items, loading]);

  // Manual due parsing
  const parseManualDue = (raw) => {
    if (!raw) return null;
    const s = raw.trim().toLowerCase();
    const now = new Date();
    const m1 = s.match(/^(today|tomorrow)(?:\s+(\d{1,2})(?::(\d{2}))?)?$/);
    if (m1) {
      const base = new Date();
      if (m1[1] === 'tomorrow') base.setDate(base.getDate() + 1);
      const hh = m1[2] ? parseInt(m1[2],10) : 9;
      const mm = m1[3] ? parseInt(m1[3],10) : 0;
      base.setHours(hh, mm, 0, 0);
      return { date: base.toISOString().slice(0,10), time: base.toTimeString().slice(0,5) };
    }
    const m2 = s.match(/^in\s+(\d+)\s*(hour|hours|hr|hrs|minute|minutes|min|mins)$/);
    if (m2) {
      const n = parseInt(m2[1],10);
      const future = new Date(now);
      if (m2[2].startsWith('h')) future.setHours(future.getHours()+n); else future.setMinutes(future.getMinutes()+n);
      return { date: future.toISOString().slice(0,10), time: future.toTimeString().slice(0,5) };
    }
    const m3 = s.match(/^(\d{4}-\d{2}-\d{2})[t\s](\d{2}:\d{2})$/);
    if (m3) return { date: m3[1], time: m3[2] };
    const m4 = s.match(/^(\d{4}-\d{2}-\d{2})$/);
    if (m4) return { date: m4[1], time: '09:00' };
    return null;
  };

  useEffect(() => {
    if (formDate && formTime) {
      const combo = `${formDate} ${formTime}`;
      if (!formDueText || parseManualDue(formDueText)) setFormDueText(combo);
    }
  }, [formDate, formTime]);

  const addItem = () => {
    const text = formTitle.trim();
    if (!text) return;
    let dueISO = null;
    if (formDate) {
      try { const iso = new Date(`${formDate}T${formTime || '00:00'}:00`); if (!isNaN(iso.getTime())) dueISO = iso.toISOString(); } catch {}
    } else if (formDueText) {
      const parsed = parseManualDue(formDueText); if (parsed) { try { const iso = new Date(`${parsed.date}T${parsed.time || '00:00'}:00`); if (!isNaN(iso.getTime())) dueISO = iso.toISOString(); } catch {} }
    }
    setItems(prev => [{ id: crypto.randomUUID(), text, desc: formDesc.trim(), done: false, ts: Date.now(), due: dueISO, cal: null }, ...prev]);
    setFormTitle(''); setFormDate(''); setFormTime(''); setFormDesc(''); setFormDueText(''); setModalOpen(false);
  };

  const toggleItem = (id) => setItems(p => p.map(i => i.id === id ? { ...i, done: !i.done } : i));
  const removeItem = (id) => setItems(p => p.filter(i => i.id !== id));
  const moveItem = (id, dir) => setItems(p => { const idx = p.findIndex(i => i.id === id); if (idx < 0) return p; const n = [...p]; const sw = dir === 'up' ? Math.max(0, idx-1) : Math.min(p.length-1, idx+1); [n[idx], n[sw]] = [n[sw], n[idx]]; return n; });

  const finalizeReorder = (toIndex) => {
    if (draggingId == null || toIndex < 0) return;
    setItems(p => {
      const arr = [...p];
      const fromIdx = arr.findIndex(i => i.id === draggingId);
      if (fromIdx === -1) return p;
      const [moved] = arr.splice(fromIdx,1);
      const insertAt = Math.min(Math.max(0,toIndex), arr.length);
      arr.splice(insertAt,0,moved);
      return arr;
    });
  };

  const startPointerDrag = (e, id) => {
    e.preventDefault();
    const idx = items.findIndex(i => i.id === id);
    if (idx === -1) return;
    draggingIndexRef.current = idx;
    setDraggingId(id);
    setPlaceholderIndex(idx);
    dragStartYRef.current = e.clientY;
    setDragOffset(0);
    // snapshot positions
    const listRect = e.currentTarget.closest('ul')?.getBoundingClientRect();
    dragPositionsRef.current = items.map(it => {
      const el = itemRefs.current[it.id];
      const r = el?.getBoundingClientRect();
      return { id: it.id, top: r?.top || 0, mid: r ? (r.top + r.height/2) : 0, height: r?.height || 0, listTop: listRect?.top || 0 };
    });
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp, { passive: false });
    document.body.style.userSelect = 'none';
  };

  const onPointerMove = (e) => {
    if (draggingId == null) return;
    e.preventDefault();
    const dy = e.clientY - dragStartYRef.current;
    setDragOffset(dy);
    // determine new placeholder index based on pointer Y
    const y = e.clientY;
    const positions = dragPositionsRef.current;
    const original = draggingIndexRef.current;
    let newIndex = original;
    for (let i=0;i<positions.length;i++) {
      const p = positions[i];
      if (p.id === draggingId) continue;
      // if dragging downward past midpoint of next item
      if (dy > 0 && i > original && y > p.mid) newIndex = i;
      // if dragging upward before previous midpoint
      if (dy < 0 && i < original && y < p.mid) newIndex = i;
    }
    if (dy > 0) newIndex = newIndex + 1; // insert after when moving down
    if (newIndex !== placeholderIndex) setPlaceholderIndex(newIndex);
  };

  const onPointerUp = () => {
    if (draggingId != null) finalizeReorder(placeholderIndex);
    setDraggingId(null);
    setPlaceholderIndex(-1);
    setDragOffset(0);
    draggingIndexRef.current = -1;
    document.body.style.userSelect = '';
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
  };

  const onModalKey = (e) => { if ((e.metaKey||e.ctrlKey) && e.key==='Enter'){ e.preventDefault(); addItem(); } else if (e.key==='Escape'){ setModalOpen(false);} };
  const onDueTextBlur = () => { const parsed = parseManualDue(formDueText); if (parsed){ setFormDate(parsed.date); setFormTime(parsed.time);} };

  const addToCalendar = async (todo) => { if (!todo.due) return alert('No due date to send to Calendar'); if (!chrome?.identity?.getAuthToken) return alert('Calendar integration unavailable (placeholder).'); try { chrome.identity.getAuthToken({ interactive:true }, async (token)=>{ if (chrome.runtime.lastError){ alert('Auth failed: '+chrome.runtime.lastError.message); return;} const start = todo.due; const end = new Date(new Date(start).getTime()+30*60*1000).toISOString(); const body={ summary: todo.text, description: todo.desc||'', start:{dateTime:start}, end:{dateTime:end} }; const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events',{ method:'POST', headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'}, body: JSON.stringify(body)}); if(!res.ok){ alert('Calendar create failed (need scope/client id).'); return;} const data= await res.json(); setItems(p=>p.map(i=>i.id===todo.id?{...i,cal:data.htmlLink}:i)); window.open(data.htmlLink,'_blank'); }); } catch(e){ console.warn(e);} };

  return (
    <div className={`w-[480px] max-w-full ${className}`}>
      <div
        className="mt-4 text-[12px] tracking-wide text-white/60 hover:text-white/90 cursor-pointer select-none inline-flex gap-1 items-center"
        onClick={() => { if (!formDate){ const now=new Date(); setFormDate(now.toISOString().slice(0,10)); setFormTime(now.toTimeString().slice(0,5)); } setModalOpen(true);} }
      >
        <span className="underline underline-offset-4 decoration-white/25 hover:decoration-white/70 transition">add todo</span>
        <span className="text-white/25">(details + due)</span>
      </div>
      { /* Show only first 3 worth of vertical space; scroll when more */ }
      <ul
        className={`mt-3 space-y-1.5 ${items.length > 3 ? 'max-h-[150px] overflow-y-auto pr-1 custom-thin-scrollbar' : ''}`}
      >
        {items.length===0 && !loading && <li className="text-white/35 text-xs py-4 text-center select-none">No tasks yet</li>}
        {items.map((item,idx)=>{ const isDragging = draggingId===item.id; const showPlaceholder = placeholderIndex===idx && draggingId!=null; return (
          <React.Fragment key={item.id}>
            {showPlaceholder && <li className="h-2 -my-1 rounded bg-gradient-to-r from-transparent via-white/40 to-transparent animate-pulse" />}
            <li ref={el=> itemRefs.current[item.id]=el} className={`group flex items-start gap-2 px-1 py-1.5 rounded-xl text-[11px] md:text-sm select-none transition-all duration-150 ease-out ${isDragging?'shadow-[0_4px_18px_-4px_rgba(0,0,0,0.6)] ring-1 ring-white/20 bg-white/10 cursor-grabbing':'hover:bg-white/5 cursor-default'}`}
                style={ isDragging ? { transform:`translateY(${dragOffset}px)`, zIndex:50 } : {} }>
              <button onClick={()=>toggleItem(item.id)} className={`mt-0.5 w-4 h-4 rounded-sm border flex items-center justify-center text-[10px] shrink-0 transition ${item.done?'bg-white/15 border-white/60 text-white':'border-white/35 hover:border-white/60 text-white/50'}`} title={item.done?'Mark incomplete':'Mark complete'}>{item.done?'✓':''}</button>
              <button onPointerDown={(e)=>startPointerDrag(e,item.id)} className="mt-0.5 w-3 text-white/30 hover:text-white/70 shrink-0 cursor-grab active:cursor-grabbing select-none" title="Drag to reorder">⋮⋮</button>
              <div className={`flex-1 min-w-0 leading-snug select-text ${item.done?'line-through text-white/35':'text-white/90'}`} onClick={()=>setDetailsItem(item)} title="View details">
                <span className="align-middle">{item.text}</span>
                {item.due && <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded-md bg-white/5 border border-white/10 text-white/55 align-middle inline-flex gap-1 items-center">{new Date(item.due).toLocaleDateString([], { month:'short', day:'numeric'})}<span className="opacity-40">•</span>{new Date(item.due).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit'})}</span>}
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                <button onClick={()=>moveItem(item.id,'up')} className="p-1 text-white/35 hover:text-white/80" title="Move up">↑</button>
                <button onClick={()=>moveItem(item.id,'down')} className="p-1 text-white/35 hover:text-white/80" title="Move down">↓</button>
                <button onClick={()=>removeItem(item.id)} className="p-1 text-white/35 hover:text-red-400" title="Delete">✕</button>
              </div>
            </li>
          </React.Fragment>
        );})}
        {placeholderIndex===items.length && draggingId && <li className="h-2 -my-1 rounded bg-gradient-to-r from-transparent via-white/40 to-transparent animate-pulse" />}
      </ul>
      {modalOpen && (
        <div className="fixed inset-0 z-[12000] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={()=>setModalOpen(false)} />
          <div className="relative w-full max-w-sm rounded-3xl bg-gradient-to-b from-neutral-900/85 to-neutral-800/75 backdrop-blur-2xl border border-white/15 shadow-[0_12px_40px_-10px_rgba(0,0,0,0.65)] p-6 animate-fadeIn text-white ring-1 ring-white/5" onKeyDown={onModalKey}>
            <h3 className="text-base font-semibold mb-5 tracking-wide flex items-center gap-2"><span className="inline-flex w-7 h-7 rounded-xl bg-white/10 items-center justify-center text-xs">✚</span>New Todo</h3>
            <label className="block mb-3 text-xs uppercase tracking-wider text-white/50">Title
              <input autoFocus value={formTitle} onChange={e=>setFormTitle(e.target.value)} className="mt-1 w-full px-4 py-3 rounded-xl bg-white/10 focus:bg-white/15 border border-white/20 focus:border-blue-400/50 outline-none text-sm placeholder-white/40 transition" placeholder="What do you need to do?" maxLength={160} />
            </label>
            <div className="grid grid-cols-2 gap-5 mb-3">
              <label className="block text-xs uppercase tracking-wider text-white/50">Date
                <input type="date" value={formDate} onChange={e=>setFormDate(e.target.value)} className="mt-1 w-full px-3 py-2.5 rounded-xl bg-white/10 focus:bg-white/15 border border-white/20 focus:border-blue-400/50 outline-none text-sm transition" />
              </label>
              <label className="block text-xs uppercase tracking-wider text-white/50">Time
                <input type="time" value={formTime} onChange={e=>setFormTime(e.target.value)} className="mt-1 w-full px-3 py-2.5 rounded-xl bg-white/10 focus:bg-white/15 border border-white/20 focus:border-blue-400/50 outline-none text-sm transition" />
              </label>
            </div>
            <label className="block mb-3 text-xs uppercase tracking-wider text-white/50">Description (optional)
              <textarea value={formDesc} onChange={e=>setFormDesc(e.target.value)} rows={3} className="mt-1 w-full resize-none px-4 py-3 rounded-xl bg-white/10 focus:bg-white/15 border border-white/20 focus:border-blue-400/50 outline-none text-[13px] leading-relaxed placeholder-white/40 transition" placeholder="Extra details, steps, links..." maxLength={600} />
            </label>
            <label className="block mb-5 text-xs uppercase tracking-wider text-white/50">Manual Due (type or use pickers)
              <input value={formDueText} onChange={e=>setFormDueText(e.target.value)} onBlur={onDueTextBlur} placeholder="e.g. tomorrow 14:00, in 2 hours, 2025-10-01 09:30" className="mt-1 w-full px-4 py-2.5 rounded-xl bg-white/10 focus:bg-white/15 border border-white/20 focus:border-blue-400/50 outline-none text-sm placeholder-white/40 transition font-mono tracking-wide" />
            </label>
            <div className="flex items-center justify-between gap-3 text-[11px] text-white/45 mb-4"><span>Ctrl/⌘ + Enter to save</span><span>{formTitle.length}/160</span></div>
            <div className="flex justify-end gap-3">
              <button onClick={()=>setModalOpen(false)} className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 text-sm">Cancel</button>
              <button disabled={!formTitle.trim()||creating} onClick={addItem} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-500/80 to-indigo-500/80 hover:from-blue-500 hover:to-indigo-500 text-white text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed shadow-[0_4px_18px_-6px_rgba(0,0,0,0.6)]">Add</button>
            </div>
            <p className="mt-5 text-[10px] leading-relaxed text-white/35">Calendar integration needs oauth2 + scope <span className="text-white/60">https://www.googleapis.com/auth/calendar.events</span>. Button acts as placeholder.</p>
          </div>
        </div>
      )}
      {detailsItem && (
        <div className="fixed inset-0 z-[12050] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={()=>setDetailsItem(null)} />
          <div className="relative w-full max-w-md rounded-3xl bg-neutral-900/85 backdrop-blur-xl border border-white/15 ring-1 ring-white/10 shadow-[0_12px_40px_-10px_rgba(0,0,0,0.65)] p-7 animate-fadeIn text-white">
            <div className="flex justify-between items-start mb-4">
              <h4 className="text-lg font-semibold tracking-wide flex items-center gap-3"><span className={`inline-flex w-6 h-6 rounded-md items-center justify-center text-[11px] ${detailsItem.done?'bg-emerald-500/30 text-emerald-200':'bg-white/10 text-white/70'}`}>{detailsItem.done?'✓':'⏱'}</span>{detailsItem.text}</h4>
              <button onClick={()=>setDetailsItem(null)} className="text-white/50 hover:text-white/80 text-sm">✕</button>
            </div>
            {detailsItem.due && <div className="mb-5 text-sm flex flex-wrap items-center gap-3 text-white/70"><span className="px-2 py-1 rounded-md bg-white/5 border border-white/10">{new Date(detailsItem.due).toLocaleString([], { dateStyle:'medium', timeStyle:'short'})}</span></div>}
            {detailsItem.desc && detailsItem.desc.trim() && <div className="mb-6 text-[13px] leading-relaxed whitespace-pre-wrap text-white/80">{detailsItem.desc}</div>}
            {(!detailsItem.desc || !detailsItem.desc.trim()) && <div className="mb-6 text-[12px] italic text-white/35">No description</div>}
            <div className="flex justify-end gap-3">
              <button onClick={()=>{ toggleItem(detailsItem.id); setDetailsItem(prev=> prev?{...prev,done:!prev.done}:prev); }} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white/80 text-sm">{detailsItem.done?'Mark Incomplete':'Mark Complete'}</button>
              <button onClick={()=>setDetailsItem(null)} className="px-4 py-2 rounded-xl bg-blue-500/80 hover:bg-blue-500 text-white text-sm">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
