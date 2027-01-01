import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { FileEntry, PreviewData } from '../../types';
import { useFinderStore, useT } from '../../store/useFinderStore';
import { TAG_HEX, formatBytes, formatDate, sortEntries } from '../../utils/format';
import { FileIcon } from '../FileIcon';

interface ColumnViewProps {
  entries: FileEntry[];
}

interface MillerColumn {
  dirPath: string;
  entries: FileEntry[];
  selectedPath: string | null;
}

export const ColumnView: React.FC<ColumnViewProps> = ({ entries }) => {
  const t = useT();
  const lang = useFinderStore((s) => s.resolvedLang);
  const activeTab = useFinderStore((s) => s.getActiveTab());
  const sortBy = useFinderStore((s) => s.sortBy);
  const sortDir = useFinderStore((s) => s.sortDir);
  const foldersFirst = useFinderStore((s) => s.foldersFirst);
  const showHidden = useFinderStore((s) => s.showHidden);

  const selectItem = useFinderStore((s) => s.selectItem);
  const openEntry = useFinderStore((s) => s.openEntry);
  const openQuickLook = useFinderStore((s) => s.openQuickLook);
  const openContextMenu = useFinderStore((s) => s.openContextMenu);

  const [columns, setColumns] = useState<MillerColumn[]>([]);
  const [previewEntry, setPreviewEntry] = useState<FileEntry | null>(null);
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setColumns([
      {
        dirPath: activeTab.path,
        entries,
        selectedPath: activeTab.selectedPaths[0] ?? null
      }
    ]);
    setPreviewEntry(null);
    setPreviewData(null);
  }, [activeTab.path, entries]);

  useEffect(() => {
    if (!previewEntry) {
      setPreviewData(null);
      return;
    }
    let cancelled = false;
    window.finder.getPreviewData(previewEntry.path).then((data) => {
      if (!cancelled) setPreviewData(data);
    });
    return () => {
      cancelled = true;
    };
  }, [previewEntry]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ left: scrollRef.current.scrollWidth, behavior: 'smooth' });
    }
  }, [columns.length, previewEntry]);

  const handleSelectInColumn = async (colIdx: number, entry: FileEntry) => {
    selectItem(entry.path);
    const trimmed = columns.slice(0, colIdx + 1).map((col, i) =>
      i === colIdx ? { ...col, selectedPath: entry.path } : col
    );

    if (entry.isDirectory) {
      setPreviewEntry(null);
      setColumns(trimmed);
      const listing = await window.finder.listDirectory(entry.path, showHidden);
      const sorted = sortEntries(listing.entries, sortBy, sortDir, foldersFirst, lang);
      setColumns([...trimmed, { dirPath: entry.path, entries: sorted, selectedPath: null }]);
    } else {
      setColumns(trimmed);
      setPreviewEntry(entry);
    }
  };

  return (
    <div ref={scrollRef} className="column-view">
      {columns.map((col, colIdx) => (
        <div
          key={`${col.dirPath}-${colIdx}`}
          className="miller-pane"
          onContextMenu={(e) => {
            if ((e.target as HTMLElement).closest('.miller-item')) return;
            e.preventDefault();
            openContextMenu({ x: e.clientX, y: e.clientY, targetPaths: [], isBackground: true });
          }}
        >
          {col.entries.map((entry) => {
            const isSelected = col.selectedPath === entry.path;
            const isLastCol = colIdx === columns.length - 1 && !previewEntry;
            const cls = isSelected
              ? isLastCol || (previewEntry && previewEntry.path === entry.path)
                ? 'miller-item selected'
                : 'miller-item selected-ancestor'
              : 'miller-item';

            return (
              <div
                key={entry.path}
                className={cls}
                onClick={() => handleSelectInColumn(colIdx, entry)}
                onDoubleClick={() => openEntry(entry)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  selectItem(entry.path);
                  openContextMenu({
                    x: e.clientX,
                    y: e.clientY,
                    targetPaths: [entry.path],
                    isBackground: false
                  });
                }}
              >
                <FileIcon entry={entry} size={16} />
                <span className="miller-item-name" title={entry.name}>
                  {entry.name}
                </span>
                {entry.tags.length > 0 && (
                  <span className="tag-dots-inline">
                    {entry.tags.map((c) => (
                      <span key={c} className="tag-dot" style={{ background: TAG_HEX[c] }} />
                    ))}
                  </span>
                )}
                {entry.isDirectory && <ChevronRight size={13} style={{ opacity: 0.6, flexShrink: 0 }} />}
              </div>
            );
          })}
          {col.entries.length === 0 && (
            <div style={{ padding: 16, color: 'var(--text-tertiary)', fontSize: 12, textAlign: 'center' }}>
              {t.emptyFolder}
            </div>
          )}
        </div>
      ))}

      {previewEntry && (
        <div className="miller-preview-pane">
          {previewData?.type === 'image' && previewData.fileUrl ? (
            <img src={previewData.fileUrl} alt={previewEntry.name} className="miller-preview-media" />
          ) : (
            <FileIcon entry={previewEntry} size={96} withThumbnail />
          )}

          <div style={{ textAlign: 'center', maxWidth: '100%' }}>
            <div style={{ fontWeight: 600, fontSize: 14, wordBreak: 'break-word' }}>{previewEntry.name}</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: 12, marginTop: 2 }}>
              {previewEntry.kind} — {formatBytes(previewEntry.size, previewEntry.isDirectory, lang)}
            </div>
          </div>

          <div className="inspector-meta">
            <div className="inspector-row">
              <span className="inspector-key">{t.modified}</span>
              <span className="inspector-val">{formatDate(previewEntry.mtimeMs, lang)}</span>
            </div>
            <div className="inspector-row">
              <span className="inspector-key">{t.created}</span>
              <span className="inspector-val">{formatDate(previewEntry.birthtimeMs, lang)}</span>
            </div>
            <div className="inspector-row">
              <span className="inspector-key">{t.where}</span>
              <span className="inspector-val" title={previewEntry.parentPath}>
                {previewEntry.parentPath}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button className="primary-pill-btn" onClick={() => openEntry(previewEntry)}>
              {t.open}
            </button>
            <button className="toolbar-btn" style={{ border: '1px solid var(--border-strong)' }} onClick={() => openQuickLook(previewEntry.path)}>
              {t.quickLook}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
