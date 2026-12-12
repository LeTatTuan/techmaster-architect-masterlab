/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { SectionId, TopicId } from '../types/architecture';
import { VNextPageDefinition, renderVNextPageIcon } from '../modules/outbox-next';
import {
  DatabaseZap,
  Network,
  GitFork,
  MailCheck,
  Sparkles,
  Compass,
  Cpu,
  Workflow,
  Briefcase,
  BookMarked,
  Milestone,
  Code2,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  CheckCircle2,
  Presentation,
  X,
} from 'lucide-react';

export interface CourseSectionMeta {
  id: SectionId;
  number: string;
  label: string;
  shortLabel: string;
}

export interface CourseTopicMeta {
  id: TopicId;
  code: string;
  label: string;
  shortLabel: string;
  accentText: string;
  accentBg: string;
}

export const COURSE_TOPICS: CourseTopicMeta[] = [
  {
    id: 'caching',
    code: '01',
    label: 'Caching & Tracking',
    shortLabel: 'Caching',
    accentText: 'text-cyan-600 dark:text-cyan-400',
    accentBg: 'bg-cyan-500/12 dark:bg-cyan-500/15',
  },
  {
    id: 'grpc',
    code: '02',
    label: 'gRPC Topology',
    shortLabel: 'gRPC',
    accentText: 'text-violet-600 dark:text-violet-400',
    accentBg: 'bg-violet-500/12 dark:bg-violet-500/15',
  },
  {
    id: 'saga',
    code: '03',
    label: 'Saga Pattern',
    shortLabel: 'Saga',
    accentText: 'text-emerald-600 dark:text-emerald-400',
    accentBg: 'bg-emerald-500/12 dark:bg-emerald-500/15',
  },
  {
    id: 'outbox',
    code: '04',
    label: 'Outbox & JetStream',
    shortLabel: 'Outbox',
    accentText: 'text-amber-600 dark:text-amber-400',
    accentBg: 'bg-amber-500/12 dark:bg-amber-500/15',
  },
  {
    id: 'outbox-v2',
    code: '04b',
    label: 'Outbox v2 · Talk 10 phút',
    shortLabel: 'Outbox v2',
    accentText: 'text-amber-600 dark:text-amber-400',
    accentBg: 'bg-amber-500/12 dark:bg-amber-500/15',
  },
  {
    id: 'outbox-next',
    code: '05',
    label: 'Outbox · Bản mới (vNext)',
    shortLabel: 'Outbox vNext',
    accentText: 'text-cyan-600 dark:text-cyan-400',
    accentBg: 'bg-cyan-500/12 dark:bg-cyan-500/15',
  },
];

export const HIDDEN_SIDEBAR_TOPICS: ReadonlySet<TopicId> = new Set<TopicId>([
  'outbox',
  'outbox-v2',
]);

export const VISIBLE_COURSE_TOPICS: CourseTopicMeta[] = COURSE_TOPICS.filter(
  (t) => !HIDDEN_SIDEBAR_TOPICS.has(t.id)
);

export const COURSE_SECTIONS: CourseSectionMeta[] = [
  { id: 'evolution', number: '1', label: '1. Lý Do & Tiến Hóa', shortLabel: 'Lý Do & Tiến Hóa' },
  { id: 'primitives', number: '2', label: '2. Kiến Trúc & Sandbox', shortLabel: 'Kiến Trúc & Sandbox' },
  { id: 'sequence_contracts', number: '3', label: '3. Sequence & Contracts', shortLabel: 'Sequence & Contracts' },
  { id: 'case_studies', number: '4', label: '4. Case Studies', shortLabel: 'Case Studies' },
  { id: 'glossary', number: '5', label: '5. Từ Điển Keywords', shortLabel: 'Từ Điển Keywords' },
  { id: 'roadmap', number: '6', label: '6. Lộ Trình Kiến Trúc', shortLabel: 'Lộ Trình Kiến Trúc' },
  { id: 'code_lab_quiz', number: '7', label: '7. Code Lab & Quiz', shortLabel: 'Code Lab & Quiz' },
];

