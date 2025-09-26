import React, { useState, useEffect } from 'react';

const Clock = () => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (date) => {
    // Manual 12-hour format without AM/PM and without seconds
    let h = date.getHours();
    let h12 = h % 12;
    if (h12 === 0) h12 = 12;
    const m = String(date.getMinutes()).padStart(2, '0');
    return `${h12}:${m}`;
  };

  const formatDate = (date) => {
    // Custom: weekday + day + year (no month name)
    const weekday = date.toLocaleDateString('en-US', { weekday: 'long' });
    const day = date.getDate();
    const year = date.getFullYear();
    return `${weekday} ${day}, ${year}`; // e.g. "Tuesday 24, 2025"
  };

  return (
    <div className="pointer-events-none select-none space-y-4 flex flex-col items-center">
      {/* Time */}
      <div className="font-mono font-light tracking-widest text-[clamp(2.4rem,7vw,5rem)] short-shrink-clock text-white drop-shadow-[0_0_6px_rgba(255,255,255,0.18)]">
        {formatTime(time)}
      </div>
      {/* Date */}
      <div className="text-white/70 text-sm md:text-base tracking-[0.35em] uppercase">
        {formatDate(time)}
      </div>
      {/* Minimal accent line */}
      <div className="h-px w-48 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
    </div>
  );
};

export default Clock;
