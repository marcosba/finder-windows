import React from 'react';
import { useFinderStore, useVisibleEntries } from '../store/useFinderStore';
import { formatBytes } from '../utils/format';

export const StatusBar: React.FC = () => {
  const activeTab = useFinderStore((s) => s.getActiveTab());
  const visibleEntries = useVisibleEntries();
  const viewMode = useFinderStore((s) => s.viewMode);
  const iconSize = useFinderStore((s) => s.iconSize);
  const setIconSize = useFinderStore((s) => s.setIconSize);

  const total = visibleEntries.length;
  const selected = activeTab.selectedPaths.length;

  const countText =
    selected > 0
      ? `${selected} de ${total} seleccionado${selected === 1 ? '' : 's'}`
      : `${total} elemento${total === 1 ? '' : 's'}`;

  const freeText =
    activeTab.freeBytes !== null ? `, ${formatBytes(activeTab.freeBytes)} disponibles` : '';

  return (
    <footer className="finder-statusbar">
      <span>
        {countText}
        {freeText}
      </span>

      {viewMode === 'icons' && (
        <div className="statusbar-slider" title="Tamaño de iconos">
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
