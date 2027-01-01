import React from 'react';
import { ChevronRight } from 'lucide-react';
import { useFinderStore } from '../store/useFinderStore';
import { getBreadcrumbs } from '../utils/format';
import { MacDriveSvg, MacFolderSvg } from './FileIcon';

export const PathBar: React.FC = () => {
  const activeTab = useFinderStore((s) => s.getActiveTab());
  const specialFolders = useFinderStore((s) => s.specialFolders);
  const lang = useFinderStore((s) => s.resolvedLang);
  const navigate = useFinderStore((s) => s.navigate);

  const crumbs = getBreadcrumbs(activeTab.path, specialFolders, lang);

  return (
    <div className="finder-pathbar">
      {crumbs.map((c, idx) => {
        const isLast = idx === crumbs.length - 1;
        return (
          <React.Fragment key={c.path}>
            {idx > 0 && <ChevronRight size={12} style={{ opacity: 0.45, flexShrink: 0 }} />}
            <span
              className={`pathbar-item${isLast ? ' current' : ''}`}
              onClick={() => !isLast && navigate(c.path)}
              onDoubleClick={() => navigate(c.path)}
            >
              {c.kind === 'drive' ? <MacDriveSvg size={14} /> : <MacFolderSvg size={14} />}
              <span>{c.label}</span>
            </span>
          </React.Fragment>
        );
      })}
    </div>
  );
};
