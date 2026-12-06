/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Slide blocks for talk decks (slide kinds declared per spec, e.g. Outbox v2).
 */

import React, { useState } from 'react';
import { EvolutionStageItem, TalkDeckContent, TalkEdgeCase, TalkPipelineNode } from '../../types/architecture';
import { EvolutionInteractiveLadder } from '../sections/EvolutionInteractiveLadder';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  CircleSlash,
  Lightbulb,
  PlayCircle,
  Quote,
  Wrench,
  XCircle,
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

export const DualWriteVisual: React.FC<{ content: TalkDeckContent['dualWrite'] }> = ({ content }) => (
  <div className="flex-1 min-h-0 flex flex-col justify-center gap-4">
    <p className={`${CARD} px-4 py-3 text-sm text-slate-800 dark:text-slate-200 leading-relaxed`}>
      {content.definition}
    </p>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      {content.failureCases.map((failure) => (
        <div
          key={failure.id}
          className="rounded-xl p-4 bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 flex flex-col gap-2.5"
        >
          <div className={`${EYEBROW} flex items-center gap-1.5 text-rose-700 dark:text-rose-400`}>
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{failure.name}</span>
          </div>
          <ol className="flex flex-col sm:flex-row sm:items-stretch gap-1.5">
            {failure.steps.map((step, idx) => (
              <li key={step} className="flex sm:flex-1 items-center gap-1.5">
                <span className="flex-1 h-full rounded-lg px-2.5 py-2 bg-white dark:bg-[#0B101D] border border-rose-200/80 dark:border-rose-900/50 text-xs text-slate-800 dark:text-slate-200 leading-snug">
                  <span className="font-mono font-bold text-rose-600 dark:text-rose-400 mr-1">{idx + 1}.</span>
                  {step}
                </span>
                {idx < failure.steps.length - 1 && (
                  <ArrowRight className="hidden sm:block w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />
                )}
              </li>
            ))}
          </ol>
          <p className="text-xs sm:text-sm font-semibold text-rose-900 dark:text-rose-200 leading-snug">
            → {failure.consequence}
          </p>
        </div>
      ))}
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      {content.failedFixes.map((fix) => (
        <div key={fix.attempt} className={`${CARD} p-3.5 flex flex-col gap-1.5`}>
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
            <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{fix.attempt}</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{fix.whyItFails}</p>
        </div>
      ))}
    </div>

    <div className="rounded-xl px-4 py-3 bg-emerald-50/80 dark:bg-emerald-950/25 border border-emerald-300/70 dark:border-emerald-800/60 flex items-start gap-2">
      <Lightbulb className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
      <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-100 leading-snug">{content.takeaway}</p>
    </div>
  </div>
);

