import React, { useEffect, useRef } from 'react';
import { useSettings } from '../../hooks/useSettings.js';
import { DEFAULT_DOCK_LINKS } from '../../lib/dockLinks.js';
import QuickDockEditor from './QuickDockEditor.jsx';

export default function QuickDockManager({ onClose }) {
  const { updateSetting } = useSettings();
  const modalRef = useRef(null);

  useEffect(() => {
    const handlePointerDown = (e) => {
      if (!modalRef.current || modalRef.current.contains(e.target)) return;
      onClose?.();
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[12000] flex items-center justify-center p-4">
      <div className="absolute inset-0 backdrop-blur-md bg-black/45" />
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label="Manage Quick Dock"
        className="clove-surface relative w-[560px] max-w-[94vw] max-h-[86vh] flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-neutral-900/90 backdrop-blur-2xl shadow-[0_12px_48px_-12px_rgba(0,0,0,0.75)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
          <div>
            <h2 className="text-white font-semibold tracking-wide text-sm">Manage Quick Dock</h2>
            <p className="text-[11px] text-white/45 mt-0.5">
              Add, reorder, edit links, and customize dock logos
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/10 text-white/70 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/30"
            aria-label="Close quick dock manager"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
              <path d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto custom-thin-scrollbar flex-1 min-h-0">
          <QuickDockEditor />
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-white/10 flex items-center justify-between text-[12px] shrink-0">
          <button
            type="button"
            onClick={() => updateSetting('dockLinks', DEFAULT_DOCK_LINKS)}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/65 hover:text-white border border-white/10 transition"
          >
            Reset Defaults
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-medium transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
