import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Eye,
  FolderPlus,
  GalleryHorizontalEnd,
  LayoutGrid,
  List,
  Minus,
  Moon,
  MoreHorizontal,
  PanelLeft,
  Plus,
  Search,
  Sun,
  X
} from 'lucide-react';
import { useFinderStore } from '../store/useFinderStore';
import type { SortKey, ViewMode } from '../types';

interface TitleToolbarProps {
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

export const TitleToolbar: React.FC<TitleToolbarProps> = ({ searchInputRef }) => {
  const tabs = useFinderStore((s) => s.tabs);
  const activeTabId = useFinderStore((s) => s.activeTabId);
  const activeTab = useFinderStore((s) => s.getActiveTab());
  const viewMode = useFinderStore((s) => s.viewMode);
  const sortBy = useFinderStore((s) => s.sortBy);
  const sortDir = useFinderStore((s) => s.sortDir);
  const foldersFirst = useFinderStore((s) => s.foldersFirst);
  const showHidden = useFinderStore((s) => s.showHidden);
  const showPathBar = useFinderStore((s) => s.showPathBar);
  const showStatusBar = useFinderStore((s) => s.showStatusBar);
  const showSidebar = useFinderStore((s) => s.showSidebar);
  const theme = useFinderStore((s) => s.theme);

  const goBack = useFinderStore((s) => s.goBack);
  const goForward = useFinderStore((s) => s.goForward);
  const setViewMode = useFinderStore((s) => s.setViewMode);
  const setSort = useFinderStore((s) => s.setSort);
  const toggleFoldersFirst = useFinderStore((s) => s.toggleFoldersFirst);
  const setSearchQuery = useFinderStore((s) => s.setSearchQuery);
  const newTab = useFinderStore((s) => s.newTab);
  const closeTab = useFinderStore((s) => s.closeTab);
  const switchTab = useFinderStore((s) => s.switchTab);
  const createNewFolder = useFinderStore((s) => s.createNewFolder);
  const openInfo = useFinderStore((s) => s.openInfo);
  const openQuickLook = useFinderStore((s) => s.openQuickLook);
  const toggleHidden = useFinderStore((s) => s.toggleHidden);
  const togglePathBar = useFinderStore((s) => s.togglePathBar);
  const toggleStatusBar = useFinderStore((s) => s.toggleStatusBar);
  const toggleSidebar = useFinderStore((s) => s.toggleSidebar);
  const toggleTheme = useFinderStore((s) => s.toggleTheme);

  const [openMenu, setOpenMenu] = useState<'sort' | 'action' | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, []);

  const canBack = activeTab.historyIndex > 0;
  const canForward = activeTab.historyIndex < activeTab.history.length - 1;

  const viewItems: Array<{ mode: ViewMode; label: string; icon: React.ReactNode }> = [
    { mode: 'icons', label: 'Iconos (Ctrl+1)', icon: <LayoutGrid size={15} /> },
    { mode: 'list', label: 'Lista (Ctrl+2)', icon: <List size={15} /> },
    { mode: 'columns', label: 'Columnas (Ctrl+3)', icon: <Columns3 size={15} /> },
    { mode: 'gallery', label: 'Galería (Ctrl+4)', icon: <GalleryHorizontalEnd size={15} /> }
  ];

  const sortOptions: Array<{ key: SortKey; label: string }> = [
    { key: 'name', label: 'Nombre' },
    { key: 'kind', label: 'Clase' },
    { key: 'mtime', label: 'Fecha de modificación' },
    { key: 'size', label: 'Tamaño' }
  ];

  return (
    <>
      <header className="finder-toolbar" onDoubleClick={() => window.finder.windowControl('maximize')}>
        <div className="toolbar-left">
          {!showSidebar && (
            <>
              <div className="traffic-lights" style={{ marginRight: 6 }}>
                <button
                  className="traffic-btn traffic-close"
                  title="Cerrar"
                  onClick={() => window.finder.windowControl('close')}
                >
                  <X />
                </button>
                <button
                  className="traffic-btn traffic-min"
                  title="Minimizar"
                  onClick={() => window.finder.windowControl('minimize')}
                >
                  <Minus />
                </button>
                <button
                  className="traffic-btn traffic-max"
                  title="Maximizar"
                  onClick={() => window.finder.windowControl('maximize')}
                >
                  <Plus />
                </button>
              </div>
              <button
                className="toolbar-btn"
                title="Mostrar barra lateral"
                onClick={toggleSidebar}
              >
                <PanelLeft size={16} />
              </button>
            </>
          )}
          <div className="toolbar-nav-group">
            <button
              className="toolbar-btn"
              disabled={!canBack}
              onClick={goBack}
              title="Atrás (Alt+←)"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              className="toolbar-btn"
              disabled={!canForward}
              onClick={goForward}
              title="Adelante (Alt+→)"
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <span className="toolbar-title" title={activeTab.path}>
            {activeTab.title}
          </span>
        </div>

        <div className="toolbar-center">
          <div className="segmented-control" role="tablist" aria-label="Vista">
            {viewItems.map((item) => (
              <button
                key={item.mode}
                className={`segmented-btn${viewMode === item.mode ? ' active' : ''}`}
                title={item.label}
                onClick={() => setViewMode(item.mode)}
              >
                {item.icon}
              </button>
            ))}
          </div>
        </div>

        <div className="toolbar-right" ref={menuRef}>
          <div className="popover-anchor">
            <button
              className={`toolbar-btn${openMenu === 'sort' ? ' active' : ''}`}
              title="Ordenar por"
              onClick={() => setOpenMenu((m) => (m === 'sort' ? null : 'sort'))}
            >
              <ArrowUpDown size={15} />
            </button>
            {openMenu === 'sort' && (
              <div className="finder-popover">
                <div className="popover-header">Ordenar por</div>
                {sortOptions.map((opt) => (
                  <button
                    key={opt.key}
                    className="popover-item"
                    onClick={() => {
                      setSort(opt.key);
                      setOpenMenu(null);
                    }}
                  >
                    <span>{opt.label}</span>
                    {sortBy === opt.key && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <span style={{ fontSize: 10 }}>{sortDir === 'asc' ? 'A-Z' : 'Z-A'}</span>
                        <Check size={13} />
                      </span>
                    )}
                  </button>
                ))}
                <div className="popover-sep" />
                <button
                  className="popover-item"
                  onClick={() => {
                    toggleFoldersFirst();
                    setOpenMenu(null);
                  }}
                >
                  <span>Carpetas primero</span>
                  {foldersFirst && <Check size={13} />}
                </button>
              </div>
            )}
          </div>

