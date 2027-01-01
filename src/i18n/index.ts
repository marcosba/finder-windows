import type { TagColor } from '../types';

export type Lang = 'en' | 'es';
export type LangPref = 'auto' | Lang;

export function detectSystemLang(): Lang {
  try {
    const nav = (navigator.language || 'en').toLowerCase();
    return nav.startsWith('es') ? 'es' : 'en';
  } catch {
    return 'en';
  }
}

export function resolveLang(pref: LangPref): Lang {
  return pref === 'auto' ? detectSystemLang() : pref;
}

export interface Strings {
  // Window controls
  close: string;
  minimize: string;
  maximize: string;
  // Sidebar
  favorites: string;
  locations: string;
  tags: string;
  recents: string;
  desktop: string;
  documents: string;
  downloads: string;
  home: string;
  pictures: string;
  music: string;
  videos: string;
  thisComputer: string;
  rightClickToRemove: string;
  tagNames: Record<TagColor, string>;
  tagPrefix: string;
  // Toolbar
  showSidebar: string;
  back: string;
  forward: string;
  viewLabel: string;
  viewIcons: string;
  viewList: string;
  viewColumns: string;
  viewGallery: string;
  sortBy: string;
  sortName: string;
  sortKind: string;
  sortModified: string;
  sortSize: string;
  foldersFirst: string;
  actions: string;
  newFolder: string;
  newTab: string;
  closeTab: string;
  quickLook: string;
  getInfo: string;
  sidebar: string;
  pathBar: string;
  statusBar: string;
  hiddenFiles: string;
  darkAppearance: string;
  lightAppearance: string;
  language: string;
  langAuto: string;
  searchPlaceholder: string;
  clearSearch: string;
  closeSearch: string;
  searchingIn: (q: string, title: string) => string;
  searchResultsIn: (count: number, q: string, title: string) => string;
  noSearchResults: (q: string) => string;
  // Views & Status
  loading: string;
  emptyFolder: string;
  iconSize: string;
  colName: string;
  colModified: string;
  colSize: string;
  colKind: string;
  itemsCount: (n: number) => string;
  selectedCount: (sel: number, total: number) => string;
  availableSpace: (size: string) => string;
  // Context menu
  open: string;
  openInNewTab: string;
  rename: string;
  duplicate: string;
  copy: string;
  cut: string;
  paste: string;
  moveHere: string;
  pasteInside: string;
  addToFavorites: string;
  removeFromFavorites: string;
  openInTerminal: string;
  showInExplorer: string;
  moveToTrash: string;
  showHiddenFiles: string;
  hideHiddenFiles: string;
  // Shortcuts labels
  keySpace: string;
  keyDelete: string;
  // Inspector / Info / Quick Look
  modified: string;
  created: string;
  where: string;
  contents: string;
  general: string;
  kind: string;
  size: string;
  infoPrefix: string;
  calculating: string;
  explorer: string;
  previous: string;
  next: string;
  loadingPreview: string;
  previewTruncated: string;
  folderItems: (n: number) => string;
  // Dates
  today: string;
  yesterday: string;
  // Toasts
  cannotOpen: (name: string, err: string) => string;
  cannotCreateFolderHere: string;
  errorCreateFolder: string;
  errorRename: string;
  copiedItems: (n: number) => string;
  cutItems: (n: number) => string;
  errorPaste: string;
  errorDuplicate: string;
  errorTrash: string;
  errorMove: string;
}

