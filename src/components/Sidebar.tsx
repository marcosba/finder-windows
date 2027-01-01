import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Folder,
  HardDrive,
  Home,
  Image,
  Laptop,
  Minus,
  Monitor,
  Music,
  Plus,
  Video,
  X
} from 'lucide-react';
import { useFinderStore, useT } from '../store/useFinderStore';
import { TAG_COLORS, TAG_HEX, normalizeKey } from '../utils/format';

export const Sidebar: React.FC = () => {
  const t = useT();
  const specialFolders = useFinderStore((s) => s.specialFolders);
  const drives = useFinderStore((s) => s.drives);
  const pinnedFavorites = useFinderStore((s) => s.pinnedFavorites);
  const activeTab = useFinderStore((s) => s.getActiveTab());
  const navigate = useFinderStore((s) => s.navigate);
  const movePaths = useFinderStore((s) => s.movePaths);
  const togglePinnedFavorite = useFinderStore((s) => s.togglePinnedFavorite);

  const [width, setWidth] = useState(214);
  const [openFav, setOpenFav] = useState(true);
  const [openLoc, setOpenLoc] = useState(true);
  const [openTags, setOpenTags] = useState(true);
  const [dragTarget, setDragTarget] = useState<string | null>(null);
  const resizing = useRef(false);

  const activeKey = normalizeKey(activeTab.path);

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    resizing.current = true;
    const onMove = (ev: MouseEvent) => {
      if (!resizing.current) return;
      setWidth(Math.max(165, Math.min(340, ev.clientX)));
    };
    const onUp = () => {
      resizing.current = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleDropOnTarget = (targetPath: string, e: React.DragEvent) => {
    e.preventDefault();
    setDragTarget(null);
    if (targetPath.startsWith('finder://')) return;
    const raw = e.dataTransfer.getData('application/x-finder-paths');
    if (!raw) return;
    try {
      const paths = JSON.parse(raw) as string[];
      if (paths.length) movePaths(paths, targetPath);
    } catch {
      // ignore
    }
  };

  const favorites = specialFolders
    ? [
        { label: t.recents, path: 'finder://recents', icon: <Clock size={15} /> },
        { label: t.desktop, path: specialFolders.desktop, icon: <Monitor size={15} /> },
        { label: t.documents, path: specialFolders.documents, icon: <FileText size={15} /> },
        { label: t.downloads, path: specialFolders.downloads, icon: <Download size={15} /> },
        { label: t.home, path: specialFolders.home, icon: <Home size={15} /> },
        { label: t.pictures, path: specialFolders.pictures, icon: <Image size={15} /> },
        { label: t.music, path: specialFolders.music, icon: <Music size={15} /> },
        { label: t.videos, path: specialFolders.videos, icon: <Video size={15} /> }
      ]
    : [];

  return (
    <aside className="finder-sidebar" style={{ width }}>
      <div className="sidebar-top-drag">
        <div className="traffic-lights">
          <button
            className="traffic-btn traffic-close"
            title={t.close}
            onClick={() => window.finder.windowControl('close')}
          >
            <X />
          </button>
          <button
            className="traffic-btn traffic-min"
            title={t.minimize}
            onClick={() => window.finder.windowControl('minimize')}
          >
            <Minus />
          </button>
          <button
            className="traffic-btn traffic-max"
            title={t.maximize}
            onClick={() => window.finder.windowControl('maximize')}
          >
            <Plus />
          </button>
        </div>
      </div>

      <div className="sidebar-scroll">
        {/* FAVORITES */}
        <div className="sidebar-section">
          <div className="sidebar-section-header" onClick={() => setOpenFav((v) => !v)}>
            <span>{t.favorites}</span>
            {openFav ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </div>
          {openFav && (
            <div>
              {favorites.map((item) => {
                const isActive = activeKey === normalizeKey(item.path);
                const droppable = !item.path.startsWith('finder://');
                return (
                  <div
                    key={item.path}
                    className={`sidebar-item${isActive ? ' active' : ''}${dragTarget === item.path ? ' drag-over' : ''}`}
                    onClick={() => navigate(item.path)}
                    onDragOver={(e) => {
                      if (!droppable) return;
                      e.preventDefault();
                      setDragTarget(item.path);
                    }}
                    onDragLeave={() => setDragTarget(null)}
                    onDrop={(e) => handleDropOnTarget(item.path, e)}
                  >
                    <span className="sidebar-item-icon">{item.icon}</span>
                    <span className="sidebar-item-label">{item.label}</span>
                  </div>
                );
              })}

              {pinnedFavorites.map((folderPath) => {
                const label = folderPath.split('\\').filter(Boolean).pop() || folderPath;
                const isActive = activeKey === normalizeKey(folderPath);
                return (
                  <div
                    key={folderPath}
                    className={`sidebar-item${isActive ? ' active' : ''}${dragTarget === folderPath ? ' drag-over' : ''}`}
                    onClick={() => navigate(folderPath)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      togglePinnedFavorite(folderPath);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragTarget(folderPath);
                    }}
                    onDragLeave={() => setDragTarget(null)}
                    onDrop={(e) => handleDropOnTarget(folderPath, e)}
                    title={`${folderPath} (${t.rightClickToRemove})`}
                  >
                    <span className="sidebar-item-icon">
                      <Folder size={15} />
                    </span>
                    <span className="sidebar-item-label">{label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* LOCATIONS */}
        <div className="sidebar-section">
          <div className="sidebar-section-header" onClick={() => setOpenLoc((v) => !v)}>
            <span>{t.locations}</span>
            {openLoc ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </div>
          {openLoc && (
            <div>
              <div
                className={`sidebar-item${activeKey === 'finder://computer' ? ' active' : ''}`}
                onClick={() => navigate('finder://computer')}
              >
                <span className="sidebar-item-icon" style={{ color: 'var(--text-secondary)' }}>
                  <Laptop size={15} />
                </span>
                <span className="sidebar-item-label">
                  {specialFolders?.computerName || t.thisComputer}
                </span>
              </div>

              {drives.map((d) => {
                const drivePath = `${d.letter}:\\`;
                const isActive = activeKey === normalizeKey(drivePath);
                return (
                  <div
                    key={drivePath}
                    className={`sidebar-item${isActive ? ' active' : ''}${dragTarget === drivePath ? ' drag-over' : ''}`}
                    onClick={() => navigate(drivePath)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragTarget(drivePath);
                    }}
                    onDragLeave={() => setDragTarget(null)}
                    onDrop={(e) => handleDropOnTarget(drivePath, e)}
                  >
                    <span className="sidebar-item-icon" style={{ color: 'var(--text-secondary)' }}>
                      <HardDrive size={15} />
                    </span>
                    <span className="sidebar-item-label">
                      {d.label} ({d.letter}:)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* TAGS */}
        <div className="sidebar-section">
          <div className="sidebar-section-header" onClick={() => setOpenTags((v) => !v)}>
            <span>{t.tags}</span>
            {openTags ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </div>
          {openTags && (
            <div>
              {TAG_COLORS.map((color) => {
                const tagPath = `finder://tag/${color}`;
                const isActive = activeKey === tagPath;
                return (
                  <div
                    key={color}
                    className={`sidebar-item${isActive ? ' active' : ''}`}
                    onClick={() => navigate(tagPath)}
                  >
                    <span className="tag-dot" style={{ background: TAG_HEX[color] }} />
                    <span className="sidebar-item-label">{t.tagNames[color]}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="sidebar-resizer" onMouseDown={startResize} />
    </aside>
  );
};
