import React, { useEffect, useState, useRef } from 'react';

// Countdown target date: December 12, 2025, 00:00:00.000
const TARGET_DATE = new Date('2025-12-12T00:00:00.000Z');

function pad(n, len = 2) {
  return n.toString().padStart(len, '0');
}

function getTimeLeft() {
  const now = new Date();
  let diff = TARGET_DATE - now;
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

export default function CountdownBG({ hideLabel }) {
  const [time, setTime] = useState(getTimeLeft());
  const raf = useRef();

  useEffect(() => {
    let running = true;
    function update() {
      if (!running) return;
      setTime(getTimeLeft());
      raf.current = requestAnimationFrame(update);
    }
    raf.current = requestAnimationFrame(update);
    return () => {
      running = false;
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, []);

  return (
    <div
      className="flex flex-col items-center justify-center w-full select-none"
      style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 'clamp(2.5rem, 8vw, 7rem)', letterSpacing: '0.05em', color: '#fff', userSelect: 'none', background: '#18181b' }}
    >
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