const EN: Strings = {
  close: 'Close',
  minimize: 'Minimize',
  maximize: 'Maximize',
  favorites: 'Favorites',
  locations: 'Locations',
  tags: 'Tags',
  recents: 'Recents',
  desktop: 'Desktop',
  documents: 'Documents',
  downloads: 'Downloads',
  home: 'Home',
  pictures: 'Pictures',
  music: 'Music',
  videos: 'Videos',
  thisComputer: 'This PC',
  rightClickToRemove: 'right-click to remove',
  tagNames: {
    red: 'Red',
    orange: 'Orange',
    yellow: 'Yellow',
    green: 'Green',
    blue: 'Blue',
    purple: 'Purple',
    gray: 'Gray'
  },
  tagPrefix: 'Tag',
  showSidebar: 'Show Sidebar',
  back: 'Back (Alt+←)',
  forward: 'Forward (Alt+→)',
  viewLabel: 'View',
  viewIcons: 'Icons (Ctrl+1)',
  viewList: 'List (Ctrl+2)',
  viewColumns: 'Columns (Ctrl+3)',
  viewGallery: 'Gallery (Ctrl+4)',
  sortBy: 'Sort By',
  sortName: 'Name',
  sortKind: 'Kind',
  sortModified: 'Date Modified',
  sortSize: 'Size',
  foldersFirst: 'Keep Folders on Top',
  actions: 'Actions',
  newFolder: 'New Folder',
  newTab: 'New Tab',
  closeTab: 'Close Tab',
  quickLook: 'Quick Look',
  getInfo: 'Get Info',
  sidebar: 'Sidebar',
  pathBar: 'Path Bar',
  statusBar: 'Status Bar',
  hiddenFiles: 'Hidden Files',
  darkAppearance: 'Dark Appearance',
  lightAppearance: 'Light Appearance',
  language: 'Language',
  langAuto: 'System',
  searchPlaceholder: 'Search',
  clearSearch: 'Clear search',
  closeSearch: 'Close Search',
  searchingIn: (q, title) => `Searching "${q}" in ${title}…`,
  searchResultsIn: (count, q, title) =>
    `${count} result${count === 1 ? '' : 's'} for "${q}" in ${title}`,
  noSearchResults: (q) => `No results for "${q}"`,
  loading: 'Loading…',
  emptyFolder: 'This folder is empty',
  iconSize: 'Icon size',
  colName: 'Name',
  colModified: 'Date Modified',
  colSize: 'Size',
  colKind: 'Kind',
  itemsCount: (n) => `${n} item${n === 1 ? '' : 's'}`,
  selectedCount: (sel, total) => `${sel} of ${total} selected`,
  availableSpace: (size) => `, ${size} available`,
  open: 'Open',
  openInNewTab: 'Open in New Tab',
  rename: 'Rename',
  duplicate: 'Duplicate',
  copy: 'Copy',
  cut: 'Cut',
  paste: 'Paste',
  moveHere: 'Move Item Here',
  pasteInside: 'Paste Inside',
  addToFavorites: 'Add to Favorites',
  removeFromFavorites: 'Remove from Favorites',
  openInTerminal: 'Open in Terminal',
  showInExplorer: 'Show in Explorer',
  moveToTrash: 'Move to Trash',
  showHiddenFiles: 'Show Hidden Files',
  hideHiddenFiles: 'Hide Hidden Files',
  keySpace: 'Space',
  keyDelete: 'Del',
  modified: 'Modified',
  created: 'Created',
  where: 'Where',
  contents: 'Contents',
  general: 'General',
  kind: 'Kind',
  size: 'Size',
  infoPrefix: 'Info',
  calculating: 'Calculating…',
  explorer: 'Explorer',
  previous: 'Previous',
  next: 'Next',
  loadingPreview: 'Loading preview…',
  previewTruncated: 'Showing the first 128 KB of this file.',
  folderItems: (n) => `${n} item${n === 1 ? '' : 's'}`,
  today: 'Today',
  yesterday: 'Yesterday',
  cannotOpen: (name, err) => `Could not open "${name}": ${err}`,
  cannotCreateFolderHere: 'Cannot create a folder in this location.',
  errorCreateFolder: 'Failed to create folder',
  errorRename: 'Failed to rename item',
  copiedItems: (n) => (n === 1 ? '1 item copied' : `${n} items copied`),
  cutItems: (n) => (n === 1 ? '1 item ready to move' : `${n} items ready to move`),
  errorPaste: 'Failed to paste',
  errorDuplicate: 'Failed to duplicate',
  errorTrash: 'Failed to move to Trash',
  errorMove: 'Failed to move items'
};

