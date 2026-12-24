# Echo — Project Context

## Project Overview
- **Purpose:** Echo is a Manifest V3 Chrome Extension providing a custom New Tab dashboard (3D planetary/countdown themes, clock, search, to-do list, frequent sites, calendar, quotes, floating dock, settings), a Chrome Side Panel, and a background service worker for side-panel toggling and 30-minute TTS time announcements.
- **Tech Stack:** Manifest V3 Chrome Extension APIs, React 19, Vite 7, Tailwind CSS v4 (`@tailwindcss/cli`), shadcn/ui (Radix UI primitives + `class-variance-authority` + `lucide-react`), Three.js, Motion (`motion/react`), `@tabler/icons-react`, `@fontsource/space-grotesk`, `@fontsource/jetbrains-mono`, `@fontsource/oxanium`, `@fontsource/chakra-petch`, `@fontsource/rajdhani`, `clsx`, `tailwind-merge`.

## Directory Map
- `manifest.json` — Extension manifest (MV3): declares permissions (`sidePanel`, `tts`, `scripting`, `alarms`, `history`, `bookmarks`, `topSites`, `identity`, `tabs`, `sessions`, `storage`), Google OAuth2 config, `background.js` service worker, `commands._execute_action` (`Alt+X`), `sidepanel/sidepanel.html`, and `newtab/newtab.html` override.
- `background.js` — MV3 service worker: enables native Chrome Side Panel opening on icon click & `Alt+X` via `chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })`, and schedules 30-minute `chrome.alarms` for `chrome.tts.speak` time announcements.
- `sidepanel/sidepanel.html` — Chrome Side Panel HTML shell loading `../newtab/dist/newtab.css` and `../newtab/dist/sidepanel.js`.
- `newtab/` — React + Vite + Tailwind app for the custom New Tab page and Side Panel:
  - `newtab/newtab.html` — New Tab HTML shell loading `./dist/newtab.css` and `./dist/newtab.js`.
  - `newtab/package.json` — Scripts and dependencies for the New Tab & Side Panel app.
  - `newtab/components.json` — shadcn/ui configuration (`new-york` style, JS/JSX, `src/input.css`, `src/components/ui`).
  - `newtab/vite.config.js` — Vite config (`cssCodeSplit: false`) outputting `dist/newtab.js`, `dist/sidepanel.js`, shared chunks, and unified `dist/newtab.css` from `src/main.jsx` and `src/sidepanelMain.jsx`.
  - `newtab/.gitignore` — Ignores `node_modules/`, `dist/`, `output.css`, etc.
  - `newtab/lib/utils.js` — Exports `cn(...)` (`clsx` + `tailwind-merge`).
  - `newtab/assets/{earth,mars,moon}/*_color.jpg` — Local planet texture maps.
  - `newtab/assets/clove/clove_bg.mp4` — Looping video background for the Clove Exclusive theme.
  - `newtab/assets/omen/omen_bg.mp4` — 4K looping video background (`sage-and-omen-valorant-moewalls-com.mp4`) for the Omen Exclusive theme.
  - `newtab/src/lib/dockLinks.js` — Default Quick Dock links (`DEFAULT_DOCK_LINKS`), URL/icon normalization, brand SimpleIcons domain map, favicon candidates, and monogram helpers.
  - `newtab/src/dprNormalize.js` — Adjusts root `fontSize` inversely to `window.devicePixelRatio` (> 1.02) on load and resize, with `data-fixed-scale-off` opt-out.
  - `newtab/src/main.jsx` — React entry point; imports `./dprNormalize.js`, bundled `@fontsource/space-grotesk`, `@fontsource/jetbrains-mono`, `@fontsource/oxanium`, `@fontsource/chakra-petch`, and `@fontsource/rajdhani` Latin weights, and `./output.css`, then renders `App`.
  - `newtab/src/input.css` — Tailwind v4 entry (`@import "tailwindcss";`), `.font-clock`/`.font-countdown` tabular-numeral classes, `[data-theme="clove"]` & `[data-theme="omen"]` glass surface/scrollbar overrides (`.clove-surface`, `.clove-surface-interactive`), Clove typography (`Chakra Petch` + `Oxanium`), and Omen typography (`Rajdhani`).
  - `newtab/src/App.jsx` — Root dashboard layout, theme switching, responsive frequent sites count, dynamic Quick Dock items from settings, settings/dock modals, and loading overlay.
  - `newtab/src/hooks/useSettings.js` — Settings state (`DEFAULT_SETTINGS`: `planetTheme`, `colorMode`, `cloveSpeed`, `omenSpeed`, `profileName`, `showQuote`, `showCalendar`, `showFrequentSites`, `showTodo`, `showDock`, `showDockEditButton`, `clock24h`, `clockSeconds`, `countdownTarget`, `countdownLabel`, `reduceAnimations`, `dockLinks`) backed by `chrome.storage.sync` with `localStorage` fallback and same-tab custom event sync (`echo:settings-updated`).
  - `newtab/src/hooks/useBookmarksVault.js` — Custom hierarchical bookmarks tree state (`createFolder`, `createSite`, `updateItem`, `deleteItem`, `toggleFolder`, `expandFolder`, `setAllExpanded`) persisted in `chrome.storage.local` (`echoBookmarkVault`) with `localStorage` fallback.
  - `newtab/src/hooks/useSideNotes.js` — Side Panel notes state (`createNote`, `updateNote`, `deleteNote`, `togglePin`, sorted by pinned + `updatedAt`) persisted in `chrome.storage.local` (`echoSideNotes`) with `localStorage` fallback.
  - `newtab/src/components/PlanetScene.jsx` — Three.js 3D planet scene (`mars`, `moon`, `earth`) with texture loading and fallback colors.
  - `newtab/src/components/VideoLoopScene.jsx` — Shared seamless dual-`<video>` crossfade loop scene (`src`, `loopStartSec`, `speed`, `reduceAnimations`, `onLoadingChange`, `bgColor`, `leftScrim`, `vignette`) with `onSeeked` reveal and `onEnded` fallback.
  - `newtab/src/components/CloveScene.jsx` — Exclusive Clove video wrapper around `VideoLoopScene` (`assets/clove/clove_bg.mp4`, `loopStartSec={2.25}`, magenta/teal vignette).
  - `newtab/src/components/OmenScene.jsx` — Exclusive Omen video wrapper around `VideoLoopScene` (`assets/omen/omen_bg.mp4`, `loopStartSec={0}`, shadow indigo/cyan vignette).
  - `newtab/src/components/CountdownBG.jsx` — Countdown theme component supporting configurable `targetDate` and `label` (defaults to next Jan 1).
  - `newtab/src/components/VoiceCommand.jsx` — Voice command component (not inspected in detail).
  - `newtab/src/sidepanelMain.jsx` — Side Panel React entry point rendering `SidePanelApp`.
  - `newtab/src/components/sidepanel/SidePanelApp.jsx` — Tabbed Side Panel shell (**Bookmarks** | **Notes**, remembered via `localStorage` key `echoSidepanelTab`) with `Alt+X` close handling.
  - `newtab/src/components/sidepanel/BookmarksPanel.jsx` — Formal Chrome Side Panel bookmarks file-system explorer (nested folders, save/prefill active tab URL, rename/move, recursive folder delete, search filter).
  - `newtab/src/components/sidepanel/NotesPanel.jsx` — Formal Chrome Side Panel note-taking workspace (search filter, collapsible note index, pin/unpin, title + full-height scratchpad editor, word/char count, copy, two-click delete).
  - `newtab/src/components/ui/` — shadcn/ui primitives (`badge.jsx`, `button.jsx`, `card.jsx`, `dialog.jsx`, `input.jsx`, `kbd.jsx`, `label.jsx`, `separator.jsx`, `switch.jsx`, `tabs.jsx`, `textarea.jsx`) and UI widgets: `AccountAvatar.jsx`, `Clock.jsx`, `DailyQuote.jsx`, `DockIcon.jsx`, `ExtensionSettings.jsx` (tabbed settings studio), `floating-dock.jsx`, `FrequentSites.jsx`, `MiniCalendar.jsx`, `QuickDockEditor.jsx`, `QuickDockManager.jsx`, `SearchBox.jsx`, `TodoList.jsx`.

