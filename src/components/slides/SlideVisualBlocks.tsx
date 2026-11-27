/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  FeynmanGuide,
  SlideContextScenario,
  SlideEraFlowItem,
  SlideImpactMetric,
  SlideTradeoffSolution,
} from '../../types/architecture';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RotateCw,
  Sparkles,
  Zap,
} from 'lucide-react';

/* ============================================================================
 * SLIDE 1: 2-TIER INTERACTIVE SVG ANALOGY FLOW (ELI5 <-> SYSTEM)
 * ========================================================================== */
interface AnalogyFlowVisualProps {
  guide: FeynmanGuide;
  isDark: boolean;
}

export const AnalogyFlowVisual: React.FC<AnalogyFlowVisualProps> = ({
  guide,
  isDark,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const mappings = guide.everydayAnalogy.mappings;
  const activeItem = mappings[selectedIdx] || mappings[0];

  const palette = {
    canvasBg: isDark ? '#080D1A' : '#F8FAFC',
    gridDot: isDark ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.08)',
    cardFill: isDark ? '#0F172A' : '#FFFFFF',
    cardActiveFill: isDark ? '#0E2439' : '#ECFEFF',
    border: isDark ? '#1E293B' : '#CBD5E1',
    borderActive: isDark ? '#22D3EE' : '#0891B2',
    ink: isDark ? '#F1F5F9' : '#0F172A',
    muted: isDark ? '#94A3B8' : '#64748B',
    cyan: isDark ? '#22D3EE' : '#0891B2',
    amber: isDark ? '#FBBF24' : '#D97706',
    emerald: isDark ? '#34D399' : '#059669',
  };

  const count = mappings.length;
  const svgW = 880;
  const svgH = 264;
  const padX = 28;
  const gap = 16;
  const boxW = Math.floor((svgW - padX * 2 - gap * (count - 1)) / count);
  const boxH = 74;
  const topY = 38;
  const botY = 166;

  return (
    <div className="flex flex-col gap-3 flex-1 min-h-0">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D1A] overflow-hidden flex-1 flex items-center justify-center p-2">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-full max-h-[290px]"
          role="img"
          aria-label="Sơ đồ ánh xạ 2 tầng từ ẩn dụ đời thường sang kiến trúc hệ thống"
        >
          <defs>
            <pattern
              id="slide-eli5-dots"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="2" cy="2" r="1" fill={palette.gridDot} />
            </pattern>
            <marker
              id="eli5-arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill={palette.cyan} />
            </marker>
            <marker
              id="eli5-arrow-muted"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill={palette.muted} opacity="0.45" />
            </marker>
          </defs>

          <rect x="0" y="0" width={svgW} height={svgH} fill={palette.canvasBg} />
          <rect x="0" y="0" width={svgW} height={svgH} fill="url(#slide-eli5-dots)" />

          {/* Tier Labels */}
          <text
            x={padX}
            y={24}
            fill={palette.amber}
            fontSize="10"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fontWeight="700"
            letterSpacing="1.2"
          >
            TẦNG 1 · ẨN DỤ ĐỜI THƯỜNG (ELI5)
          </text>
          <text
            x={padX}
            y={152}
            fill={palette.cyan}
            fontSize="10"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fontWeight="700"
            letterSpacing="1.2"
          >
            TẦNG 2 · THÀNH PHẦN KIẾN TRÚC THẬT
          </text>

          {/* Horizontal Flow Arrows on Top & Bottom */}
          {mappings.slice(0, -1).map((_, idx) => {
            const x1 = padX + idx * (boxW + gap) + boxW + 2;
            const x2 = padX + (idx + 1) * (boxW + gap) - 3;
            const midTopY = topY + boxH / 2;
            const midBotY = botY + boxH / 2;
            return (
              <g key={`h-flow-${idx}`} opacity="0.55">
                <line
                  x1={x1}
                  y1={midTopY}
                  x2={x2}
                  y2={midTopY}
                  stroke={palette.muted}
                  strokeWidth="1.5"
                  markerEnd="url(#eli5-arrow-muted)"
                />
                <line
                  x1={x1}
                  y1={midBotY}
                  x2={x2}
                  y2={midBotY}
                  stroke={palette.muted}
                  strokeWidth="1.5"
                  markerEnd="url(#eli5-arrow-muted)"
                />
              </g>
            );
          })}

          {/* Mapping Columns */}
          {mappings.map((m, idx) => {
            const x = padX + idx * (boxW + gap);
            const cx = x + boxW / 2;
            const isSelected = idx === selectedIdx;

            return (
              <g
                key={idx}
                onClick={() => setSelectedIdx(idx)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedIdx(idx);
                  }
                }}
              >
                {/* Vertical Bridge Line */}
                <line
                  x1={cx}
                  y1={topY + boxH + 2}
                  x2={cx}
                  y2={botY - 6}
                  stroke={isSelected ? palette.cyan : palette.muted}
                  strokeWidth={isSelected ? 2.2 : 1.2}
                  strokeDasharray={isSelected ? undefined : '4 4'}
                  opacity={isSelected ? 1 : 0.4}
                  markerEnd={
                    isSelected ? 'url(#eli5-arrow-active)' : 'url(#eli5-arrow-muted)'
                  }
                />

                {/* Top Everyday Node */}
                <rect
                  x={x}
                  y={topY}
                  width={boxW}
                  height={boxH}
                  rx="8"
                  fill={isSelected ? palette.cardActiveFill : palette.cardFill}
                  stroke={isSelected ? palette.amber : palette.border}
                  strokeWidth={isSelected ? 2 : 1}
                />
                <text
                  x={x + 12}
                  y={topY + 22}
                  fill={palette.amber}
                  fontSize="10"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fontWeight="700"
                >
                  0{idx + 1} · ĐỜI THỰC
                </text>
                <text
                  x={x + 12}
                  y={topY + 46}
                  fill={palette.ink}
                  fontSize="13"
                  fontWeight="700"
                >
                  {m.everydayShort}
                </text>

                {/* Bottom System Node */}
                <rect
                  x={x}
                  y={botY}
                  width={boxW}
                  height={boxH}
                  rx="8"
                  fill={isSelected ? palette.cardActiveFill : palette.cardFill}
                  stroke={isSelected ? palette.borderActive : palette.border}
                  strokeWidth={isSelected ? 2 : 1}
                />
                <text
                  x={x + 12}
                  y={botY + 22}
                  fill={palette.cyan}
                  fontSize="10"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fontWeight="700"
                >
                  HỆ THỐNG
                </text>
                <text
                  x={x + 12}
                  y={botY + 46}
                  fill={palette.ink}
                  fontSize="13"
                  fontWeight="700"
                >
                  {m.systemShort}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Single-Line Interactive Mapping Inspection Strip */}
      <div className="rounded-xl px-4 py-3 bg-slate-50 dark:bg-[#0F1627] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm min-w-0">
          <span className="font-mono text-xs font-bold text-amber-700 dark:text-amber-400">
            0{selectedIdx + 1}
          </span>
          <span className="font-semibold text-slate-900 dark:text-white">
            {activeItem.everydayShort}
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
          <span className="font-semibold text-cyan-700 dark:text-cyan-300">
            {activeItem.systemEquivalent}
          </span>
          <span className="text-slate-400 hidden md:inline">·</span>
          <span className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm">
            {activeItem.whyItMatches}
          </span>
        </div>
        <span className="text-[11px] font-mono text-slate-400 shrink-0">
          Click khối để đổi ánh xạ
        </span>
      </div>
    </div>
  );
};

