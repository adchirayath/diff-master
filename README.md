# DiffMaster

**Compare Anything. Find Every Difference.**

DiffMaster is an offline-first **Text, Code, JSON & File Comparison Tool** available as both a modern **Web Application** and a **Windows Desktop Application (`.exe`)**. Both versions share the same React + TypeScript codebase and local comparison engine—zero data ever leaves your device.

- **Live Web App:** https://adchirayath.github.io/diff-master/
- **Windows Desktop Releases:** https://github.com/adchirayath/diff-master/releases/latest (`DiffMaster-Setup.exe` & `DiffMaster-Portable.exe`)

---

## Features

- **Text & Code Comparison**
  - Dual Monaco Editors (bundled 100% locally for offline use) with syntax highlighting, paste, clear, load, and save.
  - Line-level, word-level, and character-level diffing powered by `jsdiff`.
  - **Side-by-Side** and **Unified Inline** (`+` / `-`) views.
  - Non-destructive comparison options: ignore case, ignore whitespace, ignore blank lines, ignore line endings (`CRLF`/`LF`), ignore leading/trailing spaces, trim whitespace, and show/hide unchanged lines.
  - Live statistics cards (Added, Removed, Modified, Unchanged, Total Changed, Changed %).
  - In-diff search (`Ctrl+F`) and difference navigation (`Alt+Up` / `Alt+Down`).
- **File Comparison**
  - Drag-and-drop or browse local files (native Windows dialogs in Electron; file picker in Web).
  - Supports 20+ formats: `TXT`, `MD`, `LOG`, `PHP`, `JS`, `TS`, `JSX`, `TSX`, `PY`, `JAVA`, `C`, `CPP`, `GO`, `HTML`, `CSS`, `SCSS`, `SQL`, `YAML`, `YML`, `XML`, `JSON`, `CSV`, `TSV`.
  - Async Web Worker processing (`src/workers/diffWorker.ts`) for large files so the UI stays responsive.
- **JSON Comparison**
  - Dual JSON editors with real-time validation, formatting, minification, and key sorting.
  - Structural JSON diff with exact JSON paths (e.g., `role`, `skills[2]`), collapsible tree view, and changed-only filtering.
- **Export & Local History**
  - Export comparisons as Unified Diff (`.diff`), standalone HTML Report (`.html`), JSON Report (`.json`), or Summary (`.txt`), or copy diff to clipboard.
  - Optional local IndexedDB comparison history (reopen, rename, delete, clear).
- **Customization & Desktop Integration**
  - Pure-black (`#000000`) Dark Mode, Light Mode, and System theme.
  - Custom Font & Primary Button Color Picker in Settings with automatic contrast protection.
  - Custom theme-synced Windows title bar and menu bar (`File`, `Edit`, `View`, `Help`), plus window size/position persistence.
  - Built-in Windows `.exe` download modal and banner in the Web app.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React
- **Code Editor:** Monaco Editor (`@monaco-editor/react` + locally bundled `monaco-editor`)
- **Diff Engine:** `diff` (`jsdiff`) + custom structural JSON diff engine + Web Worker
- **Storage:** `localStorage` (preferences) + IndexedDB via `idb` (local history)
- **Desktop:** Electron + `electron-builder` (Windows NSIS Installer & Portable `.exe`)

---

## Getting Started

### Prerequisites
- Node.js 20+ and npm

### Install Dependencies
```bash
npm install
```

### Run Web App (Development)
```bash
npm run dev
```

### Run Electron Desktop App (Development)
```bash
npm run electron:dev
```

---

## Build & Packaging

### Typecheck & Engine Verification
```bash
npm run typecheck
node scripts/verify-engines.mjs
```

### Build Web Production Bundle
```bash
npm run build
```

### Build Windows Desktop Executables
```bash
npm run electron:build
```
Outputs are generated in `release/`:
- `release/DiffMaster-Setup.exe` — Windows 10/11 NSIS installer (directory selection, desktop & Start menu shortcuts, uninstaller)
- `release/DiffMaster-Portable.exe` — Standalone portable executable

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl + Enter` | Run Comparison |
| `Ctrl + Shift + S` | Swap Original & Modified Content |
| `Ctrl + Shift + C` | Clear Content |
| `Ctrl + F` | Search Within Comparison Results |
| `Alt + Up` | Previous Difference |
| `Alt + Down` | Next Difference |

---

## Project Structure

```text
DiffMaster/
├── electron/               # Electron main process (security, IPC, native dialogs, title bar) & preload
├── public/                 # Static assets & SVG favicon
├── scripts/                # Icon generator & engine verification scripts
├── src/
│   ├── components/         # Shared UI components (Header, DesktopTitleBar, DiffViewer, CodeEditorPanel, etc.)
│   ├── context/            # AppContext (theme, font/button color, settings, IndexedDB history)
│   ├── engine/             # Text diff, JSON diff, async Web Worker client, report exporters
│   ├── lib/                # Offline Monaco setup & utility helpers
│   ├── pages/              # Dashboard, TextCompare, FileCompare, JsonCompare, SettingsPage, HelpPage
│   ├── services/           # File I/O (Electron IPC + Web fallback) & IndexedDB history service
│   ├── types/              # TypeScript interfaces & Electron API declarations
│   └── workers/            # Web Worker for large text/file diffs
├── electron-builder.yml    # Windows NSIS & Portable packaging config
├── package.json
└── vite.config.ts
```

---

## License

MIT
