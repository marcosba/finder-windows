import fs from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { app, nativeImage, shell } from 'electron';
import type {
  DirectoryListing,
  DriveInfo,
  FileEntry,
  ItemInfo,
  PreviewData,
  SpecialFolders,
  TagColor
} from './types';

const execFileAsync = promisify(execFile);

interface MetadataStore {
  tags: Record<string, TagColor[]>;
  pinnedFavorites: string[];
}

const SYSTEM_HIDDEN_NAMES = new Set([
  'desktop.ini',
  'thumbs.db',
  'ntuser.dat',
  'ntuser.ini',
  '$recycle.bin',
  'system volume information',
  'hiberfil.sys',
  'pagefile.sys',
  'swapfile.sys',
  'dumpstack.log.tmp',
  'recovery',
  'config.msi',
  'msocache',
  'bootmgr',
  'bootnxt'
]);

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.svg', '.ico', '.avif']);
const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.mkv', '.avi', '.m4v']);
const AUDIO_EXTS = new Set(['.mp3', '.wav', '.ogg', '.flac', '.m4a', '.aac']);
const TEXT_EXTS = new Set([
  '.txt', '.md', '.json', '.js', '.jsx', '.ts', '.tsx', '.css', '.scss', '.html', '.htm',
  '.xml', '.yaml', '.yml', '.toml', '.ini', '.cfg', '.conf', '.env', '.log', '.csv',
  '.py', '.rs', '.go', '.java', '.c', '.cpp', '.h', '.hpp', '.cs', '.rb', '.php', '.sh',
  '.ps1', '.bat', '.cmd', '.sql', '.gitignore', '.dockerfile'
]);

const KIND_MAP_EN: Record<string, string> = {
  '.pdf': 'PDF Document',
  '.doc': 'Word Document',
  '.docx': 'Word Document',
  '.xls': 'Spreadsheet',
  '.xlsx': 'Spreadsheet',
  '.ppt': 'Presentation',
  '.pptx': 'Presentation',
  '.txt': 'Plain Text',
  '.md': 'Markdown Document',
  '.json': 'JSON File',
  '.js': 'JavaScript File',
  '.ts': 'TypeScript Source',
  '.tsx': 'TypeScript Source',
  '.jsx': 'JavaScript Source',
  '.html': 'HTML Document',
  '.css': 'CSS Stylesheet',
  '.py': 'Python Script',
  '.zip': 'ZIP Archive',
  '.rar': 'RAR Archive',
  '.7z': '7-Zip Archive',
  '.tar': 'TAR Archive',
  '.gz': 'Compressed Archive',
  '.exe': 'Application',
  '.msi': 'Installer Package',
  '.lnk': 'Shortcut',
  '.png': 'PNG Image',
  '.jpg': 'JPEG Image',
  '.jpeg': 'JPEG Image',
  '.gif': 'GIF Image',
  '.webp': 'WebP Image',
  '.svg': 'SVG Image',
  '.mp4': 'MPEG-4 Movie',
  '.mov': 'QuickTime Movie',
  '.mkv': 'Matroska Video',
  '.mp3': 'MP3 Audio',
  '.wav': 'WAV Audio',
  '.flac': 'FLAC Audio'
};

const KIND_MAP_ES: Record<string, string> = {
  '.pdf': 'Documento PDF',
  '.doc': 'Documento de Word',
  '.docx': 'Documento de Word',
  '.xls': 'Hoja de cálculo',
  '.xlsx': 'Hoja de cálculo',
  '.ppt': 'Presentación',
  '.pptx': 'Presentación',
  '.txt': 'Documento de texto',
  '.md': 'Documento Markdown',
  '.json': 'Archivo JSON',
  '.js': 'Script JavaScript',
  '.ts': 'Código TypeScript',
  '.tsx': 'Código TypeScript',
  '.jsx': 'Código JavaScript',
  '.html': 'Documento HTML',
  '.css': 'Hoja de estilos CSS',
  '.py': 'Script Python',
  '.zip': 'Archivo ZIP',
  '.rar': 'Archivo RAR',
  '.7z': 'Archivo 7-Zip',
  '.tar': 'Archivo TAR',
  '.gz': 'Archivo comprimido',
  '.exe': 'Aplicación',
  '.msi': 'Instalador',
  '.lnk': 'Acceso directo',
  '.png': 'Imagen PNG',
  '.jpg': 'Imagen JPEG',
  '.jpeg': 'Imagen JPEG',
  '.gif': 'Imagen GIF',
  '.webp': 'Imagen WebP',
  '.svg': 'Imagen SVG',
  '.mp4': 'Película MPEG-4',
  '.mov': 'Película QuickTime',
  '.mkv': 'Video Matroska',
  '.mp3': 'Audio MP3',
  '.wav': 'Audio WAV',
  '.flac': 'Audio FLAC'
};

