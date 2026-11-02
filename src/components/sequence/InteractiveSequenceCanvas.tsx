/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SequenceScenario, SequenceLifeline, SequenceMessage } from '../../types/architecture';
import {
  Server,
  Layers,
  Database,
  DatabaseZap,
  Globe,
  ShieldCheck,
  Cpu,
  Workflow,
  Network,
  Activity,
  AlertTriangle,
  GitFork,
  CreditCard,
  Boxes,
  Clock,
  ArrowRight,
  Zap,
} from 'lucide-react';

interface InteractiveSequenceCanvasProps {
  scenario: SequenceScenario;
  currentStepIndex: number;
  onSelectStep: (stepIndex: number) => void;
  isPlaying: boolean;
}

export const InteractiveSequenceCanvas: React.FC<InteractiveSequenceCanvasProps> = ({
  scenario,
  currentStepIndex,
  onSelectStep,
  isPlaying,
}) => {
  const lifelines = scenario.lifelines;
  const messages = scenario.messages;
  const numLifelines = lifelines.length;

  // Render icon based on name
  const renderLifelineIcon = (name: string, colorClass: string) => {
    const props = { className: `w-4 h-4 ${colorClass}` };
    switch (name) {
      case 'Server':
        return <Server {...props} />;
      case 'Layers':
        return <Layers {...props} />;
      case 'Database':
        return <Database {...props} />;
      case 'DatabaseZap':
        return <DatabaseZap {...props} />;
      case 'Globe':
        return <Globe {...props} />;
      case 'ShieldCheck':
        return <ShieldCheck {...props} />;
      case 'Cpu':
        return <Cpu {...props} />;
      case 'Workflow':
        return <Workflow {...props} />;
      case 'Network':
        return <Network {...props} />;
      case 'Activity':
        return <Activity {...props} />;
      case 'AlertTriangle':
        return <AlertTriangle {...props} />;
      case 'GitFork':
        return <GitFork {...props} />;
      case 'CreditCard':
        return <CreditCard {...props} />;
      case 'Boxes':
        return <Boxes {...props} />;
      default:
        return <Server {...props} />;
    }
  };

  // Helper colors for lifeline headers
  const getLifelineColorTheme = (color: SequenceLifeline['color']) => {
    switch (color) {
      case 'cyan':
        return {
          bg: 'bg-cyan-50 dark:bg-cyan-950/40',
          border: 'border-cyan-300 dark:border-cyan-800',
          text: 'text-cyan-700 dark:text-cyan-300',
          line: '#06B6D4',
        };
      case 'blue':
        return {
          bg: 'bg-blue-50 dark:bg-blue-950/40',
          border: 'border-blue-300 dark:border-blue-800',
          text: 'text-blue-700 dark:text-blue-300',
          line: '#3B82F6',
        };
      case 'emerald':
        return {
          bg: 'bg-emerald-50 dark:bg-emerald-950/40',
          border: 'border-emerald-300 dark:border-emerald-800',
          text: 'text-emerald-700 dark:text-emerald-300',
          line: '#10B981',
        };
      case 'amber':
        return {
          bg: 'bg-amber-50 dark:bg-amber-950/40',
          border: 'border-amber-300 dark:border-amber-800',
          text: 'text-amber-700 dark:text-amber-300',
          line: '#F59E0B',
        };
      case 'rose':
        return {
          bg: 'bg-rose-50 dark:bg-rose-950/40',
          border: 'border-rose-300 dark:border-rose-800',
          text: 'text-rose-700 dark:text-rose-300',
          line: '#F43F5E',
        };
      case 'violet':
        return {
          bg: 'bg-violet-50 dark:bg-violet-950/40',
          border: 'border-violet-300 dark:border-violet-800',
          text: 'text-violet-700 dark:text-violet-300',
          line: '#8B5CF6',
        };
      default:
        return {
          bg: 'bg-slate-50 dark:bg-slate-900',
          border: 'border-slate-300 dark:border-slate-700',
          text: 'text-slate-700 dark:text-slate-300',
          line: '#64748B',
        };
    }
  };

  // Geometry calculation for SVG Canvas
  const canvasWidth = 720;
  const paddingX = 70;
  const lifelineGap = numLifelines > 1 ? (canvasWidth - paddingX * 2) / (numLifelines - 1) : 0;
  
  const headerHeight = 75;
  const messageRowHeight = 70;
  const canvasHeight = headerHeight + messages.length * messageRowHeight + 50;

  // Map lifeline ID to X coordinate
  const lifelineXMap: Record<string, number> = {};
  lifelines.forEach((ll, idx) => {
    lifelineXMap[ll.id] = paddingX + idx * lifelineGap;
  });

  return (
    <div className="w-full bg-white dark:bg-[#090D18] border border-slate-200 dark:border-slate-800/80 rounded-xl overflow-hidden shadow-sm flex flex-col transition-colors">
      {/* Canvas Top Bar */}
      <div className="px-4 py-3 bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Sơ đồ tuần tự tương tác (Sequence Canvas)
          </span>
          <span className="text-slate-400 dark:text-slate-600">·</span>
          <span className="text-slate-500 dark:text-slate-400">
            {messages.length} bước trao đổi tin nhắn
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-[11px]">
            <span className="w-2 h-2 rounded-full bg-cyan-500 inline-block" />
            <span>Call</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block ml-1" />
            <span>Reply</span>
            <span className="w-2 h-2 rounded-full bg-amber-500 inline-block ml-1" />
            <span>Push</span>
            <span className="w-2 h-2 rounded-full bg-rose-500 inline-block ml-1" />
            <span>Error</span>
          </div>
        </div>
      </div>

      {/* SVG Canvas Container */}
      <div className="p-2 sm:p-4 overflow-x-auto relative min-h-[420px] flex justify-center">
        <svg
          viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
          className="w-full max-w-[760px] h-auto select-none font-sans"
        >
          <defs>
            {/* Arrow Markers */}
            <marker
              id="arrow-cyan"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#06B6D4" />
            </marker>
            <marker
              id="arrow-emerald"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#10B981" />
            </marker>
            <marker
              id="arrow-amber"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#F59E0B" />
            </marker>
            <marker
              id="arrow-rose"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#F43F5E" />
            </marker>
            <marker
              id="arrow-violet"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#8B5CF6" />
            </marker>
          </defs>

          {/* 1. Lifelines Verticals */}
          {lifelines.map((ll) => {
            const x = lifelineXMap[ll.id];
            const theme = getLifelineColorTheme(ll.color);
            return (
              <g key={`lifeline-${ll.id}`}>
                {/* Vertical Dashed Line */}
                <line
                  x1={x}
                  y1={headerHeight + 10}
                  x2={x}
                  y2={canvasHeight - 20}
                  stroke="currentColor"
                  className="text-slate-300 dark:text-slate-800"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />

                {/* Bottom Lifeline Terminal */}
                <circle
                  cx={x}
                  cy={canvasHeight - 20}
                  r="3.5"
                  className="fill-slate-300 dark:fill-slate-700"
                />
              </g>
            );
          })}

          {/* 2. Message Rows & Arrows */}
          {messages.map((msg, index) => {
            const y = headerHeight + (index + 0.5) * messageRowHeight + 10;
            const fromX = lifelineXMap[msg.from] || paddingX;
            const toX = lifelineXMap[msg.to] || paddingX;
            const isLeftToRight = fromX <= toX;
            const isCurrent = currentStepIndex === index;
            const isPast = index < currentStepIndex;

            // Determine line style and marker based on message type
            let strokeColor = '#06B6D4';
            let markerId = 'arrow-cyan';
            let strokeDasharray = 'none';

            if (msg.type === 'sync_reply') {
              strokeColor = '#10B981';
              markerId = 'arrow-emerald';
              strokeDasharray = '4 3';
            } else if (msg.type === 'async_push') {
              strokeColor = '#F59E0B';
              markerId = 'arrow-amber';
              strokeDasharray = '6 3';
            } else if (msg.type === 'error_trailer') {
              strokeColor = '#F43F5E';
              markerId = 'arrow-rose';
              strokeDasharray = '2 2';
            } else if (msg.type === 'stream_data') {
              strokeColor = '#8B5CF6';
              markerId = 'arrow-violet';
              strokeDasharray = 'none';
            }

            // Arrow start and end with clearance for activation box
            const boxHalfWidth = 6;
            const arrowStartX = isLeftToRight ? fromX + boxHalfWidth : fromX - boxHalfWidth;
            const arrowEndX = isLeftToRight ? toX - boxHalfWidth - 3 : toX + boxHalfWidth + 3;
            const midX = (fromX + toX) / 2;

            return (
              <g
                key={`msg-${msg.id}`}
                className="cursor-pointer group"
                onClick={() => onSelectStep(index)}
              >
                {/* Background Row Highlight when active */}
                <rect
                  x="15"
                  y={y - 28}
                  width={canvasWidth - 30}
                  height={messageRowHeight - 8}
                  rx="8"
                  className={`transition-all duration-200 ${
                    isCurrent
                      ? 'fill-cyan-500/10 stroke-cyan-500/40 dark:fill-cyan-500/15 dark:stroke-cyan-400/40 stroke'
                      : 'fill-transparent hover:fill-slate-100/60 dark:hover:fill-slate-800/40'
                  }`}
                />

                {/* Activation Boxes at both endpoints */}
                <rect
                  x={fromX - boxHalfWidth}
                  y={y - 14}
                  width={boxHalfWidth * 2}
                  height={28}
                  rx="2"
                  className={`transition-colors ${
                    isCurrent
                      ? 'fill-cyan-500 stroke-cyan-600'
                      : isPast
                      ? 'fill-slate-400 dark:fill-slate-600'
                      : 'fill-slate-200 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700'
                  }`}
                />

                <rect
                  x={toX - boxHalfWidth}
                  y={y - 14}
                  width={boxHalfWidth * 2}
                  height={28}
                  rx="2"
                  className={`transition-colors ${
                    isCurrent
                      ? 'fill-emerald-500 stroke-emerald-600'
                      : isPast
                      ? 'fill-slate-400 dark:fill-slate-600'
                      : 'fill-slate-200 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700'
                  }`}
                />

                {/* Message Connecting Arrow Line */}
                <line
                  x1={arrowStartX}
                  y1={y}
                  x2={arrowEndX}
                  y2={y}
                  stroke={isCurrent ? strokeColor : isPast ? '#64748B' : '#94A3B8'}
                  strokeWidth={isCurrent ? 2.5 : 1.5}
                  strokeDasharray={strokeDasharray}
                  markerEnd={`url(#${markerId})`}
                  className="transition-all duration-200"
                />

                {/* Animated Packet Pulse if currently active */}
                {isCurrent && (
                  <circle
                    r="4"
                    fill={strokeColor}
                    className="drop-shadow-sm"
                  >
                    <animate
                      attributeName="cx"
                      from={arrowStartX}
                      to={arrowEndX}
                      dur="1.2s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="cy"
                      values={`${y}; ${y}`}
                      dur="1.2s"
                      repeatCount="indefinite"
                    />
                  </circle>
                )}

                {/* Step Number Badge */}
                <g transform={`translate(${isLeftToRight ? fromX + 16 : fromX - 32}, ${y - 18})`}>
                  <rect
                    width="16"
                    height="16"
                    rx="8"
                    className={
                      isCurrent
                        ? 'fill-cyan-500'
                        : isPast
                        ? 'fill-slate-700 dark:fill-slate-600'
                        : 'fill-slate-300 dark:fill-slate-800'
                    }
                  />
                  <text
                    x="8"
                    y="11.5"
                    textAnchor="middle"
                    className="text-[9px] font-bold fill-white font-mono"
                  >
                    {msg.stepNumber}
                  </text>
                </g>

                {/* Message Label Text (Centered above arrow) */}
                <text
                  x={midX}
                  y={y - 8}
                  textAnchor="middle"
                  className={`text-[11px] font-mono tracking-tight transition-colors ${
                    isCurrent
                      ? 'font-bold fill-slate-900 dark:fill-white'
                      : 'font-medium fill-slate-600 dark:fill-slate-400 group-hover:fill-slate-900 dark:group-hover:fill-slate-200'
                  }`}
                >
                  {msg.label}
                </text>

                {/* Latency & Protocol Subtext below arrow */}
                <text
                  x={midX}
                  y={y + 16}
                  textAnchor="middle"
                  className="text-[9.5px] fill-slate-400 dark:fill-slate-500 font-mono"
                >
                  {msg.latencyEstimate ? `~${msg.latencyEstimate}` : ''}
                  {msg.latencyEstimate && msg.contract.protocol ? ' · ' : ''}
                  {msg.contract.protocol}
                </text>
              </g>
            );
          })}

          {/* 3. Lifeline Header Boxes (Drawn on top) */}
          {lifelines.map((ll) => {
            const x = lifelineXMap[ll.id];
            const theme = getLifelineColorTheme(ll.color);
            const boxWidth = 140;
            const boxX = x - boxWidth / 2;

            return (
              <g key={`header-${ll.id}`}>
                {/* Header Container */}
                <foreignObject
                  x={boxX}
                  y={6}
                  width={boxWidth}
                  height={headerHeight}
                  className="overflow-visible"
                >
                  <div
                    className={`h-[68px] rounded-lg border p-2 flex flex-col justify-between items-center text-center shadow-xs transition-all ${theme.bg} ${theme.border}`}
                  >
                    <div className="flex items-center gap-1.5 w-full justify-center">
                      {renderLifelineIcon(ll.iconName, theme.text)}
                      <span className="font-semibold text-[11px] text-slate-800 dark:text-slate-100 truncate max-w-[100px]">
                        {ll.label}
                      </span>
                    </div>

                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono leading-tight truncate w-full px-1">
                      {ll.sublabel}
                    </div>

                    <div className="text-[9px] px-1.5 py-0.5 rounded bg-white/80 dark:bg-black/40 text-slate-600 dark:text-slate-300 font-mono border border-slate-200/50 dark:border-slate-800/50 truncate max-w-full">
                      {ll.techStack}
                    </div>
                  </div>
                </foreignObject>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Footer Navigation Tip */}
      <div className="px-4 py-2 bg-slate-50 dark:bg-slate-900/40 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
        <span>💡 Nhấp trực tiếp vào bất kỳ bước nào trong sơ đồ để xem Wire Contract chi tiết</span>
        <span className="font-mono">
          Bước {currentStepIndex + 1} / {messages.length}
        </span>
      </div>
    </div>
  );
};
