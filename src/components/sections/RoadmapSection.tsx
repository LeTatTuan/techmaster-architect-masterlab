/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { RoadmapLevel, ImplementationPhaseItem } from '../../types/architecture';
import {
  Milestone,
  CheckCircle2,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Rocket,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';

interface RoadmapSectionProps {
  levels: RoadmapLevel[];
  implementationPlan?: ImplementationPhaseItem[];
}

export const RoadmapSection: React.FC<RoadmapSectionProps> = ({
  levels,
  implementationPlan,
}) => {
  const [activeTab, setActiveTab] = useState<'learning' | 'plan'>('learning');
  const [expandedInterviewIdx, setExpandedInterviewIdx] = useState<number | null>(0);

  const hasPlan = Boolean(implementationPlan && implementationPlan.length > 0);

  const toggleInterview = (idx: number) => {
    setExpandedInterviewIdx((prev) => (prev === idx ? null : idx));
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="tactile-card bg-[var(--paper-2)] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="tactile-tile tactile-tile--sand mt-0.5">
            <Milestone className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-[17px] font-extrabold text-[var(--ink)]">
              {hasPlan
                ? 'Lộ Trình Kiến Trúc & Kế Hoạch Triển Khai Thực Chiến'
                : 'Lộ Trình Làm Chủ Kiến Trúc & Cột Mốc Nghề Nghiệp'}
            </h2>
            <p className="text-xs text-[var(--muted)] mt-0.5 leading-[1.6]">
              {hasPlan
                ? 'Chuyển đổi giữa khung học 3 chặng (kèm Topics 20–32 giữ nguyên NOT STARTED) và Plan triển khai 4 Phase ánh xạ trọn 19 quyết định.'
                : 'Các cột mốc từ nền tảng cơ bản tới Senior/Principal Systems Designer.'}
            </p>
          </div>
        </div>

        {hasPlan && (
          <div className="flex items-center gap-1.5 self-start shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('learning')}
              className={`px-3 py-1.5 text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'learning' ? 'tactile-pop' : 'tactile-ghost'
              }`}
            >
              <Milestone className="w-3.5 h-3.5" />
              <span>Lộ trình học (3 Stage)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('plan')}
              className={`px-3 py-1.5 text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'plan' ? 'tactile-pop' : 'tactile-ghost'
              }`}
            >
              <Rocket className="w-3.5 h-3.5" />
              <span>Plan 4 Phase (D01–D19)</span>
            </button>
          </div>
        )}
      </div>

      {activeTab === 'plan' && hasPlan && implementationPlan ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {implementationPlan.map((phase) => (
            <div
              key={phase.phaseNumber}
              className="tactile-card p-5 flex flex-col justify-between gap-4 hover:border-[var(--stroke-2)] transition-colors"
            >
              <div className="flex flex-col gap-3.5">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--line)]">
                  <div className="flex items-start gap-3">
                    <span className="tactile-tile tactile-tile--amber font-mono font-extrabold text-xs">
                      P{phase.phaseNumber}
                    </span>
                    <div>
                      <h3 className="text-[15px] font-extrabold text-[var(--ink)] leading-snug">
                        {phase.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-[var(--muted)] mt-1">
                        <span>{phase.duration}</span>
                        <span>·</span>
                        <span className="text-[var(--green-ink)] font-bold">
                          {phase.decisionsCovered.join(' · ')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider font-extrabold text-[var(--muted)] block mb-2">
                    Hạng mục triển khai (Deliverables)
                  </span>
                  <ul className="space-y-1.5 text-[12.5px] text-[var(--ink-2)]">
                    {phase.deliverables.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 leading-[1.58]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--green-ink)] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="tactile-callout tactile-callout--tip flex-col gap-1.5">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-mono uppercase tracking-wider font-extrabold text-[var(--green-ink)]">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>Tiêu chí nghiệm thu (Exit Criteria)</span>
                  </div>
                  <ul className="space-y-1 text-xs text-[var(--ink-2)]">
                    {phase.exitCriteria.map((ec, idx) => (
                      <li key={idx} className="flex items-start gap-2 leading-[1.55]">
                        <span className="font-mono font-bold text-[var(--green-ink)] shrink-0">✓</span>
                        <span>{ec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="tactile-callout tactile-callout--warn text-xs">
                <AlertTriangle className="w-4 h-4 text-[var(--red-ink)] shrink-0 mt-0.5" />
                <span className="text-[var(--ink-2)] leading-[1.58]">
                  <strong className="font-mono uppercase text-[11px] text-[var(--red-ink)] mr-1">
                    Rủi ro cần tránh:
                  </strong>
                  {phase.keyRisk}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5">
          {levels.map((lvl, idx) => {
            const isExpanded = expandedInterviewIdx === idx;

            return (
              <div
                key={lvl.levelNumber}
                className="tactile-card p-5 sm:p-6 flex flex-col gap-4 hover:border-[var(--stroke-2)] transition-colors"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[var(--line)]">
                  <div className="flex items-center gap-3">
                    <span className="tactile-tile tactile-tile--green font-mono font-extrabold text-xs">
                      0{lvl.levelNumber}
                    </span>
                    <div>
                      <h3 className="text-[16px] font-extrabold text-[var(--ink)]">
                        {lvl.levelName}
                      </h3>
                      <span className="text-xs text-[var(--muted)]">
                        Vai trò mục tiêu:{' '}
                        <strong className="text-[var(--ink)]">{lvl.targetRole}</strong>
                      </span>
                    </div>
                  </div>

                  <span className="tactile-tag tactile-tag--sand font-mono self-start sm:self-auto">
                    {lvl.badge}
                  </span>
                </div>

                {/* Objectives List */}
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider font-extrabold text-[var(--muted)] mb-2 block">
                    Cột mốc kiến trúc cốt lõi (Milestones)
                  </span>
                  <ul className="space-y-2 text-[13px] text-[var(--ink-2)]">
                    {lvl.objectives.map((obj, oIdx) => (
                      <li key={oIdx} className="flex items-start gap-2.5 leading-[1.6]">
                        <CheckCircle2 className="w-4 h-4 text-[var(--green-ink)] shrink-0 mt-0.5" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Interview Challenge Accordion */}
                <div className="pt-2 border-t border-[var(--line)]">
                  <button
                    type="button"
                    onClick={() => toggleInterview(idx)}
                    className="w-full flex items-center justify-between gap-3 p-3 bg-[var(--paper-2)] hover:bg-[var(--surface-hover)] rounded-[10px] border border-[var(--line-strong)] text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <HelpCircle className="w-4 h-4 text-[var(--amber-ink)] shrink-0" />
                      <span className="text-xs font-bold text-[var(--ink)]">
                        Câu hỏi phỏng vấn Senior:{' '}
                        <em className="text-[var(--muted)] font-normal">
                          {lvl.interviewChallenge.question}
                        </em>
                      </span>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-[var(--muted)] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[var(--muted)] shrink-0" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="mt-2.5 tactile-callout tactile-callout--tip flex-col gap-1 text-[12.5px] leading-[1.65]">
                      <strong className="text-[var(--green-ink)] font-mono uppercase text-[11px]">
                        Đáp án chuẩn Senior Architect:
                      </strong>
                      <p className="text-[var(--ink-2)]">
                        {lvl.interviewChallenge.seniorAnswerKey}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
