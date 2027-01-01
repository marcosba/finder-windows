# Finder for Windows

A native-feeling Windows file explorer designed to faithfully replicate **macOS Finder** visually and functionally, built with **Electron, React, TypeScript, and Vite**.

![Finder for Windows](docs/screenshot.png)

## Features

- **Faithful macOS Finder UI**: translucent sidebar (Windows 11 Acrylic backdrop), macOS traffic-light window controls, segmented view toolbar, tabs (`Ctrl+T` / `Ctrl+W`), interactive Path Bar, Status Bar with available disk space, and **Light / Dark** themes.
- **4 complete Finder views**:
  - **Icons (`Ctrl+1`)**: resizable grid, native thumbnails, and rubber-band marquee selection.
  - **List (`Ctrl+2`)**: sortable columns, alternating row stripes, and expandable folder disclosure triangles.
  - **Columns (`Ctrl+3`)**: horizontal Miller Columns navigation with a live Inspector preview pane.
  - **Gallery (`Ctrl+4`)**: large centered preview stage, bottom thumbnail filmstrip, and right metadata inspector.
- **Quick Look (`Space`)**: instant preview for images, text/code, PDFs, audio, video, and folders, navigable with arrow keys.
- **Native Windows integration**:
  - Local drives (`C:\`, etc.) and Windows user folders mapped to Favorites + `Recents` and `This PC` views.
  - Real filesystem actions: create folder, inline rename (`F2`), copy/cut/paste/duplicate, drag & drop move, native Windows Recycle Bin (`shell.trashItem`), open with default apps, open in terminal, and real-time `fs.watch` updates.
  - macOS-style color Tags and pinned Favorites persisted locally.
  - Live search (`Ctrl+F`), **Get Info (`Ctrl+I`)**, and automatic system language detection (defaults to **English**, with built-in **English / Spanish** switching).

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+1` / `2` / `3` / `4` | Switch view (Icons / List / Columns / Gallery) |
| `Space` | Quick Look preview |
| `Ctrl+I` | Get Info |
| `Ctrl+T` / `Ctrl+W` | New tab / Close tab |
| `Ctrl+Shift+N` | New folder |
| `F2` | Rename selected item |
| `Ctrl+C` / `X` / `V` / `D` | Copy / Cut / Paste / Duplicate |
| `Del` / `Ctrl+Backspace` | Move to Trash |
| `Ctrl+Shift+.` | Toggle hidden files |
| `Ctrl+F` | Search in current folder |
| `Alt+←` / `Alt+→` / `Alt+↑` | Back / Forward / Parent folder |

## Development & Packaging

```powershell
pnpm install
pnpm start
```

To package standalone Windows executables (`Finder-Portable-*.exe` and `Finder-Setup-*.exe` in `release/`):

```powershell
pnpm run pack:exe
```

## Architecture

- `electron/main.ts`: frameless Acrylic window, IPC handlers, and `fs.watch` directory watcher.
- `electron/fsService.ts`: Windows filesystem layer, drives, recursive search, CRUD operations, thumbnails, and local metadata store.
- `electron/preload.ts`: typed `window.finder` IPC bridge with `contextIsolation`.
- `src/i18n/index.ts`: lightweight localization (`en` default / system locale detection + `es`).
- `src/store/useFinderStore.ts`: centralized state (tabs, history, selection, clipboard, views, sorting, tags, and language).
- `src/components/`: `Sidebar`, `TitleToolbar`, `PathBar`, `StatusBar`, `ContextMenu`, `QuickLookModal`, `InfoModal`, `FileIcon`, and views (`IconView`, `ListView`, `ColumnView`, `GalleryView`).
