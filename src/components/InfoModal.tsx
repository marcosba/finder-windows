import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { ItemInfo } from '../types';
import { useFinderStore } from '../store/useFinderStore';
import { TAG_DEFS, formatBytes, formatDate } from '../utils/format';
import { FileIcon } from './FileIcon';

export const InfoModal: React.FC = () => {
  const infoPath = useFinderStore((s) => s.infoPath);
  const openInfo = useFinderStore((s) => s.openInfo);
  const toggleTag = useFinderStore((s) => s.toggleTag);

  const [info, setInfo] = useState<ItemInfo | null>(null);

  const loadInfo = (target: string) => {
    window.finder.getItemInfo(target).then((res) => setInfo(res));
  };

  useEffect(() => {
    if (!infoPath) {
      setInfo(null);
      return;
    }
    loadInfo(infoPath);
  }, [infoPath]);

  useEffect(() => {
    if (!infoPath) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') openInfo(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [infoPath, openInfo]);

  if (!infoPath) return null;

  return (
    <div className="modal-backdrop" onClick={() => openInfo(null)}>
      <div className="info-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <button className="toolbar-btn" onClick={() => openInfo(null)} title="Cerrar">
            <X size={15} />
          </button>
          <span className="modal-title">Información: {info?.name ?? '…'}</span>
          <span style={{ width: 28 }} />
        </div>

        <div className="info-body">
          {!info ? (
            <div style={{ color: 'var(--text-tertiary)', textAlign: 'center', padding: 20 }}>
              Calculando…
            </div>
          ) : (
            <>
              <div className="info-hero">
                <FileIcon entry={info} size={48} withThumbnail />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, wordBreak: 'break-word' }}>
                    {info.name}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {formatBytes(info.computedSize ?? info.size)}
                  </div>
                </div>
              </div>

              <div>
                <div className="info-section-title">General</div>
                <div className="inspector-meta" style={{ borderTop: 'none', paddingTop: 0, maxWidth: 'none' }}>
                  <div className="inspector-row">
                    <span className="inspector-key">Clase</span>
                    <span className="inspector-val">{info.kind}</span>
                  </div>
                  <div className="inspector-row">
                    <span className="inspector-key">Tamaño</span>
                    <span className="inspector-val">
                      {formatBytes(info.computedSize ?? info.size)}
                      {info.isDirectory && info.folderItemCount !== undefined
                        ? ` (${info.folderItemCount} elem.)`
                        : ''}
                    </span>
                  </div>
                  <div className="inspector-row">
                    <span className="inspector-key">Ubicación</span>
                    <span className="inspector-val" title={info.parentPath}>
                      {info.parentPath}
                    </span>
                  </div>
                  <div className="inspector-row">
                    <span className="inspector-key">Creado</span>
                    <span className="inspector-val">{formatDate(info.birthtimeMs)}</span>
                  </div>
                  <div className="inspector-row">
                    <span className="inspector-key">Modificado</span>
                    <span className="inspector-val">{formatDate(info.mtimeMs)}</span>
                  </div>
                </div>
              </div>

              <div>
                <div className="info-section-title">Etiquetas</div>
                <div className="context-tags-row" style={{ padding: '4px 0' }}>
                  {TAG_DEFS.map((t) => {
                    const active = info.tags.includes(t.color);
                    return (
                      <button
                        key={t.color}
                        className={`context-tag-btn${active ? ' active' : ''}`}
                        style={{ background: t.hex, width: 20, height: 20 }}
                        title={t.label}
                        onClick={async () => {
                          await toggleTag([info.path], t.color);
                          loadInfo(info.path);
                        }}
                      />
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, paddingTop: 6 }}>
                <button
                  className="primary-pill-btn"
                  style={{ flex: 1 }}
                  onClick={() => window.finder.openItem(info.path)}
                >
                  Abrir
                </button>
                <button
                  className="toolbar-btn"
                  style={{ flex: 1, border: '1px solid var(--border-strong)' }}
                  onClick={() => window.finder.showInExplorer(info.path)}
                >
                  Explorador
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
