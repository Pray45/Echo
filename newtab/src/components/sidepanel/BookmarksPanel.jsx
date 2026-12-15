import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronRight,
  ChevronsUpDown,
  Folder,
  FolderPlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import DockIcon from '../ui/DockIcon.jsx';
import { Button } from '../ui/button.jsx';
import { Input } from '../ui/input.jsx';
import { Label } from '../ui/label.jsx';
import { Badge } from '../ui/badge.jsx';
import { Kbd } from '../ui/kbd.jsx';
import { getHostname, normalizeDockUrl, suggestTitleFromUrl } from '../../lib/dockLinks.js';
import { useBookmarksVault } from '../../hooks/useBookmarksVault.js';

export default function BookmarksPanel({ embedded = false }) {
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
              className={`group flex items-center gap-1 pr-1.5 h-7 rounded-md transition-colors ${
                isSelected
                  ? 'bg-accent text-accent-foreground'
                  : 'text-foreground/85 hover:bg-accent/60 hover:text-foreground'
              }`}
            >
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => toggleFolder(item.id)}
                className="h-5 w-5 text-muted-foreground hover:text-foreground shrink-0"
                title={item.expanded ? 'Collapse' : 'Expand'}
              >
                <ChevronRight
                  className={`w-3.5 h-3.5 transition-transform ${item.expanded ? 'rotate-90' : ''}`}
                />
              </Button>

              <button
                type="button"
                onClick={() => {
                  setSelectedFolderId(isSelected ? null : item.id);
                  if (!item.expanded) toggleFolder(item.id);
                }}
                className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer"
              >
                <Folder className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <span className="text-[12.5px] font-medium truncate">{item.name}</span>
                <Badge variant="outline" className="px-1.5 py-0 text-[10px] text-muted-foreground tabular-nums border-border/70">
                  {children.length}
                </Badge>
              </button>

              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => openCreateSite(item.id)}
                  className="h-6 w-6 text-muted-foreground hover:text-foreground"
                  title="Add site to folder"
                >
                  <Plus className="w-3.5 h-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => openEditItem(item)}
                  className="h-6 w-6 text-muted-foreground hover:text-foreground"
                  title="Rename or move folder"
                >
                  <Pencil className="w-3 h-3" />
                </Button>
                <Button
                  type="button"
                  variant={isConfirming ? 'destructive' : 'ghost'}
                  size={isConfirming ? 'xs' : 'icon-xs'}
                  onClick={() => handleDeleteClick(item)}
                  className={isConfirming ? 'h-5 px-1.5 text-[10px]' : 'h-6 w-6 text-muted-foreground hover:text-red-300'}
                  title={isConfirming ? 'Click again to delete folder and contents' : 'Delete folder'}
                >
                  {isConfirming ? 'Delete?' : <Trash2 className="w-3 h-3" />}
                </Button>
              </div>
            </div>

            {item.expanded && (
              <div
                style={{ marginLeft: `${12 + depth * 14}px` }}
                className="border-l border-border pl-1 space-y-px"
              >
                {children.length > 0 ? (
                  renderTreeNodes(item.id, 0)
                ) : (
                  <div className="pl-5 py-1 text-[11px] text-muted-foreground/60">
                    Empty folder
                  </div>
                )}
              </div>
            )}
          </div>
        );
      }

      return (
        <div
          key={item.id}
          style={{ paddingLeft: `${10 + depth * 14}px` }}
          className="group flex items-center gap-2 pr-1.5 h-7 rounded-md hover:bg-accent/60 transition-colors"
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
            <span className="text-[12.5px] text-foreground/90 group-hover:text-foreground truncate">{item.name}</span>
            <span className="text-[10.5px] text-muted-foreground truncate ml-auto hidden sm:inline">
              {getHostname(item.url)}
            </span>
          </a>

          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => openEditItem(item)}
              className="h-6 w-6 text-muted-foreground hover:text-foreground"
              title="Edit site"
            >
              <Pencil className="w-3 h-3" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => handleDeleteClick(item)}
              className="h-6 w-6 text-muted-foreground hover:text-red-300"
              title="Delete site"
            >
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
        </div>
      );
    });
  };

  return (
    <div
      className={
        embedded
          ? 'flex-1 min-h-0 flex flex-col bg-background text-foreground select-none text-[13px] antialiased'
          : 'h-screen w-full flex flex-col bg-background text-foreground select-none text-[13px] antialiased'
      }
    >
      {!embedded && (
        <header className="flex items-center justify-between px-3 py-2.5 border-b border-border bg-card">
          <div className="flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-muted-foreground" />
            <h1 className="text-[13px] font-semibold tracking-tight">Bookmarks</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {folderCount}F · {siteCount}S
            </span>
            <Kbd>Alt+X</Kbd>
          </div>
        </header>
      )}

      {/* Search & Toolbar */}
      <div className="px-3 py-2 border-b border-border bg-card/50 space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter folders and sites..."
            className="h-7 pl-7 pr-6 bg-background"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label="Clear filter"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => openCreateFolder(selectedFolderId)}
            className="flex-1"
          >
            <FolderPlus className="w-3.5 h-3.5 text-muted-foreground" />
            <span>New Folder</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => openCreateSite(selectedFolderId)}
            className="flex-1"
          >
            <Plus className="w-3.5 h-3.5 text-muted-foreground" />
            <span>Add Site</span>
          </Button>
          {folderCount > 0 && (
            <Button
              type="button"
              variant="secondary"
              size="icon-sm"
              onClick={() => setAllExpanded(!folders.every((f) => f.expanded))}
              title={folders.every((f) => f.expanded) ? 'Collapse all folders' : 'Expand all folders'}
              className="shrink-0"
            >
              <ChevronsUpDown className="w-3.5 h-3.5 text-muted-foreground" />
            </Button>
          )}
        </div>
      </div>

      {/* Location Breadcrumb Bar */}
      <div className="px-3 py-1.5 border-b border-border/60 bg-background flex items-center gap-1 text-[11px] text-muted-foreground overflow-x-auto">
        <button
          type="button"
          onClick={() => setSelectedFolderId(null)}
          className={`hover:text-foreground cursor-pointer shrink-0 ${!selectedFolderId ? 'text-foreground font-medium' : ''}`}
        >
          Root
        </button>
        {breadcrumbs.map((folder) => (
          <React.Fragment key={folder.id}>
            <span className="text-muted-foreground/50">/</span>
            <button
              type="button"
              onClick={() => setSelectedFolderId(folder.id)}
              className={`hover:text-foreground truncate max-w-[110px] cursor-pointer ${
                selectedFolderId === folder.id ? 'text-foreground font-medium' : ''
              }`}
            >
              {folder.name}
            </button>
          </React.Fragment>
        ))}
      </div>

      {/* Inline Create / Update Form */}
      {editor && (
        <form onSubmit={handleSaveEditor} className="p-3 border-b border-border bg-card space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {editor.mode === 'create-folder' && 'New Folder'}
              {editor.mode === 'edit-folder' && 'Update Folder'}
              {editor.mode === 'create-site' && 'Add Site'}
              {editor.mode === 'edit-site' && 'Update Site'}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => {
                setEditor(null);
                setErrorMsg('');
              }}
            >
              Cancel
            </Button>
          </div>

          {(editor.mode === 'create-site' || editor.mode === 'edit-site') && (
            <div className="space-y-1">
              <Label>URL</Label>
              <Input
                ref={primaryInputRef}
                type="text"
                value={editor.url}
                onChange={(e) => setEditor((prev) => ({ ...prev, url: e.target.value }))}
                placeholder="https://example.com"
                className="h-7 bg-background"
              />
            </div>
          )}

          <div className="space-y-1">
            <Label>Name</Label>
            <Input
              ref={editor.mode.includes('folder') ? primaryInputRef : undefined}
              type="text"
              value={editor.name}
              onChange={(e) => setEditor((prev) => ({ ...prev, name: e.target.value }))}
              placeholder={editor.mode.includes('folder') ? 'Folder name' : 'Display name (optional)'}
              className="h-7 bg-background"
            />
          </div>

          <div className="space-y-1">
            <Label>Folder</Label>
            <select
              value={editor.parentId || ''}
              onChange={(e) => setEditor((prev) => ({ ...prev, parentId: e.target.value || null }))}
              className="flex h-7 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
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
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setEditor(null);
                setErrorMsg('');
              }}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save
            </Button>
          </div>
        </form>
      )}

      {/* File Tree / Filter Results */}
      <main className="flex-1 min-h-0 overflow-y-auto custom-thin-scrollbar px-2 py-2 space-y-px">
        {items.length === 0 ? (
          <div className="px-3 py-10 text-center text-[12px] text-muted-foreground leading-relaxed">
            No bookmarks saved yet.
            <br />
            Use <span className="text-foreground">New Folder</span> or <span className="text-foreground">Add Site</span> above.
          </div>
        ) : filteredItems ? (
          filteredItems.length === 0 ? (
            <div className="px-3 py-8 text-center text-[12px] text-muted-foreground">
              No matches for "{search}".
            </div>
          ) : (
            filteredItems.map((item) =>
              item.type === 'folder' ? (
                <div
                  key={item.id}
                  className="flex items-center gap-2 px-2 h-7 rounded-md hover:bg-accent/60"
                >
                  <Folder className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setSelectedFolderId(item.id);
                      expandFolder(item.id);
                    }}
                    className="flex-1 min-w-0 text-left text-[12.5px] font-medium truncate cursor-pointer"
                  >
                    {item.name}
                  </button>
                </div>
              ) : (
                <div
                  key={item.id}
                  className="group flex items-center gap-2 px-2 h-7 rounded-md hover:bg-accent/60"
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
                    <span className="text-[12.5px] truncate">{item.name}</span>
                    <span className="text-[10.5px] text-muted-foreground truncate ml-auto">{getHostname(item.url)}</span>
                  </a>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => openEditItem(item)}
                    className="h-6 w-6 opacity-0 group-hover:opacity-100"
                    title="Edit site"
                  >
                    <Pencil className="w-3 h-3" />
                  </Button>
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
