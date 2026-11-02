/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { LabItem } from '../../types/architecture';
import {
  FileCode,
  Terminal,
  Play,
  RotateCcw,
  CheckCircle2,
  Copy,
  Check,
  Clock,
  Sparkles,
  Info,
} from 'lucide-react';

interface LabExplorerProps {
  labs: LabItem[];
}

export const LabExplorer: React.FC<LabExplorerProps> = ({ labs }) => {
  const [selectedLabIdx, setSelectedLabIdx] = useState(0);
  const [activeFileIdx, setActiveFileIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  // Simulation execution runner state
  const [simStepIdx, setSimStepIdx] = useState<number | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  const activeLab = labs[selectedLabIdx] || labs[0];
  const activeFile = activeLab.files[activeFileIdx] || activeLab.files[0];

  const handleSelectLab = (idx: number) => {
    setSelectedLabIdx(idx);
    setActiveFileIdx(0);
    setSimStepIdx(null);
    setIsSimulating(false);
  };

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRunSimulation = () => {
    setIsSimulating(true);
    setSimStepIdx(0);

    let current = 0;
    const interval = setInterval(() => {
      current++;
      if (current < activeLab.executionSteps.length) {
        setSimStepIdx(current);
      } else {
        clearInterval(interval);
        setIsSimulating(false);
      }
    }, 1200);
  };

  const handleResetSimulation = () => {
    setSimStepIdx(null);
    setIsSimulating(false);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Lab Selector Ribbon */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
            Chọn Bài Lab / Ví Dụ Triển Khai:
          </span>
          <span className="text-xs font-mono text-cyan-600 dark:text-cyan-400">
            {labs.length} Bài Lab Kiến Trúc Chuyên Sâu
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {labs.map((lab, idx) => {
            const isSelected = selectedLabIdx === idx;
            return (
              <button
                key={lab.id}
                onClick={() => handleSelectLab(idx)}
                className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'bg-cyan-50/70 dark:bg-cyan-950/25 border-cyan-500 text-slate-900 dark:text-slate-100 shadow-sm ring-1 ring-cyan-500/50'
                    : 'bg-white dark:bg-[#0B101D] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-900 text-cyan-700 dark:text-cyan-300 border border-slate-200 dark:border-slate-800 font-bold">
                      {lab.badge}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {lab.estimatedTime}
                    </span>
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold font-display line-clamp-2">
                    {lab.title}
                  </h4>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                  <span>{lab.files.length} Tệp mã nguồn</span>
                  <span className="text-cyan-600 dark:text-cyan-400 font-medium">Xem Chi Tiết Lab →</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Split Workspace Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Pane (7 cols): Multi-File Code Viewer */}
        <div className="lg:col-span-7 bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm dark:shadow-xl flex flex-col transition-colors">
          {/* File Tabs & Actions */}
          <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {activeLab.files.map((file, fIdx) => (
                <button
                  key={file.filename}
                  onClick={() => setActiveFileIdx(fIdx)}
                  className={`px-3 py-1.5 text-xs font-mono rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                    activeFileIdx === fIdx
                      ? 'bg-white dark:bg-slate-800 text-cyan-700 dark:text-cyan-300 shadow-sm font-semibold border border-slate-200 dark:border-slate-700'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <FileCode className="w-3.5 h-3.5" />
                  <span>{file.filename}</span>
                </button>
              ))}
            </div>

            <button
              onClick={() => handleCopy(activeFile.code)}
              className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors text-xs flex items-center gap-1 shrink-0"
              title="Sao chép mã nguồn"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">Sao chép</span>
            </button>
          </div>

          {/* Code Viewer */}
          <div className="p-4 bg-slate-900 dark:bg-[#070A12] overflow-x-auto text-xs font-mono leading-relaxed max-h-[440px] text-slate-200">
            <pre className="whitespace-pre">{activeFile.code}</pre>
          </div>

          {/* Line-by-Line Architectural Annotations */}
          {activeFile.annotations && activeFile.annotations.length > 0 && (
            <div className="p-3.5 bg-slate-50 dark:bg-slate-950/80 border-t border-slate-200 dark:border-slate-800/80 flex flex-col gap-1.5 text-xs">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <Info className="w-3 h-3 text-cyan-500" />
                <span>Các Ràng Buộc & Điểm Bất Biến (Invariants):</span>
              </span>
              <div className="space-y-1">
                {activeFile.annotations.map((ann, i) => (
                  <div key={i} className="flex items-start gap-2 text-slate-600 dark:text-slate-400">
                    <span className="font-mono text-cyan-600 dark:text-cyan-400 font-bold shrink-0">
                      Dòng {ann.line}:
                    </span>
                    <span>{ann.note}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Pane (5 cols): Overview, Objectives & Interactive Terminal Runner */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Lab Overview Card */}
          <div className="bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm dark:shadow-md transition-colors">
            <div className="flex items-center gap-2 mb-2 text-xs font-mono uppercase text-cyan-600 dark:text-cyan-400 font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Tổng Quan & Mục Đích Bài Lab</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300/90 leading-relaxed mb-4">
              {activeLab.overview}
            </p>

            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 uppercase tracking-wider font-mono block mb-2">
              Mục Tiêu Triển Khai Trọng Yếu:
            </span>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              {activeLab.objectives.map((obj, oIdx) => (
                <li key={oIdx} className="flex items-start gap-2 leading-relaxed">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Interactive Simulation Terminal Runner */}
          <div className="bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm dark:shadow-md flex flex-col gap-3 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-mono uppercase text-slate-800 dark:text-slate-200 font-bold">
                <Terminal className="w-4 h-4 text-cyan-500" />
                <span>Mô Phỏng Thực Thi & Xác Minh</span>
              </div>

              <div className="flex items-center gap-1.5">
                {simStepIdx !== null && (
                  <button
                    onClick={handleResetSimulation}
                    className="p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 text-xs rounded transition-colors"
                    title="Đặt lại terminal"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={handleRunSimulation}
                  disabled={isSimulating}
                  className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>{isSimulating ? 'Đang chạy mô phỏng...' : 'Chạy Mô Phỏng'}</span>
                </button>
              </div>
            </div>

            {/* Terminal Window */}
            <div className="bg-slate-950 rounded-xl p-3.5 font-mono text-xs text-slate-200 border border-slate-800/80 min-h-[160px] max-h-[220px] overflow-y-auto flex flex-col justify-between">
              {simStepIdx === null ? (
                <div className="text-slate-500 flex flex-col items-center justify-center h-28 text-center text-[11px]">
                  <span>Nhấn &ldquo;Chạy Mô Phỏng&rdquo; để thực thi từng bước và kiểm tra các frame phản hồi stdout.</span>
                </div>
              ) : (
                <div className="space-y-2">
                  {activeLab.executionSteps.slice(0, simStepIdx + 1).map((step, sIdx) => (
                    <div key={sIdx} className="space-y-1">
                      <div className="text-cyan-400 flex items-center gap-1 text-[11px]">
                        <span>$</span>
                        <span>{step.command}</span>
                      </div>
                      <pre className="text-slate-300 text-[11px] whitespace-pre-wrap bg-slate-900/80 p-2 rounded border border-slate-800/60 leading-relaxed">
                        {step.output}
                      </pre>
                      <p className="text-[10px] text-slate-400 italic">
                        ↳ {step.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Architectural Takeaway */}
            <div className="p-2.5 rounded-lg bg-cyan-50 dark:bg-cyan-950/20 border border-cyan-200 dark:border-cyan-800/30 text-xs text-cyan-950 dark:text-cyan-200/90 leading-relaxed">
              <strong className="text-cyan-700 dark:text-cyan-300 font-semibold">Quy Tắc Kiến Trúc Sư: </strong>
              {activeLab.architecturalTakeaway}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
