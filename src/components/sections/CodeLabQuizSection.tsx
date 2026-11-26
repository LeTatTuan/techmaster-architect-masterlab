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
    <div className="flex flex-col gap-8">
      {/* 1. Matt Pocock Mental Model Core Banner */}
      <div className="bg-white dark:bg-[#0D1322] border border-slate-200 dark:border-cyan-900/40 rounded-2xl p-6 relative overflow-hidden shadow-sm dark:shadow-xl transition-colors">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          <span className="text-xs font-mono uppercase tracking-wider text-cyan-700 dark:text-cyan-400 font-semibold">
            Mô Hình Tư Duy Matt Pocock · Nguyên Lý Cốt Lõi
          </span>
        </div>

        <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 font-display mb-2 leading-tight">
          &ldquo;{mentalModel.mattPocockPrinciple}&rdquo;
        </h3>

        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed max-w-3xl mb-6">
          {mentalModel.oneSentenceTruth}
        </p>

        {/* Invariants */}
        <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800/80 rounded-xl p-4 mb-6">
          <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-300 uppercase tracking-wider font-mono mb-3 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Các Điểm Bất Biến Bắt Buộc Của Hệ Thống (Invariants)</span>
          </h4>
          <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
            {mentalModel.invariants.map((inv, idx) => (
              <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                <span className="text-cyan-600 dark:text-cyan-400 font-mono font-bold tabular-nums shrink-0">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span>{inv}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Type Contract */}
        <div className="bg-slate-900 dark:bg-slate-950 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
              <FileCode className="w-3.5 h-3.5" />
              <span>{mentalModel.typeSnippet.filename}</span>
            </div>
            <span className="text-[10px] font-mono text-slate-400">TypeScript Contract</span>
          </div>
          <pre className="font-mono text-xs text-slate-200 leading-relaxed overflow-x-auto bg-[#080B12] p-3 rounded-lg border border-slate-900">
            {mentalModel.typeSnippet.code}
          </pre>
        </div>
      </div>

      {/* 2. Interactive Hands-on Multi-File Labs */}
      {labs && labs.length > 0 && (
        <LabExplorer labs={labs} />
      )}

      {/* 3. Production Code Drivers (Code Lab Quick Reference) */}
      <div className="flex flex-col gap-4">
        <h3 className="text-base font-bold font-display text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <FileCode className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          <span>Mã Nguồn Mẫu Môi Trường Production</span>
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {codeLab.map((sample) => (
            <div
              key={sample.id}
              className="bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm dark:shadow-lg flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-sm font-bold font-display text-slate-900 dark:text-slate-100 truncate">
                    {sample.title}
                  </h4>
                  <span className="text-[10px] font-mono text-cyan-700 dark:text-cyan-400 bg-cyan-50 dark:bg-slate-950 px-2 py-0.5 rounded border border-cyan-200 dark:border-slate-800 uppercase">
                    {sample.language}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-3 leading-relaxed">
                  {sample.description}
                </p>

                <div className="relative group">
                  <button
                    onClick={() => handleCopyCode(sample.id, sample.code)}
                    className="absolute top-2 right-2 p-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 text-xs transition-colors z-10"
                    title="Sao chép code"
                  >
                    {copiedCodeId === sample.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <pre className="font-mono text-[11px] text-cyan-100 bg-slate-950 p-3.5 rounded-xl border border-slate-800/80 leading-relaxed overflow-x-auto max-h-[320px]">
                    {sample.code}
                  </pre>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Multi-Question Architectural Quiz Suite */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold font-display text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-amber-500" />
            <span>Bộ Câu Hỏi Tình Huống Kiến Trúc Thực Tế</span>
          </h3>
          <span className="text-xs font-mono text-slate-500">
            {Object.keys(selectedAnswers).length} / {quizzes.length} Hoàn thành
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6">
          {quizzes.map((quiz, qIdx) => {
            const selectedOptId = selectedAnswers[quiz.id];
            const hasAnswered = !!selectedOptId;
            const chosenOption = quiz.options.find((o) => o.id === selectedOptId);

            return (
              <div
                key={quiz.id}
                className="bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm dark:shadow-xl flex flex-col gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-xs font-mono text-cyan-700 dark:text-cyan-400 font-bold">
                      Question 0{qIdx + 1}:
                    </span>
                    <h4 className="text-sm sm:text-base font-bold font-display text-slate-900 dark:text-slate-100">
                      {quiz.question}
                    </h4>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    <strong className="text-slate-800 dark:text-slate-300">Scenario Context: </strong>
                    {quiz.scenarioContext}
                  </p>
                </div>

                {/* Option Buttons */}
                <div className="space-y-2">
                  {quiz.options.map((option) => {
                    const isChosen = selectedOptId === option.id;
                    let buttonClass = 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 hover:border-slate-300 dark:hover:border-slate-700 text-slate-800 dark:text-slate-200';

                    if (hasAnswered) {
                      if (option.isCorrect) {
                        buttonClass = 'border-emerald-500/80 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100 shadow-sm';
                      } else if (isChosen && !option.isCorrect) {
                        buttonClass = 'border-rose-500/80 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100';
                      }
                    }

                    return (
                      <button
                        key={option.id}
                        onClick={() => handleSelectOption(quiz.id, option.id)}
                        className={`w-full text-left p-3.5 rounded-xl border text-xs leading-relaxed transition-all flex items-start gap-3 ${buttonClass}`}
                      >
                        <div className="mt-0.5">
                          {hasAnswered && option.isCorrect ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          ) : hasAnswered && isChosen && !option.isCorrect ? (
                            <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                          ) : (
                            <div
                              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                isChosen ? 'border-cyan-500 bg-cyan-500/20' : 'border-slate-300 dark:border-slate-700'
                              }`}
                            >
                              {isChosen && <div className="w-1.5 h-1.5 rounded-full bg-cyan-500" />}
                            </div>
                          )}
                        </div>
                        <span>{option.text}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Explanation feedback */}
                {hasAnswered && chosenOption && (
                  <div
                    className={`p-4 rounded-xl border text-xs leading-relaxed ${
                      chosenOption.isCorrect
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-200'
                        : 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800/40 text-rose-900 dark:text-rose-200'
                    }`}
                  >
                    <div className="font-semibold mb-1 flex items-center gap-1.5">
                      {chosenOption.isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          <span>Architectural Deduction Verified!</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-rose-500" />
                          <span>Not Quite — Let&apos;s Review the Architectural Reality:</span>
                        </>
                      )}
                    </div>
                    <p>{chosenOption.explanation}</p>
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
