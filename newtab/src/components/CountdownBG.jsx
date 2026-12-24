import React, { useEffect, useState, useRef } from 'react';

function resolveTargetTimestamp(targetDate) {
  if (targetDate) {
    const parsed = new Date(targetDate).getTime();
    if (!Number.isNaN(parsed)) return parsed;
  }
  const now = new Date();
  return new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0, 0).getTime();
}

function pad(n, len = 2) {
  return n.toString().padStart(len, '0');
}

function getTimeLeft(targetMs) {
  const now = Date.now();
  let diff = targetMs - now;
  if (diff < 0) diff = 0;
  const ms = diff % 1000;
  diff = Math.floor(diff / 1000);
  const s = diff % 60;
  diff = Math.floor(diff / 60);
  const m = diff % 60;
  diff = Math.floor(diff / 60);
  const h = diff % 24;
  const d = Math.floor(diff / 24);
  return { d, h, m, s, ms };
}

export default function CountdownBG({ hideLabel, targetDate, label, isLight = false }) {
  const targetMs = resolveTargetTimestamp(targetDate);
  const [time, setTime] = useState(() => getTimeLeft(targetMs));
  const raf = useRef();

  useEffect(() => {
    let running = true;
    function update() {
      if (!running) return;
      setTime(getTimeLeft(targetMs));
      raf.current = requestAnimationFrame(update);
    }
    raf.current = requestAnimationFrame(update);
    return () => {
      running = false;
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [targetMs]);

  return (
    <div
      className="font-countdown flex flex-col items-center justify-center w-full select-none"
      style={{
        fontWeight: 600,
        fontSize: 'clamp(2.5rem, 8vw, 7rem)',
        letterSpacing: '0.03em',
        color: isLight ? '#18181b' : '#fff',
        userSelect: 'none',
        background: isLight ? '#f4f4f5' : '#18181b',
      }}
    >
      {label && (
        <div
          className={`text-xs sm:text-sm uppercase tracking-[0.35em] font-sans font-medium mb-3 ${
            isLight ? 'text-zinc-500' : 'text-white/55'
          }`}
        >
          {label}
        </div>
      )}
      <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span>{pad(time.d, 3)}</span>
        <span style={{ fontSize: '2.5rem', lineHeight: 1, display: 'flex', alignItems: 'center' }}>:</span>
        <span>{pad(time.h)}</span>
        <span style={{ fontSize: '2.5rem', lineHeight: 1, display: 'flex', alignItems: 'center' }}>:</span>
        <span>{pad(time.m)}</span>
        <span style={{ fontSize: '2.5rem', lineHeight: 1, display: 'flex', alignItems: 'center' }}>:</span>
        <span>{pad(time.s)}</span>
        <span style={{ fontSize: '2.5rem', lineHeight: 1, display: 'flex', alignItems: 'center' }}>:</span>
        <span>{pad(Math.floor(time.ms / 10))}</span>
      </span>
      {!hideLabel && (
        <div style={{ fontSize: '1.2rem', marginTop: '1.5rem', color: '#aaa', letterSpacing: '0.1em' }}>
          DAYS&nbsp;&nbsp;&nbsp;&nbsp;HOURS&nbsp;&nbsp;&nbsp;&nbsp;MINUTES&nbsp;&nbsp;&nbsp;&nbsp;SECONDS&nbsp;&nbsp;&nbsp;&nbsp;MS
        </div>
      )}
    </div>
  );
}
