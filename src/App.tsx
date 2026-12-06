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
import { getFeynmanGuideByTopic } from './data/feynmanSlideData';
import { resolveContentTopicId } from './utils/topic-id';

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

export default function App() {
  const [currentTopic, setCurrentTopic] = useState<TopicId>('caching');
  const [activeSection, setActiveSection] = useState<SectionId>('evolution');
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
  const [slideModeOpen, setSlideModeOpen] = useState(false);
  const [slideInitialIndex, setSlideInitialIndex] = useState(0);

  // Light / Dark mode state
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('techmaster_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return 'dark';
  });

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Sync theme with HTML root tag and storage
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('techmaster_theme', theme);
  }, [theme]);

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
    setVisitedSections((prev) => {
      const topicVisited = prev[currentTopic] || [];
      if (topicVisited.includes(activeSection)) return prev;
      return {
        ...prev,
        [currentTopic]: [...topicVisited, activeSection],
      };
    });
  }, [currentTopic, activeSection]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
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
          icon: <Presentation className="w-5 h-5 text-amber-500 dark:text-amber-400" />,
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
  const feynmanGuide =
    currentTopic === 'outbox-v2' ? outboxV2TalkGuide : getFeynmanGuideByTopic(currentTopic);
  const contentTopicId = resolveContentTopicId(currentTopic);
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
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#070A12] text-slate-900 dark:text-slate-100 flex font-sans selection:bg-cyan-500/30 selection:text-cyan-700 dark:selection:text-cyan-200 transition-colors">
      {/* Skip to main content link (Accessibility — ui-ux-pro-max) */}
      <a
        href="#main-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:rounded-lg focus:bg-cyan-600 focus:text-white focus:text-xs focus:font-semibold"
      >
        Bỏ qua mục lục, tới nội dung chính
      </a>

      {/* 1. Collapsible Left Course Tree Sidebar */}
      <CourseSidebar
        currentTopic={currentTopic}
        activeSection={activeSection}
        visitedSections={visitedSections}
        isCollapsed={sidebarCollapsed}
        isMobileOpen={mobileSidebarOpen}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onSelectTopicAndSection={handleSelectTopicAndSection}
        onOpenSlideMode={() => handleOpenSlideAt(0)}
      />

      {/* 2. Right Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Compact 56px Contextual Header */}
        <TopBar
          currentTopic={currentTopic}
          activeSection={activeSection}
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
          {/* Topic Banner Header */}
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
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200 dark:border-slate-900 bg-slate-100/70 dark:bg-[#06080E] py-4 px-6 text-center text-xs text-slate-500 transition-colors">
          <p>
            TechMaster Architect · Production Systems Engineering &amp; Feynman Mental Models
          </p>
        </footer>
      </div>
    </div>
  );
}
