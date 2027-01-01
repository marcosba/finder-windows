import { useMemo } from 'react';
import { create } from 'zustand';
import type {
  ContextMenuState,
  DriveInfo,
  FileEntry,
  SortDir,
  SortKey,
  SpecialFolders,
  TabState,
  TagColor,
  ViewMode
} from '../types';
import { getParentPath, sortEntries } from '../utils/format';
import { getStrings, resolveLang, type Lang, type LangPref, type Strings } from '../i18n';

let tabCounter = 1;

function getInitialLangPref(): LangPref {
  try {
    const saved = localStorage.getItem('finder-lang');
    if (saved === 'auto' || saved === 'en' || saved === 'es') return saved;
  } catch {
    // ignore
  }
  return 'auto';
}

function createEmptyTab(path: string, title = 'Loading…'): TabState {
  return {
    id: `tab-${tabCounter++}`,
    path,
    title,
    history: [path],
    historyIndex: 0,
    entries: [],
    freeBytes: null,
    loading: true,
    selectedPaths: [],
    lastSelectedPath: null,
    searchQuery: '',
    searchResults: null,
    searching: false
  };
}

interface FinderStore {
  specialFolders: SpecialFolders | null;
  drives: DriveInfo[];
  pinnedFavorites: string[];
  tabs: TabState[];
  activeTabId: string;

  viewMode: ViewMode;
  sortBy: SortKey;
  sortDir: SortDir;
  foldersFirst: boolean;
  iconSize: number;
  showHidden: boolean;
  showPathBar: boolean;
  showStatusBar: boolean;
  showSidebar: boolean;
  theme: 'light' | 'dark';
  language: LangPref;
  resolvedLang: Lang;

  clipboard: { mode: 'copy' | 'cut'; paths: string[] } | null;
  renamingPath: string | null;
  quickLookPath: string | null;
  infoPath: string | null;
  contextMenu: ContextMenuState | null;
  toast: string | null;

  init: () => Promise<void>;
  getActiveTab: () => TabState;
  getVisibleEntries: () => FileEntry[];

  navigate: (dirPath: string, pushHistory?: boolean, tabId?: string) => Promise<void>;
  goBack: () => Promise<void>;
  goForward: () => Promise<void>;
  goUp: () => Promise<void>;
  refresh: () => Promise<void>;

  newTab: (initialPath?: string) => Promise<void>;
  closeTab: (tabId: string) => void;
  switchTab: (tabId: string) => void;

  selectItem: (path: string, opts?: { multi?: boolean; range?: boolean }) => void;
  setSelection: (paths: string[]) => void;
  selectAll: () => void;
  clearSelection: () => void;

  openEntry: (entry: FileEntry) => Promise<void>;
  createNewFolder: () => Promise<void>;
  startRename: (path?: string) => void;
  commitRename: (oldPath: string, newName: string) => Promise<void>;
  cancelRename: () => void;

  copySelection: (paths?: string[]) => void;
  cutSelection: (paths?: string[]) => void;
  pasteHere: (destDir?: string) => Promise<void>;
  duplicateSelection: (paths?: string[]) => Promise<void>;
  trashSelection: (paths?: string[]) => Promise<void>;
  movePaths: (sources: string[], destDir: string) => Promise<void>;
  toggleTag: (paths: string[], color: TagColor) => Promise<void>;
  togglePinnedFavorite: (folderPath: string) => Promise<void>;

  setSearchQuery: (query: string) => Promise<void>;
  setViewMode: (mode: ViewMode) => void;
  setSort: (key: SortKey, dir?: SortDir) => void;
  toggleFoldersFirst: () => void;
  setIconSize: (size: number) => void;
  toggleHidden: () => Promise<void>;
  togglePathBar: () => void;
  toggleStatusBar: () => void;
  toggleSidebar: () => void;
  toggleTheme: () => void;
  setLanguage: (pref: LangPref) => Promise<void>;

  openQuickLook: (path?: string | null) => void;
  openInfo: (path?: string | null) => void;
  openContextMenu: (menu: ContextMenuState) => void;
  closeContextMenu: () => void;
  showToast: (msg: string) => void;
}

