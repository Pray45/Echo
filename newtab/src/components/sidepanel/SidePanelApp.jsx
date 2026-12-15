import React, { useEffect, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs.jsx';
import { Kbd } from '../ui/kbd.jsx';
import BookmarksPanel from './BookmarksPanel.jsx';
import NotesPanel from './NotesPanel.jsx';

const TAB_STORAGE_KEY = 'echoSidepanelTab';

export default function SidePanelApp() {
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const saved = localStorage.getItem(TAB_STORAGE_KEY);
      return saved === 'notes' ? 'notes' : 'bookmarks';
    } catch {
      return 'bookmarks';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(TAB_STORAGE_KEY, activeTab);
    } catch {
      // Ignore storage errors
    }
  }, [activeTab]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.altKey && e.key.toLowerCase() === 'x') {
        e.preventDefault();
        window.close();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  return (
    <Tabs
      value={activeTab}
      onValueChange={setActiveTab}
      className="h-screen w-full flex flex-col bg-background text-foreground select-none text-[13px] antialiased"
    >
      <header className="flex items-center justify-between px-3 py-2 border-b border-border bg-card shrink-0">
        <TabsList>
          <TabsTrigger value="bookmarks">Bookmarks</TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
        </TabsList>
        <Kbd>Alt+X</Kbd>
      </header>

      <TabsContent value="bookmarks" className="flex-1 min-h-0 flex flex-col m-0">
        <BookmarksPanel embedded />
      </TabsContent>
      <TabsContent value="notes" className="flex-1 min-h-0 flex flex-col m-0">
        <NotesPanel />
      </TabsContent>
    </Tabs>
  );
}
