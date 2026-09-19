# Echo

**Echo** is a Chrome Extension built with **Manifest V3** that provides a customized browser experience through a personalized New Tab interface, Chrome Side Panel, browser integrations, background services, and scheduled voice notifications.

![Echo New Tab](./public/home.jpeg)

---

![Echo New Tab](./public/settings.jpeg)

---

## Overview

Echo extends the standard Chrome browsing experience with a centralized interface designed to provide quick access to browser functionality and personalized tools.

The extension leverages Chrome's native Extension APIs for browser tabs, history, bookmarks, sessions, storage, scheduled tasks, text-to-speech, and authentication.

---

## Features

* Custom New Tab interface
* Chrome Side Panel integration
* Manifest V3 service worker
* Scheduled time announcements using Chrome Text-to-Speech
* Browser tab and session management
* History and bookmark integration
* Top Sites integration
* Local extension storage
* Chrome Identity API integration
* Google OAuth configuration
* Browser lifecycle event handling

---

## Technology Stack

| Technology            | Usage                  |
| --------------------- | ---------------------- |
| JavaScript            | Extension logic        |
| HTML5                 | User interfaces        |
| CSS3                  | Interface styling      |
| Chrome Extension APIs | Browser integration    |
| Manifest V3           | Extension architecture |

### Chrome APIs

Echo currently integrates with several Chrome APIs:

* `chrome.sidePanel`
* `chrome.tabs`
* `chrome.history`
* `chrome.bookmarks`
* `chrome.topSites`
* `chrome.sessions`
* `chrome.storage`
* `chrome.alarms`
* `chrome.tts`
* `chrome.identity`

---

## Architecture

```text
                        Echo
                         │
             ┌───────────┼───────────┐
             │           │           │
             ▼           ▼           ▼
          New Tab    Side Panel   Background
          Interface   Interface    Service Worker
                                     │
                    ┌────────────────┼────────────────┐
                    │                │                │
                    ▼                ▼                ▼
               Browser APIs    Chrome TTS         Alarms
               Tabs             Voice             Scheduling
               History
               Bookmarks
               Sessions
               Storage
```

---

## Project Structure

```text
Echo/
│
├── newtab/
│   ├── newtab.html
│   └── dist/
│       ├── newtab.js
│       └── newtab.css
│
├── sidepanel/
│   └── sidepanel.html
│
├── background.js
├── manifest.json
└── README.md
```

---

## Background Service

The extension uses a **Manifest V3 Service Worker** to handle browser-level operations and extension lifecycle events.

The background service is responsible for:

* Managing the Chrome Side Panel
* Handling tab lifecycle events
* Registering and processing alarms
* Triggering scheduled voice notifications
* Managing extension-level browser events

---

## Text-to-Speech

Echo uses the Chrome Text-to-Speech API to provide scheduled time announcements.

The background service registers an alarm and invokes the TTS API at the configured interval.

```text
Chrome Alarm
      │
      ▼
Background Service Worker
      │
      ▼
Current Time
      │
      ▼
chrome.tts.speak()
```

---

## Installation

### Clone the Repository

```bash
git clone https://github.com/Pray45/Echo.git
cd Echo
```

### Load the Extension in Chrome

1. Open Google Chrome.
2. Navigate to `chrome://extensions`.
3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select the cloned `Echo` directory.
6. Open a new browser tab to launch Echo.

---

## Permissions

The extension currently uses the following Chrome permissions:

```text
sidePanel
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
