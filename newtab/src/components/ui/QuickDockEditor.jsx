import React, { useMemo, useState } from 'react';
import { useSettings } from '../../hooks/useSettings.js';
import {
  DEFAULT_DOCK_LINKS,
  normalizeDockUrl,
  normalizeIconInput,
  suggestTitleFromUrl,
} from '../../lib/dockLinks.js';
import DockIcon from './DockIcon.jsx';

function makeLinkId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `dock-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function QuickDockEditor({ listMaxHeightClass = 'max-h-[34vh]', showResetInline = false }) {
  const { settings, updateSetting } = useSettings();

  const links = useMemo(
    () => (Array.isArray(settings.dockLinks) ? settings.dockLinks : DEFAULT_DOCK_LINKS),
    [settings.dockLinks]
  );

  const [editingId, setEditingId] = useState(null);
  const [titleInput, setTitleInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [iconInput, setIconInput] = useState('');
  const [error, setError] = useState('');

  const previewHref = useMemo(() => normalizeDockUrl(urlInput), [urlInput]);

  const clearForm = () => {
    setEditingId(null);
    setTitleInput('');
    setUrlInput('');
    setIconInput('');
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const normalizedUrl = normalizeDockUrl(urlInput);
    if (!normalizedUrl) {
      setError('Enter a valid website URL (e.g. https://reddit.com).');
      return;
    }

    const rawIcon = iconInput.trim();
    const normalizedIcon = normalizeIconInput(rawIcon);
    if (rawIcon && !normalizedIcon) {
      setError('Logo must be an http(s) image URL or si:<brand> (e.g. si:reddit).');
      return;
    }

    const finalTitle = titleInput.trim() || suggestTitleFromUrl(normalizedUrl) || 'Link';

    if (editingId) {
      const next = links.map((item) =>
        item.id === editingId
          ? { ...item, title: finalTitle, href: normalizedUrl, iconUrl: normalizedIcon }
          : item
      );
      updateSetting('dockLinks', next);
    } else {
      const next = [
        ...links,
        {
          id: makeLinkId(),
          title: finalTitle,
          href: normalizedUrl,
          iconUrl: normalizedIcon,
        },
      ];
      updateSetting('dockLinks', next);
    }

    clearForm();
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setTitleInput(item.title || '');
    setUrlInput(item.href || '');
    setIconInput(item.iconUrl || '');
    setError('');
  };

  const handleDelete = (id) => {
    const next = links.filter((item) => item.id !== id);
    updateSetting('dockLinks', next);
    if (editingId === id) {
      clearForm();
    }
  };

  const handleMove = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= links.length) return;
    const next = [...links];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    updateSetting('dockLinks', next);
  };

  const handleResetDefaults = () => {
    updateSetting('dockLinks', DEFAULT_DOCK_LINKS);
    clearForm();
  };

  return (
    <div className="space-y-4 text-[13px]">
      {/* Add / Edit Form */}
      <form onSubmit={handleSubmit} className="rounded-xl border border-white/10 bg-white/[0.04] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wide text-white/75">
            {editingId ? 'Edit Quick Link' : 'Add Quick Link'}
          </span>
          {editingId && (
            <button
              type="button"
              onClick={clearForm}
              className="text-[11px] text-white/55 hover:text-white underline"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div className="flex items-start gap-3">
          {/* Live Logo Preview */}
          <div
            title="Live logo preview"
            className="w-11 h-11 shrink-0 rounded-xl bg-neutral-800/80 border border-white/15 p-2 flex items-center justify-center"
          >
            <DockIcon
              title={titleInput || suggestTitleFromUrl(previewHref)}
              href={previewHref}
              iconUrl={iconInput}
            />
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={titleInput}
              onChange={(e) => {
                setTitleInput(e.target.value);
                if (error) setError('');
              }}
              placeholder="Name (e.g. Reddit)"
              className="bg-neutral-800/80 border border-white/15 rounded-lg px-3 py-2 text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-white/30"
            />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                if (error) setError('');
              }}
              placeholder="URL (e.g. reddit.com)"
              className="bg-neutral-800/80 border border-white/15 rounded-lg px-3 py-2 text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-white/30"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={iconInput}
            onChange={(e) => {
              setIconInput(e.target.value);
              if (error) setError('');
            }}
            placeholder="Logo (optional): leave blank for Auto, paste image URL, or si:reddit"
            className="flex-1 min-w-0 bg-neutral-800/80 border border-white/15 rounded-lg px-3 py-2 text-[12px] text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-white/30"
          />
          {iconInput && (
            <button
              type="button"
              onClick={() => setIconInput('')}
              className="px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] text-white/75"
              title="Reset to automatic logo detection"
            >
              Auto
            </button>
          )}
          <button
            type="submit"
            className="px-3.5 py-2 rounded-lg bg-white/90 hover:bg-white text-neutral-900 font-medium text-[12px] transition shrink-0"
          >
            {editingId ? 'Save' : 'Add'}
          </button>
        </div>

        <p className="text-[11px] text-white/40 leading-relaxed">
          Auto resolves brand logos, website favicons, or a monogram badge. Use <code className="text-white/65">si:&lt;slug&gt;</code> for a monochrome brand icon.
        </p>

        {error && <p className="text-[12px] text-red-400">{error}</p>}
      </form>

      {/* Existing Links */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wide text-white/75">
            Dock Links ({links.length})
          </span>
          {showResetInline && (
            <button
              type="button"
              onClick={handleResetDefaults}
              className="text-[11px] text-white/55 hover:text-white transition"
            >
              Restore default 8 links
            </button>
          )}
        </div>

        {links.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/15 p-6 text-center text-white/45 text-[12px]">
            No quick dock links configured. Add one above or restore defaults.
          </div>
        ) : (
          <div className={`space-y-1.5 ${listMaxHeightClass} overflow-y-auto custom-thin-scrollbar pr-1`}>
            {links.map((item, idx) => {
              const isEditing = editingId === item.id;
              return (
                <div
                  key={item.id || item.href}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2 transition ${
                    isEditing
                      ? 'border-white/35 bg-white/10'
                      : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="w-8 h-8 shrink-0 rounded-lg bg-neutral-800/80 border border-white/10 p-1.5 flex items-center justify-center">
                    <DockIcon title={item.title} href={item.href} iconUrl={item.iconUrl} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="text-white/90 font-medium truncate text-[13px]">
                      {item.title}
                    </div>
                    <div className="text-white/45 truncate text-[11px]">
                      {item.href}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 disabled:opacity-25 disabled:pointer-events-none"
                      title="Move up"
                      aria-label={`Move ${item.title} up`}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m18 15-6-6-6 6" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === links.length - 1}
                      className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 disabled:opacity-25 disabled:pointer-events-none"
                      title="Move down"
                      aria-label={`Move ${item.title} down`}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      className="p-1.5 rounded-lg text-white/65 hover:text-white hover:bg-white/10"
                      title="Edit link"
                      aria-label={`Edit ${item.title}`}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 3.487a2.1 2.1 0 1 1 2.97 2.97L7.5 18.79l-4 1 1-4L16.862 3.487Z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 rounded-lg text-red-300/75 hover:text-red-300 hover:bg-red-500/15"
                      title="Remove link"
                      aria-label={`Remove ${item.title}`}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
