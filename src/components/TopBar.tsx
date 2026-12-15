/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SectionId, TopicId } from '../types/architecture';
import { AppViewMode } from '../utils/url-state';
import { Menu, Presentation, Sun, Moon, Search } from 'lucide-react';

export const APP_NAV_TABS: { id: AppViewMode; label: string; shortLabel: string }[] = [
  { id: 'learn', label: 'Học', shortLabel: 'Học' },
  { id: 'practice', label: 'Thực hành', shortLabel: 'Thực hành' },
  { id: 'blueprints', label: 'Kiến trúc mẫu', shortLabel: 'Kiến trúc' },
  { id: 'cheatsheets', label: 'Tra cứu', shortLabel: 'Tra cứu' },
];

interface TopBarProps {
  currentTopic: TopicId;
  activeSection: SectionId;
  activeView?: AppViewMode;
  theme: 'light' | 'dark';
  slideCount?: number;
  onSelectView?: (view: AppViewMode) => void;
  onOpenSearch?: () => void;
  onToggleTheme: () => void;
  onOpenMobileSidebar: () => void;
  onOpenSlideMode: () => void;
}

/** Pure-SVG 3-node isometric brand mark (zero foreignObject) */
const BrandLogoMark: React.FC = () => (
  <svg
    width="26"
    height="26"
    viewBox="0 0 28 28"
    fill="none"
    aria-hidden="true"
    className="shrink-0 drop-shadow-[1px_1.5px_0_var(--a-logo-drop)]"
  >
    <path
      d="M14 3.5L23 8.2V13.4L14 18.1L5 13.4V8.2L14 3.5Z"
      fill="var(--green)"
      stroke="var(--stroke)"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path
      d="M5 13.4L14 18.1L23 13.4"
      stroke="var(--stroke)"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M5 17.5L14 22.2L23 17.5"
      stroke="var(--stroke)"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="14" cy="10.4" r="2.2" fill="var(--ink)" />
  </svg>
);

export const TopBar: React.FC<TopBarProps> = ({
  currentTopic,
  activeView = 'learn',
  theme,
  slideCount,
  onSelectView,
  onOpenSearch,
  onToggleTheme,
  onOpenMobileSidebar,
  onOpenSlideMode,
}) => {
  const totalSlideCount = slideCount ?? (currentTopic === 'outbox-v2' ? 10 : 8);

  return (
    <header
      className="h-[54px] shrink-0 sticky top-0 z-30 flex items-center justify-between gap-1.5 sm:gap-4 px-2.5 sm:px-4 xl:px-[22px] border-b border-[var(--line-strong)] text-[var(--ink)] transition-colors"
      style={{
        backgroundImage: 'linear-gradient(180deg, var(--a-bar-top), transparent)',
        backgroundColor: 'var(--paper)',
      }}
    >
      {/* Left: Mobile/Tablet Menu Trigger + Brand */}
      <div className="flex items-center gap-2.5 min-w-0 shrink-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Mở mục lục khóa học"
          className="group xl:hidden tactile-ghost w-[36px] h-[36px] rounded-[9px] flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
        >
          <Menu className="w-[18px] h-[18px] transition-transform duration-200 group-hover:-rotate-12" />
        </button>

        <button
          type="button"
          onClick={() => onSelectView?.('learn')}
          className="group flex items-center gap-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] rounded-[8px]"
        >
          <BrandLogoMark />
          <span className="text-[14.5px] sm:text-[18px] font-extrabold tracking-[-0.025em] leading-[1.05] text-[var(--ink)] whitespace-nowrap">
            TechMaster <span className="tactile-brand-mark">Architect</span>
          </span>
        </button>
      </div>

      {/* Center: 4 Mode Tabs (Desktop >= 1200px) */}
      <nav
        aria-label="Chế độ học tập"
        className="hidden xl:flex items-center gap-2.5 shrink-0"
      >
        {APP_NAV_TABS.map((tab) => {
          const isActive = activeView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectView?.(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={
                isActive
                  ? 'tactile-pop h-[34px] px-5 text-[13.5px] font-bold flex items-center whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]'
                  : 'h-[34px] px-3.5 rounded-[8px] text-[13.5px] font-semibold text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] flex items-center whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]'
              }
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Right: Command Palette Search + Slide Keynote + Theme Toggle */}
      <div className="flex items-center gap-2 shrink-0">
        {onOpenSearch && (
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Tìm kiếm nhanh bài học và thuật ngữ (Ctrl+K)"
            className="h-[36px] sm:h-[34px] w-[36px] sm:w-[220px] lg:w-[270px] rounded-[9px] border-[1.3px] border-[var(--line-input)] bg-[var(--a-input-bg)] hover:bg-[var(--a-input-hover)] hover:border-[var(--line-input-hover)] px-0 sm:px-3 flex items-center justify-center sm:justify-between gap-2 text-xs text-[var(--muted)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
              <span className="hidden sm:inline truncate">Tìm bài học, thuật ngữ…</span>
            </span>
            <kbd className="tactile-kbd kbd-hint hidden sm:inline-flex shrink-0">Ctrl K</kbd>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSlideMode}
          aria-label={`Mở chế độ Slide Keynote (${totalSlideCount} trang)`}
          title={`Slide Keynote · ${totalSlideCount} trang`}
          className="tactile-ghost h-[34px] w-[34px] sm:w-auto px-0 sm:px-3.5 text-xs flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
        >
          <Presentation className="w-3.5 h-3.5 shrink-0 text-[var(--green-ink)] dark:text-[var(--green-3)]" />
          <span className="hidden sm:inline">Slide Keynote</span>
          <span className="hidden lg:inline font-mono text-[11px] text-[var(--muted)] tabular-nums">
            · {totalSlideCount}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
          aria-label={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
          className={`group w-[34px] h-[34px] rounded-[9px] flex items-center justify-center shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] ${
            theme === 'dark'
              ? 'bg-[var(--green)] border-[1.3px] border-[var(--green-3)] text-[var(--green-3)]'
              : 'tactile-ghost text-[var(--ink)]'
          }`}
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 transition-transform duration-200 group-hover:-rotate-[18deg]" />
          ) : (
            <Moon className="w-4 h-4 transition-transform duration-200 group-hover:-rotate-[18deg]" />
          )}
        </button>
      </div>
    </header>
  );
};
