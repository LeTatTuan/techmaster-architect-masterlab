/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { TopicId, SectionId, NodeItem } from './types/architecture';
import { TopBar } from './components/TopBar';
import { CourseSidebar } from './components/CourseSidebar';
import { FeynmanBriefCard } from './components/FeynmanBriefCard';
import { SlideDeckMode } from './components/SlideDeckMode';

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
import { outboxNextConfig, VNextWorkspace } from './modules/outbox-next';
import { V2SlideDeck } from './components/componentv2';
import { getFeynmanGuideByTopic } from './data/feynmanSlideData';
import { resolveContentTopicId } from './utils/topic-id';
import {
  InitialUrlState,
  parseInitialUrlState,
  syncUrlState,
} from './utils/url-state';

import {
  DatabaseZap,
  Network,
  GitFork,
  MailCheck,
  Presentation,
} from 'lucide-react';

const DEFAULT_VISITED: Record<TopicId, SectionId[]> = {
  caching: ['evolution'],
  grpc: [],
  saga: [],
  outbox: [],
  'outbox-v2': [],
  'outbox-next': [],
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
      'outbox-next': Array.isArray(parsed?.['outbox-next']) ? parsed['outbox-next'] : [],
    };
  } catch {
    return DEFAULT_VISITED;
  }
}

function readThemeExplicit(): boolean {
  try {
    return localStorage.getItem('techmaster_theme_explicit') === 'true';
  } catch {
    return false;
  }
}

const VALID_SECTIONS: readonly SectionId[] = [
  'evolution',
  'primitives',
  'sequence_contracts',
  'case_studies',
  'glossary',
  'roadmap',
  'code_lab_quiz',
];

function isValidSectionId(value: string | null): value is SectionId {
  return value !== null && (VALID_SECTIONS as readonly string[]).includes(value);
}

