/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { NodeItem, NodeConnection, ScenarioItem } from '../../types/architecture';
import { PacketFlowCanvas } from '../PacketFlowCanvas';
import { TimelineController } from '../TimelineController';
import { ProtocolInspector } from '../ProtocolInspector';

interface PrimitivesSectionProps {
  nodes: NodeItem[];
  connections: NodeConnection[];
  scenarios: ScenarioItem[];
  selectedScenarioIndex: number;
  onSelectScenario: (index: number) => void;
  currentStepIndex: number;
  isPlaying: boolean;
  speed: number;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
  onTogglePlay: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onSelectStep: (idx: number) => void;
  onChangeSpeed: (s: number) => void;
}

export const PrimitivesSection: React.FC<PrimitivesSectionProps> = ({
  nodes,
  connections,
  scenarios,
  selectedScenarioIndex,
  onSelectScenario,
  currentStepIndex,
  isPlaying,
  speed,
  selectedNodeId,
  onSelectNode,
  onTogglePlay,
  onPrevStep,
  onNextStep,
  onSelectStep,
  onChangeSpeed,
}) => {
  const currentScenario = scenarios[selectedScenarioIndex] || scenarios[0];
  const totalSteps = currentScenario.steps.length;
  const currentStep = currentScenario.steps[currentStepIndex] || currentScenario.steps[0];

  return (
    <div className="flex flex-col gap-6">
      {/* Scenario Selector Ribbon */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0B0F19] p-2.5 rounded-xl border border-slate-800">
        <span className="text-xs font-mono uppercase tracking-wider text-slate-400 pl-2">
          Select Primitive Scenario:
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {scenarios.map((sc, idx) => {
            const isActive = selectedScenarioIndex === idx;
            return (
              <button
                key={sc.id}
                onClick={() => onSelectScenario(idx)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all flex items-center gap-2 ${
                  isActive
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isActive ? 'bg-cyan-400' : 'bg-slate-600'
                  }`}
                />
                <span className="whitespace-nowrap">{sc.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Two-Zone Sandbox Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Animated Topology Stage + Timeline Controller (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <PacketFlowCanvas
            nodes={nodes}
            connections={connections}
            activePackets={currentStep.packets}
            selectedNodeId={selectedNodeId}
            onSelectNode={onSelectNode}
          />

          <TimelineController
            currentStepIndex={currentStepIndex}
            totalSteps={totalSteps}
            isPlaying={isPlaying}
            speed={speed}
            onTogglePlay={onTogglePlay}
            onPrevStep={onPrevStep}
            onNextStep={onNextStep}
            onSelectStep={onSelectStep}
            onChangeSpeed={onChangeSpeed}
            stepTitle={currentStep.title}
            stepDescription={currentStep.description}
          />
        </div>

        {/* Right: Protocol & Wire Inspector (5 cols) */}
        <div className="lg:col-span-5 h-[560px]">
          <ProtocolInspector data={currentStep.inspector} />
        </div>
      </div>
    </div>
  );
};
