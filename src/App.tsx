import React, { useEffect, useRef } from 'react';
import { FolderOpen } from 'lucide-react';
import { useFinderStore, useT, useVisibleEntries } from './store/useFinderStore';
import { Sidebar } from './components/Sidebar';
import { TitleToolbar } from './components/TitleToolbar';
import { PathBar } from './components/PathBar';
import { StatusBar } from './components/StatusBar';
import { IconView } from './components/views/IconView';
import { ListView } from './components/views/ListView';
import { ColumnView } from './components/views/ColumnView';
import { GalleryView } from './components/views/GalleryView';
import { ContextMenu } from './components/ContextMenu';
import { QuickLookModal } from './components/QuickLookModal';
import { InfoModal } from './components/InfoModal';

export const App: React.FC = () => {
  const init = useFinderStore((s) => s.init);
  const refresh = useFinderStore((s) => s.refresh);
  const activeTab = useFinderStore((s) => s.getActiveTab());
  const visibleEntries = useVisibleEntries();
  const viewMode = useFinderStore((s) => s.viewMode);
  const showSidebar = useFinderStore((s) => s.showSidebar);
  const showPathBar = useFinderStore((s) => s.showPathBar);
  const showStatusBar = useFinderStore((s) => s.showStatusBar);
  const theme = useFinderStore((s) => s.theme);
  const resolvedLang = useFinderStore((s) => s.resolvedLang);
  const t = useT();
  const toast = useFinderStore((s) => s.toast);
  const setSearchQuery = useFinderStore((s) => s.setSearchQuery);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = resolvedLang;
  }, [resolvedLang]);

  useEffect(() => {
    init();
    const unsub = window.finder.onDirectoryChanged(() => {
      refresh();
    });
    return unsub;
  }, [init, refresh]);

  // Global macOS-adapted Windows shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      const store = useFinderStore.getState();
      const tab = store.getActiveTab();
      const entries = store.getVisibleEntries();

      if (e.ctrlKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (inInput) return;

      if (e.ctrlKey && e.key === '1') {
        e.preventDefault();
        store.setViewMode('icons');
      } else if (e.ctrlKey && e.key === '2') {
        e.preventDefault();
        store.setViewMode('list');
      } else if (e.ctrlKey && e.key === '3') {
        e.preventDefault();
        store.setViewMode('columns');
      } else if (e.ctrlKey && e.key === '4') {
        e.preventDefault();
        store.setViewMode('gallery');
      } else if (e.ctrlKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        store.newTab();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'w') {
        e.preventDefault();
        if (store.tabs.length > 1) store.closeTab(store.activeTabId);
      } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        store.createNewFolder();
      } else if (e.ctrlKey && e.shiftKey && e.key === '.') {
        e.preventDefault();
        store.toggleHidden();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        store.openInfo();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        store.selectAll();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        store.copySelection();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'x') {
        e.preventDefault();
        store.cutSelection();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        store.pasteHere();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        store.duplicateSelection();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        store.refresh();
      } else if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        store.goBack();
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        store.goForward();
      } else if ((e.altKey || e.ctrlKey) && e.key === 'ArrowUp') {
        e.preventDefault();
        store.goUp();
      } else if (e.key === ' ' && !store.quickLookPath && !store.infoPath) {
        if (tab.selectedPaths.length > 0) {
          e.preventDefault();
          store.openQuickLook(tab.selectedPaths[0]);
        }
      } else if (e.key === 'F2') {
        e.preventDefault();
        store.startRename();
      } else if (e.key === 'Delete' || (e.ctrlKey && e.key === 'Backspace')) {
        if (tab.selectedPaths.length > 0) {
          e.preventDefault();
          store.trashSelection();
        }
      } else if (e.key === 'Enter' && !store.quickLookPath && !store.infoPath) {
        if (tab.selectedPaths.length === 1) {
          const entry = entries.find((item) => item.path === tab.selectedPaths[0]);
          if (entry) {
            e.preventDefault();
            store.openEntry(entry);
          }
        }
      } else if (
        (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'ArrowRight' || e.key === 'ArrowLeft') &&
        !store.quickLookPath &&
        !store.infoPath &&
        entries.length > 0
      ) {
        const delta = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
        const idx = tab.selectedPaths.length
          ? entries.findIndex((item) => item.path === tab.selectedPaths[tab.selectedPaths.length - 1])
          : -1;
        const nextIdx =
          idx < 0
            ? delta > 0
              ? 0
              : entries.length - 1
            : Math.max(0, Math.min(entries.length - 1, idx + delta));
        e.preventDefault();
        store.selectItem(entries[nextIdx].path, { range: e.shiftKey });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const renderContent = () => {
    if (activeTab.error) {
      return (
        <div className="empty-state">
          <FolderOpen size={36} strokeWidth={1.5} />
          <div>{activeTab.error}</div>
        </div>
      );
    }
    if (activeTab.loading && visibleEntries.length === 0) {
      return <div className="empty-state">{t.loading}</div>;
    }
    if (visibleEntries.length === 0) {
      return (
        <div
          className="empty-state"
          onContextMenu={(e) => {
            e.preventDefault();
            useFinderStore
              .getState()
              .openContextMenu({ x: e.clientX, y: e.clientY, targetPaths: [], isBackground: true });
          }}
        >
          <FolderOpen size={36} strokeWidth={1.4} />
          <div>
            {activeTab.searchQuery.trim()
              ? t.noSearchResults(activeTab.searchQuery)
              : t.emptyFolder}
          </div>
        </div>
      );
    }

    if (viewMode === 'icons') return <IconView entries={visibleEntries} />;
    if (viewMode === 'list') return <ListView entries={visibleEntries} />;
    if (viewMode === 'columns') return <ColumnView entries={visibleEntries} />;
    return <GalleryView entries={visibleEntries} />;
  };

  return (
    <div className="finder-shell">
      {showSidebar && <Sidebar />}

      <main className="finder-main">
        <TitleToolbar searchInputRef={searchInputRef} />

        <div className="finder-content-wrap">
          {activeTab.searchQuery.trim() && (
            <div className="search-banner">
              <span>
                {activeTab.searching
                  ? t.searchingIn(activeTab.searchQuery, activeTab.title)
                  : t.searchResultsIn(visibleEntries.length, activeTab.searchQuery, activeTab.title)}
              </span>
              <button className="toolbar-btn" style={{ height: 22, fontSize: 11.5 }} onClick={() => setSearchQuery('')}>
                {t.closeSearch}
              </button>
            </div>
          )}

          {renderContent()}
        </div>

        {showPathBar && <PathBar />}
        {showStatusBar && <StatusBar />}
      </main>

      <ContextMenu />
      <QuickLookModal />
      <InfoModal />
      {toast && <div className="finder-toast">{toast}</div>}
    </div>
  );
};
