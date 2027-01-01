import React, { useRef, useState } from 'react';
import type { FileEntry } from '../../types';
import { useFinderStore } from '../../store/useFinderStore';
import { TAG_HEX } from '../../utils/format';
import { FileIcon } from '../FileIcon';
import { InlineRename } from '../InlineRename';

interface IconViewProps {
  entries: FileEntry[];
}

export const IconView: React.FC<IconViewProps> = ({ entries }) => {
  const activeTab = useFinderStore((s) => s.getActiveTab());
  const iconSize = useFinderStore((s) => s.iconSize);
  const renamingPath = useFinderStore((s) => s.renamingPath);
  const clipboard = useFinderStore((s) => s.clipboard);

  const selectItem = useFinderStore((s) => s.selectItem);
  const setSelection = useFinderStore((s) => s.setSelection);
  const clearSelection = useFinderStore((s) => s.clearSelection);
  const openEntry = useFinderStore((s) => s.openEntry);
  const openContextMenu = useFinderStore((s) => s.openContextMenu);
  const movePaths = useFinderStore((s) => s.movePaths);

  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [dragOverPath, setDragOverPath] = useState<string | null>(null);
  const [marquee, setMarquee] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  const selectedSet = new Set(activeTab.selectedPaths);
  const cutSet = new Set(clipboard?.mode === 'cut' ? clipboard.paths : []);

  const handleBackgroundMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('.icon-cell')) return;
    clearSelection();

    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;

    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 5) return;
      moved = true;
      const rect = {
        x: Math.min(startX, ev.clientX),
        y: Math.min(startY, ev.clientY),
        w: Math.abs(dx),
        h: Math.abs(dy)
      };
      setMarquee(rect);

      const hits: string[] = [];
      itemRefs.current.forEach((el, itemPath) => {
        const b = el.getBoundingClientRect();
        const overlaps =
          b.left < rect.x + rect.w &&
          b.right > rect.x &&
          b.top < rect.y + rect.h &&
          b.bottom > rect.y;
        if (overlaps) hits.push(itemPath);
      });
      setSelection(hits);
    };

    const onUp = () => {
      setMarquee(null);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleDragStart = (entry: FileEntry, e: React.DragEvent) => {
    const paths = selectedSet.has(entry.path) ? activeTab.selectedPaths : [entry.path];
    e.dataTransfer.setData('application/x-finder-paths', JSON.stringify(paths));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDropOnFolder = (entry: FileEntry, e: React.DragEvent) => {
    if (!entry.isDirectory) return;
    e.preventDefault();
    e.stopPropagation();
    setDragOverPath(null);
    const raw = e.dataTransfer.getData('application/x-finder-paths');
    if (!raw) return;
    try {
      const paths = JSON.parse(raw) as string[];
      if (paths.length) movePaths(paths, entry.path);
    } catch {
      // ignore
    }
  };

  return (
    <div
      ref={containerRef}
      className="icon-view"
      onMouseDown={handleBackgroundMouseDown}
      onContextMenu={(e) => {
        if ((e.target as HTMLElement).closest('.icon-cell')) return;
        e.preventDefault();
        openContextMenu({ x: e.clientX, y: e.clientY, targetPaths: [], isBackground: true });
      }}
    >
      <div
        className="icon-grid"
        style={{
          gridTemplateColumns: `repeat(auto-fill, minmax(${iconSize + 40}px, 1fr))`
        }}
      >
        {entries.map((entry) => {
          const isSelected = selectedSet.has(entry.path);
          const isRenaming = renamingPath === entry.path;
          const isCut = cutSet.has(entry.path);

          return (
            <div
              key={entry.path}
              ref={(el) => {
                if (el) itemRefs.current.set(entry.path, el);
                else itemRefs.current.delete(entry.path);
              }}
              className={`icon-cell${isSelected ? ' selected' : ''}${entry.isHidden ? ' hidden-file' : ''}${isCut ? ' cut-file' : ''}${dragOverPath === entry.path ? ' drag-over' : ''}`}
              draggable={!isRenaming}
              onDragStart={(e) => handleDragStart(entry, e)}
              onDragOver={(e) => {
                if (!entry.isDirectory) return;
                e.preventDefault();
                setDragOverPath(entry.path);
              }}
              onDragLeave={() => setDragOverPath(null)}
              onDrop={(e) => handleDropOnFolder(entry, e)}
              onClick={(e) => {
                e.stopPropagation();
                selectItem(entry.path, { multi: e.ctrlKey || e.metaKey, range: e.shiftKey });
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                openEntry(entry);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const targets = isSelected ? activeTab.selectedPaths : [entry.path];
                if (!isSelected) selectItem(entry.path);
                openContextMenu({ x: e.clientX, y: e.clientY, targetPaths: targets, isBackground: false });
              }}
            >
              <div className="icon-thumb-box">
                <FileIcon entry={entry} size={iconSize} withThumbnail />
              </div>

              {isRenaming ? (
                <InlineRename
                  path={entry.path}
                  initialName={entry.name}
                  isDirectory={entry.isDirectory}
                  centered
                />
              ) : (
                <div className="icon-label-wrap" title={entry.name}>
                  <span>{entry.name}</span>
                  {entry.tags.length > 0 && (
                    <span className="tag-dots-inline">
                      {entry.tags.map((c) => (
                        <span key={c} className="tag-dot" style={{ background: TAG_HEX[c] }} />
                      ))}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {marquee && (
        <div
          className="marquee-box"
          style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h }}
        />
      )}
    </div>
  );
};