export type AppLocale = 'en' | 'es';
let activeLocale: AppLocale = 'en';

export function initSystemLocale(): AppLocale {
  try {
    const loc = (app.getLocale?.() || 'en').toLowerCase();
    activeLocale = loc.startsWith('es') ? 'es' : 'en';
  } catch {
    activeLocale = 'en';
  }
  return activeLocale;
}

export function setLocale(lang: AppLocale): void {
  activeLocale = lang === 'es' ? 'es' : 'en';
}

function getMetaPath(): string {
  return path.join(app.getPath('userData'), 'finder-meta.json');
}

let cachedMeta: MetadataStore | null = null;
let cachedDriveLabels: Record<string, string> = {};
let driveLabelsLoaded = false;

async function loadMeta(): Promise<MetadataStore> {
  if (cachedMeta) return cachedMeta;
  try {
    const raw = await fs.readFile(getMetaPath(), 'utf-8');
    const parsed = JSON.parse(raw) as Partial<MetadataStore>;
    cachedMeta = {
      tags: parsed.tags ?? {},
      pinnedFavorites: parsed.pinnedFavorites ?? []
    };
  } catch {
    cachedMeta = { tags: {}, pinnedFavorites: [] };
  }
  return cachedMeta;
}

async function saveMeta(meta: MetadataStore): Promise<void> {
  cachedMeta = meta;
  const p = getMetaPath();
  await fs.mkdir(path.dirname(p), { recursive: true });
  await fs.writeFile(p, JSON.stringify(meta, null, 2), 'utf-8');
}

function normalizePathKey(p: string): string {
  return path.resolve(p).toLowerCase();
}

export function getKindLabel(name: string, isDirectory: boolean, ext: string): string {
  const isEs = activeLocale === 'es';
  if (isDirectory) return isEs ? 'Carpeta' : 'Folder';
  const lower = ext.toLowerCase();
  const map = isEs ? KIND_MAP_ES : KIND_MAP_EN;
  if (map[lower]) return map[lower];
  if (lower) return isEs ? `Documento ${lower.slice(1).toUpperCase()}` : `${lower.slice(1).toUpperCase()} File`;
  return isEs ? 'Documento' : 'Document';
}

function isHiddenName(name: string): boolean {
  const lower = name.toLowerCase();
  return name.startsWith('.') || name.startsWith('~$') || SYSTEM_HIDDEN_NAMES.has(lower);
}

export function getSpecialFolders(): SpecialFolders {
  const home = os.homedir();
  const safePath = (name: Parameters<typeof app.getPath>[0], fallback: string) => {
    try {
      return app.getPath(name);
    } catch {
      return path.join(home, fallback);
    }
  };
  return {
    computerName: os.hostname() || (activeLocale === 'es' ? 'Este equipo' : 'This PC'),
    home,
    desktop: safePath('desktop', 'Desktop'),
    documents: safePath('documents', 'Documents'),
    downloads: safePath('downloads', 'Downloads'),
    pictures: safePath('pictures', 'Pictures'),
    music: safePath('music', 'Music'),
    videos: safePath('videos', 'Videos')
  };
}

async function refreshDriveLabels(): Promise<void> {
  if (driveLabelsLoaded) return;
  driveLabelsLoaded = true;
  try {
    const { stdout } = await execFileAsync(
      'powershell.exe',
      [
        '-NoProfile',
        '-Command',
        'Get-CimInstance Win32_LogicalDisk | Select-Object DeviceID,VolumeName | ConvertTo-Json -Compress'
      ],
      { timeout: 2500, windowsHide: true }
    );
    const trimmed = stdout.trim();
    if (!trimmed) return;
    const parsed = JSON.parse(trimmed);
    const list = Array.isArray(parsed) ? parsed : [parsed];
    for (const item of list) {
      if (item?.DeviceID) {
        const letter = String(item.DeviceID).replace(':', '').toUpperCase();
        if (item.VolumeName) cachedDriveLabels[letter] = String(item.VolumeName);
      }
    }
  } catch {
    // Fallback to default labels silently
  }
}

