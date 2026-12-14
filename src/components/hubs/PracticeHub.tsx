/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { ContentTopicId, FullTopicData, SectionId, TopicId } from '../../types/architecture';
import { cachingModule } from '../../modules/caching';
import { grpcModule } from '../../modules/grpc';
import { sagaModule } from '../../modules/saga';
import { outboxModule } from '../../modules/outbox';
import { LabExplorer } from '../labs/LabExplorer';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  HelpCircle,
  Play,
  RotateCcw,
  Terminal,
  XCircle,
} from 'lucide-react';

interface PillarPracticeEntry {
  topicId: ContentTopicId;
  shortName: string;
  tileTone: 'blue' | 'violet' | 'green' | 'orange';
  level: string;
  duration: string;
  mod: FullTopicData;
}

const BASE_PILLARS: PillarPracticeEntry[] = [
  {
    topicId: 'caching',
    shortName: 'Caching & RESP3 Tracking',
    tileTone: 'blue',
    level: 'Intermediate',
    duration: '10 phút',
    mod: cachingModule,
  },
  {
    topicId: 'grpc',
    shortName: 'gRPC & HTTP/2 Topology',
    tileTone: 'violet',
    level: 'Intermediate',
    duration: '10 phút',
    mod: grpcModule,
  },
  {
    topicId: 'saga',
    shortName: 'Distributed Saga Pattern',
    tileTone: 'green',
    level: 'Senior',
    duration: '12 phút',
    mod: sagaModule,
  },
  {
    topicId: 'outbox',
    shortName: 'Transactional Outbox & NATS',
    tileTone: 'orange',
    level: 'Senior',
    duration: '15 phút',
    mod: outboxModule,
  },
];

const STORAGE_KEY = 'techmaster_practice_done';

function loadDoneIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export interface PracticeHubProps {
  detailId: string | null;
  onSelectDetail: (detailId: string | null) => void;
  onSeeInLearn: (topicId: TopicId, sectionId: SectionId) => void;
  onQuizStateChange?: (hasActiveQuiz: boolean) => void;
  keyboardSignal?: { seq: number; kind: 'option' | 'prev' | 'next'; optionIndex?: number } | null;
}

