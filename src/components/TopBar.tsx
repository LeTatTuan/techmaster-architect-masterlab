/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SectionId, TopicId } from '../types/architecture';
import { COURSE_SECTIONS, COURSE_TOPICS } from './CourseSidebar';
import { Menu, Presentation, Sun, Moon, ChevronRight } from 'lucide-react';

interface TopBarProps {
  currentTopic: TopicId;
  activeSection: SectionId;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenMobileSidebar: () => void;
  onOpenSlideMode: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentTopic,
  activeSection,
  theme,
  onToggleTheme,
  onOpenMobileSidebar,
  onOpenSlideMode,
}) => {
  const topicMeta = COURSE_TOPICS.find((t) => t.id === currentTopic) || COURSE_TOPICS[0];
  const sectionMeta = COURSE_SECTIONS.find((s) => s.id === activeSection) || COURSE_SECTIONS[0];

  return (
    <header className="h-14 shrink-0 sticky top-0 z-20 flex items-center justify-between gap-4 px-4 sm:px-6 bg-white/95 dark:bg-[#080C16]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80 transition-colors">
      {/* Left Zone: Mobile Menu Trigger + Contextual Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Mở mục lục khóa học"
          className="lg:hidden p-2 -ml-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav
          aria-label="Đường dẫn hiện tại"
          className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0"
        >
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 hidden sm:inline shrink-0">
            Chủ đề {topicMeta.code}
          </span>
          <span className="text-slate-300 dark:text-slate-700 hidden sm:inline shrink-0">·</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
            {topicMeta.label}
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600 shrink-0" />
          <span className="text-slate-600 dark:text-slate-400 truncate hidden md:inline">
            {sectionMeta.label}
          </span>
          <span className="text-slate-600 dark:text-slate-400 truncate md:hidden">
            {sectionMeta.shortLabel}
          </span>
        </nav>
      </div>

      {/* Right Zone: Primary Slide Mode Action + Theme Toggle */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenSlideMode}
          className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-cyan-600 dark:bg-cyan-500 text-white dark:text-slate-950 hover:bg-cyan-500 dark:hover:bg-cyan-400 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#080C16]"
        >
          <Presentation className="w-3.5 h-3.5 shrink-0" />
          <span>Chế độ Slide</span>
          <span className="hidden sm:inline font-mono text-[11px] opacity-80 tabular-nums">
            · 8 trang
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
          aria-label={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
          className="p-2 rounded-lg text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-slate-700" />
          )}
        </button>
      </div>
    </header>
  );
};
