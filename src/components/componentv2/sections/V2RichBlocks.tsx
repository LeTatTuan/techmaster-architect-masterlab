/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Clean Technical Editorial rich-data views for Part 5 (componentv2),
 * preserving 100% of the deep engineering content from outboxModuleData.ts
 * (19 Approved Decisions, 15 Invariants, Failure Matrices, 4 Case Studies,
 * 4-Phase Implementation Plan, Senior Roadmap & Production Quizzes).
 */

import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, XCircle } from 'lucide-react';
import {
  ApprovedDecisionItem,
  CaseStudyItem,
  FailureMatrixGroup,
  ImplementationPhaseItem,
  QuizQuestion,
  RoadmapLevel,
} from '../../../types/architecture';
import { V2MetricStrip, V2SplitCanvas, V2StepRail, V2VerdictBar } from '../primitives';

/* -------------------------------------------------------------------------- */
/* 1. Failure Matrix (Grouped Production Failure Scenarios)                   */
/* -------------------------------------------------------------------------- */
export const V2FailureMatrix: React.FC<{ groups: FailureMatrixGroup[] }> = ({ groups }) => {
  const [groupIdx, setGroupIdx] = useState(0);
  if (!groups || groups.length === 0) return null;

  const activeGroup = groups[groupIdx] ?? groups[0];

  return (
    <section className="space-y-4 pt-4" style={{ borderTop: '1px solid var(--vnext-border-subtle)' }}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span
            className="vnext-mono text-[11px] font-bold uppercase tracking-wider block"
            style={{ color: 'var(--vnext-sem-danger)' }}
          >
            MA TRẬN ĐIỂM LỖI PRODUCTION
          </span>
          <p className="text-xs mt-0.5" style={{ color: 'var(--vnext-ink-muted)' }}>
            {activeGroup.subtitle}
          </p>
        </div>

        {groups.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {groups.map((g, idx) => (
              <button
                key={g.title}
                type="button"
                onClick={() => setGroupIdx(idx)}
                className="vnext-mono px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer"
                style={
                  idx === groupIdx
                    ? {
                        backgroundColor: 'var(--vnext-accent-soft)',
                        color: 'var(--vnext-accent)',
                        border: '1px solid var(--vnext-accent-border)',
                      }
                    : {
                        backgroundColor: 'var(--vnext-bg-surface)',
                        color: 'var(--vnext-ink-secondary)',
                        border: '1px solid var(--vnext-border-subtle)',
                      }
                }
              >
                {g.title}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
          <thead>
            <tr style={{ borderBottom: '1px solid var(--vnext-border-strong)' }}>
              <th className="py-2.5 pr-4 vnext-mono text-[10.5px] uppercase" style={{ color: 'var(--vnext-ink-muted)' }}>
                Điểm lỗi / Kịch bản sự cố
              </th>
              <th className="py-2.5 pl-4 vnext-mono text-[10.5px] uppercase" style={{ color: 'var(--vnext-ink-muted)' }}>
                Hành vi &amp; Bảo chứng phục hồi
              </th>
            </tr>
          </thead>
          <tbody>
            {activeGroup.rows.map((row, idx) => (
              <tr
                key={`${activeGroup.title}-${idx}`}
                className="align-top last:border-b-0"
                style={{ borderBottom: '1px solid var(--vnext-border-subtle)' }}
              >
                <th className="py-3 pr-4 font-semibold min-w-[200px]" style={{ color: 'var(--vnext-ink-primary)' }}>
                  {row.failurePoint}
                </th>
                <td className="py-3 pl-4 leading-relaxed" style={{ color: 'var(--vnext-ink-secondary)' }}>
                  {row.expectedResult}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. 19 Approved Decisions + 15 Non-Negotiable Invariants                    */
/* -------------------------------------------------------------------------- */
type DecisionGroup = 'all' | ApprovedDecisionItem['group'];

const DECISION_GROUPS: { id: DecisionGroup; label: string }[] = [
  { id: 'all', label: 'Tất cả (19)' },
  { id: 'architecture', label: '01–05 · Nền tảng' },
  { id: 'outbox_publisher', label: '06–10 · Publisher' },
  { id: 'schema_nats', label: '11–13 · Schema & NATS' },
  { id: 'consumer_lifecycle', label: '14–19 · Consumer & Ops' },
];

export const V2DecisionsAndInvariants: React.FC<{
  decisions: ApprovedDecisionItem[];
  invariants: string[];
}> = ({ decisions, invariants }) => {
  const [group, setGroup] = useState<DecisionGroup>('all');
  const [showInvariants, setShowInvariants] = useState(false);

  const filtered =
    group === 'all' ? decisions : decisions.filter((d) => d.group === group);

  return (
    <section className="space-y-5 pt-6" style={{ borderTop: '1px solid var(--vnext-border-subtle)' }}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="vnext-mono text-[11px] font-bold uppercase tracking-wider block" style={{ color: 'var(--vnext-accent)' }}>
            SỔ QUYẾT ĐỊNH KIẾN TRÚC (D01–D19) &amp; {invariants.length} NGUYÊN TẮC BẤT BIẾN
          </span>
          <h3 className="text-lg font-extrabold mt-0.5" style={{ color: 'var(--vnext-ink-primary)' }}>
            19 Quyết định đã chốt trên Production
          </h3>
        </div>

        <button
          type="button"
          onClick={() => setShowInvariants((v) => !v)}
          className="vnext-mono inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer"
          style={{
            backgroundColor: showInvariants ? 'var(--vnext-accent-soft)' : 'var(--vnext-bg-surface)',
            color: showInvariants ? 'var(--vnext-accent)' : 'var(--vnext-ink-secondary)',
            border: `1px solid ${showInvariants ? 'var(--vnext-accent-border)' : 'var(--vnext-border-subtle)'}`,
          }}
        >
          <span>{showInvariants ? 'Ẩn' : 'Xem'} {invariants.length} Invariants</span>
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showInvariants ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {showInvariants && (
        <ol
          className="grid grid-cols-1 md:grid-cols-2 gap-2.5 p-4 rounded-xl text-xs sm:text-[13px]"
          style={{
            backgroundColor: 'var(--vnext-bg-surface)',
            border: '1px solid var(--vnext-border-subtle)',
          }}
        >
          {invariants.map((inv, idx) => (
            <li key={idx} className="flex items-start gap-2 leading-relaxed" style={{ color: 'var(--vnext-ink-secondary)' }}>
              <span className="vnext-mono text-[11px] font-bold shrink-0 mt-0.5" style={{ color: 'var(--vnext-accent)' }}>
                {String(idx + 1).padStart(2, '0')}.
              </span>
              <span>{inv}</span>
            </li>
          ))}
        </ol>
      )}

      {/* Filter tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {DECISION_GROUPS.map((g) => {
          const active = group === g.id;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroup(g.id)}
              className="vnext-mono px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors"
              style={
                active
                  ? {
                      backgroundColor: 'var(--vnext-accent-soft)',
                      color: 'var(--vnext-accent)',
                      border: '1px solid var(--vnext-accent-border)',
                    }
                  : {
                      backgroundColor: 'var(--vnext-bg-surface)',
                      color: 'var(--vnext-ink-secondary)',
                      border: '1px solid var(--vnext-border-subtle)',
                    }
              }
            >
              {g.label}
            </button>
          );
        })}
      </div>

      {/* Decisions list */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map((dec) => (
          <article
            key={dec.code}
            className="p-4 rounded-xl space-y-2"
            style={{
              backgroundColor: 'var(--vnext-bg-surface)',
              border: '1px solid var(--vnext-border-subtle)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="vnext-mono text-xs font-bold" style={{ color: 'var(--vnext-accent)' }}>
                {dec.code} · {dec.title}
              </span>
              <span className="vnext-mono text-[10px] uppercase shrink-0" style={{ color: 'var(--vnext-sem-success)' }}>
                APPROVED
              </span>
            </div>
            <p className="text-xs sm:text-sm font-semibold leading-snug" style={{ color: 'var(--vnext-ink-primary)' }}>
              {dec.choice}
            </p>
            <ul className="space-y-1 text-xs leading-relaxed" style={{ color: 'var(--vnext-ink-secondary)' }}>
              {dec.keyRules.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="vnext-mono shrink-0" style={{ color: 'var(--vnext-accent)' }}>•</span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
            {dec.caveat && (
              <p className="text-[11.5px] pt-1.5" style={{ borderTop: '1px solid var(--vnext-border-subtle)', color: 'var(--vnext-sem-warn)' }}>
                Lưu ý: {dec.caveat}
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Business-First Case Studies (4 Production Cases)                        */
/* -------------------------------------------------------------------------- */
export const V2CaseStudiesView: React.FC<{ caseStudies: CaseStudyItem[] }> = ({
  caseStudies,
}) => {
  const [selectedId, setSelectedId] = useState(caseStudies[0]?.id ?? '');
  const active = caseStudies.find((c) => c.id === selectedId) ?? caseStudies[0];
  if (!active) return null;

  return (
    <div className="flex flex-col gap-7">
      <V2StepRail
        orientation="horizontal"
        activeId={active.id}
        onSelect={setSelectedId}
        items={caseStudies.map((cs, idx) => ({
          id: cs.id,
          index: `0${idx + 1}`,
          title: cs.companyOrDomain,
        }))}
      />

      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 vnext-mono text-xs">
          <span
            className="font-bold uppercase tracking-wider"
            style={{
              color: active.isCounterexample
                ? 'var(--vnext-sem-warn)'
                : 'var(--vnext-accent)',
            }}
          >
            {active.isCounterexample ? 'COUNTEREXAMPLE · KHÔNG NÊN DÙNG' : active.companyOrDomain}
          </span>
          <span style={{ color: 'var(--vnext-border-strong)' }}>·</span>
          <span style={{ color: 'var(--vnext-ink-muted)' }}>{active.scaleMetric}</span>
        </div>

        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight" style={{ color: 'var(--vnext-ink-primary)' }}>
          {active.title}
        </h2>

        {active.businessContext && (
          <V2VerdictBar
            label="BỐI CẢNH BUSINESS"
            tone={active.isCounterexample ? 'warn' : 'accent'}
            message={active.businessContext}
          />
        )}
      </div>

      <V2SplitCanvas
        ratio="6/6"
        left={
          <div className="space-y-2.5">
            <span className="vnext-mono text-[11px] font-bold uppercase tracking-wider block" style={{ color: 'var(--vnext-sem-danger)' }}>
              VẤN ĐỀ &amp; RỦI RO THỰC TẾ
            </span>
            <p className="text-sm leading-[1.72]" style={{ color: 'var(--vnext-ink-secondary)' }}>
              {active.problem}
            </p>
          </div>
        }
        right={
          <div className="space-y-2.5">
            <span className="vnext-mono text-[11px] font-bold uppercase tracking-wider block" style={{ color: 'var(--vnext-sem-success)' }}>
              GIẢI PHÁP KIẾN TRÚC ÁP DỤNG
            </span>
            <p className="text-sm leading-[1.72]" style={{ color: 'var(--vnext-ink-secondary)' }}>
              {active.architecturalSolution}
            </p>
          </div>
        }
      />

      <V2MetricStrip
        items={active.beforeAfterMetrics.slice(0, 3).map((m, i) => ({
          id: `${active.id}-m-${i}`,
          label: m.metric,
          value: m.after,
          detail: `Trước: ${m.before}`,
          tone: 'success',
        }))}
      />

      <div className="space-y-2">
        <span className="vnext-mono text-[11px] font-bold uppercase tracking-wider block" style={{ color: 'var(--vnext-accent)' }}>
          BÀI HỌC SENIOR RÚT RA
        </span>
        <ul className="space-y-2 text-sm leading-relaxed" style={{ color: 'var(--vnext-ink-secondary)' }}>
          {active.keyLessonsLearned.map((lesson, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <span className="vnext-mono text-xs font-bold shrink-0 mt-0.5" style={{ color: 'var(--vnext-sem-success)' }}>
                ✓
              </span>
              <span>{lesson}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Implementation Plan (4 Phases) & Senior Roadmap                         */
/* -------------------------------------------------------------------------- */
export const V2PlanAndRoadmapView: React.FC<{
  phases: ImplementationPhaseItem[];
  roadmap: RoadmapLevel[];
}> = ({ phases, roadmap }) => {
  const [tab, setTab] = useState<'plan' | 'roadmap'>('plan');

  return (
    <section className="space-y-5 pt-6" style={{ borderTop: '1px solid var(--vnext-border-subtle)' }}>
      <V2StepRail
        orientation="horizontal"
        activeId={tab}
        onSelect={(id) => setTab(id === 'roadmap' ? 'roadmap' : 'plan')}
        items={[
          { id: 'plan', index: '01', title: `Plan Triển Khai (${phases.length} Phase)` },
          { id: 'roadmap', index: '02', title: `Lộ Trình & Phỏng Vấn Senior (${roadmap.length} Chặng)` },
        ]}
      />

      {tab === 'plan' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {phases.map((p) => (
            <article
              key={p.phaseNumber}
              className="p-4 rounded-xl space-y-2.5"
              style={{
                backgroundColor: 'var(--vnext-bg-surface)',
                border: '1px solid var(--vnext-border-subtle)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="vnext-mono text-xs font-bold" style={{ color: 'var(--vnext-accent)' }}>
                  PHASE {p.phaseNumber} · {p.duration}
                </span>
                <span className="vnext-mono text-[10px]" style={{ color: 'var(--vnext-ink-muted)' }}>
                  {p.decisionsCovered.join(', ')}
                </span>
              </div>
              <h4 className="text-sm sm:text-base font-bold" style={{ color: 'var(--vnext-ink-primary)' }}>
                {p.title}
              </h4>
              <ul className="space-y-1 text-xs" style={{ color: 'var(--vnext-ink-secondary)' }}>
                {p.deliverables.map((d, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="vnext-mono" style={{ color: 'var(--vnext-sem-success)' }}>•</span>
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
              <p className="text-[11.5px] pt-1.5" style={{ borderTop: '1px solid var(--vnext-border-subtle)', color: 'var(--vnext-sem-warn)' }}>
                Rủi ro chính: {p.keyRisk}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {roadmap.map((lvl) => (
            <article
              key={lvl.levelNumber}
              className="p-4 rounded-xl space-y-3"
              style={{
                backgroundColor: 'var(--vnext-bg-surface)',
                border: '1px solid var(--vnext-border-subtle)',
              }}
            >
              <div>
                <span className="vnext-mono text-[11px] font-bold uppercase" style={{ color: 'var(--vnext-accent)' }}>
                  CHẶNG 0{lvl.levelNumber} · {lvl.badge} · {lvl.targetRole}
                </span>
                <h4 className="text-base font-bold mt-0.5" style={{ color: 'var(--vnext-ink-primary)' }}>
                  {lvl.levelName}
                </h4>
              </div>
              <ul className="space-y-1 text-xs" style={{ color: 'var(--vnext-ink-secondary)' }}>
                {lvl.objectives.map((obj, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="vnext-mono" style={{ color: 'var(--vnext-accent)' }}>•</span>
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
              <div
                className="p-3 rounded-lg text-xs space-y-1"
                style={{
                  backgroundColor: 'var(--vnext-bg-elevated)',
                  border: '1px solid var(--vnext-border-subtle)',
                }}
              >
                <p className="font-bold" style={{ color: 'var(--vnext-ink-primary)' }}>
                  Q: {lvl.interviewChallenge.question}
                </p>
                <p className="leading-relaxed" style={{ color: 'var(--vnext-ink-secondary)' }}>
                  A: {lvl.interviewChallenge.seniorAnswerKey}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Production Scenario Quizzes                                             */
/* -------------------------------------------------------------------------- */
export const V2QuizPanel: React.FC<{ quizzes: QuizQuestion[] }> = ({ quizzes }) => {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  if (!quizzes || quizzes.length === 0) return null;

  const answeredCount = Object.keys(answers).length;
  const correctCount = quizzes.reduce((acc, q) => {
    const picked = q.options.find((o) => o.id === answers[q.id]);
    return acc + (picked?.isCorrect ? 1 : 0);
  }, 0);

  return (
    <section className="space-y-5 pt-6" style={{ borderTop: '1px solid var(--vnext-border-subtle)' }}>
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <span className="vnext-mono text-[11px] font-bold uppercase tracking-wider block" style={{ color: 'var(--vnext-accent)' }}>
            TRẮC NGHIỆM TÌNH HUỐNG PRODUCTION
          </span>
          <h3 className="text-lg font-extrabold mt-0.5" style={{ color: 'var(--vnext-ink-primary)' }}>
            Kiểm tra nhanh tư duy Outbox ({quizzes.length} câu)
          </h3>
        </div>
        <span className="vnext-mono text-xs font-bold" style={{ color: 'var(--vnext-sem-success)' }}>
          Đúng {correctCount} / {answeredCount}
        </span>
      </div>

      <div className="space-y-4">
        {quizzes.map((q, qIdx) => {
          const pickedId = answers[q.id];
          const pickedOpt = q.options.find((o) => o.id === pickedId);

          return (
            <article
              key={q.id}
              className="p-5 rounded-xl space-y-3"
              style={{
                backgroundColor: 'var(--vnext-bg-surface)',
                border: '1px solid var(--vnext-border-subtle)',
              }}
            >
              <div className="space-y-1">
                <span className="vnext-mono text-[11px] font-bold" style={{ color: 'var(--vnext-accent)' }}>
                  CÂU {String(qIdx + 1).padStart(2, '0')}
                </span>
                <h4 className="text-sm sm:text-base font-bold leading-snug" style={{ color: 'var(--vnext-ink-primary)' }}>
                  {q.question}
                </h4>
                <p className="text-xs italic" style={{ color: 'var(--vnext-ink-muted)' }}>
                  {q.scenarioContext}
                </p>
              </div>

              <div className="space-y-2">
                {q.options.map((opt) => {
                  const isPicked = pickedId === opt.id;
                  const showResult = Boolean(pickedId);
                  const borderColor =
                    showResult && opt.isCorrect
                      ? 'var(--vnext-sem-success)'
                      : showResult && isPicked && !opt.isCorrect
                      ? 'var(--vnext-sem-danger)'
                      : 'var(--vnext-border-subtle)';

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                      className="w-full text-left px-3.5 py-2.5 rounded-lg text-xs sm:text-sm transition-colors cursor-pointer flex items-start gap-2.5"
                      style={{
                        backgroundColor: isPicked
                          ? 'var(--vnext-bg-elevated)'
                          : 'transparent',
                        border: `1px solid ${borderColor}`,
                        color: 'var(--vnext-ink-primary)',
                      }}
                    >
                      {showResult && opt.isCorrect && (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--vnext-sem-success)' }} />
                      )}
                      {showResult && isPicked && !opt.isCorrect && (
                        <XCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--vnext-sem-danger)' }} />
                      )}
                      <span>{opt.text}</span>
                    </button>
                  );
                })}
              </div>

              {pickedOpt && (
                <V2VerdictBar
                  label={pickedOpt.isCorrect ? 'CHÍNH XÁC' : 'CHƯA ĐÚNG'}
                  tone={pickedOpt.isCorrect ? 'success' : 'danger'}
                  message={pickedOpt.explanation}
                />
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
