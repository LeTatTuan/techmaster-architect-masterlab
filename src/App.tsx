/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { TopicId, SectionId, NodeItem } from './types/architecture';
import { TopBar } from './components/TopBar';
import { SubNavBar } from './components/SubNavBar';

import { EvolutionSection } from './components/sections/EvolutionSection';
import { PrimitivesSection } from './components/sections/PrimitivesSection';
import { SandboxSection } from './components/sections/SandboxSection';
import { CaseStudiesSection } from './components/sections/CaseStudiesSection';
import { GlossarySection } from './components/sections/GlossarySection';
import { RoadmapSection } from './components/sections/RoadmapSection';
import { CodeLabQuizSection } from './components/sections/CodeLabQuizSection';
import { SequenceContractsSection } from './components/sections/SequenceContractsSection';

import { cachingModule } from './modules/caching';
import { grpcModule } from './modules/grpc';
import { sagaModule } from './modules/saga';

import {
  DatabaseZap,
  Network,
  GitFork,
} from 'lucide-react';

export default function App() {
  const [currentTopic, setCurrentTopic] = useState<TopicId>('caching');
  const [activeSection, setActiveSection] = useState<SectionId>('evolution');
  const [selectedScenarioIndex, setSelectedScenarioIndex] = useState(0);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // Light / Dark mode state
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('techmaster_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return 'dark';
  });

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Sync theme with HTML root tag and storage
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('techmaster_theme', theme);
  }, [theme]);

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
      default:
        return {
          ...sagaModule,
          icon: <GitFork className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />,
        };
    }
  };

  const topicData = getTopicData();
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

  // Handlers for switching topic and section
  const handleSelectTopic = (topic: TopicId) => {
    setCurrentTopic(topic);
    setSelectedScenarioIndex(0);
    setCurrentStepIndex(0);
    setIsPlaying(false);
    setSelectedNodeId(null);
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

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#070A12] text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-700 dark:selection:text-cyan-200 transition-colors">
      {/* 1. Top Bar with Topic Switcher & Theme Toggle */}
      <TopBar
        currentTopic={currentTopic}
        onSelectTopic={handleSelectTopic}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        onReset={handleReset}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* 2. Sticky 7-Section Sub-Navigation Bar */}
      <SubNavBar
        activeSection={activeSection}
        onSelectSection={(sec) => setActiveSection(sec)}
      />

      {/* 3. Main MasterLab Cockpit */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        {/* Topic Banner Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800/80">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="p-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                {topicData.icon}
              </span>
              <span className="text-xs font-mono uppercase tracking-wider text-cyan-600 dark:text-cyan-400 font-semibold">
                Trụ Cột Kiến Trúc
              </span>
              <span className="text-slate-400 dark:text-slate-600">·</span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                Chuẩn 8 Phân Khu Concurrency Hub
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold font-display tracking-tight text-slate-900 dark:text-white">
              {topicData.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-3xl leading-relaxed">
              {topicData.tagline}
            </p>
          </div>
        </div>

        {/* Dynamic Section Viewport */}
        {activeSection === 'evolution' && (
          <EvolutionSection data={topicData.evolution} />
        )}

        {activeSection === 'primitives' && (
          <PrimitivesSection
            nodes={simulatedNodes}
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
          />
        )}

        {activeSection === 'sequence_contracts' && (
          <SequenceContractsSection topicId={currentTopic} />
        )}

        {activeSection === 'sandbox' && (
          <SandboxSection topicId={currentTopic} />
        )}

        {activeSection === 'case_studies' && (
          <CaseStudiesSection caseStudies={topicData.caseStudies} />
        )}

        {activeSection === 'glossary' && (
          <GlossarySection keywords={topicData.glossary} />
        )}

        {activeSection === 'roadmap' && (
          <RoadmapSection levels={topicData.roadmap} />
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
      <footer className="border-t border-slate-200 dark:border-slate-900 bg-slate-100 dark:bg-[#06080E] py-5 px-6 text-center text-xs text-slate-500 transition-colors">
        <p>
          TechMaster Architect · Production Systems Engineering & Mental Models · Concurrency Hub Standard · Built with React, TypeScript & Tailwind CSS
        </p>
      </footer>
    </div>
  );
}
