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

const CARD = 'rounded-xl bg-slate-50 dark:bg-[#0F1627] border border-slate-200 dark:border-slate-800';
const EYEBROW = 'text-[10.5px] font-mono uppercase tracking-wider font-semibold';
const CODE_HINT =
  'block text-[11px] font-mono leading-relaxed px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-950 text-slate-100 border border-slate-800 overflow-x-auto whitespace-pre-wrap break-words';

export const TalkSlideHeader: React.FC<{
  eyebrow: string;
  heading: string;
  toneClass?: string;
}> = ({ eyebrow, heading, toneClass = 'text-cyan-700 dark:text-cyan-400' }) => (
  <div className="shrink-0">
    <span className={`text-[11px] font-mono uppercase tracking-wider font-semibold block mb-1 ${toneClass}`}>
      {eyebrow}
    </span>
    <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-white text-balance">
      {heading}
    </h2>
  </div>
);

export const ProblemPatternVisual: React.FC<{ isDark: boolean }> = ({ isDark }) => (
  <ProblemPatternDeltaDiagram isDark={isDark} />
);

export const DualWriteVisual: React.FC<{
  isDark: boolean;
}> = ({ isDark }) => <DualWriteTrapDiagram isDark={isDark} />;

const TAB_BUTTON =
  'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500';
const TAB_SELECTED = 'bg-cyan-600 dark:bg-cyan-500 text-white dark:text-slate-950 border-cyan-600 dark:border-cyan-500';
const TAB_IDLE =
  'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-200 dark:hover:bg-slate-800';