export async function getDrives(): Promise<DriveInfo[]> {
  await refreshDriveLabels();
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const results = await Promise.all(
    letters.map(async (letter): Promise<DriveInfo | null> => {
      const root = `${letter}:\\`;
      try {
        await fs.access(root, fsConstants.F_OK);
        let totalBytes = 0;
        let freeBytes = 0;
        try {
          const stats = await fs.statfs(root);
          totalBytes = stats.blocks * stats.bsize;
          freeBytes = stats.bavail * stats.bsize;
        } catch {
          // Removable/empty drive
        }
        const fallbackLabel = activeLocale === 'es' ? 'Disco local' : 'Local Disk';
        const label = cachedDriveLabels[letter] || (letter === 'C' ? 'Windows' : fallbackLabel);
        return { letter, label, totalBytes, freeBytes };
      } catch {
        return null;
      }
    })
  );
  return results.filter((d): d is DriveInfo => d !== null);
}

async function buildFileEntry(fullPath: string, meta: MetadataStore): Promise<FileEntry | null> {
  try {
    const stat = await fs.lstat(fullPath);
    const isSymlink = stat.isSymbolicLink();
    let isDirectory = stat.isDirectory();
    let size = stat.size;
    if (isSymlink) {
      try {
        const target = await fs.stat(fullPath);
        isDirectory = target.isDirectory();
        size = target.size;
      } catch {
        // Broken symlink
      }
    }
    const name = path.basename(fullPath) || fullPath;
    const ext = isDirectory ? '' : path.extname(name).toLowerCase();
    const key = normalizePathKey(fullPath);
    return {
      name,
      path: fullPath,
      parentPath: path.dirname(fullPath),
      isDirectory,
      isSymlink,
      size: isDirectory ? 0 : size,
      mtimeMs: stat.mtimeMs,
      birthtimeMs: stat.birthtimeMs,
      extension: ext,
      kind: getKindLabel(name, isDirectory, ext),
      isHidden: isHiddenName(name),
      tags: meta.tags[key] ?? []
    };
  } catch {
    return null;
  }
}

async function listRecents(showHidden: boolean, meta: MetadataStore): Promise<DirectoryListing> {
  const sf = getSpecialFolders();
  const roots = [sf.desktop, sf.documents, sf.downloads, sf.pictures, sf.videos];
  const found: FileEntry[] = [];
  const seen = new Set<string>();

  async function scan(dir: string, depth: number) {
    if (depth > 2) return;
    try {
      const dirents = await fs.readdir(dir, { withFileTypes: true });
      for (const d of dirents) {
        if (!showHidden && isHiddenName(d.name)) continue;
        const full = path.join(dir, d.name);
        if (d.isDirectory()) {
          if (depth < 2 && d.name !== 'node_modules' && d.name !== '.git') {
            await scan(full, depth + 1);
          }
        } else {
          const k = normalizePathKey(full);
          if (seen.has(k)) continue;
          seen.add(k);
          const entry = await buildFileEntry(full, meta);
          if (entry) found.push(entry);
        }
      }
    } catch {
      // Ignore unreadable folders
    }
  }

  await Promise.all(roots.map((r) => scan(r, 0)));
  found.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return {
    path: 'finder://recents',
    title: activeLocale === 'es' ? 'Recientes' : 'Recents',
    entries: found.slice(0, 120),
    freeBytes: null
  };
}

async function listComputer(): Promise<DirectoryListing> {
  const drives = await getDrives();
  const entries: FileEntry[] = drives.map((d) => ({
    name: `${d.label} (${d.letter}:)`,
    path: `${d.letter}:\\`,
    parentPath: 'finder://computer',
    isDirectory: true,
    isSymlink: false,
    size: d.totalBytes,
    mtimeMs: Date.now(),
    birthtimeMs: Date.now(),
    extension: '',
    kind: activeLocale === 'es' ? 'Volumen' : 'Volume',
    isHidden: false,
    tags: [],
    driveInfo: d
  }));
  return {
    path: 'finder://computer',
    title: os.hostname() || (activeLocale === 'es' ? 'Este equipo' : 'This PC'),
    entries,
    freeBytes: drives.reduce((acc, d) => acc + d.freeBytes, 0)
  };
}

