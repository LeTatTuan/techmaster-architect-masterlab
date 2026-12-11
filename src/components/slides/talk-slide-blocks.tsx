/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Slide blocks for talk decks (slide kinds declared per spec, e.g. Outbox v2).
 */

import React, { useState } from 'react';
import { EvolutionStageItem, TalkDeckContent } from '../../types/architecture';
import { EvolutionInteractiveLadder } from '../sections/EvolutionInteractiveLadder';
import { ProblemPatternDeltaDiagram } from './problem-pattern-delta-diagram';
import { DualWriteTrapDiagram } from './dual-write-trap-diagram';
import { EvolutionStageVisualizer } from './evolution-stage-visualizer';
import { ReliabilityConcurrencyDiagram } from './reliability-concurrency-diagram';
import { FailureRecoveryDiagram } from './failure-recovery-diagram';
import { OperationsLifecycleDiagram } from './operations-lifecycle-diagram';
import { OutboxFlowDiagram, OutboxFlowStep } from './outbox-flow-diagram';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  CircleSlash,
  Eye,
  EyeOff,
  Quote,
} from 'lucide-react';

const EYEBROW = 'text-[10.5px] font-mono uppercase tracking-wider font-bold';
const CODE_HINT =
  'block text-[11px] font-mono leading-relaxed px-3 py-2 rounded-lg bg-[#0f1015] text-[#e5e7eb] border border-[#23262d] overflow-x-auto whitespace-pre-wrap break-words';

export const TalkSlideHeader: React.FC<{
  eyebrow: string;
  heading: string;
  toneClass?: string;
  slideTag?: string;
  timeLabel?: string;
  isTactile?: boolean;
}> = ({
  eyebrow,
  heading,
  toneClass = 'text-cyan-700 dark:text-cyan-400',
  slideTag,
  timeLabel,
  isTactile = true,
}) => {
  if (!isTactile) {
    return (
      <div className="shrink-0">
        <span className={`text-[11px] font-mono uppercase tracking-wider font-semibold block mb-1 ${toneClass}`}>
          {eyebrow}
        </span>
        <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-white text-balance">
          {heading}
        </h2>
      </div>
    );
  }

  return (
    <div className="shrink-0">
      <div className="flex flex-wrap items-center gap-2 mb-1.5">
        {slideTag ? (
          <>
            <span className="tactile-tag tactile-tag--mint font-mono text-[10.5px] uppercase tracking-wider">
              {slideTag}
            </span>
            <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-[var(--muted)]">
              {eyebrow}
            </span>
            {timeLabel && (
              <span className="tactile-tag tactile-tag--sand font-mono text-[10.5px] tabular-nums">
                {timeLabel}
              </span>
            )}
          </>
        ) : (
          <span className="tactile-tag tactile-tag--sand font-mono text-[10.5px] uppercase tracking-wider">
            {eyebrow}
          </span>
        )}
      </div>
      <h2 className="text-xl sm:text-2xl lg:text-[26px] font-extrabold tracking-[-0.015em] leading-[1.2] text-[var(--ink)] text-balance">
        {heading}
      </h2>
    </div>
  );
};

export const ProblemPatternVisual: React.FC<{ isDark: boolean }> = ({ isDark }) => (
  <ProblemPatternDeltaDiagram isDark={isDark} />
);

export const DualWriteVisual: React.FC<{
  isDark: boolean;
}> = ({ isDark }) => <DualWriteTrapDiagram isDark={isDark} />;

const TAB_BUTTON_BASE =
  'px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]';

const TabBar: React.FC<{
  label: string;
  tabs: { id: string; label: string }[];
  selectedId: string;
  onSelect: (id: string) => void;
}> = ({ label, tabs, selectedId, onSelect }) => (
  <div role="tablist" aria-label={label} className="flex flex-wrap items-center gap-1.5 shrink-0 max-w-full">
    {tabs.map((tab) => {
      const isSelected = selectedId === tab.id;
      return (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={isSelected}
          onClick={() => onSelect(tab.id)}
          className={`${TAB_BUTTON_BASE} ${isSelected ? 'tactile-pop' : 'tactile-ghost'}`}
        >
          {tab.label}
        </button>
      );
    })}
  </div>
);