export const PracticeHub: React.FC<PracticeHubProps> = ({
  detailId,
  onSelectDetail,
  onSeeInLearn,
  onQuizStateChange,
  keyboardSignal,
}) => {
  const [doneIds, setDoneIds] = useState<string[]>(loadDoneIds);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isQuizDetail = Boolean(detailId && detailId.startsWith('quiz-'));
  const isLabDetail = Boolean(detailId && detailId.startsWith('lab-'));
  const activeTopicId = (detailId?.replace(/^(quiz|lab)-/, '') ?? null) as ContentTopicId | null;
  const activePillar = BASE_PILLARS.find((p) => p.topicId === activeTopicId) || null;

  useEffect(() => {
    setQuestionIdx(0);
    setAnswers({});
  }, [detailId]);

  useEffect(() => {
    onQuizStateChange?.(Boolean(isQuizDetail && activePillar));
    return () => onQuizStateChange?.(false);
  }, [isQuizDetail, activePillar, onQuizStateChange]);

  const markDone = (id: string) => {
    setDoneIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Keyboard shortcuts (1-4 select option, ←/→ navigate questions) when in Quiz Detail
  useEffect(() => {
    if (!keyboardSignal || !isQuizDetail || !activePillar) return;
    const quizzes = activePillar.mod.quizzes;
    const currentQ = quizzes[questionIdx];
    if (!currentQ) return;

    if (keyboardSignal.kind === 'prev') {
      setQuestionIdx((prev) => Math.max(0, prev - 1));
    } else if (keyboardSignal.kind === 'next') {
      setQuestionIdx((prev) => Math.min(quizzes.length - 1, prev + 1));
    } else if (keyboardSignal.kind === 'option' && typeof keyboardSignal.optionIndex === 'number') {
      const opt = currentQ.options[keyboardSignal.optionIndex];
      if (opt) {
        setAnswers((prev) => {
          const next = { ...prev, [currentQ.id]: opt.id };
          if (Object.keys(next).length >= quizzes.length) {
            markDone(`quiz-${activePillar.topicId}`);
          }
          return next;
        });
      }
    }
  }, [keyboardSignal, isQuizDetail, activePillar, questionIdx]);

  const handleCopy = (id: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  // --- Detail View A: Architectural Quiz Suite (COMPONENTS.md §6.1) ---
  if (isQuizDetail && activePillar) {
    const quizzes = activePillar.mod.quizzes;
    const safeIdx = Math.min(questionIdx, quizzes.length - 1);
    const quiz = quizzes[safeIdx];
    const selectedOptId = answers[quiz.id];
    const chosenOpt = quiz.options.find((o) => o.id === selectedOptId);
    const answeredCount = Object.keys(answers).length;
    const correctCount = quizzes.filter((q) => {
      const ans = answers[q.id];
      return q.options.some((o) => o.id === ans && o.isCorrect);
    }).length;
    const allFinished = answeredCount >= quizzes.length;

    const handleChoose = (optId: string) => {
      const next = { ...answers, [quiz.id]: optId };
      setAnswers(next);
      if (Object.keys(next).length >= quizzes.length) {
        markDone(`quiz-${activePillar.topicId}`);
      }
    };

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-7 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectDetail(null)}
            className="tactile-ghost px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Tất cả bài Thực hành</span>
          </button>

          <button
            type="button"
            onClick={() => onSeeInLearn(activePillar.topicId, 'primitives')}
            className="tactile-see cursor-pointer"
          >
            <Play className="w-3 h-3" />
            <span>See it · Mở mô phỏng trong Học</span>
          </button>
        </div>

        <header className="space-y-2 pb-4 border-b border-[var(--line-strong)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tactile-tag tactile-tag--sand font-mono">
              Quiz Thực chiến · {quizzes.length} câu
            </span>
            <span className="tactile-tag tactile-tag--mint">{activePillar.level}</span>
            {doneIds.includes(`quiz-${activePillar.topicId}`) && (
              <span className="tactile-tag tactile-tag--mint font-mono">Done ✓</span>
            )}
          </div>
          <h1 className="text-[24px] sm:text-[28px] font-extrabold text-[var(--ink)] tracking-[-0.02em] leading-[1.2]">
            {activePillar.shortName}
          </h1>
          <p className="subtitle text-[13.5px] text-[var(--muted)] leading-[1.65]">
            Chẩn đoán tình huống sự cố và chọn quyết định kiến trúc đúng chuẩn production. Nhấn phím
            1–4 để chọn nhanh đáp án.
          </p>
        </header>

        {/* Progress Dots */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            {quizzes.map((q, idx) => {
              const ans = answers[q.id];
              const isCurr = idx === safeIdx;
              const isRight = ans && q.options.some((o) => o.id === ans && o.isCorrect);
              const isWrong = ans && !isRight;

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setQuestionIdx(idx)}
                  className={`w-8 h-8 rounded-full font-mono text-xs font-bold border-[1.5px] transition-transform cursor-pointer ${
                    isCurr
                      ? 'bg-[var(--green)] border-[var(--stroke-on)] text-[var(--ink)] dark:text-[var(--green-3)] scale-105 shadow-[1px_1.5px_0_var(--drop)]'
                      : isRight
                        ? 'bg-[var(--green-done-bg)] border-[var(--green-ink)] text-[var(--green-ink)]'
                        : isWrong
                          ? 'bg-[var(--red-bg)] border-[var(--red-accent)] text-[var(--red-ink)]'
                          : 'bg-[var(--card)] border-[var(--line-strong)] text-[var(--muted)]'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <span className="font-mono text-xs tabular-nums text-[var(--muted)]">
            Câu {safeIdx + 1} / {quizzes.length} · Đúng {correctCount}/{answeredCount}
          </span>
        </div>

        {/* Active Question Card */}
        <div className="tactile-sheet p-5 sm:p-6 space-y-5">
          <div className="space-y-2">
            <span className="tactile-chapter tactile-chapter--amber">
              Tình huống 0{safeIdx + 1}
            </span>
            <h2 className="text-[18px] sm:text-[20px] font-extrabold text-[var(--ink)] leading-[1.28]">
              {quiz.question}
            </h2>
            <p className="text-[13.5px] text-[var(--ink-2)] leading-[1.66] bg-[var(--paper-2)] border border-[var(--line)] rounded-[10px] p-3.5">
              <strong className="text-[var(--ink)]">Bối cảnh thực tế: </strong>
              {quiz.scenarioContext}
            </p>
          </div>

          <div className="space-y-2.5">
            {quiz.options.map((opt, idx) => {
              const isChosen = selectedOptId === opt.id;
              const hasAns = Boolean(selectedOptId);

              let stateStyle =
                'bg-[var(--surface-elevated)] border-[var(--line-strong)] hover:border-[var(--stroke)] text-[var(--ink)]';
              if (hasAns && opt.isCorrect) {
                stateStyle =
                  'bg-[var(--green-tile)] border-[var(--green-ink)] text-[var(--ink)] shadow-[1.5px_2px_0_var(--drop-2)]';
              } else if (hasAns && isChosen && !opt.isCorrect) {
                stateStyle =
                  'bg-[var(--red-tint)] border-[var(--red-accent)] text-[var(--red-ink)]';
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleChoose(opt.id)}
                  className={`w-full text-left p-3.5 rounded-[10px] border-[1.3px] transition-all flex items-start gap-3 cursor-pointer ${stateStyle}`}
                >
                  <span className="tactile-kbd shrink-0 mt-0.5">{idx + 1}</span>
                  <span className="flex-1 text-[13.5px] leading-[1.55] font-medium">
                    {opt.text}
                  </span>
                  {hasAns && opt.isCorrect && (
                    <CheckCircle2 className="w-4 h-4 text-[var(--green-ink)] shrink-0 mt-0.5" />
                  )}
                  {hasAns && isChosen && !opt.isCorrect && (
                    <XCircle className="w-4 h-4 text-[var(--red-accent)] shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>

          {chosenOpt && (
            <div
              className={`rounded-[10px] border p-4 space-y-2 ${
                chosenOpt.isCorrect
                  ? 'bg-[var(--green-tile)] border-[var(--green-tile-line)]'
                  : 'bg-[var(--red-tint)] border-[var(--red-border)]'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider">
                {chosenOpt.isCorrect ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[var(--green-ink)]" />
                    <span className="text-[var(--green-ink)]">Chuẩn Production · Best Verdict</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-[var(--red-ink)]" />
                    <span className="text-[var(--red-ink)]">Chưa tối ưu · Cần xem lại bản chất</span>
                  </>
                )}
              </div>
              <p className="text-[13px] text-[var(--ink-2)] leading-[1.64]">
                {chosenOpt.explanation}
              </p>
              <div className="pt-2 border-t border-dashed border-[var(--line-strong)] flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--muted)] font-bold">
                  TAKEAWAY · {activePillar.mod.mentalModel.mattPocockPrinciple}
                </span>
                <button
                  type="button"
                  onClick={() => onSeeInLearn(activePillar.topicId, 'evolution')}
                  className="tactile-see cursor-pointer"
                >
                  <Play className="w-2.5 h-2.5" />
                  <span>See it ▶</span>
                </button>
              </div>
            </div>
          )}

          {/* Question Footer Nav */}
          <div className="pt-2 border-t border-[var(--line)] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setQuestionIdx((prev) => Math.max(0, prev - 1))}
              disabled={safeIdx === 0}
              className="tactile-ghost px-3.5 py-2 text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Câu trước</span>
            </button>

            <span className="kbd-hint text-[11px] text-[var(--muted-2)] flex items-center gap-1.5">
              <kbd className="tactile-kbd">1</kbd>–<kbd className="tactile-kbd">4</kbd>
              <span>chọn ·</span>
              <kbd className="tactile-kbd">←</kbd>
              <kbd className="tactile-kbd">→</kbd>
              <span>chuyển câu</span>
            </span>

            <button
              type="button"
              onClick={() => setQuestionIdx((prev) => Math.min(quizzes.length - 1, prev + 1))}
              disabled={safeIdx >= quizzes.length - 1}
              className="tactile-pop px-4 py-2 text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <span>Câu tiếp</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Summary Score Hero when all questions answered */}
        {allFinished && (
          <div className="tactile-card bg-[var(--paper-2)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-baseline gap-4">
              <div className="font-mono text-[46px] font-extrabold leading-none tracking-[-0.03em] text-[var(--ink)] tabular-nums">
                {correctCount}/{quizzes.length}
              </div>
              <div>
                <div className="text-sm font-extrabold text-[var(--ink)]">
                  Hoàn thành bộ tình huống {activePillar.shortName}
                </div>
                <p className="text-xs text-[var(--muted)] mt-0.5">
                  Kết quả đã được đánh dấu Done trong mục Thực hành của bạn.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setAnswers({});
                  setQuestionIdx(0);
                }}
                className="tactile-ghost px-3.5 py-2 text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Làm lại</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectDetail(null)}
                className="tactile-pop px-4 py-2 text-xs cursor-pointer"
              >
                Quay lại Hub
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- Detail View B: Hands-on Code Labs & Production Drivers ---
  if (isLabDetail && activePillar) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-7 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectDetail(null)}
            className="tactile-ghost px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Tất cả bài Thực hành</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => markDone(`lab-${activePillar.topicId}`)}
              className="tactile-ghost px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 text-[var(--green-ink)]" />
              <span>
                {doneIds.includes(`lab-${activePillar.topicId}`)
                  ? 'Đã hoàn thành'
                  : 'Đánh dấu đã thực hành'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onSeeInLearn(activePillar.topicId, 'primitives')}
              className="tactile-see cursor-pointer"
            >
              <Play className="w-3 h-3" />
              <span>See it · Mở Fault Sandbox</span>
            </button>
          </div>
        </div>

        <header className="space-y-2 pb-4 border-b border-[var(--line-strong)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tactile-tag tactile-tag--violet font-mono">Hands-on Code Lab</span>
            <span className="tactile-tag tactile-tag--sand font-mono">{activePillar.duration}</span>
          </div>
          <h1 className="text-[24px] sm:text-[28px] font-extrabold text-[var(--ink)] tracking-[-0.02em] leading-[1.2]">
            {activePillar.shortName} · Code Lab &amp; Production Drivers
          </h1>
          <p className="subtitle text-[13.5px] text-[var(--muted)] leading-[1.65]">
            {activePillar.mod.mentalModel.oneSentenceTruth}
          </p>
        </header>

        {activePillar.mod.labs && activePillar.mod.labs.length > 0 && (
          <LabExplorer labs={activePillar.mod.labs} />
        )}

        <div className="space-y-3">
          <h2 className="text-[17px] font-extrabold text-[var(--ink)] flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[var(--green-ink)]" />
            <span>Mã nguồn mẫu môi trường Production</span>
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {activePillar.mod.codeLab.map((sample) => (
              <div key={sample.id} className="tactile-card p-4 space-y-3 flex flex-col">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[var(--ink)] truncate">{sample.title}</h3>
                  <span className="tactile-tag font-mono text-[10.5px] uppercase">
                    {sample.language}
                  </span>
                </div>
                <p className="text-xs text-[var(--muted)] leading-[1.6]">{sample.description}</p>
                <div className="relative flex-1">
                  <button
                    type="button"
                    onClick={() => handleCopy(sample.id, sample.code)}
                    className="absolute top-2 right-2 p-1.5 rounded bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 z-10 cursor-pointer"
                    title="Sao chép mã nguồn"
                  >
                    {copiedId === sample.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <pre
                    data-code-surface="dark"
                    className="font-mono text-[11.5px] p-3.5 rounded-[10px] border leading-relaxed overflow-x-auto max-h-[320px]"
                  >
                    <code>{sample.code}</code>
                  </pre>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // --- Hub Grid View ---
  const totalExercises = BASE_PILLARS.length * 2;
  const doneCount = doneIds.length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-7 py-6 space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--line-strong)]">
        <div className="space-y-2">
          <div className="text-[12px] font-mono text-[var(--muted)]">
            MasterLab <span className="text-[var(--muted-2)]">/</span> Thực hành
          </div>
          <h1 className="text-[26px] sm:text-[30px] font-extrabold text-[var(--ink)] tracking-[-0.02em] leading-[1.18]">
            Thực hành Kiến trúc &amp; Xử lý Sự cố
          </h1>
          <p className="subtitle text-[13.5px] text-[var(--muted)] max-w-2xl leading-[1.65]">
            Kiểm chứng hiểu biết qua bộ câu hỏi tình huống thực chiến và bài Lab SQL / Go / TypeScript
            xuyên suốt 4 trụ cột kiến trúc (đã khử trùng lặp Outbox v1/v2).
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="tactile-tag tactile-tag--mint font-mono">
            {doneCount} / {totalExercises} hoàn thành
          </span>
          <span className="tactile-tag tactile-tag--violet font-mono">4 trụ cột</span>
        </div>
      </header>

      {/* Group 1: Architectural Quiz Suite */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="tactile-tile tactile-tile--amber">
            <HelpCircle className="w-4 h-4" />
          </span>
          <h2 className="text-[17px] font-extrabold text-[var(--ink)]">
            Chẩn đoán Sự cố &amp; Trắc nghiệm Tình huống
          </h2>
          <span className="text-xs text-[var(--muted)] hidden sm:inline">
            · Hỗ trợ chọn nhanh bằng phím 1–4
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {BASE_PILLARS.map((pillar) => {
            const id = `quiz-${pillar.topicId}`;
            const isDone = doneIds.includes(id);

            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectDetail(id)}
                className="tactile-card-lift p-4 text-left flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`tactile-tile tactile-tile--${pillar.tileTone}`}>
                      <HelpCircle className="w-3.5 h-3.5" />
                    </span>
                    <span className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
                      {pillar.mod.quizzes.length} câu hỏi
                    </span>
                  </div>
                  <h3 className="text-[15px] font-extrabold text-[var(--ink)] leading-snug">
                    {pillar.shortName}
                  </h3>
                  <p className="text-xs text-[var(--muted)] leading-[1.6] line-clamp-3">
                    {pillar.mod.quizzes[0]?.scenarioContext || pillar.mod.tagline}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-[var(--line)] flex items-center justify-between text-[11.5px]">
                  <span className="font-mono text-[var(--muted)]">
                    {pillar.level} · {pillar.duration}
                  </span>
                  {isDone ? (
                    <span className="tactile-tag tactile-tag--mint font-mono text-[10.5px]">
                      Done
                    </span>
                  ) : (
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--ink)]" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Group 2: Hands-on Code Labs & Production Drivers */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="tactile-tile tactile-tile--green">
            <Code2 className="w-4 h-4" />
          </span>
          <h2 className="text-[17px] font-extrabold text-[var(--ink)]">
            Code Labs &amp; Mẫu Triển khai Production
          </h2>
          <span className="text-xs text-[var(--muted)] hidden sm:inline">
            · Schema SQL, Worker Go/TS &amp; Wire Drivers
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {BASE_PILLARS.map((pillar) => {
            const id = `lab-${pillar.topicId}`;
            const isDone = doneIds.includes(id);
            const labCount = (pillar.mod.labs?.length ?? 0) + pillar.mod.codeLab.length;

            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectDetail(id)}
                className="tactile-card-lift p-4 text-left flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`tactile-tile tactile-tile--${pillar.tileTone}`}>
                      <Code2 className="w-3.5 h-3.5" />
                    </span>
                    <span className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
                      {labCount} bài mẫu
                    </span>
                  </div>
                  <h3 className="text-[15px] font-extrabold text-[var(--ink)] leading-snug">
                    Lab: {pillar.shortName}
                  </h3>
                  <p className="text-xs text-[var(--muted)] leading-[1.6] line-clamp-3">
                    {pillar.mod.mentalModel.oneSentenceTruth}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-[var(--line)] flex items-center justify-between text-[11.5px]">
                  <span className="font-mono text-[var(--muted)]">
                    Code · {pillar.duration}
                  </span>
                  {isDone ? (
                    <span className="tactile-tag tactile-tag--mint font-mono text-[10.5px]">
                      Done
                    </span>
                  ) : (
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--ink)]" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
