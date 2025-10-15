import React, { useEffect, useState, useRef } from 'react';

/*
  AccountAvatar attempts to display the current signed-in Chrome profile.
  Note: MV3 doesn't expose email directly without OAuth; we approximate:
   - Use chrome.identity.getProfileUserInfo for email (requires identity permission)
   - Use chrome.identity.getProfileUserInfo for id (not stable across all contexts)
   - Fallback to first letter of email or '?'
*/
export default function AccountAvatar() {
  const [info, setInfo] = useState({ email: '', id: '', name: '', picture: '' });
  const [open, setOpen] = useState(false);
  const [authState, setAuthState] = useState('idle'); // idle | loading | error
  const [authError, setAuthError] = useState('');
  const ref = useRef(null);
  // Detect placeholder client id (cannot sign-in until replaced)
  const manifest = chrome?.runtime?.getManifest?.();
  const placeholderClient = !!manifest?.oauth2?.client_id && manifest.oauth2.client_id.startsWith('REPLACE_WITH_OAUTH_CLIENT_ID');

  useEffect(() => {
    let active = true;
  const manifest = chrome?.runtime?.getManifest?.();
  const clientId = manifest?.oauth2?.client_id || '';
  const placeholder = clientId.startsWith('REPLACE_WITH_OAUTH_CLIENT_ID');
    const basic = () => new Promise(res => {
      if (chrome?.identity?.getProfileUserInfo) {
        chrome.identity.getProfileUserInfo(u => res(u || {}));
      } else res({});
    });
    const fetchProfile = async () => {
      const base = await basic();
      if (placeholder) { if (active) setInfo(prev => ({ ...prev, ...base })); return; }
      if (!chrome?.identity?.getAuthToken) { if (active) setInfo(prev => ({ ...prev, ...base })); return; }
      chrome.identity.getAuthToken({ interactive: false }, async (token) => {
        if (chrome.runtime.lastError || !token) { if (active) setInfo(prev => ({ ...prev, ...base })); return; }
        try {
          const data = await fetchUserInfo(token);
          if (active) setInfo(prev => ({ ...prev, ...base, ...data }));
        } catch {
          if (active) setInfo(prev => ({ ...prev, ...base }));
        }
      });
    };
    fetchProfile();
    return () => { active = false; };
  }, []);

  const fetchUserInfo = async (token) => {
    const resp = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + token } });
    if (!resp.ok) throw new Error('Userinfo fetch failed');
    const data = await resp.json();
    return { email: data.email || '', name: data.name || '', picture: data.picture || '', id: data.sub || '' };
  };

  const signIn = () => {
    if (!chrome?.identity?.getAuthToken) return;
    const manifest = chrome?.runtime?.getManifest?.();
    const clientId = manifest?.oauth2?.client_id || '';
    if (clientId.startsWith('REPLACE_WITH_OAUTH_CLIENT_ID')) {
      alert('Please configure a real OAuth Client ID in manifest.json before signing in.');
      return;
    }
    setAuthState('loading');
    setAuthError('');
    chrome.identity.getAuthToken({ interactive: true }, async (token) => {
      if (chrome.runtime.lastError || !token) {
        setAuthState('error');
        setAuthError(chrome.runtime.lastError?.message || 'Sign-in failed');
        setTimeout(() => setAuthState('idle'), 4000);
        return;
      }
      try {
        const data = await fetchUserInfo(token);
        setInfo(prev => ({ ...prev, ...data }));
        setAuthState('idle');
      } catch (e) {
        setAuthState('error');
        setAuthError(e.message);
        setTimeout(() => setAuthState('idle'), 4000);
      }
    });
  };

  const signOut = () => {
    if (!chrome?.identity?.getAuthToken) return;
    // Get existing token then revoke
    chrome.identity.getAuthToken({ interactive: false }, (token) => {
      if (token) {
        // Revoke remotely (best effort)
        fetch('https://accounts.google.com/o/oauth2/revoke?token=' + token).catch(() => {});
        chrome.identity.removeCachedAuthToken({ token }, () => {
          setInfo({ email: '', id: '', name: '', picture: '' });
        });
      } else {
        setInfo({ email: '', id: '', name: '', picture: '' });
      }
    });
  };

  useEffect(() => {
    const handler = (e) => {
      if (!ref.current || ref.current.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', handler);
    return () => document.removeEventListener('pointerdown', handler);
  }, []);

  const letter = (info.name || info.email) ? (info.name || info.email).charAt(0).toUpperCase() : null;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-11 h-11 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold flex items-center justify-center backdrop-blur-md border border-white/20 shadow-sm transition overflow-hidden relative"
        title={info.email || info.name || 'Account'}
      >
        {info.picture ? (
          <img src={info.picture} alt={info.name || 'avatar'} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        ) : letter ? (
          letter
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-6 h-6 text-white/80"
          >
            <circle cx="12" cy="8.5" r="4" />
            <path d="M4 19.5c1.5-4 5-6 8-6s6.5 2 8 6" />
          </svg>
        )}
        {authState === 'loading' && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-[10px] tracking-wide">…</span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-3 w-80 rounded-2xl overflow-hidden bg-neutral-900/85 backdrop-blur-2xl border border-white/15 shadow-[0_8px_32px_-8px_rgba(0,0,0,0.65)] animate-fadeIn">
          <div className="p-4 flex items-center gap-3 border-b border-white/10">
            <div className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center text-lg font-bold overflow-hidden ring-1 ring-white/10">
              {info.picture ? (
                <img src={info.picture} alt={info.name || 'avatar'} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : letter ? (
                letter
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-7 h-7 text-white/80"
                >
                  <circle cx="12" cy="8.5" r="4" />
                  <path d="M4 19.5c1.5-4 5-6 8-6s6.5 2 8 6" />
                </svg>
              )}
            </div>
            <div className="min-w-0">
              <div className="text-white font-medium truncate">{info.name || info.email || 'Not Signed In'}</div>
              <div className="text-white/50 text-xs truncate">{info.email || (authState === 'loading' ? 'Signing in…' : '—')}</div>
              {info.id && <div className="text-white/25 text-[10px] truncate">ID: {info.id}</div>}
            </div>
          </div>
          {/* Quick links */}
          <div className="py-2 text-sm flex flex-col gap-1">
            {placeholderClient && (
              <div className="px-4 py-2 text-xs text-amber-200/90 bg-amber-500/15 border border-amber-400/30 mx-2 rounded-lg leading-relaxed space-y-1">
                <div className="font-medium text-amber-100/90">OAuth not configured</div>
                <div>Replace the placeholder client_id in manifest.json to enable sign-in.</div>
                <button
                  onClick={() => window.open('https://developers.google.com/identity/protocols/oauth2', '_blank')}
                  className="mt-1 text-amber-200 underline underline-offset-2 hover:text-white"
                >Setup Guide</button>
              </div>
            )}
            {!placeholderClient && !info.email && (
              <div className="px-4 py-2 text-xs text-amber-300/80 bg-amber-400/10 border border-amber-400/30 mx-2 rounded-lg leading-relaxed">You are not signed in. Click the button below to sign in with Google.</div>
            )}
            <SectionLink icon={
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                <rect x="3" y="3" width="7" height="7" />
                <rect x="14" y="3" width="7" height="7" />
                <rect x="14" y="14" width="7" height="7" />
                <rect x="3" y="14" width="7" height="7" />
              </svg>
            } label="Google Drive" url="https://drive.google.com/" />
            <SectionLink icon={
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                <path d="M8 2v4" /><path d="M16 2v4" />
                <rect x="3" y="6" width="18" height="14" rx="2" />
                <path d="M3 10h18" />
              </svg>
            } label="Calendar" url="https://calendar.google.com/" />
            <SectionLink icon={
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                <path d="M4 4h16v16H4z" />
                <circle cx="9" cy="9" r="2.5" />
                <path d="M15.5 8.5h.01" />
                <path d="M13 14.5c-1 .5-2 .5-3 0L4 20h16l-7-5.5Z" />
              </svg>
            } label="Photos" url="https://photos.google.com/" />
            <div className="mt-2 mb-1 px-4 text-[10px] uppercase tracking-wider text-white/40">Account</div>
            <SectionLink icon={
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 8 18.6a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H2a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 3.6 8a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 8 3.6a1.65 1.65 0 0 0 1-1.51V2a2 2 0 1 1 4 0v.09c0 .67.39 1.27 1 1.51.61.24 1.31.1 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 20.4 8c.67 0 1.27.39 1.51 1H22a2 2 0 0 1 0 4h-.09c-.67 0-1.27.39-1.51 1Z" />
              </svg>
            } label="Manage Account" url="https://myaccount.google.com/" />
            <SectionLink icon={
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                <path d="M10.5 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 0 0-3 0" />
                <path d="M19 12c0 1.886-.737 3.637-1.929 4.929l2.121 2.121A11.953 11.953 0 0 0 23 12c0-2.761-1.12-5.26-2.929-7.071l-2.121 2.121A8.963 8.963 0 0 1 19 12Z" />
                <path d="M5 12c0-1.886.737-3.637 1.929-4.929L4.808 4.95A11.953 11.953 0 0 0 1 12c0 2.761 1.12 5.26 2.929 7.071l2.121-2.121A8.963 8.963 0 0 1 5 12Z" />
                <path d="M8.5 12c0 1.657 1.343 3 3 3v5c4.418 0 8-3.582 8-8s-3.582-8-8-8v5c-1.657 0-3 1.343-3 3Z" />
              </svg>
            } label="Privacy Checkup" url="https://myaccount.google.com/privacycheckup" />
            {/* Removed Chrome Settings link: chrome:// pages cannot be opened programmatically from extensions (was causing Not allowed to load local resource). */}
            {info.email ? (
              <button
                onClick={signOut}
                className="mt-1 mx-2 rounded-lg text-left px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-300 flex items-center gap-2 transition border border-red-500/20"
              >
                <span className="inline-block w-5 text-center">↩</span>
                Sign Out
              </button>
            ) : (
              <button
                onClick={signIn}
                disabled={authState === 'loading' || placeholderClient}
                className="mt-1 mx-2 rounded-lg text-left px-3 py-2 bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-50 text-emerald-300 flex items-center gap-2 transition border border-emerald-500/25"
              >
                <span className="inline-block w-5 text-center">🔐</span>
                {placeholderClient ? 'Configure OAuth First' : authState === 'loading' ? 'Signing In…' : 'Sign In with Google'}
              </button>
            )}
            {authState === 'error' && authError && (
              <div className="mx-2 mt-1 px-3 py-2 text-xs rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 leading-snug">
                {authError}
              </div>
            )}
          </div>
          <div className="px-4 pb-4 pt-3 text-[10px] text-white/40 leading-relaxed border-t border-white/10">
            Shortcuts open Google services in new tabs. Some internal pages may be restricted by Chrome policies.
          </div>
        </div>
      )}
    </div>
  );
}

// Small helper component for consistent link rows
function SectionLink({ icon, label, url }) {
  return (
    <button
      onClick={() => window.open(url, '_blank')}
      className="w-full text-left px-4 py-2 hover:bg-white/10 text-white/90 flex items-center gap-3 transition"
    >
      <span className="inline-flex items-center justify-center w-5 h-5 text-white/80">{icon}</span>
      <span className="truncate flex-1">{label}</span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5 text-white/40">
        <path d="M7 17 17 7" />
        <path d="M8 7h9v9" />
      </svg>
    </button>
  );
}
