/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { SectionId, TopicId } from '../types/architecture';
import { AppViewMode } from '../utils/url-state';
import { APP_NAV_TABS } from './TopBar';
import {
  Compass,
  Cpu,
  Workflow,
  Briefcase,
  BookMarked,
  Milestone,
  Code2,
  ChevronRight,
  ChevronUp,
  Check,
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
  folderFillVar: string;
  folderStrokeVar: string;
}

export const COURSE_TOPICS: CourseTopicMeta[] = [
  {
    id: 'caching',
    code: '01',
    label: 'Caching & Tracking',
    shortLabel: 'Caching',
    folderFillVar: 'var(--folder-blue-fill)',
    folderStrokeVar: 'var(--folder-blue-stroke)',
  },
  {
    id: 'grpc',
    code: '02',
    label: 'gRPC Topology',
    shortLabel: 'gRPC',
    folderFillVar: 'var(--folder-violet-fill)',
    folderStrokeVar: 'var(--folder-violet-stroke)',
  },
  {
    id: 'saga',
    code: '03',
    label: 'Saga Pattern',
    shortLabel: 'Saga',
    folderFillVar: 'var(--folder-green-fill)',
    folderStrokeVar: 'var(--folder-green-stroke)',
  },
  {
    id: 'outbox',
    code: '04',
    label: 'Outbox & JetStream',
    shortLabel: 'Outbox',
    folderFillVar: 'var(--folder-orange-fill)',
    folderStrokeVar: 'var(--folder-orange-stroke)',
  },
  {
    id: 'outbox-v2',
    code: '04b',
    label: 'Outbox v2 · Talk 10p',
    shortLabel: 'Outbox v2',
    folderFillVar: 'var(--folder-sand-fill)',
    folderStrokeVar: 'var(--folder-sand-stroke)',
  },
];

export const COURSE_SECTIONS: CourseSectionMeta[] = [
  { id: 'evolution', number: '1', label: '1. Lý Do & Tiến Hóa', shortLabel: 'Lý Do & Tiến Hóa' },
  { id: 'primitives', number: '2', label: '2. Kiến Trúc & Sandbox', shortLabel: 'Kiến Trúc & Sandbox' },
  { id: 'sequence_contracts', number: '3', label: '3. Sequence & Contracts', shortLabel: 'Sequence & Contracts' },
  { id: 'case_studies', number: '4', label: '4. Case Studies', shortLabel: 'Case Studies' },
  { id: 'glossary', number: '5', label: '5. Từ Điển Keywords', shortLabel: 'Từ Điển Keywords' },
  { id: 'roadmap', number: '6', label: '6. Lộ Trình Kiến Trúc', shortLabel: 'Lộ Trình Kiến Trúc' },
  { id: 'code_lab_quiz', number: '7', label: '7. Code Lab & Quiz', shortLabel: 'Code Lab & Quiz' },
];

/** Pure-SVG colored folder glyph matching designed-to-scale module folders */
const TopicFolderIcon: React.FC<{ fillVar: string; strokeVar: string }> = ({
  fillVar,
  strokeVar,
}) => (
  <svg width="17" height="15" viewBox="0 0 18 16" fill="none" aria-hidden="true" className="shrink-0">
    <path
      d="M1.5 3.5C1.5 2.67 2.17 2 3 2H6.7L8.2 3.8H15C15.83 3.8 16.5 4.47 16.5 5.3V13C16.5 13.83 15.83 14.5 15 14.5H3C2.17 14.5 1.5 13.83 1.5 13V3.5Z"
      fill={fillVar}
      stroke={strokeVar}
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
);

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
  activeView?: AppViewMode;
  visitedSections: Record<TopicId, SectionId[]>;
  isCollapsed?: boolean;
  isMobileOpen: boolean;
  showDesktopAside?: boolean;
  onToggleCollapse?: () => void;
  onCloseMobile: () => void;
  onSelectTopicAndSection: (topic: TopicId, section?: SectionId) => void;
  onSelectView?: (view: AppViewMode) => void;
  onOpenSlideMode: () => void;
}

