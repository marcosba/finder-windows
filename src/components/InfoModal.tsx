import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { ItemInfo } from '../types';
import { useFinderStore, useT } from '../store/useFinderStore';
import { TAG_COLORS, TAG_HEX, formatBytes, formatDate } from '../utils/format';
import { FileIcon } from './FileIcon';

export const InfoModal: React.FC = () => {
  const t = useT();
  const lang = useFinderStore((s) => s.resolvedLang);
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
          <button className="toolbar-btn" onClick={() => openInfo(null)} title={t.close}>
            <X size={15} />
          </button>
          <span className="modal-title">{t.infoPrefix}: {info?.name ?? '…'}</span>
          <span style={{ width: 28 }} />
        </div>

        <div className="info-body">
          {!info ? (
            <div style={{ color: 'var(--text-tertiary)', textAlign: 'center', padding: 20 }}>
              {t.calculating}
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
                    {formatBytes(info.computedSize ?? info.size, false, lang)}
                  </div>
                </div>
              </div>

              <div>
                <div className="info-section-title">{t.general}</div>
                <div className="inspector-meta" style={{ borderTop: 'none', paddingTop: 0, maxWidth: 'none' }}>
                  <div className="inspector-row">
                    <span className="inspector-key">{t.kind}</span>
                    <span className="inspector-val">{info.kind}</span>
                  </div>
                  <div className="inspector-row">
                    <span className="inspector-key">{t.size}</span>
                    <span className="inspector-val">
                      {formatBytes(info.computedSize ?? info.size, false, lang)}
                      {info.isDirectory && info.folderItemCount !== undefined
                        ? ` (${t.folderItems(info.folderItemCount)})`
                        : ''}
                    </span>
                  </div>
                  <div className="inspector-row">
                    <span className="inspector-key">{t.where}</span>
                    <span className="inspector-val" title={info.parentPath}>
                      {info.parentPath}
                    </span>
                  </div>
                  <div className="inspector-row">
                    <span className="inspector-key">{t.created}</span>
                    <span className="inspector-val">{formatDate(info.birthtimeMs, lang)}</span>
                  </div>
                  <div className="inspector-row">
                    <span className="inspector-key">{t.modified}</span>
                    <span className="inspector-val">{formatDate(info.mtimeMs, lang)}</span>
                  </div>
                </div>
              </div>

              <div>
                <div className="info-section-title">{t.tags}</div>
                <div className="context-tags-row" style={{ padding: '4px 0' }}>
                  {TAG_COLORS.map((color) => {
                    const active = info.tags.includes(color);
                    return (
                      <button
                        key={color}
                        className={`context-tag-btn${active ? ' active' : ''}`}
                        style={{ background: TAG_HEX[color], width: 20, height: 20 }}
                        title={t.tagNames[color]}
                        onClick={async () => {
                          await toggleTag([info.path], color);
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
                  {t.open}
                </button>
                <button
                  className="toolbar-btn"
                  style={{ flex: 1, border: '1px solid var(--border-strong)' }}
                  onClick={() => window.finder.showInExplorer(info.path)}
                >
                  {t.explorer}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