const ES: Strings = {
  close: 'Cerrar',
  minimize: 'Minimizar',
  maximize: 'Maximizar',
  favorites: 'Favoritos',
  locations: 'Ubicaciones',
  tags: 'Etiquetas',
  recents: 'Recientes',
  desktop: 'Escritorio',
  documents: 'Documentos',
  downloads: 'Descargas',
  home: 'Inicio',
  pictures: 'Imágenes',
  music: 'Música',
  videos: 'Videos',
  thisComputer: 'Este equipo',
  rightClickToRemove: 'clic derecho para quitar',
  tagNames: {
    red: 'Rojo',
    orange: 'Naranja',
    yellow: 'Amarillo',
    green: 'Verde',
    blue: 'Azul',
    purple: 'Morado',
    gray: 'Gris'
  },
  tagPrefix: 'Etiqueta',
  showSidebar: 'Mostrar barra lateral',
  back: 'Atrás (Alt+←)',
  forward: 'Adelante (Alt+→)',
  viewLabel: 'Vista',
  viewIcons: 'Iconos (Ctrl+1)',
  viewList: 'Lista (Ctrl+2)',
  viewColumns: 'Columnas (Ctrl+3)',
  viewGallery: 'Galería (Ctrl+4)',
  sortBy: 'Ordenar por',
  sortName: 'Nombre',
  sortKind: 'Clase',
  sortModified: 'Fecha de modificación',
  sortSize: 'Tamaño',
  foldersFirst: 'Carpetas primero',
  actions: 'Acciones',
  newFolder: 'Nueva carpeta',
  newTab: 'Nueva pestaña',
  closeTab: 'Cerrar pestaña',
  quickLook: 'Vista rápida',
  getInfo: 'Obtener información',
  sidebar: 'Barra lateral',
  pathBar: 'Barra de ruta',
  statusBar: 'Barra de estado',
  hiddenFiles: 'Archivos ocultos',
  darkAppearance: 'Aspecto oscuro',
  lightAppearance: 'Aspecto claro',
  language: 'Idioma',
  langAuto: 'Sistema',
  searchPlaceholder: 'Buscar',
  clearSearch: 'Borrar búsqueda',
  closeSearch: 'Cerrar búsqueda',
  searchingIn: (q, title) => `Buscando "${q}" en ${title}…`,
  searchResultsIn: (count, q, title) =>
    `${count} resultado${count === 1 ? '' : 's'} para "${q}" en ${title}`,
  noSearchResults: (q) => `Sin resultados para "${q}"`,
  loading: 'Cargando…',
  emptyFolder: 'Esta carpeta está vacía',
  iconSize: 'Tamaño de iconos',
  colName: 'Nombre',
  colModified: 'Fecha de modificación',
  colSize: 'Tamaño',
  colKind: 'Clase',
  itemsCount: (n) => `${n} elemento${n === 1 ? '' : 's'}`,
  selectedCount: (sel, total) => `${sel} de ${total} seleccionado${sel === 1 ? '' : 's'}`,
  availableSpace: (size) => `, ${size} disponibles`,
  open: 'Abrir',
  openInNewTab: 'Abrir en nueva pestaña',
  rename: 'Renombrar',
  duplicate: 'Duplicar',
  copy: 'Copiar',
  cut: 'Cortar',
  paste: 'Pegar',
  moveHere: 'Mover aquí',
  pasteInside: 'Pegar dentro',
  addToFavorites: 'Añadir a Favoritos',
  removeFromFavorites: 'Quitar de Favoritos',
  openInTerminal: 'Abrir en terminal',
  showInExplorer: 'Mostrar en Explorador',
  moveToTrash: 'Trasladar a la papelera',
  showHiddenFiles: 'Mostrar archivos ocultos',
  hideHiddenFiles: 'Ocultar archivos ocultos',
  keySpace: 'Espacio',
  keyDelete: 'Supr',
  modified: 'Modificado',
  created: 'Creado',
  where: 'Ubicación',
  contents: 'Contenido',
  general: 'General',
  kind: 'Clase',
  size: 'Tamaño',
  infoPrefix: 'Información',
  calculating: 'Calculando…',
  explorer: 'Explorador',
  previous: 'Anterior',
  next: 'Siguiente',
  loadingPreview: 'Cargando vista previa…',
  previewTruncated: 'Mostrando los primeros 128 KB del archivo.',
  folderItems: (n) => `${n} elemento${n === 1 ? '' : 's'}`,
  today: 'Hoy',
  yesterday: 'Ayer',
  cannotOpen: (name, err) => `No se pudo abrir "${name}": ${err}`,
  cannotCreateFolderHere: 'No se puede crear una carpeta en esta ubicación.',
  errorCreateFolder: 'Error al crear carpeta',
  errorRename: 'No se pudo renombrar',
  copiedItems: (n) => (n === 1 ? '1 elemento copiado' : `${n} elementos copiados`),
  cutItems: (n) => (n === 1 ? '1 elemento listo para mover' : `${n} elementos listos para mover`),
  errorPaste: 'Error al pegar',
  errorDuplicate: 'Error al duplicar',
  errorTrash: 'Error al trasladar a la papelera',
  errorMove: 'Error al mover elementos'
};

export function getStrings(lang: Lang): Strings {
  return lang === 'es' ? ES : EN;
}
