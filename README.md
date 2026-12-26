# Echo

Echo replaces Chrome’s new tab with search, shortcuts, tasks, a clock, a calendar and daily quotes. Choose Mars, Earth, Moon or a countdown in Settings.

## Build and install

Use Node.js 22.12+ and npm.

```bash
git clone https://github.com/Pray45/Echo.git
cd Echo/newtab
npm install
npm run build
```

Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and select the **Echo** folder containing `manifest.json`. Open a new tab. After changing source files, rebuild and reload the extension.

## How it works

- React renders the dashboard from `newtab/src/App.jsx`. Vite and Tailwind generate the files loaded by `newtab/newtab.html`.
- Search includes browser bookmarks, tabs and history. Preferences use Chrome sync storage with a local fallback.
- The background service worker uses Chrome alarms and text-to-speech to announce the time every half hour.

## Permissions

The extension currently uses the following Chrome permissions:

```text
tts
scripting
alarms
history
bookmarks
topSites
identity
tabs
sessions
storage
```

These permissions provide access to the browser APIs required by the extension's functionality.

---

## Project Status

**Active Development**

Echo is currently under development. The architecture and functionality may evolve as additional browser capabilities and features are integrated.

---

## Author

**Pray Patel**

[GitHub](https://github.com/Pray45)

[Repository](https://github.com/Pray45/Echo)

---

## License

This project is currently available for personal and educational use.