async function listByTag(color: TagColor, meta: MetadataStore): Promise<DirectoryListing> {
  const tagLabels: Record<TagColor, string> =
    activeLocale === 'es'
      ? {
          red: 'Rojo',
          orange: 'Naranja',
          yellow: 'Amarillo',
          green: 'Verde',
          blue: 'Azul',
          purple: 'Morado',
          gray: 'Gris'
        }
      : {
          red: 'Red',
          orange: 'Orange',
          yellow: 'Yellow',
          green: 'Green',
          blue: 'Blue',
          purple: 'Purple',
          gray: 'Gray'
        };
  const entries: FileEntry[] = [];
  for (const [keyPath, colors] of Object.entries(meta.tags)) {
    if (!colors.includes(color)) continue;
    const entry = await buildFileEntry(keyPath, meta);
    if (entry) entries.push(entry);
  }
  return {
    path: `finder://tag/${color}`,
    title: tagLabels[color] || color,
    entries,
    freeBytes: null
  };
}

export async function listDirectory(dirPath: string, showHidden: boolean): Promise<DirectoryListing> {
  const meta = await loadMeta();
  if (dirPath === 'finder://recents') return listRecents(showHidden, meta);
  if (dirPath === 'finder://computer') return listComputer();
  if (dirPath.startsWith('finder://tag/')) {
    const color = dirPath.slice('finder://tag/'.length) as TagColor;
    return listByTag(color, meta);
  }

  const normalized = path.resolve(dirPath);
  let freeBytes: number | null = null;
  try {
    const sfs = await fs.statfs(normalized);
    freeBytes = sfs.bavail * sfs.bsize;
  } catch {
    freeBytes = null;
  }

  try {
    const dirents = await fs.readdir(normalized, { withFileTypes: true });
    const entries: FileEntry[] = [];
    await Promise.all(
      dirents.map(async (d) => {
        if (!showHidden && isHiddenName(d.name)) return;
        const full = path.join(normalized, d.name);
        const entry = await buildFileEntry(full, meta);
        if (entry) entries.push(entry);
      })
    );
    const parsed = path.parse(normalized);
    const title = parsed.base || `${normalized.slice(0, 2)}`;
    return { path: normalized, title, entries, freeBytes };
  } catch (err) {
    return {
      path: normalized,
      title: path.basename(normalized) || normalized,
      entries: [],
      freeBytes,
      error:
        err instanceof Error
          ? err.message
          : activeLocale === 'es'
            ? 'No se puede acceder a la carpeta'
            : 'Unable to access folder'
    };
  }
}

export async function searchFiles(
  rootPath: string,
  query: string,
  showHidden: boolean,
  maxResults = 150
): Promise<FileEntry[]> {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [];
  const meta = await loadMeta();
  const sf = getSpecialFolders();
  const startDirs = rootPath.startsWith('finder://')
    ? [sf.home]
    : [path.resolve(rootPath)];

  const results: FileEntry[] = [];
  const queue: Array<{ dir: string; depth: number }> = startDirs.map((dir) => ({ dir, depth: 0 }));

  while (queue.length > 0 && results.length < maxResults) {
    const current = queue.shift()!;
    if (current.depth > 5) continue;
    try {
      const dirents = await fs.readdir(current.dir, { withFileTypes: true });
      for (const d of dirents) {
        if (results.length >= maxResults) break;
        if (!showHidden && isHiddenName(d.name)) continue;
        const full = path.join(current.dir, d.name);
        if (d.name.toLowerCase().includes(trimmed)) {
          const entry = await buildFileEntry(full, meta);
          if (entry) results.push(entry);
        }
        if (
          d.isDirectory() &&
          current.depth < 5 &&
          d.name !== 'node_modules' &&
          d.name !== '.git' &&
          d.name !== 'AppData'
        ) {
          queue.push({ dir: full, depth: current.depth + 1 });
        }
      }
    } catch {
      // Skip restricted directories
    }
  }
  return results;
}

