import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import type { PreviewData } from '../types';
import { useFinderStore, useT, useVisibleEntries } from '../store/useFinderStore';
import { formatBytes, formatDate } from '../utils/format';
import { FileIcon } from './FileIcon';

export const QuickLookModal: React.FC = () => {
  const t = useT();
  const lang = useFinderStore((s) => s.resolvedLang);
  const quickLookPath = useFinderStore((s) => s.quickLookPath);
  const openQuickLook = useFinderStore((s) => s.openQuickLook);
  const visibleEntries = useVisibleEntries();
  const selectItem = useFinderStore((s) => s.selectItem);
  const openEntry = useFinderStore((s) => s.openEntry);

  const [data, setData] = useState<PreviewData | null>(null);
  const [loading, setLoading] = useState(false);

  const currentIdx = quickLookPath
    ? visibleEntries.findIndex((e) => e.path === quickLookPath)
    : -1;

  useEffect(() => {
    if (!quickLookPath) {
      setData(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    window.finder.getPreviewData(quickLookPath).then((res) => {
      if (!cancelled) {
        setData(res);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [quickLookPath]);

  const step = (delta: number) => {
    if (currentIdx < 0) return;
    const nextIdx = currentIdx + delta;
    if (nextIdx < 0 || nextIdx >= visibleEntries.length) return;
    const next = visibleEntries[nextIdx];
    selectItem(next.path);
    openQuickLook(next.path);
  };

  useEffect(() => {
    if (!quickLookPath) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        openQuickLook(null);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        step(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        step(-1);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [quickLookPath, currentIdx, visibleEntries]);

  if (!quickLookPath) return null;

  return (
    <div className="modal-backdrop" onClick={() => openQuickLook(null)}>
      <div className="quicklook-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button className="toolbar-btn" onClick={() => openQuickLook(null)} title={`${t.close} (Esc)`}>
              <X size={15} />
            </button>
            <button
              className="toolbar-btn"
              disabled={currentIdx <= 0}
              onClick={() => step(-1)}
              title={t.previous}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              className="toolbar-btn"
              disabled={currentIdx < 0 || currentIdx >= visibleEntries.length - 1}
              onClick={() => step(1)}
              title={t.next}
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <span className="modal-title">{data?.entry.name || t.quickLook}</span>

          <button
            className="toolbar-btn"
            disabled={!data}
            onClick={() => {
              if (!data) return;
              openQuickLook(null);
              openEntry(data.entry);
            }}
            title={t.open}
          >
            <ExternalLink size={14} />
            <span style={{ fontSize: 12 }}>{t.open}</span>
          </button>
        </div>

        <div className="quicklook-body">
          {loading || !data ? (
            <span style={{ color: 'var(--text-tertiary)' }}>{t.loadingPreview}</span>
          ) : data.type === 'image' && data.fileUrl ? (
            <img
              src={data.fileUrl}
              alt={data.entry.name}
              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: 6 }}
            />
          ) : data.type === 'video' && data.fileUrl ? (
            <video
              src={data.fileUrl}
              controls
              autoPlay
              style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 6 }}
            />
          ) : data.type === 'audio' && data.fileUrl ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
              <FileIcon entry={data.entry} size={110} />
              <div style={{ fontWeight: 600 }}>{data.entry.name}</div>
              <audio src={data.fileUrl} controls autoPlay style={{ width: 340 }} />
            </div>
          ) : data.type === 'pdf' && data.fileUrl ? (
            <iframe
              src={data.fileUrl}
              title={data.entry.name}
              style={{ width: '100%', height: '100%', border: 'none', borderRadius: 6 }}
            />
          ) : data.type === 'text' ? (
            <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <pre className="quicklook-text">{data.textContent}</pre>
              {data.truncated && (
                <div style={{ fontSize: 11, color: 'var(--text-tertiary)', textAlign: 'center' }}>
                  {t.previewTruncated}
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <FileIcon entry={data.entry} size={116} />
              <div style={{ fontWeight: 600, fontSize: 16 }}>{data.entry.name}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                {data.type === 'folder'
                  ? `${data.entry.kind} — ${t.folderItems(data.folderItemCount ?? 0)}`
                  : `${data.entry.kind} — ${formatBytes(data.entry.size, false, lang)}`}
              </div>
              <div style={{ color: 'var(--text-tertiary)', fontSize: 12 }}>
                {t.modified}: {formatDate(data.entry.mtimeMs, lang)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