function renderTopicIcon(topicId: TopicId, className = 'w-4 h-4') {
  switch (topicId) {
    case 'caching':
      return <DatabaseZap className={className} />;
    case 'grpc':
      return <Network className={className} />;
    case 'saga':
      return <GitFork className={className} />;
    case 'outbox-v2':
      return <Presentation className={className} />;
    case 'outbox-next':
      return <Sparkles className={className} />;
    case 'outbox':
    default:
      return <MailCheck className={className} />;
  }
}

function renderSectionIcon(sectionId: SectionId, className = 'w-3.5 h-3.5') {
  switch (sectionId) {
    case 'evolution':
      return <Compass className={className} />;
    case 'primitives':
      return <Cpu className={className} />;
    case 'sequence_contracts':
      return <Workflow className={className} />;
    case 'case_studies':
      return <Briefcase className={className} />;
    case 'glossary':
      return <BookMarked className={className} />;
    case 'roadmap':
      return <Milestone className={className} />;
    case 'code_lab_quiz':
    default:
      return <Code2 className={className} />;
  }
}

interface CourseSidebarProps {
  currentTopic: TopicId;
  activeSection: SectionId;
  visitedSections: Record<TopicId, SectionId[]>;
  vnextPages?: VNextPageDefinition[];
  activeVNextPageId?: string;
  visitedVNextPages?: string[];
  isCollapsed: boolean;
  isMobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onSelectTopicAndSection: (topic: TopicId, section?: SectionId) => void;
  onSelectVNextPage?: (pageId: string) => void;
  onOpenSlideMode: () => void;
}