## Architecture and Data Flow
- Chrome loads `newtab/newtab.html` via `chrome_url_overrides.newtab` (`./newtab/newtab.html`).
- `newtab/newtab.html` loads the Vite-bundled assets `./dist/newtab.css` and `./dist/newtab.js`.
- `newtab/src/main.jsx` imports `./output.css` (generated from `src/input.css` via `@tailwindcss/cli`) and mounts `App` into `#root`.
- `App.jsx` reads extension settings via `useSettings()` (`chrome.storage.sync` key `extSettings`, falling back to `localStorage`).

## Configuration and Dependencies
- **Build & Dev (run inside `newtab/`):**
  - `npm install` — Install dependencies into `newtab/node_modules`.
  - `npm run build:css` — Watch/compile Tailwind (`tailwindcss -i ./src/input.css -o ./src/output.css --watch`).
  - `npm run build` — Compiles Tailwind (`tailwindcss -i ./src/input.css -o ./src/output.css`) and runs `vite build` to output `newtab/dist/`.
- **Manifest V3 Constraints:**
  - Default MV3 CSP (`script-src 'self'`) disallows inline `<script>` blocks in `newtab/newtab.html`.

## Implementation Conventions
- Tailwind CSS v4 CLI compiles `src/input.css` -> `src/output.css`, which Vite then bundles into `dist/newtab.css`.
- Extension settings persist in `chrome.storage.sync` under `extSettings` with `localStorage` fallback for non-extension preview.

