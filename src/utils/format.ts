import type { FileEntry, SortDir, SortKey, SpecialFolders, TagColor } from '../types';

export interface TagDef {
  color: TagColor;
  label: string;
  hex: string;
}

export const TAG_DEFS: TagDef[] = [
  { color: 'red', label: 'Rojo', hex: '#FF3B30' },
  { color: 'orange', label: 'Naranja', hex: '#FF9500' },
  { color: 'yellow', label: 'Amarillo', hex: '#FFCC00' },
  { color: 'green', label: 'Verde', hex: '#34C759' },
  { color: 'blue', label: 'Azul', hex: '#007AFF' },
  { color: 'purple', label: 'Morado', hex: '#AF52DE' },
  { color: 'gray', label: 'Gris', hex: '#8E8E93' }
];

export const TAG_HEX: Record<TagColor, string> = {
  red: '#FF3B30',
  orange: '#FF9500',
  yellow: '#FFCC00',
  green: '#34C759',
  blue: '#007AFF',
  purple: '#AF52DE',
  gray: '#8E8E93'
};

export function formatBytes(bytes: number, isDir = false): string {
  if (isDir) return '--';
  if (bytes === 0) return '0 bytes';
  const units = ['bytes', 'KB', 'MB', 'GB', 'TB'];
  const k = 1000; // macOS Finder uses decimal SI units
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), units.length - 1);
  if (i === 0) return `${bytes} bytes`;
  const val = bytes / Math.pow(k, i);
  const formatted = val >= 100 ? val.toFixed(0) : val >= 10 ? val.toFixed(1) : val.toFixed(2);
  return `${formatted.replace('.', ',')} ${units[i]}`;
}

export function formatDate(ms: number): string {
  if (!ms) return '--';
  const d = new Date(ms);
  const now = new Date();
  const timeStr = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86400000;

  if (ms >= startOfToday) return `Hoy, ${timeStr}`;
  if (ms >= startOfYesterday) return `Ayer, ${timeStr}`;

  const dateStr = d.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
  return `${dateStr}, ${timeStr}`;
}

export function sortEntries(
  entries: FileEntry[],
  sortBy: SortKey,
  sortDir: SortDir,
  foldersFirst: boolean
): FileEntry[] {
  const dir = sortDir === 'asc' ? 1 : -1;
  return [...entries].sort((a, b) => {
    if (foldersFirst && a.isDirectory !== b.isDirectory) {
      return a.isDirectory ? -1 : 1;
    }
    let cmp = 0;
    if (sortBy === 'name') {
      cmp = a.name.localeCompare(b.name, 'es', { numeric: true, sensitivity: 'base' });
    } else if (sortBy === 'mtime') {
      cmp = a.mtimeMs - b.mtimeMs;
    } else if (sortBy === 'size') {
      cmp = a.size - b.size;
    } else if (sortBy === 'kind') {
      cmp = a.kind.localeCompare(b.kind, 'es', { sensitivity: 'base' });
      if (cmp === 0) cmp = a.name.localeCompare(b.name, 'es', { numeric: true, sensitivity: 'base' });
    }
    return cmp * dir;
  });
}

export interface BreadcrumbItem {
  label: string;
  path: string;
  kind: 'drive' | 'folder' | 'virtual';
}

export function getBreadcrumbs(currentPath: string, sf: SpecialFolders | null): BreadcrumbItem[] {
  if (currentPath === 'finder://recents') {
    return [{ label: 'Recientes', path: currentPath, kind: 'virtual' }];
  }
  if (currentPath === 'finder://computer') {
    return [{ label: sf?.computerName || 'Este equipo', path: currentPath, kind: 'virtual' }];
  }
  if (currentPath.startsWith('finder://tag/')) {
    const color = currentPath.slice('finder://tag/'.length);
    const found = TAG_DEFS.find((t) => t.color === color);
    return [{ label: `Etiqueta: ${found?.label || color}`, path: currentPath, kind: 'virtual' }];
  }

  const normalized = currentPath.replace(/\//g, '\\');
  const match = normalized.match(/^([A-Za-z]:)\\?(.*)$/);
  if (!match) return [{ label: currentPath, path: currentPath, kind: 'folder' }];

  const driveRoot = `${match[1]}\\`;
  const rest = match[2] ? match[2].split('\\').filter(Boolean) : [];
  const crumbs: BreadcrumbItem[] = [{ label: `Windows (${match[1]})`, path: driveRoot, kind: 'drive' }];
  let acc = driveRoot;
  for (const part of rest) {
    acc = acc.endsWith('\\') ? `${acc}${part}` : `${acc}\\${part}`;
    crumbs.push({ label: part, path: acc, kind: 'folder' });
  }
  return crumbs;
}

export function getParentPath(currentPath: string): string | null {
  if (currentPath.startsWith('finder://')) return null;
  const trimmed = currentPath.replace(/\\+$/, '');
  if (/^[A-Za-z]:$/.test(trimmed)) return 'finder://computer';
  const lastSep = trimmed.lastIndexOf('\\');
  if (lastSep < 0) return null;
  const parent = trimmed.slice(0, lastSep);
  return /^[A-Za-z]:$/.test(parent) ? `${parent}\\` : parent;
}

export function normalizeKey(p: string): string {
  return p.replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase();
}
