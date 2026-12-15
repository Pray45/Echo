import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Copy, Pin, Plus, Search, Trash2, X } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import { Input } from '../ui/input.jsx';
import { Textarea } from '../ui/textarea.jsx';
import { useSideNotes } from '../../hooks/useSideNotes.js';

function formatTimestamp(ts) {
  if (!ts) return '';
  const date = new Date(ts);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (sameDay) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export default function NotesPanel() {
  const { notes, loaded, createNote, updateNote, deleteNote, togglePin } = useSideNotes();
  const [selectedId, setSelectedId] = useState(null);
  const [search, setSearch] = useState('');
  const [listCollapsed, setListCollapsed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const titleRef = useRef(null);
  const bodyRef = useRef(null);

  useEffect(() => {
    if (!loaded) return;
    if (notes.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !notes.some((n) => n.id === selectedId)) {
      setSelectedId(notes[0].id);
    }
  }, [loaded, notes, selectedId]);

  useEffect(() => {
    setConfirmDeleteId(null);
    setCopied(false);
  }, [selectedId]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        (n.title || '').toLowerCase().includes(q) ||
        (n.content || '').toLowerCase().includes(q)
    );
  }, [notes, search]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === selectedId) || null,
    [notes, selectedId]
  );

  const stats = useMemo(() => {
    const text = activeNote?.content || '';
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    return { words, chars: text.length };
  }, [activeNote]);

  const handleNewNote = () => {
    setSearch('');
    const created = createNote();
    setSelectedId(created.id);
    setListCollapsed(false);
    setTimeout(() => titleRef.current?.focus(), 20);
  };

  const handleCopy = async () => {
    if (!activeNote) return;
    const payload = activeNote.title
      ? `${activeNote.title}\n\n${activeNote.content}`
      : activeNote.content;
    try {
      await navigator.clipboard.writeText(payload || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleDelete = (id) => {
    const target = notes.find((n) => n.id === id);
    const hasBody = Boolean((target?.title || '').trim() || (target?.content || '').trim());
    if (hasBody && confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    deleteNote(id);
    setConfirmDeleteId(null);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-background text-foreground">
      {/* Search & Action Toolbar */}
      <div className="px-3 py-2 border-b border-border bg-card/50">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter notes..."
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

          <Button type="button" variant="secondary" size="sm" onClick={handleNewNote} className="shrink-0">
            <Plus className="w-3.5 h-3.5 text-muted-foreground" />
            <span>New Note</span>
          </Button>

          {notes.length > 0 && (
            <Button
              type="button"
              variant="secondary"
              size="icon-sm"
              onClick={() => setListCollapsed((prev) => !prev)}
              title={listCollapsed ? 'Show notes list' : 'Collapse notes list'}
              className="shrink-0"
            >
              <ChevronDown
                className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${
                  listCollapsed ? '-rotate-90' : ''
                }`}
              />
            </Button>
          )}
        </div>
      </div>

      {/* Collapsible Note Index */}
      {notes.length > 0 && !listCollapsed && (
        <div className="max-h-[168px] overflow-y-auto custom-thin-scrollbar border-b border-border bg-card/30 px-2 py-1.5 space-y-px shrink-0">
          {filteredNotes.length === 0 ? (
            <div className="py-3 text-center text-[11.5px] text-muted-foreground">
              No notes match "{search}".
            </div>
          ) : (
            filteredNotes.map((note) => {
              const selected = note.id === selectedId;
              const isConfirming = confirmDeleteId === note.id;
              return (
                <div
                  key={note.id}
                  className={`group flex items-center gap-2 px-2 h-7 rounded-md transition-colors ${
                    selected
                      ? 'bg-accent text-accent-foreground'
                      : 'text-foreground/85 hover:bg-accent/60 hover:text-foreground'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(note.id)}
                    className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer"
                  >
                    {note.pinned && <Pin className="w-3 h-3 text-muted-foreground shrink-0" />}
                    <span className="text-[12px] font-medium truncate">
                      {note.title.trim() || 'Untitled note'}
                    </span>
                    <span className="text-[10.5px] text-muted-foreground tabular-nums ml-auto shrink-0">
                      {formatTimestamp(note.updatedAt)}
                    </span>
                  </button>

                  <Button
                    type="button"
                    variant={isConfirming ? 'destructive' : 'ghost'}
                    size={isConfirming ? 'xs' : 'icon-xs'}
                    onClick={() => handleDelete(note.id)}
                    className={
                      isConfirming
                        ? 'h-5 px-1.5 text-[10px]'
                        : 'h-6 w-6 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-red-300'
                    }
                    title={isConfirming ? 'Click again to delete note' : 'Delete note'}
                  >
                    {isConfirming ? 'Delete?' : <Trash2 className="w-3 h-3" />}
                  </Button>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Active Note Editor */}
      {activeNote ? (
        <div className="flex-1 min-h-0 flex flex-col">
          <Input
            ref={titleRef}
            type="text"
            value={activeNote.title}
            onChange={(e) => updateNote(activeNote.id, { title: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                bodyRef.current?.focus();
              }
            }}
            placeholder="Untitled note"
            className="h-9 rounded-none border-0 border-b border-border bg-transparent px-3 text-[13px] font-semibold shadow-none focus-visible:ring-0 focus-visible:border-blue-500/70 select-text"
          />

          <Textarea
            ref={bodyRef}
            value={activeNote.content}
            onChange={(e) => updateNote(activeNote.id, { content: e.target.value })}
            placeholder="Write your note..."
            className="flex-1 min-h-0 rounded-none border-0 bg-transparent px-3 py-2.5 text-[12.5px] leading-relaxed shadow-none resize-none focus-visible:ring-0 custom-thin-scrollbar select-text"
          />

          {/* Editor Status Footer */}
          <div className="h-8 px-3 border-t border-border bg-card/50 flex items-center justify-between text-[11px] text-muted-foreground shrink-0">
            <div className="flex items-center gap-2 tabular-nums">
              <span>{stats.words}w</span>
              <span>·</span>
              <span>{stats.chars}c</span>
              <span>·</span>
              <span className="text-foreground/75">Saved</span>
            </div>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant={activeNote.pinned ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => togglePin(activeNote.id)}
                title={activeNote.pinned ? 'Unpin note' : 'Pin note'}
              >
                {activeNote.pinned ? 'Pinned' : 'Pin'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={handleCopy}
                title="Copy note to clipboard"
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </Button>
              <Button
                type="button"
                variant={confirmDeleteId === activeNote.id ? 'destructive' : 'ghost'}
                size="xs"
                onClick={() => handleDelete(activeNote.id)}
                className={confirmDeleteId === activeNote.id ? '' : 'hover:text-red-300'}
              >
                {confirmDeleteId === activeNote.id ? 'Confirm' : 'Delete'}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center space-y-2.5">
          <div className="text-[12px] text-muted-foreground leading-relaxed">
            No notes yet.
            <br />
            Create a note to jot down ideas, links, or scratchpad text.
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={handleNewNote}>
            New Note
          </Button>
        </div>
      )}
    </div>
  );
}
