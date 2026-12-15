import React, { useEffect, useRef, useState } from 'react';
import { useSettings } from '../../hooks/useSettings.js';

const GOOGLE_QUICK_APPS = [
  {
    label: 'Drive',
    url: 'https://drive.google.com/',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
        <path d="M12 3 4.5 16h15L12 3Z" />
        <path d="M4.5 16 7 20h10l2.5-4" />
      </svg>
    ),
  },
  {
    label: 'Calendar',
    url: 'https://calendar.google.com/',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
        <path d="M8 2v4M16 2v4" />
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M3 10h18" />
      </svg>
    ),
  },
  {
    label: 'Docs',
    url: 'https://docs.google.com/',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6M8 13h8M8 17h6" />
      </svg>
    ),
  },
  {
    label: 'Photos',
    url: 'https://photos.google.com/',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <circle cx="9" cy="9" r="2" />
        <path d="m21 15-4.5-4.5a2 2 0 0 0-2.8 0L5 19" />
      </svg>
    ),
  },
];

function AvatarGraphic({ letter, sizeClass = 'w-6 h-6', textClass = 'text-sm' }) {
  if (letter) {
    return <span className={`font-semibold text-white select-none ${textClass}`}>{letter}</span>;
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${sizeClass} text-white/80`}
    >
      <circle cx="12" cy="8.5" r="4" />
      <path d="M4 19.5c1.5-4 5-6 8-6s6.5 2 8 6" />
    </svg>
  );
}

export default function AccountAvatar({ isClove = false, isOmen = false }) {
  const { settings, updateSetting } = useSettings();
  const [email, setEmail] = useState('');
  const [open, setOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    let active = true;
    if (typeof chrome !== 'undefined' && chrome?.identity?.getProfileUserInfo) {
      chrome.identity.getProfileUserInfo((u) => {
        if (active && u?.email) setEmail(u.email);
      });
    }
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handlePointerDown = (e) => {
      if (!ref.current || ref.current.contains(e.target)) return;
      setOpen(false);
      setEditingName(false);
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setEditingName(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const displayName = (settings.profileName || '').trim() || email || 'Echo Profile';
  const letter = displayName !== 'Echo Profile'
    ? displayName.charAt(0).toUpperCase()
    : email
    ? email.charAt(0).toUpperCase()
    : null;

  const startEditName = () => {
    setNameDraft((settings.profileName || '').trim());
    setEditingName(true);
  };

  const saveName = (e) => {
    e.preventDefault();
    updateSetting('profileName', nameDraft.trim());
    setEditingName(false);
  };

  return (
    <div ref={ref} className="relative">
      {/* Top-right trigger button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open profile menu"
        aria-expanded={open}
        title={email || displayName}
        className="clove-surface clove-surface-interactive w-11 h-11 md:w-[2.75rem] md:h-[2.75rem] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-md border border-white/20 shadow-sm transition overflow-hidden cursor-pointer"
      >
        <AvatarGraphic letter={letter} sizeClass="w-5 h-5" textClass="text-sm" />
      </button>

      {/* Profile Popover Card */}
      {open && (
        <div
          role="dialog"
          aria-label="Profile menu"
          className="clove-surface absolute right-0 mt-3 w-80 rounded-2xl overflow-hidden bg-neutral-900/90 backdrop-blur-2xl border border-white/15 shadow-[0_16px_48px_-12px_rgba(0,0,0,0.8)]"
        >
          {/* Header Banner */}
          <div
            className={`p-4 border-b border-white/10 ${
              isClove
                ? 'bg-gradient-to-br from-fuchsia-500/20 via-purple-900/15 to-teal-400/15'
                : isOmen
                ? 'bg-gradient-to-br from-indigo-500/25 via-slate-900/20 to-cyan-400/15'
                : 'bg-gradient-to-br from-white/[0.08] to-transparent'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 shrink-0 rounded-2xl border flex items-center justify-center overflow-hidden shadow-inner ${
                  isClove
                    ? 'bg-gradient-to-br from-fuchsia-500/35 to-teal-400/25 border-fuchsia-300/35'
                    : isOmen
                    ? 'bg-gradient-to-br from-indigo-500/35 to-cyan-400/25 border-cyan-300/35'
                    : 'bg-gradient-to-br from-white/20 to-white/5 border-white/15'
                }`}
              >
                <AvatarGraphic letter={letter} sizeClass="w-6 h-6" textClass="text-lg" />
              </div>

              <div className="min-w-0 flex-1">
                {!editingName ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[14px] font-semibold text-white truncate">
                      {displayName}
                    </span>
                    <button
                      type="button"
                      onClick={startEditName}
                      title="Edit display name"
                      aria-label="Edit display name"
                      className="p-1 rounded-md text-white/45 hover:text-white hover:bg-white/10 transition shrink-0 cursor-pointer"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3 h-3">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 3.487a2.1 2.1 0 1 1 2.97 2.97L7.5 18.79l-4 1 1-4L16.862 3.487Z" />
                      </svg>
                    </button>
                  </div>
                ) : (
                  <form onSubmit={saveName} className="flex items-center gap-1">
                    <input
                      autoFocus
                      type="text"
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      placeholder="Your name"
                      maxLength={40}
                      className="w-full min-w-0 bg-neutral-800/90 border border-white/25 rounded-lg px-2 py-1 text-[12px] text-white outline-none"
                    />
                    <button
                      type="submit"
                      className="px-2 py-1 rounded-lg bg-white/85 hover:bg-white text-neutral-900 text-[11px] font-semibold shrink-0 cursor-pointer"
                    >
                      Save
                    </button>
                  </form>
                )}

                <div className="text-[11px] text-white/50 truncate mt-0.5">
                  {email || 'Echo Workspace'}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Google Apps Grid */}
          <div className="p-3 space-y-3">
            <div>
              <div className="px-1 mb-2 text-[10px] font-medium uppercase tracking-wider text-white/40">
                Google Workspace
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {GOOGLE_QUICK_APPS.map((app) => (
                  <button
                    key={app.label}
                    type="button"
                    onClick={() => {
                      window.open(app.url, '_blank');
                      setOpen(false);
                    }}
                    className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-white/80 hover:text-white transition cursor-pointer"
                  >
                    {app.icon}
                    <span className="text-[10px] font-medium">{app.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Account Actions */}
            <div className="space-y-1 border-t border-white/10 pt-2.5">
              <AccountRow
                label="Manage Google Account"
                onClick={() => window.open('https://myaccount.google.com/', '_blank')}
              />
              <AccountRow
                label="Privacy Checkup"
                onClick={() => window.open('https://myaccount.google.com/privacycheckup', '_blank')}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AccountRow({ label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-white/[0.08] text-white/80 hover:text-white text-[12px] flex items-center justify-between transition cursor-pointer"
    >
      <span>{label}</span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5 text-white/40">
        <path d="M7 17 17 7M8 7h9v9" />
      </svg>
    </button>
  );
}