## Recent Changes
- Added **Light Mode** (`colorMode: 'light' | 'dark'`) for the **Countdown** theme (removed from planetary themes `mars`, `moon`, `earth`):
  - Added `colorMode` (`'dark'` default) to `useSettings.js` and a **Color Mode** (`Dark` / `Light`) selector in `ExtensionSettings.jsx` (enabled when `planetTheme === 'countdown'`).
  - Added `[data-color-mode="light"]` CSS variables, frosted daylight `.clove-surface` glass & dark-text overrides, and `.dock-brand-icon` inversion in `input.css` + `DockIcon.jsx`.
  - Updated `CountdownBG.jsx` (`#f4f4f5` background + `#18181b` digits), `floating-dock.jsx`, and `App.jsx` (`isLightMode = isCountdownTheme && settings.colorMode === 'light'`); restored `PlanetScene.jsx` to dark space only.
- Standardized UI components onto **shadcn/ui**:
  - Installed `class-variance-authority`, `lucide-react`, `@radix-ui/react-tabs`, `@radix-ui/react-dialog`, `@radix-ui/react-switch`, `@radix-ui/react-label`, `@radix-ui/react-separator`, and `@radix-ui/react-slot`, added `newtab/components.json` and `:root` / `@theme inline` CSS tokens in `newtab/src/input.css`, and created 11 shadcn/ui primitives in `newtab/src/components/ui/` (`button.jsx`, `input.jsx`, `textarea.jsx`, `badge.jsx`, `card.jsx`, `tabs.jsx`, `dialog.jsx`, `switch.jsx`, `label.jsx`, `separator.jsx`, `kbd.jsx`).
  - Migrated Side Panel (`SidePanelApp.jsx`, `BookmarksPanel.jsx`, `NotesPanel.jsx`) and New Tab components (`App.jsx`, `ExtensionSettings.jsx`, `QuickDockManager.jsx`, `QuickDockEditor.jsx`, `SearchBox.jsx`, `TodoList.jsx`, `DailyQuote.jsx`, `MiniCalendar.jsx`, `AccountAvatar.jsx`, `FrequentSites.jsx`) to consume these shadcn/ui primitives and `lucide-react` icons.
- Added **Notes** workspace to Chrome's Side Panel (`SidePanelApp.jsx`, `NotesPanel.jsx`, `useSideNotes.js`):
  - Created `useSideNotes.js` (`chrome.storage.local` key `echoSideNotes` with `localStorage` fallback) supporting creating, editing, pinning, sorting, and deleting notes.
  - Created `NotesPanel.jsx` with a formal dark workspace: note filter, collapsible note index, auto-saved title & full-height editor, word/character count, pin toggle, copy-to-clipboard, and two-click delete confirmation.
  - Created `SidePanelApp.jsx` with a unified **Bookmarks** | **Notes** tab switcher (`echoSidepanelTab`) and `Alt+X` close handler, updating `sidepanelMain.jsx` and `BookmarksPanel.jsx` (`embedded` prop).
- Moved custom **Bookmarks** file system into Chrome's native **Side Panel** (`Alt+X`) with a formal utilitarian UI:
  - Removed the New Tab slide-out `BookmarksSidebar.jsx` and top-right bookmark button from `App.jsx`.
  - Created `newtab/src/components/sidepanel/BookmarksPanel.jsx` and `newtab/src/sidepanelMain.jsx`, updated `sidepanel/sidepanel.html` and `newtab/vite.config.js` (dual-entry build with unified `dist/newtab.css`), featuring a compact neutral dark file-tree UI (`#111214`), path breadcrumbs, active-tab URL/title prefill on **Add Site**, folder/site rename & move, recursive folder delete confirmation, and `Alt+X` close inside the panel.
  - Wired `_execute_action` (`Alt+X`) in `manifest.json` (`commands`) and configured `chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })` in `background.js` so both clicking the pinned extension icon and pressing `Alt+X` open Chrome's Side Panel natively without losing the MV3 user gesture.
  - Kept `useBookmarksVault.js` (`chrome.storage.local` key `echoBookmarkVault` with `localStorage` fallback) as the shared bookmarks tree store.
