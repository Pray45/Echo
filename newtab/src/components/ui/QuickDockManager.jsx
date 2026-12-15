import React from 'react';
import { useSettings } from '../../hooks/useSettings.js';
import { DEFAULT_DOCK_LINKS } from '../../lib/dockLinks.js';
import QuickDockEditor from './QuickDockEditor.jsx';
import { Button } from './button.jsx';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './dialog.jsx';

export default function QuickDockManager({ onClose }) {
  const { updateSetting } = useSettings();

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose?.(); }}>
      <DialogContent className="clove-surface w-[560px] max-w-[94vw] max-h-[86vh] p-0 gap-0 flex flex-col overflow-hidden rounded-2xl border-white/15 bg-neutral-900/90 backdrop-blur-2xl shadow-[0_12px_48px_-12px_rgba(0,0,0,0.75)]">
        <DialogHeader className="px-5 py-4 border-b border-white/10 shrink-0">
          <DialogTitle className="text-white font-semibold tracking-wide text-sm">
            Manage Quick Dock
          </DialogTitle>
          <DialogDescription className="text-[11px] text-white/45">
            Add, reorder, edit links, and customize dock logos
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 overflow-y-auto custom-thin-scrollbar flex-1 min-h-0">
          <QuickDockEditor />
        </div>

        <DialogFooter className="px-5 py-3 border-t border-white/10 justify-between items-center shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => updateSetting('dockLinks', DEFAULT_DOCK_LINKS)}
            className="border-white/10 bg-white/5 hover:bg-white/10 text-white/75 hover:text-white"
          >
            Reset Defaults
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