const PipelineDiagram: React.FC<{ nodes: TalkPipelineNode[] }> = ({ nodes }) => (
  <ol
    aria-label="Luồng dữ liệu của Transactional Outbox"
    className="flex flex-col lg:flex-row lg:items-stretch gap-2 lg:gap-0"
  >
    {nodes.map((node, idx) => (
      <li key={node.title} className="flex flex-col lg:flex-row lg:flex-1 items-stretch">
        <div
          className={`flex-1 rounded-xl px-3 py-3 flex flex-col gap-1 border ${
            node.transactionLabel
              ? 'border-dashed border-2 border-emerald-500/70 bg-emerald-50/60 dark:bg-emerald-950/20'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F1627]'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-sm font-bold text-slate-900 dark:text-white leading-snug">{node.title}</span>
            {node.step && (
              <span
                className="w-6 h-6 rounded-full bg-cyan-600 dark:bg-cyan-500 text-white dark:text-slate-950 text-xs font-bold flex items-center justify-center shrink-0"
                aria-label={`Bước ${node.step}`}
              >
                {node.step}
              </span>
            )}
          </div>
          <span className="text-xs text-slate-600 dark:text-slate-400 leading-snug">{node.subtitle}</span>
          {node.transactionLabel && (
            <span className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              {node.transactionLabel}
            </span>
          )}
        </div>
        {idx < nodes.length - 1 && (
          <span className="flex items-center justify-center py-0.5 lg:py-0 lg:px-1.5 text-cyan-500" aria-hidden="true">
            <ArrowRight className="w-4 h-4 rotate-90 lg:rotate-0" />
          </span>
        )}
      </li>
    ))}
  </ol>
);

export const OutboxFlowVisual: React.FC<{
  flow: TalkDeckContent['outboxFlow'];
  stages: EvolutionStageItem[];
  ladderStageCodes: string[];
  ladderScenarioId?: string;
}> = ({ flow, stages, ladderStageCodes, ladderScenarioId }) => {
  const [view, setView] = useState<'flow' | 'demo'>('flow');

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3.5">
      <div role="tablist" aria-label="Chế độ xem slide Outbox" className="flex items-center gap-1.5 shrink-0">
        {(
          [
            { id: 'flow', label: 'Cơ chế 3 bước' },
            { id: 'demo', label: 'Mô phỏng GĐ 5 (Stress Test)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={view === tab.id}
            onClick={() => setView(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
              view === tab.id
                ? 'bg-cyan-600 dark:bg-cyan-500 text-white dark:text-slate-950 border-cyan-600 dark:border-cyan-500'
                : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {view === 'flow' ? (
        <>
          <PipelineDiagram nodes={flow.pipeline} />
          <ol className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
            {flow.steps.map((step, idx) => (
              <li key={step.number} className={`${CARD} p-4 flex flex-col gap-2.5 relative`}>
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-cyan-600 dark:bg-cyan-500 text-white dark:text-slate-950 text-sm font-bold flex items-center justify-center shrink-0">
                    {step.number}
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {step.title}
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed flex-1">
                  {step.detail}
                </p>
                <code className={CODE_HINT}>{step.codeHint}</code>
                {idx < flow.steps.length - 1 && (
                  <ArrowRight
                    className="hidden lg:block absolute -right-[18px] top-1/2 -translate-y-1/2 w-4 h-4 text-cyan-500"
                    aria-hidden="true"
                  />
                )}
              </li>
            ))}
          </ol>
          <div className="rounded-xl px-4 py-3 bg-amber-50/80 dark:bg-amber-950/20 border border-amber-300/70 dark:border-amber-800/60 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-sm text-amber-950 dark:text-amber-100 leading-snug">{flow.guarantee}</p>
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
  edgeCases: TalkEdgeCase[];
  stages: EvolutionStageItem[];
}> = ({ edgeCases, stages }) => {
  const [demoCase, setDemoCase] = useState<TalkEdgeCase | null>(null);
  const demoStageCode = demoCase?.demoScenarioId ? findStageCodeOfScenario(stages, demoCase.demoScenarioId) : null;

  if (demoCase && demoCase.demoScenarioId && demoStageCode) {
    return (
      <div className="flex-1 min-h-0 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDemoCase(null)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại 4 edge case</span>
          </button>
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Mô phỏng: {demoCase.title}
          </span>
        </div>
        <EvolutionInteractiveLadder
          stages={stages}
          visibleStageCodes={[demoStageCode]}
          initialScenarioId={demoCase.demoScenarioId}
          compact
        />
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-3.5">
      {edgeCases.map((edgeCase, idx) => (
        <article key={edgeCase.id} className={`${CARD} p-4 flex flex-col gap-2.5`}>
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
              <span className="font-mono text-cyan-700 dark:text-cyan-400 mr-1.5">{idx + 1}.</span>
              {edgeCase.title}
            </h3>
            {edgeCase.demoScenarioId && (
              <button
                type="button"
                onClick={() => setDemoCase(edgeCase)}
                className="shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-cyan-500/40 bg-cyan-500/10 text-cyan-800 dark:text-cyan-200 hover:bg-cyan-500/20 inline-flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
              >
                <PlayCircle className="w-3.5 h-3.5" />
                <span>Xem mô phỏng</span>
              </button>
            )}
          </div>
          <div className="space-y-0.5">
            <span className={`${EYEBROW} flex items-center gap-1 text-rose-700 dark:text-rose-400`}>
              <AlertTriangle className="w-3 h-3" /> Chuyện gì xảy ra
            </span>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{edgeCase.whatHappens}</p>
          </div>
          <div className="space-y-0.5 flex-1">
            <span className={`${EYEBROW} flex items-center gap-1 text-emerald-700 dark:text-emerald-400`}>
              <Wrench className="w-3 h-3" /> Cách xử lý
            </span>
            <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">{edgeCase.fix}</p>
          </div>
          <code className={CODE_HINT}>{edgeCase.codeHint}</code>
        </article>
      ))}
    </div>
  );
};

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
