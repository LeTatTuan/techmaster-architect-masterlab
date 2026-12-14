/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lightbulb,
  AlertTriangle,
  Sparkles,
  Compass,
} from 'lucide-react';

export interface RightRailObjective {
  id: string;
  label: string;
  completed: boolean;
}

export interface RightRailCallout {
  kind: 'insight' | 'tip' | 'warn' | 'next';
  title: string;
  text: string;
}

export interface RightRailChange {
  kind: 'add' | 'del' | 'mod';
  text: string;
}

export interface RightGuideRailProps {
  stepLabel: string;
  chapterLabel: string;
  chapterTone: 'sand' | 'red' | 'green' | 'blue' | 'amber' | 'violet' | 'ink';
  title: string;
  body: React.ReactNode;
  callout?: RightRailCallout;
  changes?: RightRailChange[];
  objectives: RightRailObjective[];
  canPrev: boolean;
  canNext: boolean;
  prevLabel?: string;
  nextLabel?: string;
  onPrev: () => void;
  onNext: () => void;
  showKeyboardHints?: boolean;
  isStackLayout?: boolean;
}

function renderCalloutIcon(kind: RightRailCallout['kind']) {
  switch (kind) {
    case 'warn':
      return <AlertTriangle className="w-3.5 h-3.5 text-[var(--red-ink)]" />;
    case 'tip':
      return <Sparkles className="w-3.5 h-3.5 text-[var(--green-ink)]" />;
    case 'next':
      return <Compass className="w-3.5 h-3.5 text-[var(--amber-ink)]" />;
    case 'insight':
    default:
      return <Lightbulb className="w-3.5 h-3.5 text-[var(--ink)]" />;
  }
}

export const RightGuideRail: React.FC<RightGuideRailProps> = ({
  stepLabel,
  chapterLabel,
  chapterTone,
  title,
  body,
  callout,
  changes,
  objectives,
  canPrev,
  canNext,
  prevLabel = 'Trước',
  nextLabel = 'Tiếp theo',
  onPrev,
  onNext,
  showKeyboardHints = true,
  isStackLayout = false,
}) => {
  const chapterClass = `tactile-chapter tactile-chapter--${chapterTone}`;
  const completedCount = objectives.filter((o) => o.completed).length;

  return (
    <div className="flex flex-col gap-3 h-full min-h-0">
      {/* 1. Step Guide Card */}
      <section
        aria-label="Hướng dẫn bước hiện tại"
        className="tactile-card bg-[var(--paper-2)] flex flex-col flex-1 min-h-0 overflow-hidden"
      >
        {/* Meta Row */}
        <div className="shrink-0 px-4 pt-3.5 pb-2.5 border-b border-[var(--line)] flex items-center justify-between gap-2">
          <span className="font-mono text-[11.5px] font-extrabold uppercase tracking-[0.05em] text-[var(--ink)] tabular-nums">
            {stepLabel}
          </span>
          <span className={chapterClass}>{chapterLabel}</span>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5">
          <h2 className="text-[18px] font-extrabold text-[var(--ink)] leading-[1.28] tracking-[-0.015em]">
            {title}
          </h2>

          <div className="text-[13.5px] text-[var(--ink-2)] leading-[1.66] space-y-2.5">
            {body}
          </div>

          {callout && (
            <div className={`tactile-callout tactile-callout--${callout.kind}`}>
              <span className="w-7 h-7 rounded-[8px] border-[1.3px] border-[var(--stroke-2)] bg-[var(--surface-elevated)] flex items-center justify-center shrink-0">
                {renderCalloutIcon(callout.kind)}
              </span>
              <div className="min-w-0 space-y-0.5">
                <div className="text-[10px] font-extrabold uppercase tracking-[0.07em] text-[var(--ink)]">
                  {callout.title}
                </div>
                <p className="text-[12.5px] text-[var(--ink-2)] leading-[1.58]">{callout.text}</p>
              </div>
            </div>
          )}

          {changes && changes.length > 0 && (
            <div className="pt-2.5 border-t border-[var(--line)] space-y-2">
              <div className="text-[10.5px] font-mono font-extrabold uppercase tracking-[0.06em] text-[var(--muted)]">
                Thay đổi ở bước này · What Changed
              </div>
              <ul className="space-y-1.5">
                {changes.map((chg, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-[12.5px] text-[var(--ink-2)] leading-[1.5]">
                    <span className={`tactile-chg tactile-chg--${chg.kind} mt-0.5`}>
                      {chg.kind === 'add' ? '+' : chg.kind === 'del' ? '−' : '~'}
                    </span>
                    <span>{chg.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Desktop / Tablet Footer Navigation */}
        {!isStackLayout && (
          <div className="shrink-0 px-4 py-3 border-t border-[var(--line)] bg-[var(--card-2)] space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onPrev}
                disabled={!canPrev}
                className="tactile-ghost h-[38px] px-3.5 text-[13px] flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{prevLabel}</span>
              </button>
              <button
                type="button"
                onClick={onNext}
                disabled={!canNext}
                className="tactile-pop h-[38px] px-3.5 text-[13px] flex-1 flex items-center justify-center gap-1.5 min-w-0 cursor-pointer"
              >
                <span className="truncate">{nextLabel}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>

            {showKeyboardHints && (
              <div className="kbd-hint flex items-center justify-center flex-wrap gap-1.5 text-[10.5px] text-[var(--muted-2)]">
                <kbd className="tactile-kbd">←</kbd>
                <kbd className="tactile-kbd">→</kbd>
                <span>bước</span>
                <span>·</span>
                <kbd className="tactile-kbd">R</kbd>
                <span>phát lại</span>
                <span>·</span>
                <kbd className="tactile-kbd">Space</kbd>
                <span>tạm dừng</span>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. Learning Objectives Card ("Bạn sẽ nắm được") */}
      {objectives.length > 0 && (
        <section
          aria-label="Mục tiêu học tập"
          className="tactile-card bg-[var(--paper-2)] px-4 py-3 shrink-0 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-mono font-extrabold uppercase tracking-[0.05em] text-[var(--ink)]">
              Bạn sẽ nắm được
            </span>
            <span className="text-[11px] font-mono tabular-nums font-semibold text-[var(--muted)]">
              {completedCount}/{objectives.length}
            </span>
          </div>
          <ul className="space-y-1.5">
            {objectives.map((obj) => (
              <li key={obj.id} className="flex items-start gap-2 text-[12.5px] leading-[1.48]">
                <span className={`tactile-check mt-0.5 ${obj.completed ? 'is-on' : ''}`}>
                  {obj.completed && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
                <span className={obj.completed ? 'text-[var(--ink)] font-medium' : 'text-[var(--muted)]'}>
                  {obj.label}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Mobile Stack Fixed Bottom Bar (<= 959px) */}
      {isStackLayout && (
        <div
          className="fixed bottom-0 inset-x-0 z-40 px-3 pt-2.5 bg-[var(--paper)]/95 backdrop-blur-md border-t border-[var(--line-strong)] flex items-center gap-2"
          style={{ paddingBottom: 'max(10px, env(safe-area-inset-bottom))' }}
        >
          <button
            type="button"
            onClick={onPrev}
            disabled={!canPrev}
            className="tactile-ghost h-[40px] px-4 text-[13px] flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{prevLabel}</span>
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={!canNext}
            className="tactile-pop h-[40px] px-4 text-[13px] flex-1 flex items-center justify-center gap-1.5 min-w-0 cursor-pointer"
          >
            <span className="truncate">{nextLabel}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      )}
    </div>
  );
};
