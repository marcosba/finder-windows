import React from 'react';
import { useFinderStore, useT, useVisibleEntries } from '../store/useFinderStore';
import { formatBytes } from '../utils/format';

export const StatusBar: React.FC = () => {
  const t = useT();
  const lang = useFinderStore((s) => s.resolvedLang);
  const activeTab = useFinderStore((s) => s.getActiveTab());
  const visibleEntries = useVisibleEntries();
  const viewMode = useFinderStore((s) => s.viewMode);
  const iconSize = useFinderStore((s) => s.iconSize);
  const setIconSize = useFinderStore((s) => s.setIconSize);

  const total = visibleEntries.length;
  const selected = activeTab.selectedPaths.length;

  const countText = selected > 0 ? t.selectedCount(selected, total) : t.itemsCount(total);
  const freeText =
    activeTab.freeBytes !== null ? t.availableSpace(formatBytes(activeTab.freeBytes, false, lang)) : '';

  return (
    <footer className="finder-statusbar">
      <span>
        {countText}
        {freeText}
      </span>

      {viewMode === 'icons' && (
        <div className="statusbar-slider" title={t.iconSize}>
          <input
            type="range"
            min={44}
            max={120}
            step={4}
            value={iconSize}
            onChange={(e) => setIconSize(Number(e.target.value))}
          />
        </div>
      )}
    </footer>
  );
};
