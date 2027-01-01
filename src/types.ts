export type TagColor = 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'gray';

export type ViewMode = 'icons' | 'list' | 'columns' | 'gallery';
export type SortKey = 'name' | 'mtime' | 'size' | 'kind';
export type SortDir = 'asc' | 'desc';

export interface DriveInfo {
  letter: string;
  label: string;
  totalBytes: number;
  freeBytes: number;
}

export interface FileEntry {
  name: string;
  path: string;
  parentPath: string;
  isDirectory: boolean;
  isSymlink: boolean;
  size: number;
  mtimeMs: number;
  birthtimeMs: number;
  extension: string;
  kind: string;
  isHidden: boolean;
  tags: TagColor[];
  driveInfo?: DriveInfo;
}

export interface DirectoryListing {
  path: string;
  title: string;
  entries: FileEntry[];
  freeBytes: number | null;
  error?: string;
}

export interface SpecialFolders {
  computerName: string;
  home: string;
  desktop: string;
  documents: string;
  downloads: string;
  pictures: string;
  music: string;
  videos: string;
}

export interface PreviewData {
  type: 'image' | 'text' | 'pdf' | 'audio' | 'video' | 'folder' | 'binary';
  entry: FileEntry;
  textContent?: string;
  truncated?: boolean;
  fileUrl?: string;
  folderItemCount?: number;
}

export interface ItemInfo extends FileEntry {
  folderItemCount?: number;
  computedSize?: number;
}

export interface TabState {
  id: string;
  path: string;
  title: string;
  history: string[];
  historyIndex: number;
  entries: FileEntry[];
  freeBytes: number | null;
  loading: boolean;
  error?: string;
  selectedPaths: string[];
  lastSelectedPath: string | null;
  searchQuery: string;
  searchResults: FileEntry[] | null;
  searching: boolean;
}

export interface ContextMenuState {
  x: number;
  y: number;
  targetPaths: string[];
  isBackground: boolean;
}

export interface FinderApi {
  setLanguage: (lang: 'en' | 'es') => Promise<void>;
  getSpecialFolders: () => Promise<SpecialFolders>;
  getDrives: () => Promise<DriveInfo[]>;
  listDirectory: (dirPath: string, showHidden: boolean) => Promise<DirectoryListing>;
  searchFiles: (rootPath: string, query: string, showHidden: boolean) => Promise<FileEntry[]>;
  createFolder: (parentPath: string, name?: string) => Promise<string>;
  renameItem: (oldPath: string, newName: string) => Promise<string>;
  trashItems: (paths: string[]) => Promise<void>;
  copyItems: (sources: string[], destDir: string) => Promise<string[]>;
  moveItems: (sources: string[], destDir: string) => Promise<string[]>;
  duplicateItems: (sources: string[]) => Promise<string[]>;
  openItem: (targetPath: string) => Promise<string>;
  showInExplorer: (targetPath: string) => Promise<void>;
  openInTerminal: (dirPath: string) => Promise<void>;
  toggleTag: (targetPaths: string[], color: TagColor) => Promise<Record<string, TagColor[]>>;
  getPinnedFavorites: () => Promise<string[]>;
  togglePinnedFavorite: (folderPath: string) => Promise<string[]>;
  getThumbnail: (filePath: string) => Promise<string | null>;
  getPreviewData: (filePath: string) => Promise<PreviewData | null>;
  getItemInfo: (targetPath: string) => Promise<ItemInfo | null>;
  watchDirectory: (dirPath: string) => Promise<void>;
  onDirectoryChanged: (cb: (dirPath: string) => void) => () => void;
  windowControl: (action: 'close' | 'minimize' | 'maximize') => Promise<void>;
  isMaximized: () => Promise<boolean>;
  onWindowStateChange: (cb: (maximized: boolean) => void) => () => void;
}

declare global {
  interface Window {
    finder: FinderApi;
  }
}