export const CourseSidebar: React.FC<CourseSidebarProps> = ({
  currentTopic,
  activeSection,
  visitedSections,
  vnextPages = [],
  activeVNextPageId,
  visitedVNextPages = [],
  isCollapsed,
  isMobileOpen,
  onToggleCollapse,
  onCloseMobile,
  onSelectTopicAndSection,
  onSelectVNextPage,
  onOpenSlideMode,
}) => {
  // Close mobile drawer on Escape
  useEffect(() => {
    if (!isMobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const totalSlots = VISIBLE_COURSE_TOPICS.reduce(
    (sum, t) => sum + (t.id === 'outbox-next' ? vnextPages.length : COURSE_SECTIONS.length),
    0
  );
  const totalVisited = VISIBLE_COURSE_TOPICS.reduce(
    (sum, t) =>
      sum +
      (t.id === 'outbox-next'
        ? visitedVNextPages.length
        : visitedSections[t.id]?.length || 0),
    0
  );
  const progressPct = totalSlots > 0 ? Math.round((totalVisited / totalSlots) * 100) : 0;
  const isTactile = currentTopic === 'outbox-v2';

  const handleNavigate = (topic: TopicId, section?: SectionId) => {
    onSelectTopicAndSection(topic, section);
    onCloseMobile();
  };

  const handleNavigateVNextPage = (pageId: string) => {
    if (currentTopic !== 'outbox-next') {
      onSelectTopicAndSection('outbox-next');
    }
    onSelectVNextPage?.(pageId);
    onCloseMobile();
  };

  const renderSidebarContent = (compact: boolean, isMobileDrawer: boolean) => (
    <div
      className={
        isTactile
          ? 'flex flex-col h-full bg-[var(--paper)] border-r border-[var(--line-strong)] text-[var(--ink)] select-none transition-colors'
          : 'flex flex-col h-full bg-white dark:bg-[#080C16] border-r border-slate-200 dark:border-slate-800/80 select-none'
      }
    >
      {/* Sidebar Header: Brand + Collapse / Close */}
      <div
        className={`${
          isTactile
            ? 'h-[54px] shrink-0 flex items-center border-b border-[var(--line-strong)]'
            : 'h-14 shrink-0 flex items-center border-b border-slate-200 dark:border-slate-800/80'
        } ${compact ? 'justify-center px-2' : 'justify-between px-4'}`}
      >
        {!compact && (
          <div className="flex items-center gap-2.5 min-w-0">
            {isTactile ? (
              <>
                <div className="w-8 h-8 rounded-[8px] bg-[var(--ink)] text-[var(--paper)] border-[1.5px] border-[var(--stroke)] shadow-[1.5px_2px_0_var(--drop-2)] flex items-center justify-center shrink-0">
                  <span className="font-bold text-xs font-mono tracking-tighter">TM</span>
                </div>
                <div className="min-w-0">
                  <span className="text-[13.5px] font-extrabold tracking-tight text-[var(--ink)] block leading-tight truncate">
                    TechMaster <span className="tactile-term">Architect</span>
                  </span>
                  <span className="text-[10px] text-[var(--muted)] font-mono tracking-wider block truncate mt-0.5">
                    SYSTEM DESIGN LAB
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shrink-0">
                  <span className="font-bold text-slate-950 text-xs font-mono tracking-tighter">
                    TM
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 font-display block leading-tight truncate">
                    TechMaster Architect
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono tracking-wider block truncate">
                    SYSTEM DESIGN LAB
                  </span>
                </div>
              </>
            )}
          </div>
        )}

        {isMobileDrawer ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Đóng mục lục"
            className={
              isTactile
                ? 'tactile-ghost w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]'
                : 'p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500'
            }
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={compact ? 'Mở rộng thanh mục lục' : 'Thu gọn thanh mục lục'}
            aria-label={compact ? 'Mở rộng thanh mục lục' : 'Thu gọn thanh mục lục'}
            className={
              isTactile
                ? 'tactile-ghost w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]'
                : 'p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500'
            }
          >
            {compact ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {/* Course Navigation Tree */}
      <nav
        aria-label="Mục lục khóa học kiến trúc hệ thống"
        className={`flex-1 overflow-y-auto ${compact ? 'px-2 py-3 space-y-3' : 'px-3 py-4 space-y-2'}`}
      >
        {!compact && (
          <div className="px-2 pb-1 flex items-center justify-between">
            <span
              className={
                isTactile
                  ? 'text-[10.5px] font-mono uppercase tracking-wider text-[var(--muted)] font-bold'
                  : 'text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold'
              }
            >
              Giáo Trình · {VISIBLE_COURSE_TOPICS.length} Chủ Đề
            </span>
            <span
              className={
                isTactile
                  ? 'text-[11px] font-mono tabular-nums font-semibold text-[var(--muted)]'
                  : 'text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400'
              }
            >
              {totalVisited}/{totalSlots}
            </span>
          </div>
        )}

        {compact ? (
          /* Collapsed Icon Rail Mode */
          <>
            <div
              className={`space-y-1.5 pb-3 border-b ${
                isTactile
                  ? 'border-[var(--line-strong)]'
                  : 'border-slate-200 dark:border-slate-800/80'
              }`}
            >
              {VISIBLE_COURSE_TOPICS.map((topic) => {
                const isActiveTopic = currentTopic === topic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => handleNavigate(topic.id)}
                    title={`${topic.code} ${topic.label}`}
                    aria-label={`${topic.code} ${topic.label}`}
                    aria-current={isActiveTopic ? 'page' : undefined}
                    className={
                      isTactile
                        ? isActiveTopic
                          ? 'tactile-pop w-full h-10 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]'
                          : 'w-full h-10 rounded-[8px] flex items-center justify-center text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] border border-transparent transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]'
                        : `w-full h-10 rounded-lg flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                            isActiveTopic
                              ? `${topic.accentBg} ${topic.accentText} border border-cyan-500/30`
                              : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
                          }`
                    }
                  >
                    {renderTopicIcon(topic.id, 'w-4 h-4')}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1">
              {currentTopic === 'outbox-next'
                ? vnextPages.map((page) => {
                    const isActivePage = activeVNextPageId === page.id;
                    const isVisited = visitedVNextPages.includes(page.id);
                    return (
                      <button
                        key={page.id}
                        type="button"
                        onClick={() => handleNavigateVNextPage(page.id)}
                        title={page.title}
                        aria-label={page.title}
                        aria-current={isActivePage ? 'step' : undefined}
                        className={`relative w-full h-9 rounded-lg flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                          isActivePage
                            ? 'bg-cyan-500/15 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/35'
                            : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-200 border border-transparent'
                        }`}
                      >
                        {renderVNextPageIcon(page.icon, 'w-4 h-4')}
                        {isVisited && !isActivePage && (
                          <span
                            aria-hidden="true"
                            className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500"
                          />
                        )}
                      </button>
                    );
                  })
                : COURSE_SECTIONS.map((sec) => {
                const isActiveSec = activeSection === sec.id;
                const isVisited = visitedSections[currentTopic]?.includes(sec.id);
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => handleNavigate(currentTopic, sec.id)}
                    title={sec.label}
                    aria-label={sec.label}
                    aria-current={isActiveSec ? 'step' : undefined}
                    className={
                      isTactile
                        ? isActiveSec
                          ? 'tactile-pop relative w-full h-9 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]'
                          : 'relative w-full h-9 rounded-[8px] flex items-center justify-center text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] border border-transparent transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]'
                        : `relative w-full h-9 rounded-lg flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                            isActiveSec
                              ? 'bg-cyan-500/15 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/35'
                              : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-200 border border-transparent'
                          }`
                    }
                  >
                    {renderSectionIcon(sec.id, 'w-4 h-4')}
                    {isVisited && !isActiveSec && (
                      <span
                        aria-hidden="true"
                        className={`absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${
                          isTactile ? 'bg-[var(--green-ink)]' : 'bg-emerald-500'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          /* Expanded Tree Mode */
          <div className="space-y-1.5">
            {VISIBLE_COURSE_TOPICS.map((topic) => {
              const isExpanded = currentTopic === topic.id;
              const isVNextTopic = topic.id === 'outbox-next';
              const visitedCount = isVNextTopic
                ? visitedVNextPages.length
                : visitedSections[topic.id]?.length || 0;
              const topicTotalCount = isVNextTopic ? vnextPages.length : COURSE_SECTIONS.length;

              return (
                <div
                  key={topic.id}
                  className={
                    isTactile
                      ? `rounded-[12px] border transition-colors ${
                          isExpanded
                            ? 'bg-[var(--paper-2)] border-[var(--line)] p-1'
                            : 'bg-transparent border-transparent'
                        }`
                      : `rounded-xl border transition-colors ${
                          isExpanded
                            ? 'bg-slate-50/90 dark:bg-[#0D1322] border-slate-200 dark:border-slate-800'
                            : 'bg-transparent border-transparent'
                        }`
                  }
                >
                  {/* Topic Branch Header */}
                  <button
                    type="button"
                    onClick={() => handleNavigate(topic.id)}
                    aria-expanded={isExpanded}
                    className={
                      isTactile
                        ? isExpanded
                          ? 'tactile-pop w-full flex items-center justify-between gap-2 px-2.5 py-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]'
                          : 'w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[10px] text-left text-[var(--ink-2)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]'
                        : `w-full flex items-center justify-between gap-2 px-2.5 py-2.5 rounded-xl text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                            isExpanded
                              ? 'text-slate-900 dark:text-slate-100'
                              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100'
                          }`
                    }
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={
                          isTactile
                            ? `w-7 h-7 rounded-[7px] flex items-center justify-center shrink-0 ${
                                isExpanded
                                  ? 'bg-[var(--surface-elevated)]/80 border border-[var(--stroke-2)]/30'
                                  : 'bg-[var(--surface-elevated)] border border-[var(--line-strong)] text-[var(--muted)]'
                              }`
                            : `w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                isExpanded
                                  ? `${topic.accentBg} ${topic.accentText}`
                                  : 'bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400'
                              }`
                        }
                      >
                        {renderTopicIcon(topic.id, 'w-4 h-4')}
                      </span>
                      <div className="min-w-0">
                        <span
                          className={
                            isTactile
                              ? `text-[10px] font-mono uppercase tracking-wider block leading-none mb-0.5 ${
                                  isExpanded ? 'opacity-80' : 'text-[var(--muted)]'
                                }`
                              : 'text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 block leading-none mb-0.5'
                          }
                        >
                          Chủ đề {topic.code}
                        </span>
                        <span
                          className={`text-xs block truncate ${
                            isTactile && isExpanded ? 'font-bold' : 'font-semibold'
                          }`}
                        >
                          {topic.label}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={
                          isTactile
                            ? `text-[11px] font-mono tabular-nums ${
                                isExpanded ? 'opacity-85 font-bold' : 'text-[var(--muted-2)]'
                              }`
                            : 'text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400'
                        }
                      >
                        {visitedCount}/{topicTotalCount}
                      </span>
                      {isExpanded ? (
                        <ChevronDown
                          className={`w-3.5 h-3.5 ${
                            isTactile ? 'opacity-80' : 'text-slate-400'
                          }`}
                        />
                      ) : (
                        <ChevronRight
                          className={`w-3.5 h-3.5 ${
                            isTactile ? 'text-[var(--muted-2)]' : 'text-slate-400'
                          }`}
                        />
                      )}
                    </div>
                  </button>

                  {/* Nested Sub-Sections (Dynamic Pages for vNext, 7 Core Sections for Legacy) */}
                  {isExpanded && (
                    <div
                      className={
                        isTactile
                          ? 'ml-4 pl-2.5 pr-1 pb-1.5 pt-2 mt-1 border-l border-[var(--line-tree)] space-y-1'
                          : isVNextTopic
                          ? 'ml-5 pl-2.5 pr-2 pb-2 pt-1 border-l border-slate-200 dark:border-slate-800 space-y-0.5'
                          : 'px-2 pb-2 pt-0.5 space-y-0.5'
                      }
                    >
                      {isVNextTopic
                        ? vnextPages.map((page) => {
                            const isActivePage = activeVNextPageId === page.id;
                            const isVisited = visitedVNextPages.includes(page.id);
                            return (
                              <button
                                key={page.id}
                                type="button"
                                onClick={() => handleNavigateVNextPage(page.id)}
                                aria-current={isActivePage ? 'page' : undefined}
                                className={`relative before:content-[''] before:absolute before:-left-2.5 before:top-1/2 before:w-2.5 before:h-px before:bg-slate-200 dark:before:bg-slate-800 w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                                  isActivePage
                                    ? 'bg-cyan-500/12 dark:bg-cyan-500/18 text-cyan-800 dark:text-cyan-200 font-semibold border border-cyan-500/30'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 border border-transparent'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className={`font-mono text-[10px] shrink-0 ${
                                      isActivePage
                                        ? 'text-cyan-600 dark:text-cyan-400'
                                        : 'text-slate-400 dark:text-slate-500'
                                    }`}
                                  >
                                    {page.order}
                                  </span>
                                  <span className="truncate">{page.shortTitle}</span>
                                </div>
                                {isVisited && (
                                  <CheckCircle2
                                    aria-label="Đã xem"
                                    className={`w-3.5 h-3.5 shrink-0 ${
                                      isActivePage
                                        ? 'text-cyan-600 dark:text-cyan-400'
                                        : 'text-emerald-600 dark:text-emerald-400'
                                    }`}
                                  />
                                )}
                              </button>
                            );
                          })
                        : COURSE_SECTIONS.map((sec) => {
                        const isActiveSec = activeSection === sec.id;
                        const isVisited = visitedSections[topic.id]?.includes(sec.id);

                        return (
                          <button
                            key={sec.id}
                            type="button"
                            onClick={() => handleNavigate(topic.id, sec.id)}
                            aria-current={isActiveSec ? 'page' : undefined}
                            className={
                              isTactile
                                ? isActiveSec
                                  ? "relative before:content-[''] before:absolute before:-left-2.5 before:top-1/2 before:w-2.5 before:h-px before:bg-[var(--line-tree)] tactile-pop w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
                                  : "relative before:content-[''] before:absolute before:-left-2.5 before:top-1/2 before:w-2.5 before:h-px before:bg-[var(--line-tree)] w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[8px] text-xs font-medium text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] hover:underline underline-offset-[3px] border border-transparent transition-colors text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
                                : `w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                                    isActiveSec
                                      ? 'bg-cyan-500/12 dark:bg-cyan-500/18 text-cyan-800 dark:text-cyan-200 font-semibold border border-cyan-500/30'
                                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 border border-transparent'
                                  }`
                            }
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={
                                  isTactile
                                    ? isActiveSec
                                      ? 'shrink-0 opacity-90'
                                      : 'text-[var(--muted)] shrink-0'
                                    : isActiveSec
                                      ? 'text-cyan-600 dark:text-cyan-400 shrink-0'
                                      : 'text-slate-400 dark:text-slate-500 shrink-0'
                                }
                              >
                                {renderSectionIcon(sec.id, 'w-3.5 h-3.5')}
                              </span>
                              <span className="truncate">{sec.label}</span>
                            </div>

                            {isVisited && (
                              <CheckCircle2
                                aria-label="Đã xem"
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isTactile
                                    ? 'text-[var(--green-ink)]'
                                    : isActiveSec
                                      ? 'text-cyan-600 dark:text-cyan-400'
                                      : 'text-emerald-600 dark:text-emerald-400'
                                }`}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </nav>

      {/* Sidebar Footer: Progress + Slide Shortcut */}
      <div
        className={`shrink-0 border-t ${
          isTactile
            ? 'border-[var(--line-strong)]'
            : 'border-slate-200 dark:border-slate-800/80'
        } ${compact ? 'p-2 flex flex-col items-center gap-2' : 'p-3.5 space-y-3'}`}
      >
        {compact ? (
          <button
            type="button"
            onClick={() => {
              onOpenSlideMode();
              onCloseMobile();
            }}
            title="Mở Chế độ Slide trình chiếu"
            aria-label="Mở Chế độ Slide trình chiếu"
            className={
              isTactile
                ? 'tactile-pop w-10 h-10 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]'
                : 'w-10 h-10 rounded-lg bg-cyan-600 dark:bg-cyan-500 text-white dark:text-slate-950 hover:bg-cyan-500 dark:hover:bg-cyan-400 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500'
            }
          >
            <Presentation className="w-4 h-4" />
          </button>
        ) : (
          <>
            {isTactile ? (
              <div className="tactile-card bg-[var(--paper-2)] p-3 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono uppercase tracking-wider font-bold text-[var(--muted)]">
                    Tiến độ toàn khóa
                  </span>
                  <span className="font-mono tabular-nums font-bold text-[var(--ink)]">
                    {progressPct}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={progressPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Tiến độ hoàn thành khóa học"
                  className="w-full h-[11px] rounded-[6px] border-[1.3px] border-[var(--stroke-2)] bg-[var(--surface-subtle)] overflow-hidden"
                >
                  <div
                    style={{ width: `${progressPct}%` }}
                    className={`h-full bg-[var(--green-2)] transition-[width] duration-500 ease-out ${
                      progressPct > 0 ? 'border-r border-[var(--stroke-2)]/60' : ''
                    }`}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">Tiến độ toàn khóa</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                    {progressPct}%
                  </span>
                </div>
                <svg
                  viewBox="0 0 100 6"
                  preserveAspectRatio="none"
                  role="progressbar"
                  aria-valuenow={progressPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Tiến độ hoàn thành khóa học"
                  className="w-full h-1.5 rounded-full overflow-hidden block"
                >
                  <rect
                    x="0"
                    y="0"
                    width="100"
                    height="6"
                    className="fill-slate-200 dark:fill-slate-800"
                  />
                  <rect
                    x="0"
                    y="0"
                    width={progressPct}
                    height="6"
                    className="fill-emerald-500 dark:fill-emerald-400 transition-all duration-300"
                  />
                </svg>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                onOpenSlideMode();
                onCloseMobile();
              }}
              className={
                isTactile
                  ? 'tactile-ghost w-full py-2 px-3 text-xs flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]'
                  : 'w-full py-2 px-3 rounded-lg bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-cyan-400 text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500'
              }
            >
              <Presentation className="w-3.5 h-3.5 shrink-0" />
              <span>Trình chiếu Slide · Feynman</span>
            </button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200 ease-out z-30 ${
          isCollapsed ? 'w-[68px]' : 'w-[272px]'
        }`}
      >
        {renderSidebarContent(isCollapsed, false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mục lục khóa học"
        >
          <div
            onClick={onCloseMobile}
            className={
              isTactile
                ? 'fixed inset-0 bg-[var(--a-backdrop)] backdrop-blur-[2px] transition-opacity'
                : 'fixed inset-0 bg-slate-950/60 backdrop-blur-[2px] transition-opacity'
            }
          />
          <div
            className={
              isTactile
                ? 'relative w-[284px] max-w-[85vw] h-full border-r-[1.5px] border-[var(--stroke)] shadow-[3px_0_24px_var(--a-dialog-shadow)]'
                : 'relative w-[284px] max-w-[85vw] h-full shadow-2xl'
            }
          >
            {renderSidebarContent(false, true)}
          </div>
        </div>
      )}
    </>
  );
};