async function exists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function uniqueDestinationPath(destDir: string, baseName: string, copySuffix = false): Promise<string> {
  const ext = path.extname(baseName);
  const stem = ext ? baseName.slice(0, -ext.length) : baseName;
  let candidate = path.join(destDir, baseName);
  if (!(await exists(candidate))) return candidate;

  if (copySuffix) {
    const word = activeLocale === 'es' ? 'copia' : 'copy';
    candidate = path.join(destDir, `${stem} ${word}${ext}`);
    if (!(await exists(candidate))) return candidate;
    let i = 2;
    while (await exists(path.join(destDir, `${stem} ${word} ${i}${ext}`))) i++;
    return path.join(destDir, `${stem} ${word} ${i}${ext}`);
  }

  let i = 2;
  while (await exists(path.join(destDir, `${stem} ${i}${ext}`))) i++;
  return path.join(destDir, `${stem} ${i}${ext}`);
}

export async function createFolder(parentPath: string, name?: string): Promise<string> {
  const defaultName = activeLocale === 'es' ? 'carpeta sin título' : 'untitled folder';
  const base = (name || defaultName).trim();
  const target = await uniqueDestinationPath(parentPath, base, false);
  await fs.mkdir(target);
  return target;
}

export async function renameItem(oldPath: string, newName: string): Promise<string> {
  const cleaned = newName.trim();
  if (!cleaned || /[<>:"/\\|?*]/.test(cleaned)) {
    throw new Error(activeLocale === 'es' ? 'Nombre no válido para Windows.' : 'Invalid name for Windows.');
  }
  const newPath = path.join(path.dirname(oldPath), cleaned);
  if (normalizePathKey(oldPath) === normalizePathKey(newPath)) {
    if (path.basename(oldPath) !== cleaned) {
      // Case-only rename on Windows needs intermediate step
      const temp = `${oldPath}.__finder_tmp_${Date.now()}`;
      await fs.rename(oldPath, temp);
      await fs.rename(temp, newPath);
    }
    return newPath;
  }
  if (await exists(newPath)) {
    throw new Error(
      activeLocale === 'es'
        ? `Ya existe un elemento llamado "${cleaned}".`
        : `An item named "${cleaned}" already exists.`
    );
  }
  await fs.rename(oldPath, newPath);
  const meta = await loadMeta();
  const oldKey = normalizePathKey(oldPath);
  if (meta.tags[oldKey]) {
    meta.tags[normalizePathKey(newPath)] = meta.tags[oldKey];
    delete meta.tags[oldKey];
    await saveMeta(meta);
  }
  return newPath;
}

export async function trashItems(paths: string[]): Promise<void> {
  for (const p of paths) {
    await shell.trashItem(p);
  }
}

export async function copyItems(sources: string[], destDir: string): Promise<string[]> {
  const created: string[] = [];
  for (const src of sources) {
    const dest = await uniqueDestinationPath(destDir, path.basename(src), true);
    await fs.cp(src, dest, { recursive: true });
    created.push(dest);
  }
  return created;
}

export async function moveItems(sources: string[], destDir: string): Promise<string[]> {
  const moved: string[] = [];
  for (const src of sources) {
    if (normalizePathKey(path.dirname(src)) === normalizePathKey(destDir)) continue;
    if (normalizePathKey(destDir).startsWith(normalizePathKey(src) + path.sep)) continue;
    const dest = await uniqueDestinationPath(destDir, path.basename(src), false);
    try {
      await fs.rename(src, dest);
    } catch {
      await fs.cp(src, dest, { recursive: true });
      await fs.rm(src, { recursive: true, force: true });
    }
    moved.push(dest);
  }
  return moved;
}

export async function duplicateItems(sources: string[]): Promise<string[]> {
  const created: string[] = [];
  for (const src of sources) {
    const destDir = path.dirname(src);
    const dest = await uniqueDestinationPath(destDir, path.basename(src), true);
    await fs.cp(src, dest, { recursive: true });
    created.push(dest);
  }
  return created;
}

export async function openItem(targetPath: string): Promise<string> {
  return shell.openPath(targetPath);
}

export function showInExplorer(targetPath: string): void {
  shell.showItemInFolder(targetPath);
}

export function openInTerminal(dirPath: string): void {
  const resolved = path.resolve(dirPath);
  const child = spawn('cmd.exe', ['/c', 'start', 'cmd.exe', '/K', `cd /d "${resolved}"`], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true
  });
  child.unref();
}

export async function toggleTag(targetPaths: string[], color: TagColor): Promise<Record<string, TagColor[]>> {
  const meta = await loadMeta();
  const allHave = targetPaths.every((p) => (meta.tags[normalizePathKey(p)] ?? []).includes(color));
  for (const p of targetPaths) {
    const key = normalizePathKey(p);
    const current = new Set<TagColor>(meta.tags[key] ?? []);
    if (allHave) current.delete(color);
    else current.add(color);
    if (current.size === 0) delete meta.tags[key];
    else meta.tags[key] = Array.from(current);
  }
  await saveMeta(meta);
  return meta.tags;
}