/* ============================================================================
 * SLIDE 2: INTERACTIVE 3-ERA BOTTLENECK FLOW CHART
 * ========================================================================== */
interface EraBottleneckVisualProps {
  eras: SlideEraFlowItem[];
  isDark: boolean;
}

export const EraBottleneckVisual: React.FC<EraBottleneckVisualProps> = ({
  eras,
  isDark,
}) => {
  const [selectedEraIdx, setSelectedEraIdx] = useState(0);
  const activeEra = eras[selectedEraIdx] || eras[0];
  const isCompactMulti = eras.length > 3;
  const isTargetHealthy = activeEra.bottleneckNodeIndex < 0;

  const palette = {
    bg: isDark ? '#080D1A' : '#F8FAFC',
    card: isDark ? '#0F172A' : '#FFFFFF',
    border: isDark ? '#1E293B' : '#CBD5E1',
    ink: isDark ? '#F1F5F9' : '#0F172A',
    muted: isDark ? '#94A3B8' : '#64748B',
    dangerFill: isDark ? 'rgba(244,63,94,0.14)' : 'rgba(225,29,72,0.08)',
    dangerStroke: isDark ? '#FB7185' : '#E11D48',
    successFill: isDark ? 'rgba(16,185,129,0.14)' : 'rgba(5,150,105,0.08)',
    successStroke: isDark ? '#34D399' : '#059669',
    cyan: isDark ? '#22D3EE' : '#0891B2',
  };

  const svgW = 860;
  const svgH = isCompactMulti ? 176 : 200;
  const boxW = 224;
  const boxH = isCompactMulti ? 80 : 88;
  const gap = 58;
  const startX = (svgW - (boxW * 3 + gap * 2)) / 2;
  const boxY = isCompactMulti ? 50 : 58;

  return (
    <div className="flex flex-col gap-3 flex-1 min-h-0">
      {/* Era Selector Tabs (3 cols x 1 row for 3 eras, or 3 cols x 2 compact rows for 6 stages) */}
      <div
        className={`grid gap-2 ${
          isCompactMulti ? 'grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 sm:grid-cols-3'
        }`}
      >
        {eras.map((era, idx) => {
          const isActive = idx === selectedEraIdx;
          const isHealthyEra = era.bottleneckNodeIndex < 0;
          return (
            <button
              key={era.id}
              type="button"
              onClick={() => setSelectedEraIdx(idx)}
              className={`${
                isCompactMulti ? 'px-3 py-2' : 'p-3.5'
              } rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                isActive
                  ? isHealthyEra
                    ? 'bg-emerald-500/10 dark:bg-emerald-500/15 border-emerald-500/50'
                    : 'bg-cyan-500/10 dark:bg-cyan-500/15 border-cyan-500/45'
                  : 'bg-slate-50 dark:bg-[#0F1627] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono mb-0.5">
                <span
                  className={`font-bold uppercase ${
                    isHealthyEra
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-cyan-700 dark:text-cyan-400'
                  }`}
                >
                  {era.era}
                </span>
                <span
                  className={`font-semibold tabular-nums truncate ${
                    isHealthyEra
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {era.metricBadge}
                </span>
              </div>
              <p
                className={`${
                  isCompactMulti ? 'text-xs' : 'text-sm'
                } font-bold text-slate-900 dark:text-white leading-snug truncate`}
              >
                {era.title}
              </p>
            </button>
          );
        })}
      </div>

      {/* Bottleneck Flow SVG */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D1A] flex-1 flex items-center justify-center p-2 min-h-0">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className={`w-full h-full ${isCompactMulti ? 'max-h-[190px]' : 'max-h-[230px]'}`}
          role="img"
          aria-label={`Sơ đồ điểm nghẽn ${activeEra.title}`}
        >
          <defs>
            <marker
              id="era-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path
                d="M 0 1 L 10 5 L 0 9 z"
                fill={isTargetHealthy ? palette.successStroke : palette.cyan}
              />
            </marker>
          </defs>

          <rect x="0" y="0" width={svgW} height={svgH} fill={palette.bg} />

          {/* Connecting Arrows */}
          {[0, 1].map((idx) => {
            const x1 = startX + idx * (boxW + gap) + boxW + 4;
            const x2 = startX + (idx + 1) * (boxW + gap) - 6;
            const cy = boxY + boxH / 2;
            return (
              <line
                key={idx}
                x1={x1}
                y1={cy}
                x2={x2}
                y2={cy}
                stroke={isTargetHealthy ? palette.successStroke : palette.cyan}
                strokeWidth="2"
                markerEnd="url(#era-arrow)"
              />
            );
          })}

          {/* 3 Pipeline Nodes */}
          {activeEra.flowNodes.map((nodeLabel, idx) => {
            const x = startX + idx * (boxW + gap);
            const isBottleneck = idx === activeEra.bottleneckNodeIndex;
            const fill = isTargetHealthy
              ? palette.successFill
              : isBottleneck
              ? palette.dangerFill
              : palette.card;
            const stroke = isTargetHealthy
              ? palette.successStroke
              : isBottleneck
              ? palette.dangerStroke
              : palette.border;

            return (
              <g key={idx}>
                {isBottleneck && (
                  <text
                    x={x + boxW / 2}
                    y={boxY - 12}
                    textAnchor="middle"
                    fill={palette.dangerStroke}
                    fontSize="10"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fontWeight="700"
                    letterSpacing="1"
                  >
                    ▲ ĐIỂM NGHẼN (BOTTLENECK)
                  </text>
                )}

                {isTargetHealthy && idx === 1 && (
                  <text
                    x={x + boxW / 2}
                    y={boxY - 12}
                    textAnchor="middle"
                    fill={palette.successStroke}
                    fontSize="10"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fontWeight="700"
                    letterSpacing="1"
                  >
                    ✓ PRODUCTION BASELINE (19 DECISIONS)
                  </text>
                )}

                <rect
                  x={x}
                  y={boxY}
                  width={boxW}
                  height={boxH}
                  rx="8"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isBottleneck || isTargetHealthy ? 2 : 1.2}
                />

                <text
                  x={x + 14}
                  y={boxY + 24}
                  fill={
                    isTargetHealthy
                      ? palette.successStroke
                      : isBottleneck
                      ? palette.dangerStroke
                      : palette.muted
                  }
                  fontSize="10"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fontWeight="700"
                >
                  {isTargetHealthy
                    ? `LAYER 0${idx + 1}`
                    : isBottleneck
                    ? activeEra.metricBadge
                    : `STAGE 0${idx + 1}`}
                </text>

                <text
                  x={x + 14}
                  y={boxY + 50}
                  fill={palette.ink}
                  fontSize="13"
                  fontWeight="700"
                >
                  {nodeLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Single-Line Bottleneck Diagnosis + Causal Evolution Trigger */}
      <div
        className={`rounded-xl px-4 py-2.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-800 dark:text-slate-200 ${
          isTargetHealthy
            ? 'bg-emerald-500/10 dark:bg-emerald-950/25 border-emerald-500/35'
            : 'bg-rose-500/8 dark:bg-rose-950/25 border-rose-500/30'
        }`}
      >
        <div className="flex items-start sm:items-center gap-2 min-w-0">
          {isTargetHealthy ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5 sm:mt-0" />
          )}
          <span className="leading-snug">
            <strong
              className={
                isTargetHealthy
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-rose-700 dark:text-rose-300'
              }
            >
              {activeEra.title}:
            </strong>{' '}
            {activeEra.bottleneckReason}
          </span>
        </div>

        {activeEra.nextDriverShort && (
          <span className="font-mono text-[11px] font-semibold text-cyan-700 dark:text-cyan-400 shrink-0 whitespace-nowrap">
            → {activeEra.nextDriverShort}
          </span>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * SLIDE 3: INTERACTIVE MYTH -> REALITY FLIP CARDS
 * ========================================================================== */
interface MythRealityFlipVisualProps {
  guide: FeynmanGuide;
}

export const MythRealityFlipVisual: React.FC<MythRealityFlipVisualProps> = ({
  guide,
}) => {
  const [revealed, setRevealed] = useState<boolean[]>([false, false, false]);
  const allRevealed = revealed.every(Boolean);

  const toggleCard = (idx: number) => {
    setRevealed((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const toggleAll = () => {
    setRevealed(allRevealed ? [false, false, false] : [true, true, true]);
  };

  return (
    <div className="flex flex-col gap-4 flex-1 min-h-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
          Click từng thẻ để lật sự thật Production ({revealed.filter(Boolean).length}/3 đã mở)
        </span>
        <button
          type="button"
          onClick={toggleAll}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5"
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>{allRevealed ? 'Úp lại tất cả' : 'Lật tất cả đáp án'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1">
        {guide.misconceptions.map((item, idx) => {
          const isOpen = revealed[idx];
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggleCard(idx)}
              className={`rounded-xl p-5 border text-left transition-all duration-150 flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                isOpen
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-500/45'
                  : 'bg-amber-50/60 dark:bg-amber-950/15 border-amber-500/35 hover:border-amber-500/65'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-wider font-bold">
                  <span
                    className={
                      isOpen
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }
                  >
                    {isOpen ? `THỰC TẾ #0${idx + 1}` : `NGỘ NHẬN #0${idx + 1}`}
                  </span>
                  <span
                    className={
                      isOpen
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }
                  >
                    {item.riskTag}
                  </span>
                </div>

                {isOpen ? (
                  <div className="space-y-2.5">
                    <p className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {item.realityShort}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                      {item.productionReality}
                    </p>
                  </div>
                ) : (
                  <p className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                    “{item.mythShort}”
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800/80 flex items-center justify-between text-xs font-medium">
                {isOpen ? (
                  <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Đã mở sự thật</span>
                  </span>
                ) : (
                  <span className="text-amber-800 dark:text-amber-300 inline-flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Bấm để kiểm chứng thực tế</span>
                  </span>
                )}
                <RotateCw className="w-3.5 h-3.5 text-slate-400" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
 * SLIDE 6: 5-DIMENSION VISUAL SCORE CHART + CONTEXT RECOMMENDER
 * ========================================================================== */
interface TradeoffMatrixVisualProps {
  dimensions: string[];
  solutions: SlideTradeoffSolution[];
  scenarios: SlideContextScenario[];
}

export const TradeoffMatrixVisual: React.FC<TradeoffMatrixVisualProps> = ({
  dimensions,
  solutions,
  scenarios,
}) => {
  const [selectedContextId, setSelectedContextId] = useState<string>(
    scenarios[0]?.id || ''
  );

  const activeContext =
    scenarios.find((s) => s.id === selectedContextId) || scenarios[0];
  const recommendedId = activeContext?.recommendedSolutionId;

  const barColors = [
    { fill: 'fill-cyan-500 dark:fill-cyan-400', dot: 'bg-cyan-500 dark:bg-cyan-400' },
    { fill: 'fill-violet-500 dark:fill-violet-400', dot: 'bg-violet-500 dark:bg-violet-400' },
    { fill: 'fill-amber-500 dark:fill-amber-400', dot: 'bg-amber-500 dark:bg-amber-400' },
  ];

  return (
    <div className="flex flex-col gap-4 flex-1 min-h-0">
      {/* 3 Context Selector Buttons */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {scenarios.map((ctx) => {
          const isActive = ctx.id === activeContext?.id;
          return (
            <button
              key={ctx.id}
              type="button"
              onClick={() => setSelectedContextId(ctx.id)}
              className={`px-3.5 py-2.5 rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                isActive
                  ? 'bg-cyan-500/12 dark:bg-cyan-500/18 border-cyan-500/45 text-slate-900 dark:text-white'
                  : 'bg-slate-50 dark:bg-[#0F1627] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-700 dark:text-cyan-400 font-semibold block">
                Bối cảnh hệ thống
              </span>
              <span className="text-xs sm:text-sm font-bold block mt-0.5">
                {ctx.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* 5-Dimension Grouped Bar Chart */}
      <div className="rounded-xl p-4 sm:p-5 bg-slate-50 dark:bg-[#080D1A] border border-slate-200 dark:border-slate-800 flex-1 flex flex-col justify-between gap-4">
        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pb-2 border-b border-slate-200 dark:border-slate-800">
          {solutions.map((sol, idx) => {
            const isRec = sol.id === recommendedId;
            return (
              <div
                key={sol.id}
                className={`flex items-center gap-2 text-xs transition-opacity ${
                  isRec ? 'opacity-100 font-bold text-slate-900 dark:text-white' : 'opacity-55 text-slate-600 dark:text-slate-400'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-sm shrink-0 ${barColors[idx % barColors.length].dot}`} />
                <span>{sol.name}</span>
                {isRec && (
                  <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 uppercase">
                    ★ Khuyên dùng
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* 5 Dimension Rows */}
        <div className="space-y-3">
          {dimensions.map((dim, dimIdx) => (
            <div key={dim} className="grid grid-cols-12 items-center gap-3">
              <span className="col-span-4 sm:col-span-3 text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
                {dim}
              </span>
              <div className="col-span-8 sm:col-span-9 space-y-1">
                {solutions.map((sol, solIdx) => {
                  const score = sol.scores[dimIdx] ?? 50;
                  const isRec = sol.id === recommendedId;
                  return (
                    <div
                      key={sol.id}
                      className={`flex items-center gap-2 transition-opacity ${
                        isRec ? 'opacity-100' : 'opacity-40'
                      }`}
                    >
                      <svg
                        viewBox="0 0 100 8"
                        preserveAspectRatio="none"
                        className="flex-1 h-2 rounded-full overflow-hidden"
                      >
                        <rect
                          x="0"
                          y="0"
                          width="100"
                          height="8"
                          className="fill-slate-200 dark:fill-slate-800"
                        />
                        <rect
                          x="0"
                          y="0"
                          width={score}
                          height="8"
                          className={barColors[solIdx % barColors.length].fill}
                        />
                      </svg>
                      <span className="w-7 text-right text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {score}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Single-Line Context Verdict */}
      {activeContext && (
        <div className="rounded-xl px-4 py-3 bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2.5 text-xs sm:text-sm text-slate-800 dark:text-slate-100">
          <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>
            <strong className="text-emerald-700 dark:text-emerald-300">
              Chọn {solutions.find((s) => s.id === recommendedId)?.name}:
            </strong>{' '}
            {activeContext.reason}
          </span>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * SLIDE 7: QUANTITATIVE BEFORE/AFTER IMPACT BAR CHART + 3-BLOCK FLOW
 * ========================================================================== */
interface CaseImpactVisualProps {
  metrics: SlideImpactMetric[];
  flow3Steps: {
    problemShort: string;
    solutionShort: string;
    outcomeShort: string;
  };
}

export const CaseImpactVisual: React.FC<CaseImpactVisualProps> = ({
  metrics,
  flow3Steps,
}) => {
  return (
    <div className="flex flex-col gap-4 flex-1 min-h-0">
      {/* 3-Block Micro Flow */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-xl p-3.5 bg-rose-50/70 dark:bg-rose-950/20 border border-rose-500/30">
          <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-rose-700 dark:text-rose-400 block mb-1">
            01 · Điểm nghẽn gốc
          </span>
          <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
            {flow3Steps.problemShort}
          </p>
        </div>

        <div className="rounded-xl p-3.5 bg-cyan-50/70 dark:bg-cyan-950/20 border border-cyan-500/30">
          <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-cyan-700 dark:text-cyan-400 block mb-1">
            02 · Kiến trúc áp dụng
          </span>
          <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
            {flow3Steps.solutionShort}
          </p>
        </div>

        <div className="rounded-xl p-3.5 bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-500/30">
          <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-emerald-700 dark:text-emerald-400 block mb-1">
            03 · Kết quả đo lường
          </span>
          <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
            {flow3Steps.outcomeShort}
          </p>
        </div>
      </div>

      {/* Quantitative Before / After Horizontal Bar Chart */}
      <div className="rounded-xl p-5 bg-slate-50 dark:bg-[#080D1A] border border-slate-200 dark:border-slate-800 flex-1 flex flex-col justify-center gap-5">
        {metrics.map((m, idx) => (
          <div key={idx} className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                {m.label}
              </span>
              <span className="text-base sm:text-lg font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400 shrink-0">
                {m.deltaTag}
              </span>
            </div>

            <div className="space-y-1.5">
              {/* Before Bar */}
              <div className="grid grid-cols-12 items-center gap-3">
                <span className="col-span-2 text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">
                  Trước
                </span>
                <div className="col-span-7">
                  <svg
                    viewBox="0 0 100 10"
                    preserveAspectRatio="none"
                    className="w-full h-2.5 rounded-full overflow-hidden block"
                  >
                    <rect
                      x="0"
                      y="0"
                      width="100"
                      height="10"
                      className="fill-slate-200 dark:fill-slate-800"
                    />
                    <rect
                      x="0"
                      y="0"
                      width={m.beforePct}
                      height="10"
                      className="fill-slate-400 dark:fill-slate-600"
                    />
                  </svg>
                </div>
                <span className="col-span-3 text-right text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {m.beforeLabel}
                </span>
              </div>

              {/* After Bar */}
              <div className="grid grid-cols-12 items-center gap-3">
                <span className="col-span-2 text-[11px] font-mono uppercase font-semibold text-emerald-700 dark:text-emerald-400">
                  Sau
                </span>
                <div className="col-span-7">
                  <svg
                    viewBox="0 0 100 10"
                    preserveAspectRatio="none"
                    className="w-full h-2.5 rounded-full overflow-hidden block"
                  >
                    <rect
                      x="0"
                      y="0"
                      width="100"
                      height="10"
                      className="fill-slate-200 dark:fill-slate-800"
                    />
                    <rect
                      x="0"
                      y="0"
                      width={m.afterPct}
                      height="10"
                      className="fill-emerald-500 dark:fill-emerald-400"
                    />
                  </svg>
                </div>
                <span className="col-span-3 text-right text-xs sm:text-sm font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {m.afterLabel}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