const TabBar: React.FC<{
  label: string;
  tabs: { id: string; label: string }[];
  selectedId: string;
  onSelect: (id: string) => void;
}> = ({ label, tabs, selectedId, onSelect }) => (
  <div role="tablist" aria-label={label} className="flex flex-wrap items-center gap-1.5 shrink-0 max-w-full">
    {tabs.map((tab) => (
      <button
        key={tab.id}
        type="button"
        role="tab"
        aria-selected={selectedId === tab.id}
        onClick={() => onSelect(tab.id)}
        className={`${TAB_BUTTON} ${selectedId === tab.id ? TAB_SELECTED : TAB_IDLE}`}
      >
        {tab.label}
      </button>
    ))}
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
              {stepTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={activeStep === tab.id}
                  onClick={() => setActiveStep(tab.id)}
                  className={`${TAB_BUTTON} ${activeStep === tab.id ? TAB_SELECTED : TAB_IDLE}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowCue((v) => !v)}
              aria-pressed={showCue}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                showCue
                  ? 'bg-amber-500/15 border-amber-500/45 text-amber-800 dark:text-amber-200'
                  : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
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
                className={`${CARD} shrink-0 px-4 py-3 flex flex-col lg:flex-row lg:items-center gap-2.5 lg:gap-4`}
              >
                <div className="flex items-start gap-2.5 lg:flex-1">
                  <span className="w-7 h-7 rounded-full bg-cyan-600 dark:bg-cyan-500 text-white dark:text-slate-950 text-sm font-bold flex items-center justify-center shrink-0">
                    {activeFlowStep.number}
                  </span>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-snug">
                    <span className="font-bold text-slate-900 dark:text-white">{activeFlowStep.title}. </span>
                    {activeFlowStep.detail}
                  </p>
                </div>
                <code className={`${CODE_HINT} lg:max-w-[46%]`}>{activeFlowStep.codeHint}</code>
              </div>
            ) : (
              <div
                aria-live="polite"
                className="shrink-0 rounded-xl px-4 py-3 bg-amber-50/80 dark:bg-amber-950/20 border border-amber-300/70 dark:border-amber-800/60 flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                <p className="text-sm text-amber-950 dark:text-amber-100 leading-snug">{flow.guarantee}</p>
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
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại sơ đồ Reliability &amp; Concurrency</span>
          </button>
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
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
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại sơ đồ Sự cố &amp; Phục hồi</span>
          </button>
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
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
  <div className="flex-1 min-h-0 flex flex-col justify-center gap-4">
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-3.5">
      <div className="rounded-xl p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 space-y-2">
        <span className={`${EYEBROW} block text-amber-800 dark:text-amber-300`}>Cái giá của Outbox</span>
        <ul className="space-y-2">
          {tradeoff.costs.map((cost) => (
            <li key={cost} className="flex items-start gap-2 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-snug">
              <span className="text-amber-600 dark:text-amber-400 font-mono shrink-0">−</span>
              <span>{cost}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className={`${CARD} overflow-x-auto`}>
        <table className="w-full text-xs sm:text-[13px] text-left">
          <caption className="sr-only">So sánh Polling Publisher với CDC đọc WAL</caption>
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800">
              <th scope="col" className="px-3 py-2 font-mono text-[10.5px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                Tiêu chí
              </th>
              <th scope="col" className="px-3 py-2 font-bold text-cyan-800 dark:text-cyan-300">Polling Publisher</th>
              <th scope="col" className="px-3 py-2 font-bold text-violet-800 dark:text-violet-300">CDC (đọc WAL)</th>
            </tr>
          </thead>
          <tbody>
            {tradeoff.comparison.map((row) => (
              <tr key={row.dimension} className="border-b last:border-b-0 border-slate-200/70 dark:border-slate-800/70 align-top">
                <th scope="row" className="px-3 py-2 font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                  {row.dimension}
                </th>
                <td className="px-3 py-2 text-slate-800 dark:text-slate-200">{row.polling}</td>
                <td className="px-3 py-2 text-slate-800 dark:text-slate-200">{row.cdc}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>

    <div className="rounded-xl p-4 bg-rose-50/60 dark:bg-rose-950/15 border border-rose-200 dark:border-rose-900/50">
      <span className={`${EYEBROW} flex items-center gap-1.5 text-rose-700 dark:text-rose-400 mb-2`}>
        <CircleSlash className="w-3.5 h-3.5" /> Khi nào KHÔNG cần Outbox
      </span>
      <ul className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {tradeoff.whenNotToUse.map((item) => (
          <li
            key={item}
            className="rounded-lg px-3 py-2 bg-white dark:bg-[#0B101D] border border-rose-200/70 dark:border-rose-900/40 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-snug"
          >
            {item}
          </li>
        ))}
      </ul>
    </div>
  </div>
);

export const TalkSummaryVisual: React.FC<{ summary: TalkDeckContent['summary'] }> = ({ summary }) => (
  <div className="flex-1 min-h-0 flex flex-col justify-center gap-4">
    <dl className="space-y-2.5">
      {summary.lines.map((line) => (
        <div key={line.label} className={`${CARD} px-4 py-3 grid grid-cols-[88px_1fr] sm:grid-cols-[110px_1fr] gap-3 items-baseline`}>
          <dt className="text-xs sm:text-sm font-mono font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-400">
            {line.label}
          </dt>
          <dd className="text-sm sm:text-base text-slate-800 dark:text-slate-100 leading-relaxed">{line.text}</dd>
        </div>
      ))}
    </dl>
    <blockquote className="rounded-2xl px-5 py-5 bg-emerald-50/80 dark:bg-emerald-950/25 border border-emerald-300/70 dark:border-emerald-800/60 flex items-start gap-3">
      <Quote className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
      <p className="text-lg sm:text-xl lg:text-2xl font-bold font-display text-emerald-950 dark:text-emerald-50 leading-snug text-balance">
        {summary.closingLine}
      </p>
    </blockquote>
  </div>
);

export const QaBankVisual: React.FC<{ items: TalkDeckContent['qaBank'] }> = ({ items }) => {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <ul className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 gap-2.5 content-start items-start">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        const answerId = `qa-answer-${idx}`;
        return (
          <li key={item.question} className={`${CARD} overflow-hidden`}>
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              aria-expanded={isOpen}
              aria-controls={answerId}
              className="w-full text-left px-3.5 py-2.5 flex items-start justify-between gap-2 hover:bg-slate-100 dark:hover:bg-slate-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-500"
            >
              <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                <span className="font-mono text-cyan-700 dark:text-cyan-400 mr-1.5">Q{idx + 1}</span>
                {item.question}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 mt-0.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <p
                id={answerId}
                className="px-3.5 pb-3 pt-0.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed"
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
