import path from 'node:path';
import fs from 'node:fs';
import { app, BrowserWindow, ipcMain } from 'electron';
import * as fsService from './fsService';
import type { TagColor } from './types';

let mainWindow: BrowserWindow | null = null;
let currentWatcher: fs.FSWatcher | null = null;
let watchedDir: string | null = null;
let watchTimer: NodeJS.Timeout | null = null;

function stopWatcher() {
  if (watchTimer) {
    clearTimeout(watchTimer);
    watchTimer = null;
  }
  if (currentWatcher) {
    try {
      currentWatcher.close();
    } catch {
      // ignore
    }
    currentWatcher = null;
  }
  watchedDir = null;
}

function startWatcher(dirPath: string) {
  if (watchedDir === dirPath) return;
  stopWatcher();
  if (!dirPath || dirPath.startsWith('finder://')) return;
  try {
    watchedDir = dirPath;
    currentWatcher = fs.watch(dirPath, { persistent: false }, () => {
      if (watchTimer) clearTimeout(watchTimer);
      watchTimer = setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('finder:dir-changed', dirPath);
        }
      }, 180);
    });
    currentWatcher.on('error', () => stopWatcher());
  } catch {
    stopWatcher();
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1120,
    height: 700,
    minWidth: 720,
    minHeight: 440,
    frame: false,
    titleBarStyle: 'hidden',
    icon: path.join(__dirname, '../build/icon.ico'),
    backgroundColor: '#00000000',
    backgroundMaterial: 'acrylic',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false
    }
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.webContents.on('console-message', (_e, level, message) => {
    if (level >= 2) console.error('[Renderer]', message);
  });

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('win:maximized-changed', true);
  });
  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('win:maximized-changed', false);
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    stopWatcher();
    mainWindow = null;
  });
}

function registerIpc() {
  ipcMain.handle('app:setLanguage', (_e, lang: 'en' | 'es') => fsService.setLocale(lang));
  ipcMain.handle('fs:getSpecialFolders', () => fsService.getSpecialFolders());
  ipcMain.handle('fs:getDrives', () => fsService.getDrives());
  ipcMain.handle('fs:listDirectory', (_e, dirPath: string, showHidden: boolean) =>
    fsService.listDirectory(dirPath, showHidden)
  );
  ipcMain.handle('fs:searchFiles', (_e, rootPath: string, query: string, showHidden: boolean) =>
    fsService.searchFiles(rootPath, query, showHidden)
  );
  ipcMain.handle('fs:createFolder', (_e, parentPath: string, name?: string) =>
    fsService.createFolder(parentPath, name)
  );
  ipcMain.handle('fs:renameItem', (_e, oldPath: string, newName: string) =>
    fsService.renameItem(oldPath, newName)
  );
  ipcMain.handle('fs:trashItems', (_e, paths: string[]) => fsService.trashItems(paths));
  ipcMain.handle('fs:copyItems', (_e, sources: string[], destDir: string) =>
    fsService.copyItems(sources, destDir)
  );
  ipcMain.handle('fs:moveItems', (_e, sources: string[], destDir: string) =>
    fsService.moveItems(sources, destDir)
  );
  ipcMain.handle('fs:duplicateItems', (_e, sources: string[]) => fsService.duplicateItems(sources));
  ipcMain.handle('fs:openItem', (_e, targetPath: string) => fsService.openItem(targetPath));
  ipcMain.handle('fs:showInExplorer', (_e, targetPath: string) =>
    fsService.showInExplorer(targetPath)
  );
  ipcMain.handle('fs:openInTerminal', (_e, dirPath: string) => fsService.openInTerminal(dirPath));
  ipcMain.handle('fs:toggleTag', (_e, targetPaths: string[], color: TagColor) =>
    fsService.toggleTag(targetPaths, color)
  );
  ipcMain.handle('fs:getPinnedFavorites', () => fsService.getPinnedFavorites());
  ipcMain.handle('fs:togglePinnedFavorite', (_e, folderPath: string) =>
    fsService.togglePinnedFavorite(folderPath)
  );
  ipcMain.handle('fs:getThumbnail', (_e, filePath: string) => fsService.getThumbnail(filePath));
  ipcMain.handle('fs:getPreviewData', (_e, filePath: string) => fsService.getPreviewData(filePath));
  ipcMain.handle('fs:getItemInfo', (_e, targetPath: string) => fsService.getItemInfo(targetPath));
  ipcMain.handle('fs:watchDirectory', (_e, dirPath: string) => startWatcher(dirPath));

  ipcMain.handle('win:control', (_e, action: 'close' | 'minimize' | 'maximize') => {
    if (!mainWindow) return;
    if (action === 'close') mainWindow.close();
    else if (action === 'minimize') mainWindow.minimize();
    else if (action === 'maximize') {
      if (mainWindow.isMaximized()) mainWindow.unmaximize();
      else mainWindow.maximize();
    }
  });
  ipcMain.handle('win:isMaximized', () => mainWindow?.isMaximized() ?? false);
}

app.whenReady().then(() => {
  fsService.initSystemLocale();
  registerIpc();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  stopWatcher();
  if (process.platform !== 'darwin') app.quit();
});
