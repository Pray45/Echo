# Custom Side Panel Chrome Extension

A Chrome extension that implements a persistent sidebar using the Chrome Side Panel API (Manifest V3). The extension allows users to toggle a side panel on and off by clicking the extension icon.

## Features

- ✅ **Manifest V3 Compatible** - Uses the latest Chrome extension standards
- ✅ **Side Panel API** - Leverages Chrome's native Side Panel API
- ✅ **Toggle Functionality** - Click the extension icon to open/close the side panel
- ✅ **Persistent State** - Remembers panel state across browser sessions
- ✅ **Modern UI** - Clean, responsive design with gradient backgrounds
- ✅ **Interactive Elements** - Buttons, statistics, and notifications
- ✅ **Session Tracking** - Tracks usage statistics and session time

## Files Structure

```
slide bar/
├── manifest.json       # Extension manifest (Manifest V3)
├── background.js       # Service worker for toggle functionality
├── sidepanel.html     # Side panel HTML content
└── README.md          # This file
```

## Installation

### Method 1: Load as Unpacked Extension (Development)

1. **Open Chrome Extensions Page**
   - Navigate to `chrome://extensions/`
   - Or go to Chrome menu → More Tools → Extensions

2. **Enable Developer Mode**
   - Toggle the "Developer mode" switch in the top-right corner

3. **Load the Extension**
   - Click "Load unpacked"
   - Select the `slide bar` folder containing the extension files
   - The extension should now appear in your extensions list

4. **Pin the Extension** (Optional)
   - Click the puzzle piece icon in the Chrome toolbar
   - Find "Custom Side Panel Extension" and click the pin icon

### Method 2: Package and Install

1. **Package the Extension**
   - Go to `chrome://extensions/`
   - Enable Developer mode
   - Click "Pack extension"
   - Select the `slide bar` folder
   - This creates a `.crx` file

2. **Install the Packaged Extension**
   - Drag and drop the `.crx` file onto the extensions page
   - Click "Add extension" when prompted

## Usage

### Basic Usage

1. **Open Side Panel**
   - Click the extension icon in the Chrome toolbar
   - The side panel will open on the right side of the browser

2. **Close Side Panel**
   - Click the extension icon again
   - The side panel will close

3. **Visual Indicators**
   - When open: Extension icon shows a blue dot badge
   - When closed: Extension icon shows no badge

### Side Panel Features

The side panel includes several interactive features:

- **Quick Actions**
  - Show Notification: Displays a temporary notification
  - Refresh Content: Simulates content refresh with animation
  - Settings: Placeholder for settings functionality

- **Statistics**
  - Times Opened: Tracks how many times you've opened the panel
  - Session Time: Shows how long the current session has been active

- **Modern UI**
  - Gradient background with glass-morphism effects
  - Smooth animations and hover effects
  - Responsive design that works on different screen sizes

## Technical Details

### Manifest V3 Features Used

- **Service Worker**: `background.js` handles extension lifecycle
- **Side Panel API**: Native Chrome API for sidebar functionality
- **Action API**: Handles extension icon clicks and badge updates
- **Storage**: Uses localStorage for persistent statistics

### Browser Compatibility

- **Chrome 114+**: Full support for Side Panel API
- **Edge 114+**: Full support (Chromium-based)
- **Other Browsers**: Not supported (Side Panel API is Chrome-specific)

### Permissions

The extension requests minimal permissions:
- `sidePanel`: Required for Side Panel API functionality

## Customization

### Modifying the Side Panel Content

Edit `sidepanel.html` to customize:
- **Content**: Update the HTML structure in the `<body>` section
- **Styling**: Modify the CSS in the `<style>` section
- **Functionality**: Update the JavaScript in the `<script>` section

### Changing the Extension Icon

The manifest includes base64-encoded SVG icons. To use custom icons:
1. Create PNG files in sizes: 16x16, 32x32, 48x48, 128x128
2. Update the `icons` section in `manifest.json`
3. Replace the base64 data URLs with file paths

### Modifying Toggle Behavior

Edit `background.js` to customize:
- **Toggle Logic**: Modify the `chrome.action.onClicked` listener
- **State Management**: Update how the extension tracks panel state
- **Badge Appearance**: Change badge text, color, or behavior

## Development

### Testing

1. **Load the Extension**: Follow installation instructions above
2. **Test Toggle**: Click the extension icon multiple times
3. **Check Console**: Open DevTools → Console for any errors
4. **Test Features**: Try all buttons and features in the side panel

### Debugging

- **Background Script**: Go to `chrome://extensions/` → Extension details → "Inspect views: service worker"
- **Side Panel**: Right-click in the side panel → "Inspect"
- **Console Logs**: Check both background script and side panel consoles

### Common Issues

1. **Side Panel Not Opening**
   - Ensure Chrome version 114+
   - Check that `sidePanel` permission is granted
   - Verify no JavaScript errors in background script

2. **Toggle Not Working**
   - Check background script console for errors
   - Ensure service worker is active
   - Verify action click listener is registered

3. **Styling Issues**
   - Check for CSS syntax errors
   - Verify all CSS selectors are correct
   - Test in different screen sizes

## Browser Support

| Browser | Version | Support |
|---------|---------|---------|
| Chrome | 114+ | ✅ Full Support |
| Edge | 114+ | ✅ Full Support |
| Firefox | Any | ❌ Not Supported |
| Safari | Any | ❌ Not Supported |

## License

This project is open source and available under the MIT License.

## Contributing

Feel free to submit issues, feature requests, or pull requests to improve this extension.

---

**Note**: This extension demonstrates the Chrome Side Panel API and serves as a starting point for building more complex side panel extensions. Customize it according to your specific needs!

## Responsive & Scaling Support

The new tab / main UI has been tuned for multiple desktop resolutions and Windows display scaling (100%–175%):

* Frequent sites bar dynamically adjusts how many sites are visible (`visibleSites` logic in `App.jsx`).
* Search + Todo container uses a fluid width: `max-w-[clamp(260px,48vw,540px)]` so it never overflows on narrow windows or high zoom.
* Typography (clock) uses CSS `clamp()` and an additional shrink class for short view heights.
* Elements reduce size on narrow widths (FrequentSites icons shrink under 880px, additional breakpoints via Tailwind responsive classes).
* Vertical scrolling is allowed (`body { overflow-y: auto; }`) so at high zoom users can still reach bottom components like the dock and calendar.
* A helper media query (`@media (max-height: 700px)`) can hide or shrink items if more aggressive compaction is needed.

If further refinement is desired, adjust breakpoints in `App.jsx` and utility classes in `input.css`.
