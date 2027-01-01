import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useFinderStore, useT, useVisibleEntries } from '../store/useFinderStore';
import { TAG_COLORS, TAG_HEX, normalizeKey } from '../utils/format';

export const ContextMenu: React.FC = () => {
  const t = useT();
  const menu = useFinderStore((s) => s.contextMenu);
  const closeContextMenu = useFinderStore((s) => s.closeContextMenu);
  const activeTab = useFinderStore((s) => s.getActiveTab());
  const visibleEntries = useVisibleEntries();
  const clipboard = useFinderStore((s) => s.clipboard);
  const pinnedFavorites = useFinderStore((s) => s.pinnedFavorites);
  const showHidden = useFinderStore((s) => s.showHidden);

  const openEntry = useFinderStore((s) => s.openEntry);
  const newTab = useFinderStore((s) => s.newTab);
  const openQuickLook = useFinderStore((s) => s.openQuickLook);
  const openInfo = useFinderStore((s) => s.openInfo);
  const startRename = useFinderStore((s) => s.startRename);
  const duplicateSelection = useFinderStore((s) => s.duplicateSelection);
  const copySelection = useFinderStore((s) => s.copySelection);
  const cutSelection = useFinderStore((s) => s.cutSelection);
  const pasteHere = useFinderStore((s) => s.pasteHere);
  const trashSelection = useFinderStore((s) => s.trashSelection);
  const createNewFolder = useFinderStore((s) => s.createNewFolder);
  const toggleTag = useFinderStore((s) => s.toggleTag);
  const togglePinnedFavorite = useFinderStore((s) => s.togglePinnedFavorite);
  const toggleHidden = useFinderStore((s) => s.toggleHidden);

  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: 0, top: 0 });

  useLayoutEffect(() => {
    if (!menu || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const left = Math.min(menu.x, window.innerWidth - rect.width - 8);
    const top = Math.min(menu.y, window.innerHeight - rect.height - 8);
    setPos({ left: Math.max(8, left), top: Math.max(8, top) });
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) closeContextMenu();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeContextMenu();
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [menu, closeContextMenu]);

  if (!menu) return null;

  const isVirtual = activeTab.path.startsWith('finder://');
  const firstEntry = menu.targetPaths.length
    ? visibleEntries.find((e) => e.path === menu.targetPaths[0]) ?? null
    : null;
  const isSingleFolder = menu.targetPaths.length === 1 && Boolean(firstEntry?.isDirectory);
  const isPinned =
    isSingleFolder &&
    firstEntry &&
    pinnedFavorites.some((p) => normalizeKey(p) === normalizeKey(firstEntry.path));

  const run = (fn: () => void) => {
    closeContextMenu();
    fn();
  };

  if (menu.isBackground) {
    return (
      <div ref={ref} className="context-menu" style={{ left: pos.left, top: pos.top }}>
        <button
          className="context-item"
          disabled={isVirtual}
          onClick={() => run(() => createNewFolder())}
        >
          <span>{t.newFolder}</span>
          <span className="context-shortcut">Ctrl+Shift+N</span>
        </button>
        <button
          className="context-item"
          disabled={isVirtual || !clipboard?.paths.length}
          onClick={() => run(() => pasteHere())}
        >
          <span>
            {clipboard?.mode === 'cut' ? t.moveHere : t.paste}
            {clipboard?.paths.length ? ` (${clipboard.paths.length})` : ''}
          </span>
          <span className="context-shortcut">Ctrl+V</span>
        </button>
        <div className="popover-sep" />
        <button className="context-item" disabled={isVirtual} onClick={() => run(() => openInfo(activeTab.path))}>
          <span>{t.getInfo}</span>
          <span className="context-shortcut">Ctrl+I</span>
        </button>
        <button
          className="context-item"
          disabled={isVirtual}
          onClick={() => run(() => window.finder.openInTerminal(activeTab.path))}
        >
          <span>{t.openInTerminal}</span>
        </button>
        <div className="popover-sep" />
        <button className="context-item" onClick={() => run(() => toggleHidden())}>
          <span>{showHidden ? t.hideHiddenFiles : t.showHiddenFiles}</span>
          <span className="context-shortcut">Ctrl+Shift+.</span>
        </button>
      </div>
    );
  }

  const targets = menu.targetPaths;
  const activeTags = new Set(firstEntry?.tags ?? []);

  return (
    <div ref={ref} className="context-menu" style={{ left: pos.left, top: pos.top }}>
      <button
        className="context-item"
        onClick={() =>
          run(() => {
            if (firstEntry) openEntry(firstEntry);
          })
        }
      >
        <span>{t.open}</span>
        <span className="context-shortcut">Enter</span>
      </button>

      {isSingleFolder && firstEntry && (
        <button className="context-item" onClick={() => run(() => newTab(firstEntry.path))}>
          <span>{t.openInNewTab}</span>
        </button>
      )}

      <button className="context-item" onClick={() => run(() => openQuickLook(targets[0]))}>
        <span>{t.quickLook}</span>
        <span className="context-shortcut">{t.keySpace}</span>
      </button>

      <div className="popover-sep" />

      <button className="context-item" onClick={() => run(() => openInfo(targets[0]))}>
        <span>{t.getInfo}</span>
        <span className="context-shortcut">Ctrl+I</span>
      </button>

      {targets.length === 1 && !firstEntry?.driveInfo && (
        <button className="context-item" onClick={() => run(() => startRename(targets[0]))}>
          <span>{t.rename}</span>
          <span className="context-shortcut">F2</span>
        </button>
      )}

      {!firstEntry?.driveInfo && (
        <button className="context-item" onClick={() => run(() => duplicateSelection(targets))}>
          <span>{t.duplicate}</span>
          <span className="context-shortcut">Ctrl+D</span>
        </button>
      )}

      <div className="popover-sep" />

      <button className="context-item" onClick={() => run(() => copySelection(targets))}>
        <span>{t.copy}</span>
        <span className="context-shortcut">Ctrl+C</span>
      </button>
      {!firstEntry?.driveInfo && (
        <button className="context-item" onClick={() => run(() => cutSelection(targets))}>
          <span>{t.cut}</span>
          <span className="context-shortcut">Ctrl+X</span>
        </button>
      )}
      {isSingleFolder && firstEntry && clipboard?.paths.length ? (
        <button className="context-item" onClick={() => run(() => pasteHere(firstEntry.path))}>
          <span>{t.pasteInside}</span>
        </button>
      ) : null}

      <div className="popover-sep" />

      {isSingleFolder && firstEntry && (
        <>
          <button
            className="context-item"
            onClick={() => run(() => togglePinnedFavorite(firstEntry.path))}
          >
            <span>{isPinned ? t.removeFromFavorites : t.addToFavorites}</span>
          </button>
          <button
            className="context-item"
            onClick={() => run(() => window.finder.openInTerminal(firstEntry.path))}
          >
            <span>{t.openInTerminal}</span>
          </button>
        </>
      )}

      <button
        className="context-item"
        onClick={() => run(() => window.finder.showInExplorer(targets[0]))}
      >
        <span>{t.showInExplorer}</span>
      </button>

      {!firstEntry?.driveInfo && (
        <>
          <div className="popover-sep" />
          <div className="popover-header">{t.tags}</div>
          <div className="context-tags-row">
            {TAG_COLORS.map((color) => (
              <button
                key={color}
                className={`context-tag-btn${activeTags.has(color) ? ' active' : ''}`}
                style={{ background: TAG_HEX[color] }}
                title={t.tagNames[color]}
                onClick={() => run(() => toggleTag(targets, color))}
              />
            ))}
          </div>

          <div className="popover-sep" />
          <button
            className="context-item danger"
            onClick={() => run(() => trashSelection(targets))}
          >
            <span>{t.moveToTrash}</span>
            <span className="context-shortcut">{t.keyDelete}</span>
          </button>
        </>
      )}
    </div>
  );
};
