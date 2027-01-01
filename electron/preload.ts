import { contextBridge, ipcRenderer } from 'electron';
import type {
  DirectoryListing,
  DriveInfo,
  FileEntry,
  ItemInfo,
  PreviewData,
  SpecialFolders,
  TagColor
} from './types';

const api = {
  setLanguage: (lang: 'en' | 'es'): Promise<void> => ipcRenderer.invoke('app:setLanguage', lang),
  getSpecialFolders: (): Promise<SpecialFolders> => ipcRenderer.invoke('fs:getSpecialFolders'),
  getDrives: (): Promise<DriveInfo[]> => ipcRenderer.invoke('fs:getDrives'),
  listDirectory: (dirPath: string, showHidden: boolean): Promise<DirectoryListing> =>
    ipcRenderer.invoke('fs:listDirectory', dirPath, showHidden),
  searchFiles: (rootPath: string, query: string, showHidden: boolean): Promise<FileEntry[]> =>
    ipcRenderer.invoke('fs:searchFiles', rootPath, query, showHidden),
  createFolder: (parentPath: string, name?: string): Promise<string> =>
    ipcRenderer.invoke('fs:createFolder', parentPath, name),
  renameItem: (oldPath: string, newName: string): Promise<string> =>
    ipcRenderer.invoke('fs:renameItem', oldPath, newName),
  trashItems: (paths: string[]): Promise<void> => ipcRenderer.invoke('fs:trashItems', paths),
  copyItems: (sources: string[], destDir: string): Promise<string[]> =>
    ipcRenderer.invoke('fs:copyItems', sources, destDir),
  moveItems: (sources: string[], destDir: string): Promise<string[]> =>
    ipcRenderer.invoke('fs:moveItems', sources, destDir),
  duplicateItems: (sources: string[]): Promise<string[]> =>
    ipcRenderer.invoke('fs:duplicateItems', sources),
  openItem: (targetPath: string): Promise<string> => ipcRenderer.invoke('fs:openItem', targetPath),
  showInExplorer: (targetPath: string): Promise<void> =>
    ipcRenderer.invoke('fs:showInExplorer', targetPath),
  openInTerminal: (dirPath: string): Promise<void> =>
    ipcRenderer.invoke('fs:openInTerminal', dirPath),
  toggleTag: (targetPaths: string[], color: TagColor): Promise<Record<string, TagColor[]>> =>
    ipcRenderer.invoke('fs:toggleTag', targetPaths, color),
  getPinnedFavorites: (): Promise<string[]> => ipcRenderer.invoke('fs:getPinnedFavorites'),
  togglePinnedFavorite: (folderPath: string): Promise<string[]> =>
    ipcRenderer.invoke('fs:togglePinnedFavorite', folderPath),
  getThumbnail: (filePath: string): Promise<string | null> =>
    ipcRenderer.invoke('fs:getThumbnail', filePath),
  getPreviewData: (filePath: string): Promise<PreviewData | null> =>
    ipcRenderer.invoke('fs:getPreviewData', filePath),
  getItemInfo: (targetPath: string): Promise<ItemInfo | null> =>
    ipcRenderer.invoke('fs:getItemInfo', targetPath),
  watchDirectory: (dirPath: string): Promise<void> => ipcRenderer.invoke('fs:watchDirectory', dirPath),
  onDirectoryChanged: (cb: (dirPath: string) => void): (() => void) => {
    const listener = (_: unknown, dirPath: string) => cb(dirPath);
    ipcRenderer.on('finder:dir-changed', listener);
    return () => ipcRenderer.removeListener('finder:dir-changed', listener);
  },
  windowControl: (action: 'close' | 'minimize' | 'maximize'): Promise<void> =>
    ipcRenderer.invoke('win:control', action),
  isMaximized: (): Promise<boolean> => ipcRenderer.invoke('win:isMaximized'),
  onWindowStateChange: (cb: (maximized: boolean) => void): (() => void) => {
    const listener = (_: unknown, maximized: boolean) => cb(maximized);
    ipcRenderer.on('win:maximized-changed', listener);
    return () => ipcRenderer.removeListener('win:maximized-changed', listener);
  }
};

contextBridge.exposeInMainWorld('finder', api);

export type FinderApi = typeof api;
