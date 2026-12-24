import React, { useEffect, useMemo, useState } from 'react';
import {
  getHostname,
  getLogoCandidates,
  getMonogram,
  isLinkedInHost,
  normalizeIconInput,
} from '../../lib/dockLinks.js';

const MONOGRAM_ACCENTS = [
  'from-sky-500/35 to-blue-600/35 border-sky-300/25',
  'from-violet-500/35 to-purple-600/35 border-violet-300/25',
  'from-emerald-500/35 to-teal-600/35 border-emerald-300/25',
  'from-amber-500/35 to-orange-600/35 border-amber-300/25',
  'from-rose-500/35 to-pink-600/35 border-rose-300/25',
  'from-cyan-500/35 to-indigo-600/35 border-cyan-300/25',
];

function pickAccentClass(seed) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return MONOGRAM_ACCENTS[hash % MONOGRAM_ACCENTS.length];
}

const LinkedInSvg = () => (
  <svg className="dock-brand-icon w-full h-full object-contain" viewBox="0 0 24 24" fill="white" aria-hidden="true">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

export default function DockIcon({ title = '', href = '', iconUrl = '' }) {
  const host = useMemo(() => getHostname(href), [href]);
  const hasCustomIcon = Boolean(normalizeIconInput(iconUrl));
  const useLinkedInSvg = !hasCustomIcon && isLinkedInHost(host);

  const candidates = useMemo(
    () => (useLinkedInSvg ? [] : getLogoCandidates({ href, iconUrl })),
    [useLinkedInSvg, href, iconUrl]
  );

  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    setCandidateIdx(0);
  }, [href, iconUrl]);

  if (useLinkedInSvg) {
    return <LinkedInSvg />;
  }

  const current = candidates[candidateIdx];
  if (current) {
    const isFaviconOrCustom = current.kind !== 'brand';
    return (
      <img
        alt={title || host || 'Quick link'}
        src={current.src}
        className={
          isFaviconOrCustom
            ? 'w-full h-full object-contain rounded-lg'
            : 'dock-brand-icon w-full h-full object-contain'
        }
        onError={() => setCandidateIdx((idx) => idx + 1)}
      />
    );
  }

  const monogram = getMonogram(title, href);
  const accent = pickAccentClass(host || title || 'echo');

  return (
    <div
      className={`w-full h-full rounded-xl bg-gradient-to-br ${accent} border flex items-center justify-center text-white font-semibold text-[11px] tracking-tight select-none shadow-inner`}
      aria-hidden="true"
    >
      {monogram}
    </div>
  );
}