export async function getPinnedFavorites(): Promise<string[]> {
  const meta = await loadMeta();
  return meta.pinnedFavorites;
}

export async function togglePinnedFavorite(folderPath: string): Promise<string[]> {
  const meta = await loadMeta();
  const norm = normalizePathKey(folderPath);
  const idx = meta.pinnedFavorites.findIndex((p) => normalizePathKey(p) === norm);
  if (idx >= 0) meta.pinnedFavorites.splice(idx, 1);
  else meta.pinnedFavorites.push(path.resolve(folderPath));
  await saveMeta(meta);
  return meta.pinnedFavorites;
}

export async function getThumbnail(filePath: string): Promise<string | null> {
  try {
    const ext = path.extname(filePath).toLowerCase();
    if (!IMAGE_EXTS.has(ext) && !VIDEO_EXTS.has(ext)) return null;
    if (ext === '.svg') {
      const buf = await fs.readFile(filePath);
      if (buf.byteLength < 256 * 1024) {
        return `data:image/svg+xml;base64,${buf.toString('base64')}`;
      }
      return null;
    }
    const img = await nativeImage.createThumbnailFromPath(filePath, { width: 160, height: 160 });
    if (img && !img.isEmpty()) return img.toDataURL();
  } catch {
    // Fallback below
  }
  return null;
}

export async function getPreviewData(filePath: string): Promise<PreviewData | null> {
  const meta = await loadMeta();
  const entry = await buildFileEntry(filePath, meta);
  if (!entry) return null;

  if (entry.isDirectory) {
    let folderItemCount = 0;
    try {
      const items = await fs.readdir(filePath);
      folderItemCount = items.length;
    } catch {
      folderItemCount = 0;
    }
    return { type: 'folder', entry, folderItemCount };
  }

  const ext = entry.extension.toLowerCase();
  const fileUrl = pathToFileURL(filePath).href;

  if (IMAGE_EXTS.has(ext)) return { type: 'image', entry, fileUrl };
  if (ext === '.pdf') return { type: 'pdf', entry, fileUrl };
  if (VIDEO_EXTS.has(ext)) return { type: 'video', entry, fileUrl };
  if (AUDIO_EXTS.has(ext)) return { type: 'audio', entry, fileUrl };

  if (TEXT_EXTS.has(ext) || entry.size < 64 * 1024) {
    try {
      const fh = await fs.open(filePath, 'r');
      try {
        const maxBytes = 128 * 1024;
        const buf = Buffer.alloc(Math.min(entry.size || maxBytes, maxBytes));
        const { bytesRead } = await fh.read(buf, 0, buf.length, 0);
        const slice = buf.subarray(0, bytesRead);
        // Heuristic: reject binary files containing NUL bytes
        if (!slice.includes(0)) {
          return {
            type: 'text',
            entry,
            textContent: slice.toString('utf-8'),
            truncated: entry.size > maxBytes
          };
        }
      } finally {
        await fh.close();
      }
    } catch {
      // Fall through to binary
    }
  }

  return { type: 'binary', entry };
}

export async function getItemInfo(targetPath: string): Promise<ItemInfo | null> {
  const meta = await loadMeta();
  const entry = await buildFileEntry(targetPath, meta);
  if (!entry) return null;
  if (!entry.isDirectory) return { ...entry, computedSize: entry.size };

  let count = 0;
  let total = 0;
  let visited = 0;
  const maxNodes = 4000;

  async function walk(dir: string) {
    if (visited >= maxNodes) return;
    try {
      const dirents = await fs.readdir(dir, { withFileTypes: true });
      for (const d of dirents) {
        if (visited >= maxNodes) break;
        visited++;
        const full = path.join(dir, d.name);
        if (dir === targetPath) count++;
        if (d.isDirectory()) {
          await walk(full);
        } else {
          try {
            const st = await fs.lstat(full);
            total += st.size;
          } catch {
            // ignore
          }
        }
      }
    } catch {
      // ignore
    }
  }

  await walk(targetPath);
  return { ...entry, folderItemCount: count, computedSize: total };
}