let searchDebounce: number | null = null;
let toastTimer: number | null = null;

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem('finder-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export const useFinderStore = create<FinderStore>((set, get) => {
  const updateTab = (tabId: string, updater: (t: TabState) => TabState) => {
    set((s) => ({
      tabs: s.tabs.map((t) => (t.id === tabId ? updater(t) : t))
    }));
  };

  const loadTabDir = async (tabId: string, dirPath: string) => {
    updateTab(tabId, (t) => ({ ...t, loading: true, error: undefined }));
    const listing = await window.finder.listDirectory(dirPath, get().showHidden);
    updateTab(tabId, (t) => {
      if (t.path !== dirPath) return t;
      return {
        ...t,
        title: listing.title,
        entries: listing.entries,
        freeBytes: listing.freeBytes,
        loading: false,
        error: listing.error
      };
    });
    if (get().activeTabId === tabId) {
      window.finder.watchDirectory(dirPath).catch(() => {});
    }
  };

  const initialLangPref = getInitialLangPref();
  const initialResolvedLang = resolveLang(initialLangPref);

  return {
    specialFolders: null,
    drives: [],
    pinnedFavorites: [],
    tabs: [createEmptyTab('finder://recents', getStrings(initialResolvedLang).recents)],
    activeTabId: 'tab-1',

    viewMode: 'list',
    sortBy: 'name',
    sortDir: 'asc',
    foldersFirst: true,
    iconSize: 64,
    showHidden: false,
    showPathBar: true,
    showStatusBar: true,
    showSidebar: true,
    theme: getInitialTheme(),
    language: initialLangPref,
    resolvedLang: initialResolvedLang,

    clipboard: null,
    renamingPath: null,
    quickLookPath: null,
    infoPath: null,
    contextMenu: null,
    toast: null,

    init: async () => {
      const lang = get().resolvedLang;
      await window.finder.setLanguage(lang);
      const [sf, drives, pinned] = await Promise.all([
        window.finder.getSpecialFolders(),
        window.finder.getDrives(),
        window.finder.getPinnedFavorites()
      ]);
      const initialPath = sf.home;
      const firstTab = createEmptyTab(
        initialPath,
        sf.home.split('\\').pop() || getStrings(lang).home
      );
      set({
        specialFolders: sf,
        drives,
        pinnedFavorites: pinned,
        tabs: [firstTab],
        activeTabId: firstTab.id
      });
      await loadTabDir(firstTab.id, initialPath);
    },

    getActiveTab: () => {
      const { tabs, activeTabId } = get();
      return tabs.find((t) => t.id === activeTabId) ?? tabs[0];
    },

    getVisibleEntries: () => {
      const tab = get().getActiveTab();
      const raw = tab.searchQuery.trim() && tab.searchResults !== null ? tab.searchResults : tab.entries;
      return sortEntries(raw, get().sortBy, get().sortDir, get().foldersFirst, get().resolvedLang);
    },

    navigate: async (dirPath, pushHistory = true, tabId) => {
      const targetId = tabId ?? get().activeTabId;
      const tab = get().tabs.find((t) => t.id === targetId);
      if (!tab) return;

      updateTab(targetId, (t) => {
        let history = t.history;
        let historyIndex = t.historyIndex;
        if (pushHistory && t.path !== dirPath) {
          history = [...t.history.slice(0, t.historyIndex + 1), dirPath];
          historyIndex = history.length - 1;
        }
        return {
          ...t,
          path: dirPath,
          history,
          historyIndex,
          selectedPaths: [],
          lastSelectedPath: null,
          searchQuery: '',
          searchResults: null,
          searching: false
        };
      });
      set({ renamingPath: null, contextMenu: null });
      await loadTabDir(targetId, dirPath);
    },

    goBack: async () => {
      const tab = get().getActiveTab();
      if (tab.historyIndex <= 0) return;
      const nextIdx = tab.historyIndex - 1;
      const nextPath = tab.history[nextIdx];
      updateTab(tab.id, (t) => ({
        ...t,
        path: nextPath,
        historyIndex: nextIdx,
        selectedPaths: [],
        lastSelectedPath: null,
        searchQuery: '',
        searchResults: null
      }));
      await loadTabDir(tab.id, nextPath);
    },

    goForward: async () => {
      const tab = get().getActiveTab();
      if (tab.historyIndex >= tab.history.length - 1) return;
      const nextIdx = tab.historyIndex + 1;
      const nextPath = tab.history[nextIdx];
      updateTab(tab.id, (t) => ({
        ...t,
        path: nextPath,
        historyIndex: nextIdx,
        selectedPaths: [],
        lastSelectedPath: null,
        searchQuery: '',
        searchResults: null
      }));
      await loadTabDir(tab.id, nextPath);
    },

    goUp: async () => {
      const tab = get().getActiveTab();
      const parent = getParentPath(tab.path);
      if (parent) await get().navigate(parent);
    },

    refresh: async () => {
      const tab = get().getActiveTab();
      const drives = await window.finder.getDrives();
      set({ drives });
      await loadTabDir(tab.id, tab.path);
    },

    newTab: async (initialPath) => {
      const current = get().getActiveTab();
      const targetPath = initialPath ?? current.path;
      const tab = createEmptyTab(targetPath);
      set((s) => ({
        tabs: [...s.tabs, tab],
        activeTabId: tab.id
      }));
      await loadTabDir(tab.id, targetPath);
    },

    closeTab: (tabId) => {
      const { tabs, activeTabId } = get();
      if (tabs.length <= 1) return;
      const idx = tabs.findIndex((t) => t.id === tabId);
      const nextTabs = tabs.filter((t) => t.id !== tabId);
      let nextActive = activeTabId;
      if (activeTabId === tabId) {
        const fallback = nextTabs[Math.min(idx, nextTabs.length - 1)];
        nextActive = fallback.id;
        window.finder.watchDirectory(fallback.path).catch(() => {});
      }
      set({ tabs: nextTabs, activeTabId: nextActive });
    },

    switchTab: (tabId) => {
      const tab = get().tabs.find((t) => t.id === tabId);
      if (!tab) return;
      set({ activeTabId: tabId, contextMenu: null, renamingPath: null });
      window.finder.watchDirectory(tab.path).catch(() => {});
    },

    selectItem: (itemPath, opts = {}) => {
      const tab = get().getActiveTab();
      const visible = get().getVisibleEntries();

      if (opts.range && tab.lastSelectedPath) {
        const a = visible.findIndex((e) => e.path === tab.lastSelectedPath);
        const b = visible.findIndex((e) => e.path === itemPath);
        if (a >= 0 && b >= 0) {
          const [start, end] = a < b ? [a, b] : [b, a];
          const rangePaths = visible.slice(start, end + 1).map((e) => e.path);
          updateTab(tab.id, (t) => ({ ...t, selectedPaths: rangePaths }));
          return;
        }
      }

      if (opts.multi) {
        const exists = tab.selectedPaths.includes(itemPath);
        const next = exists
          ? tab.selectedPaths.filter((p) => p !== itemPath)
          : [...tab.selectedPaths, itemPath];
        updateTab(tab.id, (t) => ({ ...t, selectedPaths: next, lastSelectedPath: itemPath }));
        return;
      }

      updateTab(tab.id, (t) => ({
        ...t,
        selectedPaths: [itemPath],
        lastSelectedPath: itemPath
      }));
    },

    setSelection: (paths) => {
      const tab = get().getActiveTab();
      updateTab(tab.id, (t) => ({
        ...t,
        selectedPaths: paths,
        lastSelectedPath: paths[paths.length - 1] ?? null
      }));
    },

    selectAll: () => {
      const tab = get().getActiveTab();
      const all = get().getVisibleEntries().map((e) => e.path);
      updateTab(tab.id, (t) => ({ ...t, selectedPaths: all }));
    },

    clearSelection: () => {
      const tab = get().getActiveTab();
      updateTab(tab.id, (t) => ({ ...t, selectedPaths: [], lastSelectedPath: null }));
    },

    openEntry: async (entry) => {
      if (entry.isDirectory) {
        await get().navigate(entry.path);
      } else {
        const err = await window.finder.openItem(entry.path);
        if (err) get().showToast(getStrings(get().resolvedLang).cannotOpen(entry.name, err));
      }
    },

    createNewFolder: async () => {
      const tab = get().getActiveTab();
      const t = getStrings(get().resolvedLang);
      if (tab.path.startsWith('finder://')) {
        get().showToast(t.cannotCreateFolderHere);
        return;
      }
      try {
        const created = await window.finder.createFolder(tab.path);
        await loadTabDir(tab.id, tab.path);
        updateTab(tab.id, (cur) => ({
          ...cur,
          selectedPaths: [created],
          lastSelectedPath: created
        }));
        set({ renamingPath: created });
      } catch (err) {
        get().showToast(err instanceof Error ? err.message : t.errorCreateFolder);
      }
    },

    startRename: (targetPath) => {
      const tab = get().getActiveTab();
      const p = targetPath ?? tab.selectedPaths[0];
      if (!p || p.startsWith('finder://') || /^[A-Za-z]:\\?$/.test(p)) return;
      set({ renamingPath: p, contextMenu: null });
    },

    commitRename: async (oldPath, newName) => {
      set({ renamingPath: null });
      const t = getStrings(get().resolvedLang);
      try {
        const renamed = await window.finder.renameItem(oldPath, newName);
        const tab = get().getActiveTab();
        await loadTabDir(tab.id, tab.path);
        updateTab(tab.id, (cur) => ({
          ...cur,
          selectedPaths: [renamed],
          lastSelectedPath: renamed
        }));
      } catch (err) {
        get().showToast(err instanceof Error ? err.message : t.errorRename);
      }
    },

    cancelRename: () => set({ renamingPath: null }),

    copySelection: (paths) => {
      const sel = paths ?? get().getActiveTab().selectedPaths;
      if (!sel.length) return;
      set({ clipboard: { mode: 'copy', paths: sel } });
      get().showToast(getStrings(get().resolvedLang).copiedItems(sel.length));
    },

    cutSelection: (paths) => {
      const sel = paths ?? get().getActiveTab().selectedPaths;
      if (!sel.length) return;
      set({ clipboard: { mode: 'cut', paths: sel } });
      get().showToast(getStrings(get().resolvedLang).cutItems(sel.length));
    },

    pasteHere: async (destDir) => {
      const { clipboard } = get();
      const tab = get().getActiveTab();
      const target = destDir ?? tab.path;
      const t = getStrings(get().resolvedLang);
      if (!clipboard || !clipboard.paths.length || target.startsWith('finder://')) return;
      try {
        const result =
          clipboard.mode === 'copy'
            ? await window.finder.copyItems(clipboard.paths, target)
            : await window.finder.moveItems(clipboard.paths, target);
        if (clipboard.mode === 'cut') set({ clipboard: null });
        await loadTabDir(tab.id, tab.path);
        if (result.length) {
          updateTab(tab.id, (cur) => ({ ...cur, selectedPaths: result, lastSelectedPath: result[0] }));
        }
      } catch (err) {
        get().showToast(err instanceof Error ? err.message : t.errorPaste);
      }
    },

    duplicateSelection: async (paths) => {
      const sel = paths ?? get().getActiveTab().selectedPaths;
      if (!sel.length) return;
      const t = getStrings(get().resolvedLang);
      try {
        const created = await window.finder.duplicateItems(sel);
        const tab = get().getActiveTab();
        await loadTabDir(tab.id, tab.path);
        updateTab(tab.id, (cur) => ({ ...cur, selectedPaths: created, lastSelectedPath: created[0] ?? null }));
      } catch (err) {
        get().showToast(err instanceof Error ? err.message : t.errorDuplicate);
      }
    },

    trashSelection: async (paths) => {
      const sel = paths ?? get().getActiveTab().selectedPaths;
      if (!sel.length) return;
      const t = getStrings(get().resolvedLang);
      try {
        await window.finder.trashItems(sel);
        const tab = get().getActiveTab();
        await loadTabDir(tab.id, tab.path);
        updateTab(tab.id, (cur) => ({ ...cur, selectedPaths: [], lastSelectedPath: null }));
        if (get().quickLookPath && sel.includes(get().quickLookPath!)) {
          set({ quickLookPath: null });
        }
      } catch (err) {
        get().showToast(err instanceof Error ? err.message : t.errorTrash);
      }
    },

    movePaths: async (sources, destDir) => {
      if (!sources.length || destDir.startsWith('finder://')) return;
      const t = getStrings(get().resolvedLang);
      try {
        await window.finder.moveItems(sources, destDir);
        const tab = get().getActiveTab();
        await loadTabDir(tab.id, tab.path);
      } catch (err) {
        get().showToast(err instanceof Error ? err.message : t.errorMove);
      }
    },

    toggleTag: async (paths, color) => {
      if (!paths.length) return;
      await window.finder.toggleTag(paths, color);
      const tab = get().getActiveTab();
      await loadTabDir(tab.id, tab.path);
    },

    togglePinnedFavorite: async (folderPath) => {
      const next = await window.finder.togglePinnedFavorite(folderPath);
      set({ pinnedFavorites: next });
    },

    setSearchQuery: async (query) => {
      const tab = get().getActiveTab();
      updateTab(tab.id, (t) => ({
        ...t,
        searchQuery: query,
        searching: Boolean(query.trim()),
        searchResults: query.trim() ? t.searchResults : null
      }));
      if (searchDebounce) window.clearTimeout(searchDebounce);
      if (!query.trim()) return;

      searchDebounce = window.setTimeout(async () => {
        const active = get().getActiveTab();
        if (active.id !== tab.id || active.searchQuery !== query) return;
        const results = await window.finder.searchFiles(active.path, query, get().showHidden);
        updateTab(tab.id, (t) =>
          t.searchQuery === query ? { ...t, searchResults: results, searching: false } : t
        );
      }, 220);
    },

    setViewMode: (mode) => set({ viewMode: mode }),

    setSort: (key, dir) =>
      set((s) => {
        if (dir) return { sortBy: key, sortDir: dir };
        if (s.sortBy === key) return { sortDir: s.sortDir === 'asc' ? 'desc' : 'asc' };
        return { sortBy: key, sortDir: key === 'mtime' || key === 'size' ? 'desc' : 'asc' };
      }),

    toggleFoldersFirst: () => set((s) => ({ foldersFirst: !s.foldersFirst })),
    setIconSize: (size) => set({ iconSize: Math.max(44, Math.min(128, size)) }),

    toggleHidden: async () => {
      set((s) => ({ showHidden: !s.showHidden }));
      await get().refresh();
    },

    togglePathBar: () => set((s) => ({ showPathBar: !s.showPathBar })),
    toggleStatusBar: () => set((s) => ({ showStatusBar: !s.showStatusBar })),
    toggleSidebar: () => set((s) => ({ showSidebar: !s.showSidebar })),

    toggleTheme: () =>
      set((s) => {
        const next = s.theme === 'light' ? 'dark' : 'light';
        try {
          localStorage.setItem('finder-theme', next);
        } catch {
          // ignore
        }
        return { theme: next };
      }),

    setLanguage: async (pref) => {
      const resolved = resolveLang(pref);
      try {
        localStorage.setItem('finder-lang', pref);
      } catch {
        // ignore
      }
      set({ language: pref, resolvedLang: resolved });
      await window.finder.setLanguage(resolved);
      const sf = await window.finder.getSpecialFolders();
      set({ specialFolders: sf });
      await get().refresh();
    },

    openQuickLook: (p) => {
      if (p === null) {
        set({ quickLookPath: null });
        return;
      }
      const target = p ?? get().getActiveTab().selectedPaths[0] ?? null;
      set((s) => ({ quickLookPath: s.quickLookPath === target ? null : target }));
    },

    openInfo: (p) => {
      if (p === null) {
        set({ infoPath: null });
        return;
      }
      const target = p ?? get().getActiveTab().selectedPaths[0] ?? get().getActiveTab().path;
      if (target && !target.startsWith('finder://')) set({ infoPath: target });
    },

    openContextMenu: (menu) => set({ contextMenu: menu }),
    closeContextMenu: () => set({ contextMenu: null }),

    showToast: (msg) => {
      set({ toast: msg });
      if (toastTimer) window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => set({ toast: null }), 2600);
    }
  };
});

export function useT(): Strings {
  const lang = useFinderStore((s) => s.resolvedLang);
  return getStrings(lang);
}

export function useVisibleEntries(): FileEntry[] {
  const activeTab = useFinderStore((s) => s.getActiveTab());
  const sortBy = useFinderStore((s) => s.sortBy);
  const sortDir = useFinderStore((s) => s.sortDir);
  const foldersFirst = useFinderStore((s) => s.foldersFirst);
  const lang = useFinderStore((s) => s.resolvedLang);

  return useMemo(() => {
    const raw =
      activeTab.searchQuery.trim() && activeTab.searchResults !== null
        ? activeTab.searchResults
        : activeTab.entries;
    return sortEntries(raw, sortBy, sortDir, foldersFirst, lang);
  }, [activeTab.entries, activeTab.searchQuery, activeTab.searchResults, sortBy, sortDir, foldersFirst, lang]);
}

