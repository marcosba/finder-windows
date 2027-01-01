import React, { useEffect, useRef, useState } from 'react';
import { useFinderStore } from '../store/useFinderStore';

interface InlineRenameProps {
  path: string;
  initialName: string;
  isDirectory: boolean;
  centered?: boolean;
}

export const InlineRename: React.FC<InlineRenameProps> = ({
  path,
  initialName,
  isDirectory,
  centered
}) => {
  const [value, setValue] = useState(initialName);
  const inputRef = useRef<HTMLInputElement>(null);
  const committedRef = useRef(false);
  const commitRename = useFinderStore((s) => s.commitRename);
  const cancelRename = useFinderStore((s) => s.cancelRename);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.focus();
    const dotIdx = !isDirectory ? initialName.lastIndexOf('.') : -1;
    if (dotIdx > 0) el.setSelectionRange(0, dotIdx);
    else el.select();
  }, [initialName, isDirectory]);

  const finish = () => {
    if (committedRef.current) return;
    committedRef.current = true;
    const trimmed = value.trim();
    if (!trimmed || trimmed === initialName) cancelRename();
    else commitRename(path, trimmed);
  };

  return (
    <input
      ref={inputRef}
      className="rename-input"
      style={centered ? { textAlign: 'center' } : undefined}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onBlur={finish}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Enter') finish();
        else if (e.key === 'Escape') {
          committedRef.current = true;
          cancelRename();
        }
      }}
    />
  );
};