          <div className="popover-anchor">
            <button
              className={`toolbar-btn${openMenu === 'action' ? ' active' : ''}`}
              title="Acciones"
              onClick={() => setOpenMenu((m) => (m === 'action' ? null : 'action'))}
            >
              <MoreHorizontal size={16} />
            </button>
            {openMenu === 'action' && (
              <div className="finder-popover">
                <button
                  className="popover-item"
                  disabled={activeTab.path.startsWith('finder://')}
                  onClick={() => {
                    setOpenMenu(null);
                    createNewFolder();
                  }}
                >
                  <span>Nueva carpeta</span>
                  <FolderPlus size={13} />
                </button>
                <button
                  className="popover-item"
                  onClick={() => {
                    setOpenMenu(null);
                    newTab();
                  }}
                >
                  <span>Nueva pestaña</span>
                  <Plus size={13} />
                </button>
                <button
                  className="popover-item"
                  disabled={!activeTab.selectedPaths.length}
                  onClick={() => {
                    setOpenMenu(null);
                    openQuickLook();
                  }}
                >
                  <span>Vista rápida</span>
                  <Eye size={13} />
                </button>
                <button
                  className="popover-item"
                  onClick={() => {
                    setOpenMenu(null);
                    openInfo();
                  }}
                >
                  <span>Obtener información</span>
                  <span style={{ fontSize: 11, opacity: 0.65 }}>Ctrl+I</span>
                </button>
                <div className="popover-sep" />
                <button
                  className="popover-item"
                  onClick={() => {
                    setOpenMenu(null);
                    toggleSidebar();
                  }}
                >
                  <span>Barra lateral</span>
                  {showSidebar && <Check size={13} />}
                </button>
                <button
                  className="popover-item"
                  onClick={() => {
                    setOpenMenu(null);
                    togglePathBar();
                  }}
                >
                  <span>Barra de ruta</span>
                  {showPathBar && <Check size={13} />}
                </button>
                <button
                  className="popover-item"
                  onClick={() => {
                    setOpenMenu(null);
                    toggleStatusBar();
                  }}
                >
                  <span>Barra de estado</span>
                  {showStatusBar && <Check size={13} />}
                </button>
                <button
                  className="popover-item"
                  onClick={() => {
                    setOpenMenu(null);
                    toggleHidden();
                  }}
                >
                  <span>Archivos ocultos</span>
                  {showHidden && <Check size={13} />}
                </button>
                <div className="popover-sep" />
                <button
                  className="popover-item"
                  onClick={() => {
                    setOpenMenu(null);
                    toggleTheme();
                  }}
                >
                  <span>Aspecto {theme === 'light' ? 'oscuro' : 'claro'}</span>
                  {theme === 'light' ? <Moon size={13} /> : <Sun size={13} />}
                </button>
              </div>
            )}
          </div>

          <div className="toolbar-search">
            <Search size={13} color="var(--text-tertiary)" style={{ flexShrink: 0 }} />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Buscar"
              value={activeTab.searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {activeTab.searchQuery && (
              <button
                className="toolbar-search-clear"
                onClick={() => setSearchQuery('')}
                title="Borrar búsqueda"
              >
                <X size={9} />
              </button>
            )}
          </div>
        </div>
      </header>

      {tabs.length > 1 && (
        <div className="finder-tabs-bar">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              className={`finder-tab${tab.id === activeTabId ? ' active' : ''}`}
              onClick={() => switchTab(tab.id)}
              title={tab.path}
            >
              <button
                className="finder-tab-close"
                title="Cerrar pestaña"
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
              >
                <X size={11} />
              </button>
              <span className="finder-tab-title">{tab.title}</span>
            </div>
          ))}
          <button className="finder-tab-add" title="Nueva pestaña (Ctrl+T)" onClick={() => newTab()}>
            <Plus size={14} />
          </button>
        </div>
      )}
    </>
  );
};
