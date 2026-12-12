/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Data-driven workspace shell for Part 5 (outbox-next).
 * Renders any page array dynamically using Phase 1 vNext tokens.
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
  Presentation,
  Sparkles,
} from 'lucide-react';
import {
  VNextBlockSlot,
  VNextBlockTone,
  VNextPageDefinition,
  VNextPageIcon,
  VNextTopicConfig,
} from './types';

interface VNextWorkspaceProps {
  config: VNextTopicConfig;
  activePageId: string;
  theme: 'light' | 'dark';
  onSelectPage: (pageId: string) => void;
  onOpenSlideMode: () => void;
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

function getToneAccentStyle(tone: VNextBlockTone = 'default'): React.CSSProperties {
  switch (tone) {
    case 'accent':
      return {
        color: 'var(--vnext-accent)',
        backgroundColor: 'var(--vnext-accent-soft)',
      };
    case 'success':
      return {
        color: 'var(--vnext-sem-success)',
        backgroundColor: 'var(--vnext-sem-success-soft)',
      };
    case 'warn':
      return {
        color: 'var(--vnext-sem-warn)',
        backgroundColor: 'var(--vnext-sem-warn-soft)',
      };
    case 'danger':
      return {
        color: 'var(--vnext-sem-danger)',
        backgroundColor: 'var(--vnext-sem-danger-soft)',
      };
    case 'default':
    default:
      return {
        color: 'var(--vnext-ink-secondary)',
        backgroundColor: 'var(--vnext-bg-elevated)',
      };
  }
}

const BlockCard: React.FC<{ block: VNextBlockSlot }> = ({ block }) => (
  <article className="vnext-surface p-5 flex flex-col gap-3">
    <span
      className="vnext-mono self-start text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md"
      style={getToneAccentStyle(block.tone)}
    >
      {block.label}
    </span>
    <h3 className="text-base font-bold leading-snug" style={{ color: 'var(--vnext-ink-primary)' }}>
      {block.title}
    </h3>
    <p className="text-sm leading-relaxed" style={{ color: 'var(--vnext-ink-secondary)' }}>
      {block.description}
    </p>
    {block.codeHint && (
      <pre className="vnext-code-surface vnext-mono text-xs leading-relaxed p-3.5 overflow-x-auto mt-1">
        <code>{block.codeHint}</code>
      </pre>
    )}
  </article>
);

const PageLayoutBody: React.FC<{ page: VNextPageDefinition }> = ({ page }) => {
  if (page.layout === 'stage') {
    return (
      <div className="flex flex-col gap-5">
        {/* Main 16:9 Diagram Stage Placeholder (Phase 4) */}
        <section
          aria-label="Khung sân khấu sơ đồ"
          className="vnext-surface p-6 sm:p-8 min-h-[320px] flex flex-col items-center justify-center text-center gap-3"
          style={{
            borderStyle: 'dashed',
            borderColor: 'var(--vnext-accent-border)',
            backgroundImage:
              'radial-gradient(circle at 1px 1px, var(--vnext-border-subtle) 1px, transparent 0)',
            backgroundSize: '20px 20px',
          }}
        >
          <span
            className="vnext-mono text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-md"
            style={{
              color: 'var(--vnext-accent)',
              backgroundColor: 'var(--vnext-accent-soft)',
            }}
          >
            SVG Stage Slot · Thuần SVG (0 &lt;foreignObject&gt;)
          </span>
          <h3 className="text-lg font-bold" style={{ color: 'var(--vnext-ink-primary)' }}>
            Khu Vực Sơ Đồ Tương Tác (Phase 4)
          </h3>
          <p className="text-sm max-w-xl" style={{ color: 'var(--vnext-ink-secondary)' }}>
            Sân khấu dành riêng cho sơ đồ luồng kiến trúc với cỡ chữ tối thiểu 13–14px, hỗ trợ
            chạy từng bước và xuất SVG / PNG 2x.
          </p>
        </section>

        {/* Bottom Telemetry / Step Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {page.blocks.map((block) => (
            <BlockCard key={block.id} block={block} />
          ))}
        </div>
      </div>
    );
  }

  if (page.layout === 'split') {
    const compareBlocks = page.blocks.filter((b) => !b.codeHint);
    const codeBlocks = page.blocks.filter((b) => Boolean(b.codeHint));
    return (
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {compareBlocks.map((block) => (
            <BlockCard key={block.id} block={block} />
          ))}
        </div>
        {codeBlocks.map((block) => (
          <BlockCard key={block.id} block={block} />
        ))}
      </div>
    );
  }

  if (page.layout === 'code') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 flex flex-col gap-4">
          {page.blocks
            .filter((b) => Boolean(b.codeHint))
            .map((block) => (
              <BlockCard key={block.id} block={block} />
            ))}
        </div>
        <div className="lg:col-span-5 flex flex-col gap-4">
          {page.blocks
            .filter((b) => !b.codeHint)
            .map((block) => (
              <BlockCard key={block.id} block={block} />
            ))}
        </div>
      </div>
    );
  }

  // Default: 'overview'
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {page.blocks.map((block) => (
        <BlockCard key={block.id} block={block} />
      ))}
    </div>
  );
};

export const VNextWorkspace: React.FC<VNextWorkspaceProps> = ({
  config,
  activePageId,
  theme,
  onSelectPage,
  onOpenSlideMode,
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
      className="flex-1 w-full rounded-2xl p-5 sm:p-7 flex flex-col gap-6 transition-colors"
      style={{
        border: '1px solid var(--vnext-border-subtle)',
      }}
    >
      {/* Topic Header */}
      <header
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5"
        style={{ borderBottom: '1px solid var(--vnext-border-subtle)' }}
      >
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="vnext-mono text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md"
              style={{
                color: 'var(--vnext-accent)',
                backgroundColor: 'var(--vnext-accent-soft)',
              }}
            >
              Chủ đề {config.code} · {config.statusBadge}
            </span>
            <span className="vnext-mono text-xs" style={{ color: 'var(--vnext-ink-muted)' }}>
              {config.pages.length} page động (chưa chốt cố định)
            </span>
          </div>
          <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight leading-tight">
            {config.name}
          </h1>
          <p className="text-sm max-w-3xl" style={{ color: 'var(--vnext-ink-secondary)' }}>
            {config.tagline}
          </p>
        </div>

        <div className="shrink-0 flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSlideMode}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2"
            style={{
              backgroundColor: 'var(--vnext-accent)',
              color: 'var(--vnext-accent-contrast)',
            }}
          >
            <Presentation className="w-4 h-4 shrink-0" />
            <span>Mở Slide Mode</span>
          </button>
        </div>
      </header>

      {/* Dynamic Page Switcher Strip */}
      <nav aria-label="Chuyển nhanh trang Phần 5" className="flex flex-wrap items-center gap-2">
        {config.pages.map((page) => {
          const isCurrent = page.id === activePage.id;
          return (
            <button
              key={page.id}
              type="button"
              onClick={() => onSelectPage(page.id)}
              aria-current={isCurrent ? 'page' : undefined}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
              style={
                isCurrent
                  ? {
                      backgroundColor: 'var(--vnext-accent-soft)',
                      color: 'var(--vnext-accent)',
                      border: '1px solid var(--vnext-accent-border)',
                    }
                  : {
                      backgroundColor: 'var(--vnext-bg-surface)',
                      color: 'var(--vnext-ink-secondary)',
                      border: '1px solid var(--vnext-border-subtle)',
                    }
              }
            >
              {renderVNextPageIcon(page.icon, 'w-3.5 h-3.5 shrink-0')}
              <span>{page.shortTitle}</span>
            </button>
          );
        })}
      </nav>

      {/* Active Page Intro */}
      <section className="vnext-surface p-5 sm:p-6 space-y-2">
        <span
          className="vnext-mono text-[11px] font-semibold uppercase tracking-wider block"
          style={{ color: 'var(--vnext-accent)' }}
        >
          {activePage.eyebrow}
        </span>
        <h2 className="text-xl font-bold leading-snug">{activePage.title}</h2>
        <p className="text-sm max-w-3xl" style={{ color: 'var(--vnext-ink-secondary)' }}>
          {activePage.summary}
        </p>
      </section>

      {/* Active Page Dynamic Layout */}
      <PageLayoutBody page={activePage} />

      {/* Bottom Prev / Next Dynamic Page Footer */}
      <footer
        className="mt-auto pt-4 flex items-center justify-between gap-3"
        style={{ borderTop: '1px solid var(--vnext-border-subtle)' }}
      >
        <div>
          {prevPage && (
            <button
              type="button"
              onClick={() => onSelectPage(prevPage.id)}
              className="vnext-elevated inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold cursor-pointer hover:opacity-90"
              style={{ color: 'var(--vnext-ink-primary)' }}
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>{prevPage.shortTitle}</span>
            </button>
          )}
        </div>
        <span className="vnext-mono text-xs" style={{ color: 'var(--vnext-ink-muted)' }}>
          Trang {currentIndex + 1} / {config.pages.length}
        </span>
        <div>
          {nextPage && (
            <button
              type="button"
              onClick={() => onSelectPage(nextPage.id)}
              className="vnext-elevated inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold cursor-pointer hover:opacity-90"
              style={{ color: 'var(--vnext-ink-primary)' }}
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
