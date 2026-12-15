/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { MentalModelCard, CodeLabSample, QuizQuestion, LabItem } from '../../types/architecture';
import { LabExplorer } from '../labs/LabExplorer';
import {
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  HelpCircle,
  FileCode,
  Copy,
  Check,
} from 'lucide-react';

interface CodeLabQuizSectionProps {
  mentalModel: MentalModelCard;
  codeLab: CodeLabSample[];
  quizzes: QuizQuestion[];
  labs?: LabItem[];
}

export const CodeLabQuizSection: React.FC<CodeLabQuizSectionProps> = ({
  mentalModel,
  codeLab,
  quizzes,
  labs = [],
}) => {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  const handleSelectOption = (quizId: string, optionId: string) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [quizId]: optionId,
    }));
  };

  const handleCopyCode = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2000);
  };

  return (
    <div className="flex flex-col gap-7">
      {/* 1. Matt Pocock Mental Model Core Banner */}
      <div className="tactile-sheet p-5 sm:p-6 space-y-5">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="tactile-tag tactile-tag--mint font-mono text-[10.5px] uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              Mô Hình Tư Duy Matt Pocock · Nguyên Lý Cốt Lõi
            </span>
          </div>

          <h2 className="text-[20px] sm:text-[23px] font-extrabold text-[var(--ink)] mb-2 leading-[1.24]">
            &ldquo;{mentalModel.mattPocockPrinciple}&rdquo;
          </h2>

          <p className="text-[13.5px] text-[var(--ink-2)] leading-[1.66] max-w-3xl">
            {mentalModel.oneSentenceTruth}
          </p>
        </div>

        {/* Invariants */}
        <div className="tactile-card bg-[var(--paper-2)] p-4">
          <h3 className="text-xs font-extrabold text-[var(--ink)] uppercase tracking-wider font-mono mb-3 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[var(--green-ink)]" />
            <span>Các Điểm Bất Biến Bắt Buộc Của Hệ Thống (Invariants)</span>
          </h3>
          <ul className="space-y-2 text-[12.5px] text-[var(--ink-2)]">
            {mentalModel.invariants.map((inv, idx) => (
              <li key={idx} className="flex items-start gap-2.5 leading-[1.6]">
                <span className="text-[var(--green-ink)] font-mono font-extrabold tabular-nums shrink-0">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span>{inv}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* High-Contrast Dark Type Contract */}
        <div data-code-surface="dark" className="border rounded-[12px] p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
              <FileCode className="w-3.5 h-3.5" />
              <span>{mentalModel.typeSnippet.filename}</span>
            </div>
            <span className="text-[10px] font-mono text-slate-400">TypeScript Contract</span>
          </div>
          <pre
            data-code-surface="dark"
            className="font-mono text-xs leading-relaxed overflow-x-auto p-3 rounded-[8px] border"
          >
            <code>{mentalModel.typeSnippet.code}</code>
          </pre>
        </div>
      </div>

      {/* 2. Interactive Hands-on Multi-File Labs */}
      {labs && labs.length > 0 && <LabExplorer labs={labs} />}

      {/* 3. Production Code Drivers */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2.5">
          <span className="tactile-tile tactile-tile--blue">
            <FileCode className="w-4 h-4" />
          </span>
          <h3 className="text-[17px] font-extrabold text-[var(--ink)]">
            Mã Nguồn Mẫu Môi Trường Production
          </h3>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {codeLab.map((sample) => (
            <div key={sample.id} className="tactile-card p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h4 className="text-sm font-extrabold text-[var(--ink)] truncate">
                    {sample.title}
                  </h4>
                  <span className="tactile-tag font-mono text-[10.5px] uppercase">
                    {sample.language}
                  </span>
                </div>
                <p className="text-xs text-[var(--muted)] mb-3 leading-[1.6]">
                  {sample.description}
                </p>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => handleCopyCode(sample.id, sample.code)}
                    className="absolute top-2 right-2 p-1.5 bg-slate-800/90 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 text-xs transition-colors z-10 cursor-pointer"
                    title="Sao chép code"
                  >
                    {copiedCodeId === sample.id ? (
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
            </div>
          ))}
        </div>
      </div>

      {/* 4. Multi-Question Architectural Quiz Suite */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="tactile-tile tactile-tile--amber">
              <HelpCircle className="w-4 h-4" />
            </span>
            <h3 className="text-[17px] font-extrabold text-[var(--ink)]">
              Bộ Câu Hỏi Tình Huống Kiến Trúc Thực Tế
            </h3>
          </div>
          <span className="tactile-tag tactile-tag--mint font-mono text-[11px]">
            {Object.keys(selectedAnswers).length} / {quizzes.length} Hoàn thành
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5">
          {quizzes.map((quiz, qIdx) => {
            const selectedOptId = selectedAnswers[quiz.id];
            const hasAnswered = !!selectedOptId;
            const chosenOption = quiz.options.find((o) => o.id === selectedOptId);

            return (
              <div key={quiz.id} className="tactile-card p-5 sm:p-6 flex flex-col gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="tactile-chapter tactile-chapter--amber">
                      Câu 0{qIdx + 1}
                    </span>
                    <h4 className="text-[15px] font-extrabold text-[var(--ink)]">
                      {quiz.question}
                    </h4>
                  </div>
                  <p className="text-xs text-[var(--ink-2)] leading-[1.64]">
                    <strong className="text-[var(--ink)]">Bối cảnh: </strong>
                    {quiz.scenarioContext}
                  </p>
                </div>

                {/* Option Buttons with Tactile Keys 1..4 */}
                <div className="space-y-2">
                  {quiz.options.map((option, optIdx) => {
                    const isChosen = selectedOptId === option.id;
                    let buttonClass =
                      'border-[var(--line-strong)] bg-[var(--surface-elevated)] hover:border-[var(--stroke)] text-[var(--ink)]';

                    if (hasAnswered) {
                      if (option.isCorrect) {
                        buttonClass =
                          'border-[var(--green-ink)] bg-[var(--green-tile)] text-[var(--ink)] shadow-[1.5px_2px_0_var(--drop-2)]';
                      } else if (isChosen && !option.isCorrect) {
                        buttonClass =
                          'border-[var(--red-accent)] bg-[var(--red-tint)] text-[var(--red-ink)]';
                      }
                    }

                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => handleSelectOption(quiz.id, option.id)}
                        className={`w-full text-left p-3.5 rounded-[10px] border-[1.3px] text-[13px] leading-[1.55] transition-all flex items-start gap-3 cursor-pointer ${buttonClass}`}
                      >
                        <span className="tactile-kbd shrink-0 mt-0.5">{optIdx + 1}</span>
                        <span className="flex-1 font-medium">{option.text}</span>
                        {hasAnswered && option.isCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-[var(--green-ink)] shrink-0 mt-0.5" />
                        )}
                        {hasAnswered && isChosen && !option.isCorrect && (
                          <XCircle className="w-4 h-4 text-[var(--red-accent)] shrink-0 mt-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Explanation Verdict */}
                {hasAnswered && chosenOption && (
                  <div
                    className={`tactile-callout flex-col gap-1.5 text-xs leading-[1.62] ${
                      chosenOption.isCorrect ? 'tactile-callout--tip' : 'tactile-callout--warn'
                    }`}
                  >
                    <div className="font-extrabold flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                      {chosenOption.isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[var(--green-ink)]" />
                          <span className="text-[var(--green-ink)]">
                            Chuẩn Production · Suy luận chính xác
                          </span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-[var(--red-ink)]" />
                          <span className="text-[var(--red-ink)]">
                            Chưa chính xác · Đối chiếu thực tế hệ thống
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-[var(--ink-2)]">{chosenOption.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