- Added exclusive **Omen** animated video theme (`omen`) and refactored shared looping video backdrop:
  - Copied `sage-and-omen-valorant-moewalls-com.mp4` (`3840×2160`, `60fps`, `20.0s`) to `newtab/assets/omen/omen_bg.mp4`, extracted dual-`<video>` crossfade logic into `newtab/src/components/VideoLoopScene.jsx`, and wired `OmenScene.jsx` + `CloveScene.jsx` onto it.
  - Added `@fontsource/rajdhani` (`latin-400/500/600/700`), `[data-theme="omen"]` midnight-indigo/cyan surface & Rajdhani typography rules in `input.css`, `omenSpeed` (`0.5x`, `0.75x`, `1x` default) in `useSettings.js` & `ExtensionSettings.jsx` (**Omen — Exclusive** theme card), `OMEN_VOICE_LINES` + Omen three-slit hood SVG in `DailyQuote.jsx`, and cyan/indigo accents across `App.jsx`, `Clock.jsx`, `SearchBox.jsx`, `TodoList.jsx`, `MiniCalendar.jsx`, `AccountAvatar.jsx`, and `floating-dock.jsx`.
- Added exclusive **Clove** slow-motion video theme:
  - Added Clove-exclusive UI component, voice-line, & typography theming when `data-theme="clove"` is active: bundled `@fontsource/oxanium` (clock numerals, weighted medium in `Clock.jsx`) and `@fontsource/chakra-petch` (dashboard UI & form controls via `[data-theme="clove"]`), defined `.clove-surface` / `.clove-surface-interactive` obsidian-plum glass & magenta-teal rim styles in `input.css`, updated `DailyQuote.jsx` to show Clove voice lines (`CLOVE_VOICE_LINES`) with a butterfly emblem and **"Clove Voice Line"** header when `isClove` is active, and applied Clove accents (fuchsia/teal highlights, glow shadows, and themed tooltips/calendars/popovers) across `App.jsx`, `Clock.jsx`, `SearchBox.jsx`, `TodoList.jsx`, `DailyQuote.jsx`, `FrequentSites.jsx`, `MiniCalendar.jsx`, `AccountAvatar.jsx`, `floating-dock.jsx`, `ExtensionSettings.jsx`, and `QuickDockManager.jsx`.
  - Copied user's video into `newtab/assets/clove/clove_bg.mp4` and created `newtab/src/components/CloveScene.jsx` to play it muted at slow-motion `playbackRate` (`0.5x` default, configurable via `cloveSpeed`: `0.35x`, `0.5x`, `0.7x`, `1x`), pausing when `reduceAnimations` is enabled, with left-side UI readability and magenta/teal atmospheric vignette overlays. Updated `CloveScene.jsx` to crossfade between two pre-staged `<video>` elements via `requestAnimationFrame` before reaching the end of the clip (with an `onEnded` handoff fallback) and to start/reset at `LOOP_START_SEC = 2.25` (holding opacity at `0` until `onSeeked`) so the first ~`2.08s` with top/bottom black letterbox bars never appear.
  - Wired `'clove'` & `cloveSpeed` into `useSettings.js`, `App.jsx`, `Clock.jsx` (magenta-teal clock divider), and `ExtensionSettings.jsx` (**Clove — Exclusive** theme card + speed selector).
- Removed Winter Christmas theme completely:
  - Deleted `ChristmasScene.jsx`, `newtab/assets/christmas/`, `@fontsource/cinzel`, `@fontsource/caveat`, `.font-display-serif`, `.font-handwritten`, and `'christmas'` theme wiring from `App.jsx`, `Clock.jsx`, `ExtensionSettings.jsx`, `useSettings.js`, `main.jsx`, and `input.css`.
- Upgraded profile popover (`AccountAvatar.jsx` & `useSettings.js`):
  - Added optional `profileName` to `DEFAULT_SETTINGS` so users can customize their display name locally or via sync.
  - Redesigned `AccountAvatar.jsx` with a frosted profile header banner, initials/icon fallback (`AvatarGraphic`), inline display-name editor, optional Chrome `getProfileUserInfo` email subtitle, 4-tile Google Workspace quick-launch grid (`Drive`, `Calendar`, `Docs`, `Photos`), compact account links, and Escape-to-close support (removed interactive Google OAuth sign-in/sign-out and status capsule).