export const CourseSidebar: React.FC<CourseSidebarProps> = ({
  currentTopic,
  activeSection,
  activeView = 'learn',
  visitedSections,
  isMobileOpen,
  showDesktopAside = true,
  onCloseMobile,
  onSelectTopicAndSection,
  onSelectView,
  onOpenSlideMode,
}) => {
  const [expandedTopics, setExpandedTopics] = useState<Record<TopicId, boolean>>(() => ({
    caching: currentTopic === 'caching',
    grpc: currentTopic === 'grpc',
    saga: currentTopic === 'saga',
    outbox: currentTopic === 'outbox',
    'outbox-v2': currentTopic === 'outbox-v2',
  }));
  const [progressExpanded, setProgressExpanded] = useState(false);

  // Auto-open the currently active topic branch when navigated externally
  useEffect(() => {
    setExpandedTopics((prev) => (prev[currentTopic] ? prev : { ...prev, [currentTopic]: true }));
  }, [currentTopic]);

  // Close drawer on Escape
  useEffect(() => {
    if (!isMobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const totalSlots = COURSE_TOPICS.length * COURSE_SECTIONS.length;
  const totalVisited = COURSE_TOPICS.reduce(
    (sum, t) => sum + (visitedSections[t.id]?.length || 0),
    0
  );
  const progressPct = Math.round((totalVisited / totalSlots) * 100);

  const toggleTopicAccordion = (topicId: TopicId) => {
    setExpandedTopics((prev) => ({ ...prev, [topicId]: !prev[topicId] }));
  };

  const handleNavigate = (topic: TopicId, section?: SectionId) => {
    onSelectView?.('learn');
    onSelectTopicAndSection(topic, section);
    onCloseMobile();
  };

  const renderSidebarBody = (isDrawer: boolean) => (
    <div className="flex flex-col h-full bg-[var(--paper)] text-[var(--ink)] select-none transition-colors">
      {/* Drawer Header + 2x2 Mode Navigation (Tablet / Mobile only) */}
      {isDrawer && (
        <div className="shrink-0 border-b border-[var(--line-strong)] px-3.5 py-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-mono uppercase tracking-wider font-bold text-[var(--muted)]">
              Điều hướng · Giáo trình
            </span>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Đóng mục lục"
              className="tactile-ghost w-8 h-8 rounded-[8px] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {APP_NAV_TABS.map((tab) => {
              const isActive = activeView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    onSelectView?.(tab.id);
                    onCloseMobile();
                  }}
                  className={
                    isActive
                      ? 'tactile-pop h-[34px] px-2.5 text-xs font-bold flex items-center justify-center cursor-pointer'
                      : 'tactile-ghost h-[34px] px-2.5 text-xs flex items-center justify-center cursor-pointer'
                  }
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Course Tree Root Header */}
      <div className="shrink-0 px-4 pt-4 pb-2 flex items-center justify-between">
        <span className="text-[11px] font-mono uppercase tracking-wider font-bold text-[var(--muted)]">
          Giáo Trình · {COURSE_TOPICS.length} Chủ Đề
        </span>
        <span className="text-[11px] font-mono tabular-nums font-semibold text-[var(--muted-2)]">
          {totalVisited}/{totalSlots}
        </span>
      </div>

      {/* Scrollable Course Accordion Tree */}
      <nav
        aria-label="Mục lục khóa học kiến trúc hệ thống"
        className="flex-1 overflow-y-auto px-3 pb-3 space-y-1"
      >
        {COURSE_TOPICS.map((topic) => {
          const isOpen = Boolean(expandedTopics[topic.id]);
          const isCurrentTopic = currentTopic === topic.id && activeView === 'learn';
          const visitedCount = visitedSections[topic.id]?.length || 0;

          return (
            <div key={topic.id} className="rounded-[10px]">
              {/* Module Row Header */}
              <button
                type="button"
                onClick={() => toggleTopicAccordion(topic.id)}
                aria-expanded={isOpen}
                className={`w-full min-h-[36px] flex items-center justify-between gap-2 px-2 py-1.5 rounded-[9px] text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] ${
                  isCurrentTopic
                    ? 'bg-[var(--paper-2)] text-[var(--ink)] font-bold'
                    : 'text-[var(--ink-2)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] font-semibold'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <ChevronRight
                    className={`w-3.5 h-3.5 text-[var(--muted-2)] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-90 text-[var(--ink)]' : ''
                    }`}
                  />
                  <TopicFolderIcon
                    fillVar={topic.folderFillVar}
                    strokeVar={topic.folderStrokeVar}
                  />
                  <span className="text-[13.5px] leading-snug truncate">
                    <span className="font-mono text-[11px] text-[var(--muted)] mr-1">
                      {topic.code}.
                    </span>
                    {topic.shortLabel === 'Outbox v2' ? 'Outbox v2 · 10p' : topic.label}
                  </span>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[var(--muted-2)] shrink-0">
                  {visitedCount}/{COURSE_SECTIONS.length}
                </span>
              </button>

              {/* Smooth CSS Grid Accordion Body */}
              <div
                className="grid transition-[grid-template-rows] duration-300"
                style={{
                  gridTemplateRows: isOpen ? '1fr' : '0fr',
                  transitionTimingFunction: 'var(--ease-snappy)',
                }}
              >
                <div className="overflow-hidden">
                  <div className="ml-[17px] pl-3 pr-0.5 py-1 border-l border-[var(--line-tree)] space-y-0.5">
                    {COURSE_SECTIONS.map((sec) => {
                      const isActiveSec = isCurrentTopic && activeSection === sec.id;
                      const isVisited = visitedSections[topic.id]?.includes(sec.id);

                      return (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => handleNavigate(topic.id, sec.id)}
                          aria-current={isActiveSec ? 'page' : undefined}
                          className={
                            isActiveSec
                              ? "relative before:content-[''] before:absolute before:-left-3 before:top-1/2 before:w-3 before:h-px before:bg-[var(--line-tree)] tactile-pop w-full min-h-[30px] flex items-center justify-between gap-2 px-2.5 py-1 text-[12.5px] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
                              : "relative before:content-[''] before:absolute before:-left-3 before:top-1/2 before:w-3 before:h-px before:bg-[var(--line-tree)] w-full min-h-[30px] flex items-center justify-between gap-2 px-2.5 py-1 rounded-[7px] text-[12.5px] font-medium text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] hover:underline underline-offset-[3px] transition-colors text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
                          }
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span className={isActiveSec ? 'shrink-0' : 'text-[var(--muted)] shrink-0'}>
                              {renderSectionIcon(sec.id, 'w-3.5 h-3.5')}
                            </span>
                            <span className="truncate">{sec.label}</span>
                          </span>
                          {isVisited && (
                            <Check
                              aria-label="Đã xem"
                              className="w-3.5 h-3.5 shrink-0 text-[var(--green-ink)]"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom Anchored Collapsible Progress Card (COMPONENTS.md §2.2) */}
      <div className="shrink-0 p-3 pt-2 border-t border-[var(--line)] space-y-2">
        <div className="tactile-card bg-[var(--paper-2)] overflow-hidden">
          <button
            type="button"
            onClick={() => setProgressExpanded((prev) => !prev)}
            aria-expanded={progressExpanded}
            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer hover:bg-[var(--surface-hover)] transition-colors"
          >
            <span className="text-[11px] font-mono uppercase tracking-wider font-extrabold text-[var(--ink)]">
              Tiến độ
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[11.5px] font-mono tabular-nums font-bold text-[var(--muted)]">
                {totalVisited} / {totalSlots}
              </span>
              <ChevronUp
                className={`w-3.5 h-3.5 text-[var(--muted)] transition-transform duration-200 ${
                  progressExpanded ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {/* Progress Bar with tactile border */}
          <div className="px-3.5 pb-3">
            <div
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Tiến độ hoàn thành khóa học"
              className="w-full h-[13px] rounded-[7px] border-[1.3px] border-[var(--stroke-2)] bg-[var(--surface-subtle)] overflow-hidden"
            >
              <div
                style={{
                  width: `${progressPct}%`,
                  backgroundImage: 'linear-gradient(90deg, var(--green), var(--green-2))',
                }}
                className={`h-full transition-[width] duration-500 ease-out ${
                  progressPct > 0 ? 'border-r-[1.3px] border-[var(--stroke-2)]' : ''
                }`}
              />
            </div>
          </div>

          {/* Collapsible 3-State Module Checklist */}
          {progressExpanded && (
            <div className="px-3.5 pb-3 pt-1 border-t border-[var(--line)] space-y-1">
              {COURSE_TOPICS.map((topic) => {
                const count = visitedSections[topic.id]?.length || 0;
                const isComplete = count >= COURSE_SECTIONS.length;
                const isPartial = count > 0 && !isComplete;

                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => handleNavigate(topic.id)}
                    className="w-full h-[27px] flex items-center justify-between gap-2 text-[12px] text-left hover:text-[var(--ink)] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={`tactile-check ${
                          isComplete ? 'is-on' : isPartial ? 'is-part' : ''
                        }`}
                      >
                        {isComplete && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                      <span
                        className={`truncate ${
                          isComplete
                            ? 'font-bold text-[var(--ink)]'
                            : 'font-medium text-[var(--ink-2)]'
                        }`}
                      >
                        {topic.shortLabel}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--muted-2)] shrink-0">
                      {count}/{COURSE_SECTIONS.length}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            onOpenSlideMode();
            onCloseMobile();
          }}
          className="tactile-ghost w-full py-2 px-3 text-xs flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
        >
          <Presentation className="w-3.5 h-3.5 shrink-0 text-[var(--green-ink)] dark:text-[var(--green-3)]" />
          <span>Trình chiếu Slide Keynote</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Left Column (296px, hidden when in Cross-topic Hub or < 1200px) */}
      {showDesktopAside && (
        <aside className="hidden xl:block w-[296px] shrink-0 h-full border-r border-[var(--line-strong)] overflow-hidden">
          {renderSidebarBody(false)}
        </aside>
      )}

      {/* Tablet / Mobile Slide-In Drawer */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-50 xl:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mục lục khóa học"
        >
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-[var(--a-backdrop)] backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-[min(330px,88vw)] h-full border-r-[1.5px] border-[var(--stroke)] shadow-[3px_0_24px_var(--a-dialog-shadow)] overflow-hidden">
            {renderSidebarBody(true)}
          </div>
        </div>
      )}
    </>
  );
};
