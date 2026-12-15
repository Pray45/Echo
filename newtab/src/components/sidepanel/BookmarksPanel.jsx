import React, { useEffect, useMemo, useRef, useState } from 'react';
import DockIcon from '../ui/DockIcon.jsx';
import { getHostname, normalizeDockUrl, suggestTitleFromUrl } from '../../lib/dockLinks.js';
import { useBookmarksVault } from '../../hooks/useBookmarksVault.js';

export default function BookmarksPanel() {
  const {
    items,
    createFolder,
    createSite,
    updateItem,
    deleteItem,
    toggleFolder,
    expandFolder,
    setAllExpanded,
  } = useBookmarksVault();

  const [search, setSearch] = useState('');
  const [selectedFolderId, setSelectedFolderId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [editor, setEditor] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const primaryInputRef = useRef(null);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.altKey && e.key.toLowerCase() === 'x') {
        e.preventDefault();
        window.close();
        return;
      }
      if (e.key === 'Escape' && editor) {
        setEditor(null);
        setErrorMsg('');
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [editor]);

  useEffect(() => {
    if (editor) {
      setTimeout(() => primaryInputRef.current?.focus(), 15);
    }
  }, [editor]);

  useEffect(() => {
    if (confirmDeleteId && !items.some((x) => x.id === confirmDeleteId)) {
      setConfirmDeleteId(null);
    }
  }, [items, confirmDeleteId]);

  const folders = useMemo(
    () => items.filter((item) => item.type === 'folder').sort((a, b) => a.name.localeCompare(b.name)),
    [items]
  );

  const folderMap = useMemo(() => new Map(folders.map((f) => [f.id, f])), [folders]);
  const folderCount = folders.length;
  const siteCount = items.length - folderCount;

  const childrenMap = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      const key = item.parentId || '__root__';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    }
    for (const [, list] of map.entries()) {
      list.sort((a, b) => {
        if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
    }
    return map;
  }, [items]);

  const folderPathOptions = useMemo(() => {
    const getPath = (folder) => {
      const parts = [];
      let cur = folder;
      const seen = new Set();
      while (cur && !seen.has(cur.id)) {
        seen.add(cur.id);
        parts.unshift(cur.name);
        cur = cur.parentId ? folderMap.get(cur.parentId) : null;
      }
      return parts.join(' / ');
    };
    return folders
      .map((f) => ({ id: f.id, label: getPath(f) }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [folders, folderMap]);

  const breadcrumbs = useMemo(() => {
    const trail = [];
    let cur = selectedFolderId ? folderMap.get(selectedFolderId) : null;
    const seen = new Set();
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      trail.unshift(cur);
      cur = cur.parentId ? folderMap.get(cur.parentId) : null;
    }
    return trail;
  }, [selectedFolderId, folderMap]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return null;
    return items
      .filter((item) => {
        if (item.name.toLowerCase().includes(q)) return true;
        if (item.type === 'site' && item.url.toLowerCase().includes(q)) return true;
        return false;
      })
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }, [items, search]);

  const openCreateFolder = (parentId = selectedFolderId) => {
    setErrorMsg('');
    setConfirmDeleteId(null);
    setEditor({
      mode: 'create-folder',
      name: '',
      url: '',
      parentId: parentId || null,
    });
  };

  const openCreateSite = (parentId = selectedFolderId) => {
    setErrorMsg('');
    setConfirmDeleteId(null);
    const initial = {
      mode: 'create-site',
      name: '',
      url: '',
      parentId: parentId || null,
    };

    if (typeof chrome !== 'undefined' && chrome?.tabs?.query) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const activeTab = tabs?.[0];
        const tabUrl = activeTab?.url || '';
        const isHttp = tabUrl.startsWith('http://') || tabUrl.startsWith('https://');
        setEditor({
          ...initial,
          url: isHttp ? tabUrl : '',
          name: isHttp ? (activeTab?.title || '') : '',
        });
      });
    } else {
      setEditor(initial);
    }
  };

  const openEditItem = (item) => {
    setErrorMsg('');
    setConfirmDeleteId(null);
    setEditor({
      mode: item.type === 'folder' ? 'edit-folder' : 'edit-site',
      id: item.id,
      name: item.name,
      url: item.url || '',
      parentId: item.parentId || null,
    });
  };

  const handleSaveEditor = (e) => {
    e.preventDefault();
    if (!editor) return;
    setErrorMsg('');

    if (editor.mode === 'create-folder') {
      const created = createFolder(editor.name, editor.parentId);
      if (!created) {
        setErrorMsg('Folder name is required.');
        return;
      }
      if (editor.parentId) expandFolder(editor.parentId);
      setSelectedFolderId(created.id);
      setEditor(null);
      return;
    }

    if (editor.mode === 'edit-folder') {
      if (!editor.name.trim()) {
        setErrorMsg('Folder name cannot be empty.');
        return;
      }
      updateItem(editor.id, { name: editor.name, parentId: editor.parentId });
      setEditor(null);
      return;
    }

    const normalizedUrl = normalizeDockUrl(editor.url);
    if (!normalizedUrl) {
      setErrorMsg('Enter a valid URL (e.g. github.com).');
      return;
    }
    const resolvedName = editor.name.trim() || suggestTitleFromUrl(normalizedUrl);

    if (editor.mode === 'create-site') {
      createSite(resolvedName, normalizedUrl, editor.parentId);
      if (editor.parentId) expandFolder(editor.parentId);
      setEditor(null);
      return;
    }

    if (editor.mode === 'edit-site') {
      updateItem(editor.id, {
        name: resolvedName,
        url: normalizedUrl,
        parentId: editor.parentId,
      });
      setEditor(null);
    }
  };

  const handleDeleteClick = (item) => {
    const hasChildren = item.type === 'folder' && (childrenMap.get(item.id)?.length || 0) > 0;
    if (hasChildren && confirmDeleteId !== item.id) {
      setConfirmDeleteId(item.id);
      return;
    }
    if (selectedFolderId === item.id) {
      setSelectedFolderId(item.parentId || null);
    }
    deleteItem(item.id);
    setConfirmDeleteId(null);
  };

  const renderTreeNodes = (parentId = null, depth = 0) => {
    const key = parentId || '__root__';
    const list = childrenMap.get(key) || [];
    if (list.length === 0) return null;

    return list.map((item) => {
      if (item.type === 'folder') {
        const children = childrenMap.get(item.id) || [];
        const isSelected = selectedFolderId === item.id;
        const isConfirming = confirmDeleteId === item.id;

        return (
          <div key={item.id}>
            <div
              style={{ paddingLeft: `${6 + depth * 14}px` }}
              className={`group flex items-center gap-1 pr-1.5 h-7 rounded-[4px] transition-colors ${
                isSelected
                  ? 'bg-[#22262e] text-zinc-100'
                  : 'text-zinc-300 hover:bg-[#1a1c21] hover:text-zinc-100'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleFolder(item.id)}
                className="p-0.5 text-zinc-500 hover:text-zinc-200 cursor-pointer shrink-0"
                title={item.expanded ? 'Collapse' : 'Expand'}
              >
                <svg
                  viewBox="0 0 16 16"
                  fill="currentColor"
                  className={`w-3.5 h-3.5 transition-transform ${item.expanded ? 'rotate-90' : ''}`}
                >
                  <path d="M6.22 4.22a.75.75 0 0 1 1.06 0l3.25 3.25a.75.75 0 0 1 0 1.06l-3.25 3.25a.75.75 0 0 1-1.06-1.06L8.94 8 6.22 5.28a.75.75 0 0 1 0-1.06Z" />
                </svg>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedFolderId(isSelected ? null : item.id);
                  if (!item.expanded) toggleFolder(item.id);
                }}
                className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  className="w-3.5 h-3.5 text-zinc-400 shrink-0"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"
                  />
                </svg>
                <span className="text-[12.5px] font-medium truncate">{item.name}</span>
                <span className="text-[10.5px] text-zinc-500 tabular-nums shrink-0">{children.length}</span>
              </button>

              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                <button
                  type="button"
                  onClick={() => openCreateSite(item.id)}
                  className="p-1 rounded-[3px] text-zinc-400 hover:text-zinc-100 hover:bg-[#2a2e37] cursor-pointer"
                  title="Add site to folder"
                >
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="w-3.5 h-3.5">
                    <path strokeLinecap="round" d="M8 3.5v9M3.5 8h9" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => openEditItem(item)}
                  className="p-1 rounded-[3px] text-zinc-400 hover:text-zinc-100 hover:bg-[#2a2e37] cursor-pointer"
                  title="Rename or move folder"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-3 h-3">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 3.487a2.1 2.1 0 1 1 2.97 2.97L7.5 18.79l-4 1 1-4L16.862 3.487Z" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteClick(item)}
                  className={`rounded-[3px] text-[10px] font-medium transition-colors cursor-pointer ${
                    isConfirming
                      ? 'px-1.5 py-0.5 bg-red-950/90 text-red-200 border border-red-700/60'
                      : 'p-1 text-zinc-400 hover:text-red-300 hover:bg-[#2a2e37]'
                  }`}
                  title={isConfirming ? 'Click again to delete folder and contents' : 'Delete folder'}
                >
                  {isConfirming ? 'Delete?' : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-3 h-3">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16m-10 4v6m4-6v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {item.expanded && (
              <div
                style={{ marginLeft: `${12 + depth * 14}px` }}
                className="border-l border-[#23262e] pl-1 space-y-px"
              >
                {children.length > 0 ? (
                  renderTreeNodes(item.id, 0)
                ) : (
                  <div className="pl-5 py-1 text-[11px] text-zinc-600">
                    Empty folder
                  </div>
                )}
              </div>
            )}
          </div>
        );
      }

      // Saved site row
      return (
        <div
          key={item.id}
          style={{ paddingLeft: `${10 + depth * 14}px` }}
          className="group flex items-center gap-2 pr-1.5 h-7 rounded-[4px] hover:bg-[#1a1c21] transition-colors"
        >
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-w-0 flex items-center gap-2 text-left"
            title={item.url}
          >
            <div className="w-4 h-4 shrink-0 flex items-center justify-center">
              <DockIcon title={item.name} href={item.url} className="w-3.5 h-3.5" />
            </div>
            <span className="text-[12.5px] text-zinc-200 group-hover:text-white truncate">{item.name}</span>
            <span className="text-[10.5px] text-zinc-500 truncate ml-auto hidden sm:inline">
              {getHostname(item.url)}
            </span>
          </a>

          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
            <button
              type="button"
              onClick={() => openEditItem(item)}
              className="p-1 rounded-[3px] text-zinc-400 hover:text-zinc-100 hover:bg-[#2a2e37] cursor-pointer"
              title="Edit site"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-3 h-3">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 3.487a2.1 2.1 0 1 1 2.97 2.97L7.5 18.79l-4 1 1-4L16.862 3.487Z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => handleDeleteClick(item)}
              className="p-1 rounded-[3px] text-zinc-400 hover:text-red-300 hover:bg-[#2a2e37] cursor-pointer"
              title="Delete site"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-3 h-3">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16m-10 4v6m4-6v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" />
              </svg>
            </button>
          </div>
        </div>
      );
    });
  };

  return (
    <div className="h-screen w-full flex flex-col bg-[#111214] text-zinc-100 select-none text-[13px] antialiased">
      {/* Header */}
      <header className="flex items-center justify-between px-3 py-2.5 border-b border-[#252830] bg-[#16181c]">
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-4 h-4 text-zinc-400">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 4h14a1 1 0 0 1 1 1v15l-8-4-8 4V5a1 1 0 0 1 1-1Z" />
          </svg>
          <h1 className="text-[13px] font-semibold tracking-[-0.01em] text-zinc-100">Bookmarks</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-zinc-500 tabular-nums">
            {folderCount}F · {siteCount}S
          </span>
          <kbd className="text-[10px] font-mono text-zinc-400 bg-[#1e2025] border border-[#2c3038] px-1.5 py-0.5 rounded-[3px]">
            Alt+X
          </kbd>
        </div>
      </header>

      {/* Search & Toolbar */}
      <div className="px-3 py-2 border-b border-[#252830] bg-[#141518] space-y-2">
        <div className="relative">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter folders and sites..."
            className="w-full h-7 rounded-[4px] bg-[#111214] border border-[#2a2d34] focus:border-blue-500 pl-7 pr-6 text-[12px] text-zinc-100 placeholder-zinc-500 outline-none transition-colors"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
              aria-label="Clear filter"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3 h-3">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openCreateFolder(selectedFolderId)}
            className="flex-1 h-7 inline-flex items-center justify-center gap-1.5 px-2.5 rounded-[4px] border border-[#2a2d34] bg-[#1b1d22] hover:bg-[#23262d] text-[11.5px] font-medium text-zinc-200 transition-colors cursor-pointer"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="w-3.5 h-3.5 text-zinc-400">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 11v4m-2-2h4" />
            </svg>
            <span>New Folder</span>
          </button>
          <button
            type="button"
            onClick={() => openCreateSite(selectedFolderId)}
            className="flex-1 h-7 inline-flex items-center justify-center gap-1.5 px-2.5 rounded-[4px] border border-[#2a2d34] bg-[#1b1d22] hover:bg-[#23262d] text-[11.5px] font-medium text-zinc-200 transition-colors cursor-pointer"
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" className="w-3.5 h-3.5 text-zinc-400">
              <path strokeLinecap="round" d="M8 3.5v9M3.5 8h9" />
            </svg>
            <span>Add Site</span>
          </button>
          {folderCount > 0 && (
            <button
              type="button"
              onClick={() => setAllExpanded(!folders.every((f) => f.expanded))}
              className="h-7 w-7 inline-flex items-center justify-center rounded-[4px] border border-[#2a2d34] bg-[#1b1d22] hover:bg-[#23262d] text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer shrink-0"
              title={folders.every((f) => f.expanded) ? 'Collapse all folders' : 'Expand all folders'}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-3.5 h-3.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="m7 15 5 5 5-5M7 9l5-5 5 5" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Location Breadcrumb Bar */}
      <div className="px-3 py-1.5 border-b border-[#1f2229] bg-[#111214] flex items-center gap-1 text-[11px] text-zinc-500 overflow-x-auto">
        <button
          type="button"
          onClick={() => setSelectedFolderId(null)}
          className={`hover:text-zinc-200 cursor-pointer shrink-0 ${!selectedFolderId ? 'text-zinc-200 font-medium' : ''}`}
        >
          Root
        </button>
        {breadcrumbs.map((folder) => (
          <React.Fragment key={folder.id}>
            <span className="text-zinc-600">/</span>
            <button
              type="button"
              onClick={() => setSelectedFolderId(folder.id)}
              className={`hover:text-zinc-200 truncate max-w-[110px] cursor-pointer ${
                selectedFolderId === folder.id ? 'text-zinc-200 font-medium' : ''
              }`}
            >
              {folder.name}
            </button>
          </React.Fragment>
        ))}
      </div>

      {/* Inline Create / Update Form */}
      {editor && (
        <form onSubmit={handleSaveEditor} className="p-3 border-b border-[#252830] bg-[#16181c] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              {editor.mode === 'create-folder' && 'New Folder'}
              {editor.mode === 'edit-folder' && 'Update Folder'}
              {editor.mode === 'create-site' && 'Add Site'}
              {editor.mode === 'edit-site' && 'Update Site'}
            </span>
            <button
              type="button"
              onClick={() => {
                setEditor(null);
                setErrorMsg('');
              }}
              className="text-[11px] text-zinc-400 hover:text-zinc-200 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {(editor.mode === 'create-site' || editor.mode === 'edit-site') && (
            <div>
              <label className="block text-[10.5px] text-zinc-500 mb-1">URL</label>
              <input
                ref={primaryInputRef}
                type="text"
                value={editor.url}
                onChange={(e) => setEditor((prev) => ({ ...prev, url: e.target.value }))}
                placeholder="https://example.com"
                className="w-full h-7 rounded-[4px] bg-[#111214] border border-[#2c3038] focus:border-blue-500 px-2.5 text-[12px] text-zinc-100 placeholder-zinc-600 outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-[10.5px] text-zinc-500 mb-1">Name</label>
            <input
              ref={editor.mode.includes('folder') ? primaryInputRef : undefined}
              type="text"
              value={editor.name}
              onChange={(e) => setEditor((prev) => ({ ...prev, name: e.target.value }))}
              placeholder={editor.mode.includes('folder') ? 'Folder name' : 'Display name (optional)'}
              className="w-full h-7 rounded-[4px] bg-[#111214] border border-[#2c3038] focus:border-blue-500 px-2.5 text-[12px] text-zinc-100 placeholder-zinc-600 outline-none"
            />
          </div>

          <div>
            <label className="block text-[10.5px] text-zinc-500 mb-1">Folder</label>
            <select
              value={editor.parentId || ''}
              onChange={(e) => setEditor((prev) => ({ ...prev, parentId: e.target.value || null }))}
              className="w-full h-7 rounded-[4px] bg-[#111214] border border-[#2c3038] focus:border-blue-500 px-2 text-[12px] text-zinc-100 outline-none"
            >
              <option value="">Root</option>
              {folderPathOptions
                .filter((opt) => opt.id !== editor.id)
                .map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
            </select>
          </div>

          {errorMsg && <div className="text-[11px] text-red-400">{errorMsg}</div>}

          <div className="flex justify-end gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={() => {
                setEditor(null);
                setErrorMsg('');
              }}
              className="h-7 px-3 rounded-[4px] border border-[#2c3038] bg-[#1b1d22] hover:bg-[#23262d] text-[11.5px] text-zinc-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-7 px-3 rounded-[4px] bg-zinc-100 hover:bg-white text-zinc-950 text-[11.5px] font-semibold cursor-pointer"
            >
              Save
            </button>
          </div>
        </form>
      )}

      {/* File Tree / Filter Results */}
      <main className="flex-1 min-h-0 overflow-y-auto custom-thin-scrollbar px-2 py-2 space-y-px">
        {items.length === 0 ? (
          <div className="px-3 py-10 text-center text-[12px] text-zinc-500 leading-relaxed">
            No bookmarks saved yet.
            <br />
            Use <span className="text-zinc-300">New Folder</span> or <span className="text-zinc-300">Add Site</span> above.
          </div>
        ) : filteredItems ? (
          filteredItems.length === 0 ? (
            <div className="px-3 py-8 text-center text-[12px] text-zinc-500">
              No matches for "{search}".
            </div>
          ) : (
            filteredItems.map((item) =>
              item.type === 'folder' ? (
                <div
                  key={item.id}
                  className="flex items-center gap-2 px-2 h-7 rounded-[4px] hover:bg-[#1a1c21]"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="w-3.5 h-3.5 text-zinc-400 shrink-0">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
                  </svg>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setSelectedFolderId(item.id);
                      expandFolder(item.id);
                    }}
                    className="flex-1 min-w-0 text-left text-[12.5px] font-medium text-zinc-200 truncate cursor-pointer"
                  >
                    {item.name}
                  </button>
                </div>
              ) : (
                <div
                  key={item.id}
                  className="group flex items-center gap-2 px-2 h-7 rounded-[4px] hover:bg-[#1a1c21]"
                >
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-0 flex items-center gap-2"
                    title={item.url}
                  >
                    <div className="w-4 h-4 shrink-0 flex items-center justify-center">
                      <DockIcon title={item.name} href={item.url} className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-[12.5px] text-zinc-200 truncate">{item.name}</span>
                    <span className="text-[10.5px] text-zinc-500 truncate ml-auto">{getHostname(item.url)}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => openEditItem(item)}
                    className="p-1 rounded-[3px] text-zinc-400 hover:text-zinc-100 hover:bg-[#2a2e37] opacity-0 group-hover:opacity-100 cursor-pointer"
                    title="Edit site"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-3 h-3">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 3.487a2.1 2.1 0 1 1 2.97 2.97L7.5 18.79l-4 1 1-4L16.862 3.487Z" />
                    </svg>
                  </button>
                </div>
              )
            )
          )
        ) : (
          renderTreeNodes(null, 0)
        )}
      </main>
    </div>
  );
}
