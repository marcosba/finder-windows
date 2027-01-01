import React, { useEffect, useState } from 'react';
import type { FileEntry } from '../types';

const thumbCache = new Map<string, string | null>();
const THUMB_EXTS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.svg', '.mp4', '.mov', '.mkv', '.webm']);

function getBadgeStyle(ext: string): { label: string; bg: string } {
  const e = ext.toLowerCase();
  if (e === '.pdf') return { label: 'PDF', bg: '#E53935' };
  if (e === '.doc' || e === '.docx') return { label: 'DOC', bg: '#1E88E5' };
  if (e === '.xls' || e === '.xlsx' || e === '.csv') return { label: 'XLS', bg: '#2E7D32' };
  if (e === '.ppt' || e === '.pptx') return { label: 'PPT', bg: '#E65100' };
  if (['.zip', '.rar', '.7z', '.tar', '.gz'].includes(e)) return { label: 'ZIP', bg: '#6D4C41' };
  if (['.js', '.jsx'].includes(e)) return { label: 'JS', bg: '#D4A017' };
  if (['.ts', '.tsx'].includes(e)) return { label: 'TS', bg: '#1976D2' };
  if (e === '.py') return { label: 'PY', bg: '#3776AB' };
  if (['.json', '.yaml', '.yml', '.xml', '.toml'].includes(e)) return { label: 'CFG', bg: '#546E7A' };
  if (['.html', '.htm'].includes(e)) return { label: 'HTML', bg: '#E44D26' };
  if (['.css', '.scss'].includes(e)) return { label: 'CSS', bg: '#2965F1' };
  if (['.mp4', '.mov', '.mkv', '.avi', '.webm'].includes(e)) return { label: 'VID', bg: '#8E24AA' };
  if (['.mp3', '.wav', '.flac', '.m4a', '.ogg'].includes(e)) return { label: 'AUD', bg: '#D81B60' };
  if (['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.bmp'].includes(e)) return { label: 'IMG', bg: '#00897B' };
  if (['.exe', '.msi', '.bat', '.cmd'].includes(e)) return { label: 'APP', bg: '#3949AB' };
  if (e === '.md' || e === '.txt') return { label: 'TXT', bg: '#607D8B' };
  const clean = e.replace('.', '').toUpperCase().slice(0, 4);
  return { label: clean || 'FILE', bg: '#78909C' };
}

export const MacFolderSvg: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" style={{ flexShrink: 0 }}>
    <defs>
      <linearGradient id="macFolderBack" x1="0" y1="8" x2="0" y2="54" gradientUnits="userSpaceOnUse">
        <stop stopColor="#5BB6F9" />
        <stop offset="1" stopColor="#2D8AE6" />
      </linearGradient>
      <linearGradient id="macFolderFront" x1="0" y1="18" x2="0" y2="56" gradientUnits="userSpaceOnUse">
        <stop stopColor="#7AD0FF" />
        <stop offset="1" stopColor="#3B99FC" />
      </linearGradient>
    </defs>
    <path
      d="M6 15C6 11.6863 8.68629 9 12 9H24.2C26.1 9 27.88 9.9 29 11.4L31.4 14.6H52C55.3137 14.6 58 17.2863 58 20.6V48C58 51.3137 55.3137 54 52 54H12C8.68629 54 6 51.3137 6 48V15Z"
      fill="url(#macFolderBack)"
    />
    <rect x="6" y="18" width="52" height="36" rx="6" fill="url(#macFolderFront)" />
    <path d="M6 23H58" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
  </svg>
);

export const MacDriveSvg: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" style={{ flexShrink: 0 }}>
    <defs>
      <linearGradient id="macDriveBody" x1="0" y1="12" x2="0" y2="52" gradientUnits="userSpaceOnUse">
        <stop stopColor="#E5E7EB" />
        <stop offset="1" stopColor="#AEB4BE" />
      </linearGradient>
    </defs>
    <rect x="10" y="12" width="44" height="40" rx="7" fill="url(#macDriveBody)" stroke="#8E95A0" strokeWidth="1.2" />
    <rect x="10" y="40" width="44" height="12" rx="4" fill="#9AA0AA" />
    <circle cx="46" cy="46" r="2.2" fill="#34C759" />
    <rect x="16" y="45" width="16" height="2.2" rx="1" fill="#636870" />
  </svg>
);

const MacDocSvg: React.FC<{ size: number; ext: string }> = ({ size, ext }) => {
  const badge = getBadgeStyle(ext);
  const showBadge = size >= 28;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" style={{ flexShrink: 0 }}>
      <defs>
        <linearGradient id="macPage" x1="0" y1="6" x2="0" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#EBEEF2" />
        </linearGradient>
      </defs>
      <path
        d="M14 10C14 7.79086 15.7909 6 18 6H39L50 17V54C50 56.2091 48.2091 58 46 58H18C15.7909 58 14 56.2091 14 54V10Z"
        fill="url(#macPage)"
        stroke="#C5CAD2"
        strokeWidth="1.4"
      />
      <path d="M39 6V15C39 16.1046 39.8954 17 41 17H50" fill="#DDE2E8" stroke="#C5CAD2" strokeWidth="1.2" />
      {showBadge ? (
        <>
          <rect x="17" y="34" width="30" height="15" rx="3.5" fill={badge.bg} />
          <text
            x="32"
            y="44.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="9.5"
            fontWeight="700"
            fontFamily="system-ui, sans-serif"
          >
            {badge.label}
          </text>
        </>
      ) : (
        <rect x="19" y="32" width="26" height="10" rx="2.5" fill={badge.bg} />
      )}
    </svg>
  );
};

interface FileIconProps {
  entry: FileEntry;
  size: number;
  withThumbnail?: boolean;
}

export const FileIcon: React.FC<FileIconProps> = React.memo(({ entry, size, withThumbnail = false }) => {
  const canThumb = withThumbnail && !entry.isDirectory && THUMB_EXTS.has(entry.extension.toLowerCase());
  const [thumb, setThumb] = useState<string | null>(() =>
    canThumb && thumbCache.has(entry.path) ? thumbCache.get(entry.path)! : null
  );

  useEffect(() => {
    if (!canThumb) return;
    if (thumbCache.has(entry.path)) {
      setThumb(thumbCache.get(entry.path)!);
      return;
    }
    let cancelled = false;
    window.finder.getThumbnail(entry.path).then((url) => {
      if (thumbCache.size > 400) thumbCache.clear();
      thumbCache.set(entry.path, url);
      if (!cancelled) setThumb(url);
    });
    return () => {
      cancelled = true;
    };
  }, [canThumb, entry.path]);

  if (entry.driveInfo) return <MacDriveSvg size={size} />;
  if (entry.isDirectory) return <MacFolderSvg size={size} />;
  if (thumb) {
    return (
      <img
        src={thumb}
        alt=""
        draggable={false}
        style={{
          width: size,
          height: size,
          objectFit: 'contain',
          borderRadius: 4,
          boxShadow: '0 1px 4px rgba(0,0,0,0.18)',
          flexShrink: 0
        }}
      />
    );
  }
  return <MacDocSvg size={size} ext={entry.extension} />;
});