/** Slide 3: Interactive 6-stage evolution screen (GĐ 0 -> GĐ 5) with live 4-beat fault simulation. */
export const FailureLadderVisual: React.FC<{
  stages: EvolutionStageItem[];
  ladderStageCodes: string[];
  ladderScenarioId?: string;
  isDark: boolean;
}> = ({ stages, ladderStageCodes, ladderScenarioId, isDark }) => {
  const visibleStages =
    ladderStageCodes.length > 0
      ? stages.filter((st) => ladderStageCodes.includes(st.stageCode))
      : stages;
  const resolvedStages = visibleStages.length > 0 ? visibleStages : stages;

  return (
    <EvolutionStageVisualizer
      stages={resolvedStages}
      isDark={isDark}
      initialStageCode="GĐ 1"
      initialScenarioId={ladderScenarioId}
    />
  );
};

export const OutboxFlowVisual: React.FC<{
  flow: TalkDeckContent['outboxFlow'];
  stages: EvolutionStageItem[];
  ladderStageCodes: string[];
  ladderScenarioId?: string;
  isDark: boolean;
}> = ({ flow, stages, ladderStageCodes, ladderScenarioId, isDark }) => {
  const [view, setView] = useState<'flow' | 'demo'>('flow');
  const [activeStep, setActiveStep] = useState<OutboxFlowStep>(0);
  const [showCue, setShowCue] = useState(false);
  const activeFlowStep = activeStep === 0 ? null : flow.steps[activeStep - 1];
  const stepTabs: { id: OutboxFlowStep; label: string }[] = [
    { id: 0, label: 'Toàn cảnh' },
    ...flow.steps.map((step, idx) => ({
      id: (idx + 1) as OutboxFlowStep,
      label: `${step.number} · ${step.title}`,
    })),
  ];

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <TabBar
          label="Chế độ xem slide Outbox"
          tabs={[
            { id: 'flow', label: 'Cơ chế 3 bước' },
            { id: 'demo', label: 'Mô phỏng GĐ 5 (Stress Test)' },
          ]}
          selectedId={view}
          onSelect={(id) => setView(id === 'demo' ? 'demo' : 'flow')}
        />
        {view === 'flow' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <div role="group" aria-label="Chọn bước" className="flex flex-wrap items-center gap-1.5">
              {stepTabs.map((tab) => {
                const isSelected = activeStep === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setActiveStep(tab.id)}
                    className={`${TAB_BUTTON_BASE} ${isSelected ? 'tactile-pop' : 'tactile-ghost'}`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setShowCue((v) => !v)}
              aria-pressed={showCue}
              className={`px-2.5 py-1.5 text-xs inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] ${
                showCue ? 'tactile-pop' : 'tactile-ghost'
              }`}
            >
              {showCue ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>Lời dẫn</span>
            </button>
          </div>
        )}
      </div>

      {view === 'flow' ? (
        <>
          {showCue &&
            (activeFlowStep ? (
              <div
                aria-live="polite"
                className="tactile-card shrink-0 px-4 py-3 flex flex-col lg:flex-row lg:items-center gap-2.5 lg:gap-4"
              >
                <div className="flex items-start gap-2.5 lg:flex-1">
                  <span className="w-7 h-7 rounded-full bg-[var(--green)] border-[1.5px] border-[var(--stroke-on)] text-[var(--ink)] dark:text-[var(--green-3)] text-xs font-mono font-bold tabular-nums shadow-[1px_1.5px_0_var(--drop)] dark:shadow-none flex items-center justify-center shrink-0">
                    {activeFlowStep.number}
                  </span>
                  <p className="text-[13.5px] text-[var(--ink-2)] leading-[1.65]">
                    <span className="font-bold text-[var(--ink)]">{activeFlowStep.title}. </span>
                    {activeFlowStep.detail}
                  </p>
                </div>
                <code data-code-surface="dark" className={`${CODE_HINT} lg:max-w-[46%]`}>
                  {activeFlowStep.codeHint}
                </code>
              </div>
            ) : (
              <div
                aria-live="polite"
                className="shrink-0 rounded-xl px-4 py-3 bg-[var(--green-tile)] border border-[var(--green-tile-line)] flex items-start gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 text-[var(--green-ink)] dark:text-[var(--green-3)] shrink-0 mt-0.5" />
                <p className="text-[13.5px] text-[var(--ink)] leading-[1.65]">{flow.guarantee}</p>
              </div>
            ))}
          <div className="flex-1 min-h-0 flex flex-col justify-center">
            <OutboxFlowDiagram isDark={isDark} activeStep={activeStep} onSelectStep={setActiveStep} />
          </div>
        </>
      ) : (
        <EvolutionInteractiveLadder
          stages={stages}
          visibleStageCodes={ladderStageCodes}
          initialScenarioId={ladderScenarioId}
          compact
        />
      )}
    </div>
  );
};

function findStageCodeOfScenario(stages: EvolutionStageItem[], scenarioId: string): string | null {
  const stage = stages.find((st) => st.scenarios.some((sc) => sc.id === scenarioId));
  return stage ? stage.stageCode : null;
}

export const EdgeCasesVisual: React.FC<{
  stages: EvolutionStageItem[];
  isDark: boolean;
}> = ({ stages, isDark }) => {
  const [demoTarget, setDemoTarget] = useState<{ scenarioId: string; title: string } | null>(null);
  const demoStageCode = demoTarget ? findStageCodeOfScenario(stages, demoTarget.scenarioId) : null;

  if (demoTarget && demoStageCode) {
    return (
      <div className="flex-1 min-h-0 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDemoTarget(null)}
            className="tactile-ghost px-3 py-1.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại sơ đồ Reliability &amp; Concurrency</span>
          </button>
          <span className="tactile-tag tactile-tag--sand text-xs">
            Mô phỏng: {demoTarget.title}
          </span>
        </div>
        <EvolutionInteractiveLadder
          stages={stages}
          visibleStageCodes={[demoStageCode]}
          initialScenarioId={demoTarget.scenarioId}
          compact
        />
      </div>
    );
  }

  return (
    <ReliabilityConcurrencyDiagram
      isDark={isDark}
      onOpenDemo={(scenarioId, title) => setDemoTarget({ scenarioId, title })}
    />
  );
};

export const FailureRecoveryVisual: React.FC<{
  stages: EvolutionStageItem[];
  isDark: boolean;
}> = ({ stages, isDark }) => {
  const [demoTarget, setDemoTarget] = useState<{ scenarioId: string; title: string } | null>(null);
  const demoStageCode = demoTarget ? findStageCodeOfScenario(stages, demoTarget.scenarioId) : null;

  if (demoTarget && demoStageCode) {
    return (
      <div className="flex-1 min-h-0 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDemoTarget(null)}
            className="tactile-ghost px-3 py-1.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại sơ đồ Sự cố &amp; Phục hồi</span>
          </button>
          <span className="tactile-tag tactile-tag--sand text-xs">
            Mô phỏng: {demoTarget.title}
          </span>
        </div>
        <EvolutionInteractiveLadder
          stages={stages}
          visibleStageCodes={[demoStageCode]}
          initialScenarioId={demoTarget.scenarioId}
          compact
        />
      </div>
    );
  }

  return (
    <FailureRecoveryDiagram
      isDark={isDark}
      onOpenDemo={(scenarioId, title) => setDemoTarget({ scenarioId, title })}
    />
  );
};

export const OperationsVisual: React.FC<{ isDark: boolean }> = ({ isDark }) => (
  <OperationsLifecycleDiagram isDark={isDark} />
);

export const TalkTradeoffVisual: React.FC<{ tradeoff: TalkDeckContent['tradeoff'] }> = ({ tradeoff }) => (
  <div className="flex-1 min-h-0 flex flex-col justify-center gap-3.5">
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-3.5">
      {/* Costs Card */}
      <div className="rounded-xl p-4 bg-[var(--paper-2)] border border-[var(--line-strong)] shadow-[var(--card-shadow)] space-y-2.5">
        <span className="tactile-tag tactile-tag--sand font-mono text-[10.5px] uppercase tracking-wider">
          Cái giá của Outbox
        </span>
        <ul className="space-y-2.5">
          {tradeoff.costs.map((cost) => (
            <li
              key={cost}
              className="flex items-start gap-2.5 text-[13px] sm:text-[13.5px] text-[var(--ink-2)] leading-[1.58]"
            >
              <span
                aria-hidden="true"
                className="w-[18px] h-[18px] rounded-[4px] bg-[var(--amber)] border border-[var(--line-strong)] dark:border-[var(--tone-amber)] text-[var(--amber-ink)] font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5"
              >
                −
              </span>
              <span>{cost}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Polling vs CDC Comparison Table (matching .compare in COMPONENTS.md) */}
      <div className="tactile-card overflow-x-auto">
        <table className="w-full text-xs sm:text-[13px] text-left border-collapse">
          <caption className="sr-only">So sánh Polling Publisher với CDC đọc WAL</caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="px-3.5 py-2.5 font-mono text-[10.5px] uppercase tracking-wider text-[var(--muted)] font-bold bg-[var(--paper-2)] border-b border-[var(--line-strong)]"
              >
                Tiêu chí
              </th>
              <th
                scope="col"
                className="px-3.5 py-2.5 font-extrabold text-[var(--ink)] bg-[var(--violet-tile)] border-b border-l border-[var(--violet-tile-line)]"
              >
                Polling Publisher
              </th>
              <th
                scope="col"
                className="px-3.5 py-2.5 font-extrabold text-[var(--ink)] bg-[var(--green-tile)] border-b border-l border-[var(--green-tile-line)]"
              >
                CDC (đọc WAL)
              </th>
            </tr>
          </thead>
          <tbody>
            {tradeoff.comparison.map((row) => (
              <tr
                key={row.dimension}
                className="border-b last:border-b-0 border-[var(--line)] align-top hover:bg-[var(--surface-hover)]/50 transition-colors"
              >
                <th
                  scope="row"
                  className="px-3.5 py-2.5 font-bold text-[var(--ink)] bg-[var(--paper-2)]/50 whitespace-nowrap"
                >
                  {row.dimension}
                </th>
                <td className="px-3.5 py-2.5 text-[var(--ink-2)] border-l border-[var(--line-soft)] leading-[1.55]">
                  {row.polling}
                </td>
                <td className="px-3.5 py-2.5 text-[var(--ink-2)] border-l border-[var(--line-soft)] leading-[1.55]">
                  {row.cdc}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>

    {/* "Khi nào KHÔNG cần Outbox" Warn Callout */}
    <div className="rounded-xl p-4 bg-[var(--red-tint)] border-[1.3px] border-[var(--red-border)] space-y-2.5">
      <div className="flex items-center gap-2">
        <span className="w-6 h-6 rounded-[7px] bg-[var(--red-icon-bg)] border border-[var(--red-border)] flex items-center justify-center text-[var(--red-ink)] shrink-0">
          <CircleSlash className="w-3.5 h-3.5" />
        </span>
        <span className={`${EYEBROW} text-[var(--red-ink)]`}>
          Khi nào KHÔNG cần Outbox
        </span>
      </div>
      <ul className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {tradeoff.whenNotToUse.map((item) => (
          <li
            key={item}
            className="rounded-lg px-3.5 py-2.5 bg-[var(--surface-elevated)] border border-[var(--red-border)] text-[13px] text-[var(--ink)] leading-[1.55]"
          >
            {item}
          </li>
        ))}
      </ul>
    </div>
  </div>
);

const SUMMARY_TAG_VARIANTS = [
  'tactile-tag--blue',
  'tactile-tag--mint',
  'tactile-tag--sand',
];

export const TalkSummaryVisual: React.FC<{ summary: TalkDeckContent['summary'] }> = ({ summary }) => {
  const splitIdx = summary.closingLine.indexOf('. ');
  const hasTwoParts = splitIdx > 0 && splitIdx < summary.closingLine.length - 3;
  const leadSentence = hasTwoParts ? summary.closingLine.slice(0, splitIdx + 1) : '';
  const highlightSentence = hasTwoParts ? summary.closingLine.slice(splitIdx + 2) : summary.closingLine;

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-center gap-4">
      <dl className="space-y-3">
        {summary.lines.map((line, idx) => {
          const tagVariant = SUMMARY_TAG_VARIANTS[idx % SUMMARY_TAG_VARIANTS.length];
          return (
            <div
              key={line.label}
              className="tactile-card px-4 py-3.5 grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-2 sm:gap-4 items-baseline"
            >
              <dt className={`tactile-tag ${tagVariant} font-mono text-[11px] uppercase tracking-wider font-bold justify-self-start`}>
                {line.label}
              </dt>
              <dd className="text-sm sm:text-[15px] text-[var(--ink)] leading-[1.68]">
                {line.text}
              </dd>
            </div>
          );
        })}
      </dl>

      <blockquote className="rounded-2xl px-5 py-5 bg-[var(--green-tile)] border-[1.5px] border-[var(--stroke-on)] shadow-[2px_3px_0_var(--drop)] dark:shadow-none flex items-start gap-3.5">
        <span
          aria-hidden="true"
          className="w-9 h-9 rounded-[10px] bg-[var(--green)] border-[1.3px] border-[var(--stroke-on)] text-[var(--ink)] dark:text-[var(--green-3)] flex items-center justify-center shrink-0 mt-0.5"
        >
          <Quote className="w-4 h-4" />
        </span>
        <p className="text-lg sm:text-xl lg:text-[22px] font-extrabold tracking-[-0.015em] text-[var(--ink)] leading-[1.35] text-balance">
          {leadSentence && <span>{leadSentence} </span>}
          <span className="tactile-term">{highlightSentence}</span>
        </p>
      </blockquote>
    </div>
  );
};

export const QaBankVisual: React.FC<{ items: TalkDeckContent['qaBank'] }> = ({ items }) => {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <ul className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 gap-2.5 content-start items-start">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        const answerId = `qa-answer-${idx}`;
        const codeLabel = `Q${String(idx + 1).padStart(2, '0')}`;
        return (
          <li
            key={item.question}
            className={`rounded-xl overflow-hidden transition-all ${
              isOpen
                ? 'bg-[var(--surface-selected)] border-[1.5px] border-[var(--stroke-on)] shadow-[1.5px_2.5px_0_var(--drop)] dark:shadow-none'
                : 'bg-[var(--card)] border border-[var(--line)] shadow-[var(--card-shadow)] hover:border-[var(--line-strong)]'
            }`}
          >
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              aria-expanded={isOpen}
              aria-controls={answerId}
              className="w-full text-left px-3.5 py-2.5 flex items-start justify-between gap-2.5 cursor-pointer hover:bg-[var(--surface-hover)]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--stroke-on)]"
            >
              <span className="flex items-start gap-2.5 text-xs sm:text-[13.5px] font-bold text-[var(--ink)] leading-[1.45]">
                <span
                  className={`font-mono text-[10.5px] font-bold tabular-nums px-1.5 py-0.5 rounded-[5px] border shrink-0 mt-0.5 ${
                    isOpen
                      ? 'bg-[var(--green)] border-[var(--stroke-on)] text-[var(--ink)] dark:text-[var(--green-3)]'
                      : 'bg-[var(--paper-2)] border-[var(--line-strong)] text-[var(--muted)]'
                  }`}
                >
                  {codeLabel}
                </span>
                <span>{item.question}</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[var(--muted)] shrink-0 mt-1 transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-[var(--ink)] dark:text-[var(--green-3)]' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <p
                id={answerId}
                className="px-3.5 pb-3.5 pt-2.5 border-t border-[var(--line)] text-xs sm:text-[13px] text-[var(--ink-2)] leading-[1.68]"
              >
                {item.answer}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
};
