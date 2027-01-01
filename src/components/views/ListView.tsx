import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, ChevronUp } from 'lucide-react';
import type { FileEntry, SortKey } from '../../types';
import { useFinderStore, useT } from '../../store/useFinderStore';
import { TAG_HEX, formatBytes, formatDate, sortEntries } from '../../utils/format';
import { FileIcon } from '../FileIcon';
import { InlineRename } from '../InlineRename';

interface ListViewProps {
  entries: FileEntry[];
}

interface FlatRow {
  entry: FileEntry;
  depth: number;
}

export const ListView: React.FC<ListViewProps> = ({ entries }) => {
  const t = useT();
  const lang = useFinderStore((s) => s.resolvedLang);
  const activeTab = useFinderStore((s) => s.getActiveTab());
  const sortBy = useFinderStore((s) => s.sortBy);
  const sortDir = useFinderStore((s) => s.sortDir);
  const foldersFirst = useFinderStore((s) => s.foldersFirst);
  const showHidden = useFinderStore((s) => s.showHidden);
  const renamingPath = useFinderStore((s) => s.renamingPath);
  const clipboard = useFinderStore((s) => s.clipboard);

  const setSort = useFinderStore((s) => s.setSort);
  const selectItem = useFinderStore((s) => s.selectItem);
  const clearSelection = useFinderStore((s) => s.clearSelection);
  const openEntry = useFinderStore((s) => s.openEntry);
  const openContextMenu = useFinderStore((s) => s.openContextMenu);
  const movePaths = useFinderStore((s) => s.movePaths);

  const [expanded, setExpanded] = useState<Record<string, FileEntry[]>>({});
  const [dragOverPath, setDragOverPath] = useState<string | null>(null);

  useEffect(() => {
    setExpanded({});
  }, [activeTab.path]);

  const toggleExpand = async (entry: FileEntry, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!entry.isDirectory) return;
    if (expanded[entry.path]) {
      setExpanded((prev) => {
        const next = { ...prev };
        delete next[entry.path];
        return next;
      });
      return;
    }
    const listing = await window.finder.listDirectory(entry.path, showHidden);
    setExpanded((prev) => ({ ...prev, [entry.path]: listing.entries }));
  };

  const rows: FlatRow[] = [];
  const pushRows = (list: FileEntry[], depth: number) => {
    for (const entry of list) {
      rows.push({ entry, depth });
      if (entry.isDirectory && expanded[entry.path]) {
        const kids = sortEntries(expanded[entry.path], sortBy, sortDir, foldersFirst, lang);
        pushRows(kids, depth + 1);
      }
    }
  };
  pushRows(entries, 0);

  const selectedSet = new Set(activeTab.selectedPaths);
  const cutSet = new Set(clipboard?.mode === 'cut' ? clipboard.paths : []);

  const renderSortIcon = (key: SortKey) => {
    if (sortBy !== key) return null;
    return sortDir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />;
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
    <div className="list-view">
      <div className="list-header">
        <div className="list-header-cell" onClick={() => setSort('name')}>
          <span>{t.colName}</span>
          {renderSortIcon('name')}
        </div>
        <div className="list-header-cell" onClick={() => setSort('mtime')}>
          <span>{t.colModified}</span>
          {renderSortIcon('mtime')}
        </div>
        <div className="list-header-cell right" onClick={() => setSort('size')}>
          <span>{t.colSize}</span>
          {renderSortIcon('size')}
        </div>
        <div className="list-header-cell" onClick={() => setSort('kind')}>
          <span>{t.colKind}</span>
          {renderSortIcon('kind')}
        </div>
      </div>

      <div
        className="list-body"
        onClick={(e) => {
          if (!(e.target as HTMLElement).closest('.list-row')) clearSelection();
        }}
        onContextMenu={(e) => {
          if ((e.target as HTMLElement).closest('.list-row')) return;
          e.preventDefault();
          openContextMenu({ x: e.clientX, y: e.clientY, targetPaths: [], isBackground: true });
        }}
      >
        {rows.map(({ entry, depth }) => {
          const isSelected = selectedSet.has(entry.path);
          const isRenaming = renamingPath === entry.path;
          const isCut = cutSet.has(entry.path);
          const isExpanded = Boolean(expanded[entry.path]);

          return (
            <div
              key={entry.path}
              className={`list-row${isSelected ? ' selected' : ''}${entry.isHidden ? ' hidden-file' : ''}${isCut ? ' cut-file' : ''}${dragOverPath === entry.path ? ' drag-over' : ''}`}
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
              <div className="list-name-cell" style={{ paddingLeft: depth * 18 }}>
                {entry.isDirectory ? (
                  <button
                    className="disclosure-btn"
                    onClick={(e) => toggleExpand(entry, e)}
                    tabIndex={-1}
                  >
                    {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                  </button>
                ) : (
                  <span style={{ width: 16, flexShrink: 0 }} />
                )}

                <FileIcon entry={entry} size={18} />

                {isRenaming ? (
                  <InlineRename
                    path={entry.path}
                    initialName={entry.name}
                    isDirectory={entry.isDirectory}
                  />
                ) : (
                  <>
                    <span className="list-filename" title={entry.name}>
                      {entry.name}
                    </span>
                    {entry.tags.length > 0 && (
                      <span className="tag-dots-inline">
                        {entry.tags.map((c) => (
                          <span key={c} className="tag-dot" style={{ background: TAG_HEX[c] }} />
                        ))}
                      </span>
                    )}
                  </>
                )}
              </div>

              <div className="list-cell-muted">{formatDate(entry.mtimeMs, lang)}</div>
              <div className="list-cell-muted right">{formatBytes(entry.size, entry.isDirectory, lang)}</div>
              <div className="list-cell-muted">{entry.kind}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
