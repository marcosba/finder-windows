export type TagColor = 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'gray';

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
