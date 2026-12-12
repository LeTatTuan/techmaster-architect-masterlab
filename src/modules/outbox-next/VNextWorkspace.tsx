/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Clean, zero-duplication workspace for Part 5 (outbox-next), powered by componentv2.
 * Navigation lives in V2Sidebar (tree) and V2TopBar (single 52px header).
 */

import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Code2,
  Columns2,
  Compass,
  Layers,
  Sparkles,
} from 'lucide-react';
import { V2PageRenderer } from '../../components/componentv2';
import { VNextPageIcon, VNextTopicConfig } from './types';

interface VNextWorkspaceProps {
  config: VNextTopicConfig;
  activePageId: string;
  theme: 'light' | 'dark';
  onSelectPage: (pageId: string) => void;
}

export function renderVNextPageIcon(icon: VNextPageIcon, className = 'w-4 h-4') {
  switch (icon) {
    case 'compass':
      return <Compass className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'columns':
      return <Columns2 className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'sparkles':
    default:
      return <Sparkles className={className} />;
  }
}

export const VNextWorkspace: React.FC<VNextWorkspaceProps> = ({
  config,
  activePageId,
  theme,
  onSelectPage,
}) => {
  const currentIndex = Math.max(
    0,
    config.pages.findIndex((p) => p.id === activePageId)
  );
  const activePage = config.pages[currentIndex] ?? config.pages[0];
  const prevPage = currentIndex > 0 ? config.pages[currentIndex - 1] : null;
  const nextPage =
    currentIndex < config.pages.length - 1 ? config.pages[currentIndex + 1] : null;

  return (
    <div
      data-vnext-theme={theme}
      className="flex-1 w-full flex flex-col gap-8 transition-colors"
      style={{ backgroundColor: 'transparent' }}
    >
      {/* Direct into Active Page Content (no duplicate header or tab bar) */}
      <V2PageRenderer
        page={activePage}
        glossary={config.glossary}
        isDark={theme === 'dark'}
      />

      {/* Quiet Bottom Pagination */}
      <footer
        className="mt-auto pt-5 flex items-center justify-between gap-3"
        style={{ borderTop: '1px solid var(--vnext-border-subtle)' }}
      >
        <div>
          {prevPage && (
            <button
              type="button"
              onClick={() => onSelectPage(prevPage.id)}
              className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer hover:opacity-80 transition-opacity"
              style={{ color: 'var(--vnext-ink-primary)' }}
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>{prevPage.shortTitle}</span>
            </button>
          )}
        </div>

        <span className="vnext-mono text-xs" style={{ color: 'var(--vnext-ink-muted)' }}>
          {String(currentIndex + 1).padStart(2, '0')} / {String(config.pages.length).padStart(2, '0')}
        </span>

        <div>
          {nextPage && (
            <button
              type="button"
              onClick={() => onSelectPage(nextPage.id)}
              className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer hover:opacity-80 transition-opacity"
              style={{ color: 'var(--vnext-accent)' }}
            >
              <span>{nextPage.shortTitle}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};
