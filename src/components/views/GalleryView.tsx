import React, { useEffect, useState } from 'react';
import type { FileEntry, PreviewData } from '../../types';
import { useFinderStore } from '../../store/useFinderStore';
import { TAG_DEFS, TAG_HEX, formatBytes, formatDate } from '../../utils/format';
import { FileIcon } from '../FileIcon';

interface GalleryViewProps {
  entries: FileEntry[];
}

export const GalleryView: React.FC<GalleryViewProps> = ({ entries }) => {
  const activeTab = useFinderStore((s) => s.getActiveTab());
  const selectItem = useFinderStore((s) => s.selectItem);
  const openEntry = useFinderStore((s) => s.openEntry);
  const openQuickLook = useFinderStore((s) => s.openQuickLook);
  const openInfo = useFinderStore((s) => s.openInfo);
  const openContextMenu = useFinderStore((s) => s.openContextMenu);

  const selectedEntry =
    entries.find((e) => e.path === activeTab.selectedPaths[0]) ?? entries[0] ?? null;

  const [preview, setPreview] = useState<PreviewData | null>(null);

  useEffect(() => {
    if (!selectedEntry) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    window.finder.getPreviewData(selectedEntry.path).then((data) => {
      if (!cancelled) setPreview(data);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedEntry?.path]);

  if (!selectedEntry) {
    return <div className="empty-state">Carpeta vacía</div>;
  }

  return (
    <div className="gallery-view">
      <div className="gallery-left">
        <div
          className="gallery-stage"
          onDoubleClick={() => openEntry(selectedEntry)}
          onContextMenu={(e) => {
            e.preventDefault();
            openContextMenu({
              x: e.clientX,
              y: e.clientY,
              targetPaths: [selectedEntry.path],
              isBackground: false
            });
          }}
        >
          {preview?.type === 'image' && preview.fileUrl ? (
            <img src={preview.fileUrl} alt={selectedEntry.name} />
          ) : preview?.type === 'video' && preview.fileUrl ? (
            <video src={preview.fileUrl} controls />
          ) : preview?.type === 'text' && preview.textContent !== undefined ? (
            <pre className="quicklook-text" style={{ maxHeight: '100%' }}>
              {preview.textContent}
            </pre>
          ) : (
            <FileIcon entry={selectedEntry} size={136} withThumbnail />
          )}
        </div>

        <div className="gallery-strip">
          {entries.map((entry) => {
            const isSel = entry.path === selectedEntry.path;
            return (
              <div
                key={entry.path}
                className={`gallery-thumb${isSel ? ' selected' : ''}`}
                title={entry.name}
                onClick={() => selectItem(entry.path)}
                onDoubleClick={() => openEntry(entry)}
              >
                <FileIcon entry={entry} size={48} withThumbnail />
              </div>
            );
          })}
        </div>
      </div>

      <aside className="gallery-inspector">
        <div>
          <div style={{ fontWeight: 600, fontSize: 14, wordBreak: 'break-word' }}>
            {selectedEntry.name}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
            {selectedEntry.kind} — {formatBytes(selectedEntry.size, selectedEntry.isDirectory)}
          </div>
        </div>

        <div className="inspector-meta" style={{ maxWidth: 'none' }}>
          <div className="inspector-row">
            <span className="inspector-key">Modificado</span>
            <span className="inspector-val">{formatDate(selectedEntry.mtimeMs)}</span>
          </div>
          <div className="inspector-row">
            <span className="inspector-key">Creado</span>
            <span className="inspector-val">{formatDate(selectedEntry.birthtimeMs)}</span>
          </div>
          {preview?.folderItemCount !== undefined && (
            <div className="inspector-row">
              <span className="inspector-key">Contenido</span>
              <span className="inspector-val">{preview.folderItemCount} elementos</span>
            </div>
          )}
          <div className="inspector-row">
            <span className="inspector-key">Ruta</span>
            <span className="inspector-val" title={selectedEntry.parentPath}>
              {selectedEntry.parentPath}
            </span>
          </div>
        </div>

        {selectedEntry.tags.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {selectedEntry.tags.map((c) => {
              const def = TAG_DEFS.find((t) => t.color === c);
              return (
                <span
                  key={c}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 11.5,
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: 'var(--bg-hover)'
                  }}
                >
                  <span className="tag-dot" style={{ background: TAG_HEX[c], width: 8, height: 8 }} />
                  {def?.label || c}
                </span>
              );
            })}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 'auto' }}>
          <button className="primary-pill-btn" onClick={() => openEntry(selectedEntry)}>
            Abrir
          </button>
          <button
            className="toolbar-btn"
            style={{ border: '1px solid var(--border-strong)', width: '100%' }}
            onClick={() => openQuickLook(selectedEntry.path)}
          >
            Vista rápida (Espacio)
          </button>
          <button
            className="toolbar-btn"
            style={{ border: '1px solid var(--border-strong)', width: '100%' }}
            onClick={() => openInfo(selectedEntry.path)}
          >
            Obtener información
          </button>
        </div>
      </aside>
    </div>
  );
};
