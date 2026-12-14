/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { TopicId, SectionId, NodeItem } from './types/architecture';
import { TopBar } from './components/TopBar';
import { CourseSidebar, COURSE_SECTIONS, COURSE_TOPICS } from './components/CourseSidebar';
import { FeynmanBriefCard } from './components/FeynmanBriefCard';
import { SlideDeckMode } from './components/SlideDeckMode';
import { CommandPalette } from './components/CommandPalette';
import { RightGuideRail, RightGuideRailProps } from './components/RightGuideRail';
import { PracticeHub } from './components/hubs/PracticeHub';
import { BlueprintsHub } from './components/hubs/BlueprintsHub';
import { CheatsheetsHub } from './components/hubs/CheatsheetsHub';

import { EvolutionSection } from './components/sections/EvolutionSection';
import { PrimitivesSection } from './components/sections/PrimitivesSection';
import { CaseStudiesSection } from './components/sections/CaseStudiesSection';
import { GlossarySection } from './components/sections/GlossarySection';
import { RoadmapSection } from './components/sections/RoadmapSection';
import { CodeLabQuizSection } from './components/sections/CodeLabQuizSection';
import { SequenceContractsSection } from './components/sections/SequenceContractsSection';

import { cachingModule } from './modules/caching';
import { grpcModule } from './modules/grpc';
import { sagaModule } from './modules/saga';
import { outboxModule } from './modules/outbox';
import { outboxV2Module, outboxV2TalkGuide } from './modules/outbox-v2';
import { getFeynmanGuideByTopic } from './data/feynmanSlideData';
import { resolveContentTopicId } from './utils/topic-id';
import { useLayoutMode } from './utils/layout-mode';
import {
  AppViewMode,
  InitialUrlState,
  parseInitialUrlState,
  syncUrlState,
} from './utils/url-state';
import {
  isEditableEventTarget,
  resolveGlobalKeyboardAction,
} from './utils/keyboard-arbiter';
import { SearchItem } from './utils/search-index';

import {
  DatabaseZap,
  Network,
  GitFork,
  MailCheck,
  Presentation,
} from 'lucide-react';

export interface StageKeyboardCommand {
  seq: number;
  type: 'prev_step' | 'next_step' | 'replay' | 'toggle_pause';
}

const DEFAULT_VISITED: Record<TopicId, SectionId[]> = {
  caching: ['evolution'],
  grpc: [],
  saga: [],
  outbox: [],
  'outbox-v2': [],
};

function loadVisitedSections(): Record<TopicId, SectionId[]> {
  try {
    const raw = localStorage.getItem('techmaster_visited_sections');
    if (!raw) return DEFAULT_VISITED;
    const parsed = JSON.parse(raw);
    return {
      caching: Array.isArray(parsed?.caching) ? parsed.caching : ['evolution'],
      grpc: Array.isArray(parsed?.grpc) ? parsed.grpc : [],
      saga: Array.isArray(parsed?.saga) ? parsed.saga : [],
      outbox: Array.isArray(parsed?.outbox) ? parsed.outbox : [],
      'outbox-v2': Array.isArray(parsed?.['outbox-v2']) ? parsed['outbox-v2'] : [],
    };
  } catch {
    return DEFAULT_VISITED;
  }
}

function loadInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem('techmaster_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

export default function App() {
  const layoutMode = useLayoutMode();
  const mainScrollRef = useRef<HTMLElement | null>(null);

  const [initialUrl] = useState<InitialUrlState>(() =>
    parseInitialUrlState(typeof window !== 'undefined' ? window.location.search : '')
  );

  const [activeView, setActiveView] = useState<AppViewMode>(initialUrl.view);
  const [hubDetailId, setHubDetailId] = useState<string | null>(initialUrl.detail);
  const [currentTopic, setCurrentTopic] = useState<TopicId>(initialUrl.topic ?? 'caching');
  const [activeSection, setActiveSection] = useState<SectionId>(initialUrl.section ?? 'evolution');

  const [selectedScenarioIndex, setSelectedScenarioIndex] = useState(0);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // Overlays & Slide Mode
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [visitedSections, setVisitedSections] = useState<Record<TopicId, SectionId[]>>(
    loadVisitedSections
  );
  const [slideModeOpen, setSlideModeOpen] = useState<boolean>(initialUrl.openSlides);
  const [slideInitialIndex, setSlideInitialIndex] = useState<number>(initialUrl.slideIndex);

  // Unified Right Guide Rail state provided by active interactive section
  const [rightRailConfig, setRightRailConfig] = useState<RightGuideRailProps | null>(null);

  // Keyboard command signals for interactive sections & practice quiz
  const [hasActiveQuiz, setHasActiveQuiz] = useState(false);
  const [quizKeyboardSignal, setQuizKeyboardSignal] = useState<{
    seq: number;
    kind: 'option' | 'prev' | 'next';
    optionIndex?: number;
  } | null>(null);
  const [stageCommand, setStageCommand] = useState<StageKeyboardCommand | null>(null);

  // Unified Light default across all 5 topics
  const [theme, setTheme] = useState<'light' | 'dark'>(loadInitialTheme);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Sync theme attributes on HTML root (no topic-based theme flipping)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.dataset.theme = theme;
    delete document.documentElement.dataset.themeVariant;
  }, [theme]);

  // Keep URL query params aligned cleanly via History API
  useEffect(() => {
    syncUrlState({
      topic: currentTopic,
      view: activeView,
      section: activeSection,
      detail: hubDetailId,
      slideModeOpen,
      slideIndex: slideInitialIndex,
    });
  }, [currentTopic, activeView, activeSection, hubDetailId, slideModeOpen, slideInitialIndex]);

  // Persist visited sections
  useEffect(() => {
    try {
      localStorage.setItem('techmaster_visited_sections', JSON.stringify(visitedSections));
    } catch {
      // Ignore storage errors
    }
  }, [visitedSections]);

  // Mark current topic + section as visited when viewing Learn
  useEffect(() => {
    if (activeView !== 'learn') return;
    setVisitedSections((prev) => {
      const topicVisited = prev[currentTopic] || [];
      if (topicVisited.includes(activeSection)) return prev;
      return {
        ...prev,
        [currentTopic]: [...topicVisited, activeSection],
      };
    });
  }, [activeView, currentTopic, activeSection]);

  // Reset scroll to top when switching views, topics, sections, or hub details
  useEffect(() => {
    mainScrollRef.current?.scrollTo({ top: 0 });
    if (layoutMode === 'stack' && typeof window !== 'undefined') {
      window.scrollTo({ top: 0 });
    }
  }, [activeView, hubDetailId, currentTopic, activeSection, layoutMode]);

  // Clear Right Rail when leaving interactive Learn sections
  useEffect(() => {
    if (
      activeView !== 'learn' ||
      (activeSection !== 'evolution' &&
        activeSection !== 'primitives' &&
        activeSection !== 'sequence_contracts')
    ) {
      setRightRailConfig(null);
    }
  }, [activeView, activeSection, currentTopic]);

  const toggleTheme = useCallback(() => {
    const apply = () => {
      setTheme((prev) => {
        const next = prev === 'dark' ? 'light' : 'dark';
        try {
          localStorage.setItem('techmaster_theme', next);
        } catch {
          // Ignore storage errors
        }
        return next;
      });
    };

    const docWithTransition = document as Document & {
      startViewTransition?: (cb: () => void) => void;
    };
    if (typeof docWithTransition.startViewTransition === 'function') {
      docWithTransition.startViewTransition(apply);
    } else {
      apply();
    }
  }, []);

  // Retrieve current active topic data
  const getTopicData = () => {
    switch (currentTopic) {
      case 'caching':
        return {
          ...cachingModule,
          icon: <DatabaseZap className="w-4 h-4 text-[var(--ink)]" />,
          tileTone: 'blue' as const,
        };
      case 'grpc':
        return {
          ...grpcModule,
          icon: <Network className="w-4 h-4 text-[var(--ink)]" />,
          tileTone: 'violet' as const,
        };
      case 'saga':
        return {
          ...sagaModule,
          icon: <GitFork className="w-4 h-4 text-[var(--green-ink)]" />,
          tileTone: 'green' as const,
        };
      case 'outbox-v2':
        return {
          ...outboxV2Module,
          icon: <Presentation className="w-4 h-4 text-[var(--amber-ink)]" />,
          tileTone: 'sand' as const,
        };
      case 'outbox':
      default:
        return {
          ...outboxModule,
          icon: <MailCheck className="w-4 h-4 text-[var(--amber-ink)]" />,
          tileTone: 'orange' as const,
        };
    }
  };

  const topicData = getTopicData();
  const topicMeta = COURSE_TOPICS.find((t) => t.id === currentTopic) || COURSE_TOPICS[0];
  const sectionMeta = COURSE_SECTIONS.find((s) => s.id === activeSection) || COURSE_SECTIONS[0];
  const feynmanGuide =
    currentTopic === 'outbox-v2' ? outboxV2TalkGuide : getFeynmanGuideByTopic(currentTopic);
  const contentTopicId = resolveContentTopicId(currentTopic);
  const currentScenario =
    topicData.scenarios[selectedScenarioIndex] || topicData.scenarios[0];
  const totalSteps = currentScenario.steps.length;
  const totalSlideCount = currentTopic === 'outbox-v2' ? 10 : 8;

  // Calculate live node states for primitive simulation
  const getSimulatedNodes = (): NodeItem[] => {
    return topicData.nodes.map((baseNode) => {
      let updatedNode: NodeItem = { ...baseNode };

      for (let i = 0; i <= currentStepIndex; i++) {
        const step = currentScenario.steps[i];
        if (step?.nodeUpdates && step.nodeUpdates[baseNode.id]) {
          const update = step.nodeUpdates[baseNode.id];
          updatedNode = {
            ...updatedNode,
            status: update.status ?? updatedNode.status,
            memoryData: update.memoryData
              ? { ...updatedNode.memoryData, ...update.memoryData }
              : updatedNode.memoryData,
            stats: update.stats ?? updatedNode.stats,
          };
        }
      }

      const activeStep = currentScenario.steps[currentStepIndex];
      if (activeStep && !activeStep.activeNodes.includes(baseNode.id)) {
        if (updatedNode.status === 'processing') {
          updatedNode.status = 'idle';
        }
      }

      return updatedNode;
    });
  };

  const simulatedNodes = getSimulatedNodes();

  const handleSelectTopicAndSection = useCallback(
    (topic: TopicId, section?: SectionId) => {
      setActiveView('learn');
      setHubDetailId(null);
      if (topic !== currentTopic) {
        setCurrentTopic(topic);
        setSelectedScenarioIndex(0);
        setCurrentStepIndex(0);
        setIsPlaying(false);
        setSelectedNodeId(null);
        setActiveSection(section ?? 'evolution');
      } else if (section) {
        setActiveSection(section);
      }
    },
    [currentTopic]
  );

  const handleSelectView = useCallback((view: AppViewMode) => {
    setActiveView(view);
    setHubDetailId(null);
    setIsPlaying(false);
  }, []);

  const handleSelectScenario = (index: number) => {
    setSelectedScenarioIndex(index);
    setCurrentStepIndex(0);
    setIsPlaying(false);
  };

  const handlePrevStep = useCallback(() => {
    setIsPlaying(false);
    setCurrentStepIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleNextStep = useCallback(() => {
    setCurrentStepIndex((prev) => {
      if (prev < totalSteps - 1) return prev + 1;
      setIsPlaying(false);
      return prev;
    });
  }, [totalSteps]);

  const handleReset = useCallback(() => {
    setCurrentStepIndex(0);
    setIsPlaying(false);
  }, []);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      if (!prev && currentStepIndex >= totalSteps - 1) {
        setCurrentStepIndex(0);
        return true;
      }
      return !prev;
    });
  }, [currentStepIndex, totalSteps]);

  const handleOpenSlideAt = useCallback((slideIndex: number) => {
    setSlideInitialIndex(slideIndex);
    setSlideModeOpen(true);
  }, []);

  const handleSelectSearchItem = useCallback(
    (item: SearchItem) => {
      if (typeof item.slideIndex === 'number') {
        setCurrentTopic(item.topicId);
        setSlideInitialIndex(item.slideIndex);
        setSlideModeOpen(true);
        return;
      }
      if (item.view && item.view !== 'learn') {
        setActiveView(item.view);
        setHubDetailId(item.detailId ?? null);
        return;
      }
      handleSelectTopicAndSection(item.topicId, item.sectionId ?? 'evolution');
    },
    [handleSelectTopicAndSection]
  );

  // Playback timer for Primitives section
  useEffect(() => {
    if (isPlaying) {
      const intervalMs = 2800 / speed;
      timerRef.current = setInterval(() => {
        setCurrentStepIndex((prev) => {
          if (prev >= totalSteps - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, intervalMs);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, totalSteps, speed]);

  // Single 5-tier Global Keyboard Arbiter
  const hasActiveLearnStage =
    activeView === 'learn' &&
    (activeSection === 'primitives' ||
      activeSection === 'sequence_contracts' ||
      (activeSection === 'evolution' && Boolean(topicData.evolution.evolutionStages?.length)));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const { action, preventDefault } = resolveGlobalKeyboardAction(
        {
          key: e.key,
          ctrlKey: e.ctrlKey,
          metaKey: e.metaKey,
          altKey: e.altKey,
          shiftKey: e.shiftKey,
        },
        {
          searchOpen,
          slideModeOpen,
          stageFullscreen: false,
          drawerOpen: mobileSidebarOpen,
          view: activeView,
          hasActiveStage: hasActiveLearnStage,
          hasActiveQuiz,
          isEditableTarget: isEditableEventTarget(e.target),
        }
      );

      if (!action) return;
      if (preventDefault) e.preventDefault();

      if (action.type === 'toggle_search') {
        setSearchOpen((prev) => !prev);
        return;
      }
      if (action.type === 'escape') {
        if (searchOpen) setSearchOpen(false);
        else if (mobileSidebarOpen) setMobileSidebarOpen(false);
        return;
      }

      if (activeView === 'practice' && hasActiveQuiz) {
        if (action.type === 'select_option') {
          setQuizKeyboardSignal({ seq: Date.now(), kind: 'option', optionIndex: action.index });
        } else if (action.type === 'prev_step') {
          setQuizKeyboardSignal({ seq: Date.now(), kind: 'prev' });
        } else if (action.type === 'next_step') {
          setQuizKeyboardSignal({ seq: Date.now(), kind: 'next' });
        }
        return;
      }

      if (activeView === 'learn' && activeSection === 'primitives') {
        if (action.type === 'prev_step') handlePrevStep();
        else if (action.type === 'next_step') handleNextStep();
        else if (action.type === 'replay') handleReset();
        else if (action.type === 'toggle_pause') handleTogglePlay();
        return;
      }

      if (
        activeView === 'learn' &&
        (activeSection === 'evolution' || activeSection === 'sequence_contracts') &&
        (action.type === 'prev_step' ||
          action.type === 'next_step' ||
          action.type === 'replay' ||
          action.type === 'toggle_pause')
      ) {
        setStageCommand({ seq: Date.now(), type: action.type });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    searchOpen,
    slideModeOpen,
    mobileSidebarOpen,
    activeView,
    activeSection,
    hasActiveLearnStage,
    hasActiveQuiz,
    handlePrevStep,
    handleNextStep,
    handleReset,
    handleTogglePlay,
  ]);

  // Full-Focus Slide Presentation Mode
  if (slideModeOpen) {
    return (
      <SlideDeckMode
        topicData={topicData}
        guide={feynmanGuide}
        initialSlideIndex={slideInitialIndex}
        theme={theme}
        onToggleTheme={toggleTheme}
        onExit={() => setSlideModeOpen(false)}
        onJumpToCodeLab={() => {
          setSlideModeOpen(false);
          setActiveView('learn');
          setActiveSection('code_lab_quiz');
        }}
        simulatedNodes={simulatedNodes}
        selectedScenarioIndex={selectedScenarioIndex}
        onSelectScenario={handleSelectScenario}
        currentStepIndex={currentStepIndex}
        isPlaying={isPlaying}
        selectedNodeId={selectedNodeId}
        onSelectNode={(nodeId) => setSelectedNodeId(nodeId)}
        onTogglePlay={handleTogglePlay}
        onPrevStep={handlePrevStep}
        onNextStep={handleNextStep}
        onResetSim={handleReset}
      />
    );
  }

  const isLockedShell = layoutMode !== 'stack';
  const showDesktopSidebar = activeView === 'learn';
  const showRightRail = activeView === 'learn' && rightRailConfig !== null;

  return (
    <div
      className={`tactile-shell flex flex-col font-sans selection:bg-[var(--green)] selection:text-[var(--ink)] ${
        isLockedShell ? 'h-full overflow-hidden' : 'min-h-[100dvh]'
      }`}
    >
      {/* Skip to main content link */}
      <a
        href="#main-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:rounded-lg focus:bg-[var(--green)] focus:text-[var(--ink)] focus:border focus:border-[var(--stroke-on)] focus:text-xs focus:font-semibold"
      >
        Bỏ qua mục lục, tới nội dung chính
      </a>

      {/* Row 1: Fixed 54px Topbar */}
      <TopBar
        currentTopic={currentTopic}
        activeSection={activeSection}
        activeView={activeView}
        theme={theme}
        slideCount={totalSlideCount}
        onSelectView={handleSelectView}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleTheme={toggleTheme}
        onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
        onOpenSlideMode={() => handleOpenSlideAt(0)}
      />

      {/* Row 2: Adaptive Workspace Shell */}
      <div
        className={`relative z-10 flex-1 min-h-0 flex ${
          isLockedShell ? 'flex-row overflow-hidden' : 'flex-col'
        }`}
      >
        {/* Left Sidebar (Desktop 296px in Learn; Slide-in Drawer in Tablet/Stack) */}
        <CourseSidebar
          currentTopic={currentTopic}
          activeSection={activeSection}
          activeView={activeView}
          visitedSections={visitedSections}
          isMobileOpen={mobileSidebarOpen}
          showDesktopAside={showDesktopSidebar}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onSelectTopicAndSection={handleSelectTopicAndSection}
          onSelectView={handleSelectView}
          onOpenSlideMode={() => handleOpenSlideAt(0)}
        />

        {/* Single Active <main> Landmark in DOM at all times */}
        <main
          id="main-workspace"
          ref={mainScrollRef}
          className={`flex-1 min-w-0 ${
            isLockedShell ? 'overflow-y-auto' : ''
          } ${showRightRail && !isLockedShell ? 'pb-4' : ''}`}
        >
          {activeView === 'learn' && (
            <div
              className={`w-full mx-auto px-3.5 sm:px-5 lg:px-6 py-4 flex flex-col gap-4 ${
                showRightRail ? 'max-w-[1160px]' : 'max-w-7xl'
              }`}
            >
              {/* Lesson Sheet Header: Breadcrumb + H1 + Tags + Separate Subtitle */}
              <header className="flex flex-col gap-2 pb-3.5 border-b border-[var(--line-strong)]">
                <div className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--muted)]">
                  <span className="font-mono text-[11px] font-bold text-[var(--ink-2)]">
                    {topicMeta.code}. {topicMeta.shortLabel}
                  </span>
                  <span className="text-[var(--muted-2)]">/</span>
                  <span>{sectionMeta.label}</span>
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`tactile-tile tactile-tile--${topicData.tileTone}`}>
                      {topicData.icon}
                    </span>
                    <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-[-0.02em] text-[var(--ink)] leading-[1.2] text-balance">
                      {topicData.name}
                    </h1>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <span className="tactile-tag tactile-tag--sand font-mono">
                      {currentTopic === 'outbox-v2' ? '10 phút' : 'Deep Dive'}
                    </span>
                    <span className="tactile-tag tactile-tag--mint font-mono">
                      {totalSlideCount} slides
                    </span>
                    <span className="tactile-tag tactile-tag--violet">7 phân khu</span>
                  </div>
                </div>

                <p className="subtitle text-[13px] text-[var(--muted)] max-w-3xl leading-[1.65]">
                  {topicData.tagline}
                </p>
              </header>

              {/* Compact Collapsible Feynman Strip (Collapsed by default for above-the-fold Stage) */}
              <FeynmanBriefCard guide={feynmanGuide} onOpenSlideAt={handleOpenSlideAt} />

              {/* Dynamic Section Viewport */}
              {activeSection === 'evolution' && (
                <EvolutionSection
                  data={topicData.evolution}
                  onRightRailChange={setRightRailConfig}
                  stageCommand={stageCommand}
                />
              )}

              {activeSection === 'primitives' && (
                <PrimitivesSection
                  topicId={contentTopicId}
                  nodes={simulatedNodes}
                  baseNodes={topicData.nodes}
                  connections={topicData.connections}
                  scenarios={topicData.scenarios}
                  selectedScenarioIndex={selectedScenarioIndex}
                  onSelectScenario={handleSelectScenario}
                  currentStepIndex={currentStepIndex}
                  isPlaying={isPlaying}
                  speed={speed}
                  selectedNodeId={selectedNodeId}
                  onSelectNode={(nodeId) => setSelectedNodeId(nodeId)}
                  onTogglePlay={handleTogglePlay}
                  onPrevStep={handlePrevStep}
                  onNextStep={handleNextStep}
                  onSelectStep={(idx) => {
                    setIsPlaying(false);
                    setCurrentStepIndex(idx);
                  }}
                  onChangeSpeed={(s) => setSpeed(s)}
                  isDark={theme === 'dark'}
                  onRightRailChange={setRightRailConfig}
                />
              )}

              {activeSection === 'sequence_contracts' && (
                <SequenceContractsSection
                  topicId={contentTopicId}
                  isDark={theme === 'dark'}
                  onRightRailChange={setRightRailConfig}
                  stageCommand={stageCommand}
                />
              )}

              {activeSection === 'case_studies' && (
                <CaseStudiesSection caseStudies={topicData.caseStudies} />
              )}

              {activeSection === 'glossary' && (
                <GlossarySection keywords={topicData.glossary} />
              )}

              {activeSection === 'roadmap' && (
                <RoadmapSection
                  levels={topicData.roadmap}
                  implementationPlan={topicData.implementationPlan}
                />
              )}

              {activeSection === 'code_lab_quiz' && (
                <CodeLabQuizSection
                  mentalModel={topicData.mentalModel}
                  codeLab={topicData.codeLab}
                  quizzes={topicData.quizzes}
                  labs={topicData.labs}
                />
              )}
            </div>
          )}

          {activeView === 'practice' && (
            <PracticeHub
              detailId={hubDetailId}
              onSelectDetail={setHubDetailId}
              onSeeInLearn={handleSelectTopicAndSection}
              onQuizStateChange={setHasActiveQuiz}
              keyboardSignal={quizKeyboardSignal}
            />
          )}

          {activeView === 'blueprints' && (
            <BlueprintsHub
              detailId={hubDetailId}
              onSelectDetail={setHubDetailId}
              onSeeInLearn={handleSelectTopicAndSection}
            />
          )}

          {activeView === 'cheatsheets' && (
            <CheatsheetsHub
              detailId={hubDetailId}
              onSelectDetail={setHubDetailId}
              onSeeInLearn={handleSelectTopicAndSection}
            />
          )}

          {/* Subtle Footer inside scrollable main */}
          <footer
            className={`mt-8 border-t border-[var(--line)] bg-[var(--paper-2)]/70 py-3.5 px-6 text-center text-[11.5px] text-[var(--muted)] ${
              showRightRail && !isLockedShell ? 'pb-20' : ''
            }`}
          >
            TechMaster Architect · Warm Tactile System Design MasterLab
          </footer>
        </main>

        {/* Right Complementary Rail (376px Desktop / 340px Tablet / Stacked below on Mobile) */}
        {showRightRail && rightRailConfig && (
          <aside
            aria-label="Bảng hướng dẫn từng bước và mục tiêu học tập"
            className={
              isLockedShell
                ? 'w-[340px] xl:w-[376px] shrink-0 h-full border-l border-[var(--line-strong)] bg-[var(--paper)] p-3 overflow-hidden'
                : 'w-full px-3.5 pb-20 pt-1'
            }
          >
            <RightGuideRail
              {...rightRailConfig}
              isStackLayout={!isLockedShell}
            />
          </aside>
        )}
      </div>

      {/* Global Command Palette Modal (Ctrl+K / Cmd+K) */}
      <CommandPalette
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectItem={handleSelectSearchItem}
      />
    </div>
  );
}
