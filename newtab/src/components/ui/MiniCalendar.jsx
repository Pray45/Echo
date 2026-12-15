import React, { useState, useMemo } from 'react';

// A compact monthly calendar for the bottom-left corner.
// Features:
// - Displays current month with navigation
// - Highlights today
// - Allows selecting a date (stored locally in component state)
// - Accessible grid with ARIA roles
// - Theming matches existing glass panels
export default function MiniCalendar({ onDateSelect, isClove = false, isOmen = false }) {
  const today = new Date();
  const [monthDate, setMonthDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(null);
  const [collapsed, setCollapsed] = useState(true); // start minimized by default

  const monthLabel = monthDate.toLocaleString(undefined, { month: 'long', year: 'numeric' });

  function addMonths(delta) {
    setMonthDate(d => new Date(d.getFullYear(), d.getMonth() + delta, 1));
  }

  const weeks = useMemo(() => {
    const firstDay = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
    const startWeekday = firstDay.getDay(); // 0 Sun ... 6 Sat
    // We will start from the Sunday before (or same day if Sunday)
    const gridStart = new Date(firstDay);
    gridStart.setDate(firstDay.getDate() - startWeekday);

    const out = [];
    let cursor = new Date(gridStart);
    for (let w = 0; w < 6; w++) { // up to 6 weeks shown
      const week = [];
      for (let d = 0; d < 7; d++) {
        week.push(new Date(cursor));
        cursor.setDate(cursor.getDate() + 1);
      }
      out.push(week);
      // Stop early if we've passed the end of the month and we're back to next month start
      if (cursor.getMonth() !== monthDate.getMonth() && cursor.getDay() === 0) break;
    }
    return out;
  }, [monthDate]);

  function isSameDay(a, b) {
    return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  const weekdayLabels = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  function handleSelect(day) {
    setSelected(day);
    if (onDateSelect) onDateSelect(day);
  }

  return (
    <div className="fixed bottom-3 left-3 z-[9999] select-none">
      <div className={`clove-surface relative bg-neutral-900/55 backdrop-blur-2xl border border-white/15 rounded-2xl shadow-[0_6px_28px_-6px_rgba(0,0,0,0.65)] overflow-hidden text-white/90 text-[11px] transition-all duration-300 ${collapsed ? 'w-52' : 'w-64'}`}>
        {/* Header */}
        <div className="flex items-center justify-between gap-1 px-2.5 pt-2 pb-1.5 border-b border-white/10">
          {!collapsed && (
            <button
              aria-label="Previous month"
              onClick={() => addMonths(-1)}
              className="p-1 rounded-lg hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/30"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
          )}
          <div className="font-medium tracking-wide text-white/95 text-[11px] truncate flex-1 text-center">
            {monthLabel}
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            {!collapsed && (
              <button
                aria-label="Next month"
                onClick={() => addMonths(1)}
                className="p-1 rounded-lg hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/30"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
              </button>
            )}
            <button
              onClick={() => setCollapsed(c => !c)}
              aria-label={collapsed ? 'Expand calendar' : 'Collapse calendar'}
              title={collapsed ? 'Expand calendar' : 'Collapse calendar'}
              className="p-1 rounded-lg hover:bg-white/10 text-white/60 hover:text-white/90 transition"
            >
              {collapsed ? (
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 15 6-6 6 6" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
              )}
            </button>
          </div>
        </div>
        {!collapsed && (
          <>
            {/* Weekday labels */}
            <div className="grid grid-cols-7 px-1.5 pt-1.5 pb-0.5 text-[9px] uppercase tracking-wide text-white/40">
              {weekdayLabels.map(d => <div key={d} className="text-center">{d}</div>)}
            </div>
            {/* Days grid */}
            <div role="grid" aria-label={monthLabel} className="px-1.5 pb-1.5">
              {weeks.map((week, wi) => (
                <div key={wi} role="row" className="grid grid-cols-7">
                  {week.map(day => {
                    const inMonth = day.getMonth() === monthDate.getMonth();
                    const isToday = isSameDay(day, today);
                    const isSelected = isSameDay(day, selected);
                    let base = 'relative m-[1.5px] flex items-center justify-center h-7 rounded-lg cursor-pointer transition text-[10px] font-medium ';
                    let style = '';
                    if (!inMonth) {
                      style += ' text-white/25 hover:text-white/60 hover:bg-white/10';
                    } else {
                      style += ' hover:bg-white/10';
                    }
                    if (isSelected) {
                      style += isClove
                        ? ' bg-teal-400/25 border border-teal-300/55 text-teal-100 shadow-inner'
                        : isOmen
                        ? ' bg-cyan-400/25 border border-cyan-300/55 text-cyan-100 shadow-inner'
                        : ' bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 shadow-inner';
                    } else if (isToday) {
                      style += isClove
                        ? ' bg-fuchsia-500/25 border border-fuchsia-300/45 text-fuchsia-100'
                        : isOmen
                        ? ' bg-indigo-500/25 border border-indigo-300/45 text-indigo-100'
                        : ' bg-white/15 border border-white/25 text-white';
                    } else {
                      style += ' border border-white/10';
                    }
                    return (
                      <button
                        key={day.toISOString()}
                        role="gridcell"
                        aria-selected={isSelected}
                        onClick={() => handleSelect(day)}
                        className={base + style}
                        title={day.toDateString()}
                      >
                        {day.getDate()}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            {/* Footer quick actions */}
            <div className="flex items-center justify-between px-2.5 py-1.5 border-t border-white/10 text-[10px] text-white/55">
              <button
                onClick={() => { setMonthDate(new Date(today.getFullYear(), today.getMonth(), 1)); setSelected(today); onDateSelect && onDateSelect(today); }}
                className="px-2 py-1 rounded-lg hover:bg-white/10 text-white/70"
              >Today</button>
              {selected && (
                <div className="truncate max-w-[120px] text-white/60">
                  {selected.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                </div>
              )}
              {!selected && <div className="text-white/25">Select</div>}
            </div>
          </>
        )}
        {collapsed && (
          <div className="p-2 pl-3 text-[10px] flex items-center gap-2 text-white/65">
            <div className="flex-1 truncate font-medium text-white/80">
              {monthLabel.split(' ')[0]} {/* Month name only */}
            </div>
            <div
              className="px-2 py-1 rounded-md bg-white/10 text-white/80 border border-white/15 flex items-center gap-1 cursor-default"
              title={(selected||today).toDateString()}
            >
              <span className="text-white/55 text-[9px] uppercase tracking-wide">{(selected||today).toLocaleString(undefined,{weekday:'short'})}</span>
              <span className="font-semibold text-white">{(selected||today).getDate()}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