export default function App() {
  const [initialUrl] = useState<InitialUrlState>(() =>
    parseInitialUrlState(typeof window !== 'undefined' ? window.location.search : '')
  );
  const initialTopic: TopicId = initialUrl.topic ?? 'caching';
  const initialSection: SectionId = isValidSectionId(initialUrl.page)
    ? initialUrl.page
    : 'evolution';
  const initialVNextPage: string =
    initialUrl.page && outboxNextConfig.pages.some((p) => p.id === initialUrl.page)
      ? initialUrl.page
      : outboxNextConfig.pages[0]?.id ?? '';

  const [currentTopic, setCurrentTopic] = useState<TopicId>(initialTopic);
  const [activeSection, setActiveSection] = useState<SectionId>(initialSection);
  const [selectedScenarioIndex, setSelectedScenarioIndex] = useState(0);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // Sidebar & Slide Mode states
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('techmaster_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [visitedSections, setVisitedSections] = useState<Record<TopicId, SectionId[]>>(
    loadVisitedSections
  );
  const [activeVNextPageId, setActiveVNextPageId] = useState<string>(initialVNextPage);
  const [visitedVNextPages, setVisitedVNextPages] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('techmaster_vnext_visited_pages');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });
  const [slideModeOpen, setSlideModeOpen] = useState<boolean>(initialUrl.openSlides);
  const [slideInitialIndex, setSlideInitialIndex] = useState<number>(initialUrl.slideIndex);

  // Light / Dark mode state (Warm Paper light default for outbox-v2 unless user explicitly toggled)
  const [themeExplicit, setThemeExplicit] = useState<boolean>(readThemeExplicit);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (readThemeExplicit()) {
      try {
        const saved = localStorage.getItem('techmaster_theme');
        if (saved === 'light' || saved === 'dark') return saved;
      } catch {
        // Ignore storage errors
      }
    }
    return initialTopic === 'outbox-v2' ? 'light' : 'dark';
  });

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Switch between topic default themes when user has not saved an explicit preference
  useEffect(() => {
    if (themeExplicit) return;
    setTheme(currentTopic === 'outbox-v2' ? 'light' : 'dark');
  }, [currentTopic, themeExplicit]);

  // Sync theme and scoped tactile themeVariant attributes on HTML root
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.themeVariant =
      currentTopic === 'outbox-v2' ? 'tactile' : '';
  }, [theme, currentTopic]);

  // Keep URL query params & localStorage aligned with current topic, page/section, and slide index
  useEffect(() => {
    const activePage = currentTopic === 'outbox-next' ? activeVNextPageId : activeSection;
    syncUrlState(currentTopic, activePage, slideModeOpen, slideInitialIndex);
  }, [currentTopic, activeSection, activeVNextPageId, slideModeOpen, slideInitialIndex]);

  // Persist sidebar collapse preference
  useEffect(() => {
    try {
      localStorage.setItem('techmaster_sidebar_collapsed', String(sidebarCollapsed));
    } catch {
      // Ignore storage errors
    }
  }, [sidebarCollapsed]);

  // Persist visited sections
  useEffect(() => {
    try {
      localStorage.setItem('techmaster_visited_sections', JSON.stringify(visitedSections));
    } catch {
      // Ignore storage errors
    }
  }, [visitedSections]);

  // Mark current topic + section as visited
  useEffect(() => {
    if (currentTopic === 'outbox-next') {
      if (!activeVNextPageId) return;
      setVisitedVNextPages((prev) => {
        if (prev.includes(activeVNextPageId)) return prev;
        const next = [...prev, activeVNextPageId];
        try {
          localStorage.setItem('techmaster_vnext_visited_pages', JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
      return;
    }
    setVisitedSections((prev) => {
      const topicVisited = prev[currentTopic] || [];
      if (topicVisited.includes(activeSection)) return prev;
      return {
        ...prev,
        [currentTopic]: [...topicVisited, activeSection],
      };
    });
  }, [currentTopic, activeSection, activeVNextPageId]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setThemeExplicit(true);
    setTheme(next);
    try {
      localStorage.setItem('techmaster_theme_explicit', 'true');
      localStorage.setItem('techmaster_theme', next);
    } catch {
      // Ignore storage errors
    }
  };

  // Retrieve current active topic data
  const getTopicData = () => {
    switch (currentTopic) {
      case 'caching':
        return {
          ...cachingModule,
          icon: <DatabaseZap className="w-5 h-5 text-cyan-500 dark:text-cyan-400" />,
        };
      case 'grpc':
        return {
          ...grpcModule,
          icon: <Network className="w-5 h-5 text-violet-500 dark:text-violet-400" />,
        };
      case 'saga':
        return {
          ...sagaModule,
          icon: <GitFork className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />,
        };
      case 'outbox-v2':
        return {
          ...outboxV2Module,
          icon: (
            <Presentation className="w-5 h-5 text-[var(--amber-ink)] dark:text-[var(--green-3)]" />
          ),
        };
      case 'outbox':
      default:
        return {
          ...outboxModule,
          icon: <MailCheck className="w-5 h-5 text-amber-500 dark:text-amber-400" />,
        };
    }
  };

  const topicData = getTopicData();
  const contentTopicId = resolveContentTopicId(currentTopic);
  const feynmanGuide =
    currentTopic === 'outbox-v2' ? outboxV2TalkGuide : getFeynmanGuideByTopic(contentTopicId);
  const currentScenario =
    topicData.scenarios[selectedScenarioIndex] || topicData.scenarios[0];
  const totalSteps = currentScenario.steps.length;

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

  // Handlers for switching topic and section from Sidebar
  const handleSelectTopicAndSection = (topic: TopicId, section?: SectionId) => {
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
  };

  const handleSelectScenario = (index: number) => {
    setSelectedScenarioIndex(index);
    setCurrentStepIndex(0);
    setIsPlaying(false);
  };

  // Step Controls
  const handlePrevStep = () => {
    setIsPlaying(false);
    setCurrentStepIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNextStep = () => {
    if (currentStepIndex < totalSteps - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      setIsPlaying(false);
    }
  };

  const handleReset = () => {
    setCurrentStepIndex(0);
    setIsPlaying(false);
  };

  const handleTogglePlay = () => {
    if (currentStepIndex >= totalSteps - 1) {
      setCurrentStepIndex(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((prev) => !prev);
    }
  };

  const handleOpenSlideAt = (slideIndex: number) => {
    setSlideInitialIndex(slideIndex);
    setSlideModeOpen(true);
  };

  // Playback timer effect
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

  const isTactile = currentTopic === 'outbox-v2';
  const isVNext = currentTopic === 'outbox-next';
  const activeVNextPage =
    outboxNextConfig.pages.find((p) => p.id === activeVNextPageId) ?? outboxNextConfig.pages[0];

  // Full-Focus Slide Presentation Mode
  if (slideModeOpen) {
    if (isVNext) {
      return (
        <V2SlideDeck
          topicCode={outboxNextConfig.code}
          topicName={outboxNextConfig.name}
          slides={outboxNextConfig.slides}
          glossary={outboxNextConfig.glossary}
          initialSlideIndex={slideInitialIndex}
          onSlideChange={setSlideInitialIndex}
          theme={theme}
          onToggleTheme={toggleTheme}
          onExit={() => setSlideModeOpen(false)}
        />
      );
    }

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

  return (
    <div
      className={
        isTactile
          ? 'tactile-shell min-h-screen bg-[var(--paper)] text-[var(--ink)] flex font-sans selection:bg-[var(--green)] selection:text-[var(--ink)] transition-colors'
          : 'min-h-screen bg-[#F8FAFC] dark:bg-[#070A12] text-slate-900 dark:text-slate-100 flex font-sans selection:bg-cyan-500/30 selection:text-cyan-700 dark:selection:text-cyan-200 transition-colors'
      }
    >
      {/* Skip to main content link (Accessibility — ui-ux-pro-max) */}
      <a
        href="#main-workspace"
        className={
          isTactile
            ? 'sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:rounded-lg focus:bg-[var(--green)] focus:text-[var(--ink)] focus:border focus:border-[var(--stroke-on)] focus:text-xs focus:font-semibold'
            : 'sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:rounded-lg focus:bg-cyan-600 focus:text-white focus:text-xs focus:font-semibold'
        }
      >
        Bỏ qua mục lục, tới nội dung chính
      </a>

      {/* 1. Collapsible Left Course Tree Sidebar */}
      <CourseSidebar
        currentTopic={currentTopic}
        activeSection={activeSection}
        visitedSections={visitedSections}
        vnextPages={outboxNextConfig.pages}
        activeVNextPageId={activeVNextPageId}
        visitedVNextPages={visitedVNextPages}
        isCollapsed={sidebarCollapsed}
        isMobileOpen={mobileSidebarOpen}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onSelectTopicAndSection={handleSelectTopicAndSection}
        onSelectVNextPage={(pageId) => setActiveVNextPageId(pageId)}
        onOpenSlideMode={() => handleOpenSlideAt(0)}
      />

      {/* 2. Right Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Compact 56px Contextual Header */}
        <TopBar
          currentTopic={currentTopic}
          activeSection={activeSection}
          customSectionLabel={isVNext ? activeVNextPage?.shortTitle : undefined}
          slideCount={isVNext ? outboxNextConfig.slides.length : undefined}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenSlideMode={() => handleOpenSlideAt(0)}
        />

        {/* Main MasterLab Cockpit */}
        <main
          id="main-workspace"
          className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-6"
        >
          {isVNext ? (
            <VNextWorkspace
              config={outboxNextConfig}
              activePageId={activeVNextPageId}
              theme={theme}
              onSelectPage={(pageId) => setActiveVNextPageId(pageId)}
            />
          ) : (
            <>
          {/* Topic Banner Header */}
          {isTactile ? (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[var(--line-strong)]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="p-1.5 rounded-[var(--radius-sm)] bg-[var(--sand)] border border-[var(--line-strong)] dark:border-[var(--tone-amber)]">
                    {topicData.icon}
                  </span>
                  <span className="tactile-tag tactile-tag--sand font-mono">
                    10 phút
                  </span>
                  <span className="tactile-tag tactile-tag--mint font-mono">
                    10 slides
                  </span>
                  <span className="tactile-tag tactile-tag--violet">
                    7 phân khu
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold font-display tracking-tight text-[var(--ink)] text-balance leading-[1.22]">
                  {topicData.name}
                </h1>
                <p className="text-xs sm:text-sm text-[var(--muted)] mt-1.5 max-w-3xl leading-[1.65]">
                  {topicData.tagline}
                </p>
              </div>

              <div className="shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenSlideAt(0)}
                  className="tactile-pop inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm cursor-pointer"
                >
                  <Presentation className="w-4 h-4 shrink-0" />
                  <span>Mở Slide Keynote (10 phút)</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800/80">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="p-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                    {topicData.icon}
                  </span>
                  <span className="text-xs font-mono uppercase tracking-wider text-cyan-600 dark:text-cyan-400 font-semibold">
                    Trụ Cột Kiến Trúc
                  </span>
                  <span className="text-slate-400 dark:text-slate-600">·</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    7 Phân Khu &amp; Feynman Slide Lab
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold font-display tracking-tight text-slate-900 dark:text-white text-balance">
                  {topicData.name}
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-3xl leading-relaxed">
                  {topicData.tagline}
                </p>
              </div>
            </div>
          )}

          {/* 4-Step Feynman Concept Brief Card */}
          <FeynmanBriefCard guide={feynmanGuide} onOpenSlideAt={handleOpenSlideAt} />

          {/* Dynamic Section Viewport */}
          {activeSection === 'evolution' && (
            <EvolutionSection data={topicData.evolution} />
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
            />
          )}

          {activeSection === 'sequence_contracts' && (
            <SequenceContractsSection topicId={contentTopicId} isDark={theme === 'dark'} />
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
            </>
          )}
        </main>

        {/* Footer */}
        <footer
          className={
            isTactile
              ? 'border-t border-[var(--line)] bg-[var(--paper-2)] py-4 px-6 text-center text-xs text-[var(--muted)] transition-colors'
              : 'border-t border-slate-200 dark:border-slate-900 bg-slate-100/70 dark:bg-[#06080E] py-4 px-6 text-center text-xs text-slate-500 transition-colors'
          }
        >
          <p>
            TechMaster Architect · Production Systems Engineering &amp; Feynman Mental Models
          </p>
        </footer>
      </div>
    </div>
  );
}
