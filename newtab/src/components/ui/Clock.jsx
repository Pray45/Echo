import React, { useState, useEffect } from 'react';

const Clock = ({ use24Hour = false, showSeconds = false, isClove = false, isOmen = false, isLight = false }) => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const h = time.getHours();
  const hoursStr = use24Hour ? String(h).padStart(2, '0') : String(h % 12 || 12);
  const minutesStr = String(time.getMinutes()).padStart(2, '0');
  const secondsStr = String(time.getSeconds()).padStart(2, '0');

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
      <div
        className={`font-clock leading-none text-[clamp(3rem,7.5vw,5.5rem)] short-shrink-clock flex items-baseline ${
          isClove
            ? 'font-medium tracking-[0.06em] text-fuchsia-50 drop-shadow-[0_2px_24px_rgba(232,121,249,0.34)]'
            : isOmen
            ? 'font-semibold tracking-[0.06em] text-cyan-50 drop-shadow-[0_2px_24px_rgba(56,189,248,0.34)]'
            : isLight
            ? 'font-light tracking-[0.04em] text-zinc-900 drop-shadow-[0_2px_14px_rgba(0,0,0,0.08)]'
            : 'font-light tracking-[0.04em] text-white drop-shadow-[0_2px_18px_rgba(255,255,255,0.18)]'
        }`}
      >
        <span>{hoursStr}</span>
        <span className={`${isClove ? 'text-teal-300/80' : isOmen ? 'text-cyan-300/80' : isLight ? 'text-zinc-500' : 'text-white/55'} mx-[0.05em] -translate-y-[0.06em]`}>:</span>
        <span>{minutesStr}</span>
        {showSeconds && (
          <>
            <span className={`${isClove ? 'text-teal-300/80' : isOmen ? 'text-cyan-300/80' : isLight ? 'text-zinc-500' : 'text-white/55'} mx-[0.05em] -translate-y-[0.06em]`}>:</span>
            <span className={isClove ? 'text-fuchsia-200/85' : isOmen ? 'text-indigo-200/85' : isLight ? 'text-zinc-700' : 'text-white/85'}>{secondsStr}</span>
          </>
        )}
      </div>
      {/* Date */}
      <div
        className={`text-sm md:text-base uppercase ${
          isClove
            ? 'font-medium tracking-[0.3em] text-fuchsia-100/80'
            : isOmen
            ? 'font-medium tracking-[0.3em] text-cyan-100/75'
            : isLight
            ? 'tracking-[0.35em] text-zinc-600'
            : 'tracking-[0.35em] text-white/70'
        }`}
      >
        {formatDate(time)}
      </div>
      {/* Minimal accent line */}
      <div
        className={`h-px w-48 ${
          isClove
            ? 'bg-gradient-to-r from-transparent via-fuchsia-400/75 to-teal-300/75'
            : isOmen
            ? 'bg-gradient-to-r from-transparent via-cyan-400/75 to-indigo-400/75'
            : isLight
            ? 'bg-gradient-to-r from-transparent via-zinc-900/30 to-transparent'
            : 'bg-gradient-to-r from-transparent via-white/40 to-transparent'
        }`}
      />
    </div>
  );
};

export default Clock;