- Upgraded clock and countdown typography:
  - Installed `@fontsource/space-grotesk` (`latin-300/400/500`) and `@fontsource/jetbrains-mono` (`latin-600/700`) in `newtab/package.json` and imported them in `newtab/src/main.jsx` so fonts are bundled locally in `newtab/dist/` (MV3 CSP & offline safe).
  - Defined `.font-clock` (Space Grotesk + `tabular-nums`) and `.font-countdown` (JetBrains Mono + `tabular-nums`) in `newtab/src/input.css` and applied them in `Clock.jsx` and `CountdownBG.jsx`.
- Upgraded main page dashboard UI (`SearchBox.jsx`, `TodoList.jsx`, `MiniCalendar.jsx`, `App.jsx`):
  - Redesigned `SearchBox.jsx` with a frosted glass pill, `/` focus shortcut, clear/submit buttons, Google search action row, deduplicated suggestions, `SuggestionFavicon` fallback, and source pills (`Tab`, `Bookmark`, `History`, `Top`, `Closed`).
  - Redesigned `TodoList.jsx` into a frosted glass Tasks card with remaining count, inline quick-add (`Enter`), `Clear done`, circular checkboxes, urgency-colored due pills, ref-safe drag-to-reorder, and add/edit/details modals (preserving `__todos` storage schema).
  - Fixed `MiniCalendar.jsx` header layout so the collapse/expand toggle no longer overlaps the next-month button, and widened the central Search + Todo column in `App.jsx` (`max-w-[27rem]`).
- Redesigned Settings menu (`ExtensionSettings.jsx`) into a tabbed studio:
  - Extracted shared `newtab/src/components/ui/QuickDockEditor.jsx` so both `QuickDockManager.jsx` and the Settings **Quick Dock** tab share one implementation.
  - Replaced single-column dropdowns/checkboxes in `ExtensionSettings.jsx` with 4 navigation tabs (**Appearance**, **Clock & Widgets**, **Quick Dock**, **Backup & Reset**), visual theme cards, toggle switches, countdown target/label inputs, JSON export/import, sync payload meter, and inline two-step reset confirmation.
  - Extended `useSettings.js`, `App.jsx`, `Clock.jsx`, and `CountdownBG.jsx` for 24h/seconds clock, widget toggles (`showFrequentSites`, `showTodo`, `showDock`, `showDockEditButton`), and configurable countdown target/label.
- Added Quick Dock editing and automatic/custom logo resolution:
  - Added `dockLinks` (`DEFAULT_DOCK_LINKS`) and `echo:settings-updated` same-tab sync to `newtab/src/hooks/useSettings.js`.
  - Created `newtab/src/lib/dockLinks.js` and `newtab/src/components/ui/DockIcon.jsx` to resolve dock logos in order: custom image URL / `si:<slug>` monochrome SimpleIcons -> domain-matched SimpleIcons white SVG (with inline LinkedIn SVG) -> Google S2 & DuckDuckGo favicons -> deterministic gradient monogram badge fallback.
  - Created `newtab/src/components/ui/QuickDockManager.jsx` for adding, editing, reordering, deleting, and resetting Quick Dock links with live logo preview.
  - Added an **Edit Quick Dock** button to `newtab/src/components/ui/floating-dock.jsx` (desktop & mobile) and a **Quick Dock** entry in `newtab/src/components/ui/ExtensionSettings.jsx`.
  - Updated `newtab/src/App.jsx` to render dock links from settings and removed hardcoded `iconsRemaining` loading lock.
- Fixed New Tab white screen and MV3 compliance:
  - Moved the inline DPR-normalization script from `newtab/newtab.html` into `newtab/src/dprNormalize.js` (imported in `newtab/src/main.jsx`) so it complies with MV3 CSP (`script-src 'self'`).
  - Removed the invalid `<favicon-link rel="icon" href="../assets/icons/icon-32.png">` tag from `newtab/newtab.html`.
  - Updated `newtab/package.json` `"build"` script to compile Tailwind CSS (`src/output.css`) before `vite build`, and added `base: './'` in `newtab/vite.config.js`.
  - Installed `newtab` dependencies and built `newtab/dist/newtab.css` and `newtab/dist/newtab.js`.

## Known Issues and Decisions
- `newtab/dist/` and `newtab/src/output.css` are gitignored in `newtab/.gitignore`; after a fresh clone, run `npm install && npm run build` inside `newtab/` before loading the unpacked extension in Chrome.
- Note (unmodified): `manifest.json` `oauth2.client_id` contains a space (`...ngi l08...`) (unverified runtime behavior).
