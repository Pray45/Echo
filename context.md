# Echo — Project Context

## Project Overview
- **Purpose:** A customizable Chrome new tab with planetary and countdown themes, search, tasks, a clock, shortcuts, quotes and a calendar.
- **Tech Stack:** Manifest V3 Chrome Extension APIs, React 19, Vite 7, Tailwind CSS v4 (`@tailwindcss/cli`), shadcn/ui (Radix UI primitives + `class-variance-authority` + `lucide-react`), Three.js, Motion (`motion/react`), `@tabler/icons-react`, `@fontsource/space-grotesk`, `@fontsource/jetbrains-mono`, `clsx`, `tailwind-merge`.

## Directory Map
- `manifest.json` — Manifest V3 permissions, service worker and new tab override.
- `background.js` — Registers half-hourly spoken time announcements.
- `newtab/` — React + Vite + Tailwind app for the custom New Tab page:
  - `newtab/newtab.html` — New Tab HTML shell loading `./dist/newtab.css` and `./dist/newtab.js`.
  - `newtab/package.json` — Scripts and dependencies for the New Tab app.
  - `newtab/components.json` — shadcn/ui configuration (`new-york` style, JS/JSX, `src/input.css`, `src/components/ui`).
  - `newtab/vite.config.js` — Builds `src/main.jsx` into `dist/newtab.js` and `dist/newtab.css`.
  - `newtab/.gitignore` — Ignores `node_modules/`, `dist/`, `output.css`, etc.
  - `newtab/lib/utils.js` — Exports `cn(...)` (`clsx` + `tailwind-merge`).
  - `newtab/assets/{earth,mars,moon}/*_color.jpg` — Local planet texture maps.
  - `newtab/src/lib/dockLinks.js` — Default Quick Dock links (`DEFAULT_DOCK_LINKS`), URL/icon normalization, brand SimpleIcons domain map, favicon candidates, and monogram helpers.
  - `newtab/src/dprNormalize.js` — Adjusts root `fontSize` inversely to `window.devicePixelRatio` (> 1.02) on load and resize, with `data-fixed-scale-off` opt-out.
  - `newtab/src/main.jsx` — Loads scale normalization, Space Grotesk, JetBrains Mono and generated CSS before mounting React.
  - `newtab/src/input.css` — Tailwind v4 entry, clock styles and light mode overrides.
  - `newtab/src/App.jsx` — Root dashboard layout, theme switching, responsive frequent sites count, dynamic Quick Dock items from settings, settings/dock modals, and loading overlay.
  - `newtab/src/hooks/useSettings.js` — Settings state (`DEFAULT_SETTINGS`: `planetTheme`, `colorMode`, `profileName`, `showQuote`, `showCalendar`, `showFrequentSites`, `showTodo`, `showDock`, `showDockEditButton`, `clock24h`, `clockSeconds`, `countdownTarget`, `countdownLabel`, `reduceAnimations`, `dockLinks`) backed by `chrome.storage.sync` with `localStorage` fallback and same-tab custom event sync (`echo:settings-updated`).
  - `newtab/src/components/PlanetScene.jsx` — Three.js 3D planet scene (`mars`, `moon`, `earth`) with texture loading and fallback colors.
  - `newtab/src/components/CountdownBG.jsx` — Countdown theme component supporting configurable `targetDate` and `label` (defaults to next Jan 1).
  - `newtab/src/components/VoiceCommand.jsx` — Voice command component (not inspected in detail).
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
  - Added `[data-color-mode="light"]` CSS variables, frosted daylight `.echo-surface` glass & dark-text overrides, and `.dock-brand-icon` inversion in `input.css` + `DockIcon.jsx`.
  - Updated `CountdownBG.jsx` (`#f4f4f5` background + `#18181b` digits), `floating-dock.jsx`, and `App.jsx` (`isLightMode = isCountdownTheme && settings.colorMode === 'light'`); restored `PlanetScene.jsx` to dark space only.
- Standardized UI components onto **shadcn/ui**:
  - Installed `class-variance-authority`, `lucide-react`, `@radix-ui/react-tabs`, `@radix-ui/react-dialog`, `@radix-ui/react-switch`, `@radix-ui/react-label`, `@radix-ui/react-separator`, and `@radix-ui/react-slot`, added `newtab/components.json` and `:root` / `@theme inline` CSS tokens in `newtab/src/input.css`, and created 11 shadcn/ui primitives in `newtab/src/components/ui/` (`button.jsx`, `input.jsx`, `textarea.jsx`, `badge.jsx`, `card.jsx`, `tabs.jsx`, `dialog.jsx`, `switch.jsx`, `label.jsx`, `separator.jsx`, `kbd.jsx`).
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

