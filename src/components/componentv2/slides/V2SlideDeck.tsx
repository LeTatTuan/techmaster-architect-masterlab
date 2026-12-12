/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Minimal-chrome, data-driven 100vh Slide Deck engine for componentv2.
 * Supports 10:00 presenter timer, Isometric 2.5D diagrams, inline V2RichText tooltips,
 * and rich editorial layouts (hero, stage, split, ops_grid, tradeoff, summary, qa_bank, quote).
 */

import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  MessageSquareText,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react';
import {
  VNextBlockTone,
  VNextDiagramKey,
  VNextSlideDefinition,
} from '../../../modules/outbox-next/types';
import {
  V2GlossaryTerm,
  V2RichText,
  V2SplitCanvas,
  V2VerdictBar,
} from '../primitives';
import { V2SampleFlowDiagram } from '../diagrams';
import {
  IsoContextDiagram,
  IsoDualWriteDiagram,
  IsoEvolutionDiagram,
  IsoFailureRecoveryDiagram,
  IsoOutboxCoreDiagram,
  IsoProductionGuardDiagram,
} from '../iso-engine';
import { V2SpeakerDrawer } from './V2SpeakerDrawer';

interface V2SlideDeckProps {
  topicCode: string;
  topicName: string;
  slides: VNextSlideDefinition[];
  glossary?: Record<string, V2GlossaryTerm>;
  initialSlideIndex?: number;
  onSlideChange?: (index: number) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onExit: () => void;
}

function formatMmSs(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function toneAccent(tone: VNextBlockTone = 'accent'): string {
  switch (tone) {
    case 'danger':
      return 'var(--vnext-sem-danger)';
    case 'warn':
      return 'var(--vnext-sem-warn)';
    case 'success':
      return 'var(--vnext-sem-success)';
    case 'default':
      return 'var(--vnext-ink-muted)';
    case 'accent':
    default:
      return 'var(--vnext-accent)';
  }
}

function renderSlideDiagram(diagramKey: VNextDiagramKey | undefined, isDark: boolean) {
  switch (diagramKey) {
    case 'context':
      return <IsoContextDiagram isDark={isDark} />;
    case 'dual-write':
      return <IsoDualWriteDiagram isDark={isDark} />;
    case 'evolution':
      return <IsoEvolutionDiagram isDark={isDark} />;
    case 'outbox-core':
      return <IsoOutboxCoreDiagram isDark={isDark} />;
    case 'production-guards':
      return <IsoProductionGuardDiagram isDark={isDark} />;
    case 'failure-recovery':
      return <IsoFailureRecoveryDiagram isDark={isDark} />;
    case 'sample':
    default:
      return <V2SampleFlowDiagram isDark={isDark} />;
  }
}

export const V2SlideDeck: React.FC<V2SlideDeckProps> = ({
  topicCode,
  topicName,
  slides,
  glossary,
  initialSlideIndex = 0,
  onSlideChange,
  theme,
  onToggleTheme,
  onExit,
}) => {
  const totalSlides = slides.length;
  const [index, setIndex] = useState(() =>
    Math.max(0, Math.min(Math.max(0, totalSlides - 1), initialSlideIndex))
  );
  const [notesOpen, setNotesOpen] = useState(false);
  const [openQaIdx, setOpenQaIdx] = useState<number | null>(0);

  useEffect(() => {
    onSlideChange?.(index);
  }, [index, onSlideChange]);

  // Compact 10:00 presenter timer
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const totalBudget = 600;

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const activeSlide = slides[index] ?? slides[0];
  const progressPct = totalSlides > 0 ? ((index + 1) / totalSlides) * 100 : 0;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setIndex((curr) => Math.min(totalSlides - 1, curr + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIndex((curr) => Math.max(0, curr - 1));
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setNotesOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (notesOpen) {
          setNotesOpen(false);
        } else {
          onExit();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [totalSlides, notesOpen, onExit]);

  if (!activeSlide) {
    return null;
  }

  const timerColor =
    elapsedSec > totalBudget
      ? 'var(--vnext-sem-danger)'
      : elapsedSec >= totalBudget - 90
      ? 'var(--vnext-sem-warn)'
      : 'var(--vnext-ink-primary)';

  const topBtnStyle: React.CSSProperties = {
    backgroundColor: 'var(--vnext-bg-surface)',
    color: 'var(--vnext-ink-primary)',
    border: '1px solid var(--vnext-border-subtle)',
  };

  return (
    <div
      data-vnext-theme={theme}
      className="h-screen w-screen overflow-hidden flex flex-col relative select-none"
    >
      {/* 2px Progress Hairline */}
      <div
        className="h-[2px] w-full shrink-0"
        style={{ backgroundColor: 'var(--vnext-border-subtle)' }}
      >
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${progressPct}%`,
            backgroundColor: 'var(--vnext-accent)',
          }}
        />
      </div>

      {/* Crisp 52px Top Presenter Bar */}
      <header
        className="h-[52px] px-4 sm:px-7 shrink-0 flex items-center justify-between gap-3"
        style={{
          backgroundColor: 'var(--vnext-bg-surface)',
          borderBottom: '1px solid var(--vnext-border-subtle)',
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0 vnext-mono text-xs">
          <span className="font-bold shrink-0" style={{ color: 'var(--vnext-accent)' }}>
            {topicCode}
          </span>
          <span className="truncate hidden md:inline" style={{ color: 'var(--vnext-ink-secondary)' }}>
            {topicName}
          </span>
          <span style={{ color: 'var(--vnext-border-strong)' }}>/</span>
          <span className="font-bold shrink-0" style={{ color: 'var(--vnext-ink-primary)' }}>
            {String(index + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
          </span>
          {activeSlide.timeLabel && (
            <span
              className="hidden sm:inline px-1.5 py-0.5 rounded text-[10.5px] font-semibold shrink-0"
              style={{
                backgroundColor: 'var(--vnext-bg-elevated)',
                color: 'var(--vnext-ink-secondary)',
                border: '1px solid var(--vnext-border-subtle)',
              }}
            >
              {activeSlide.timeLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Compact 10:00 Timer */}
          <div
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md vnext-mono text-xs"
            style={topBtnStyle}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" style={{ color: timerColor }} />
            <span className="font-semibold" style={{ color: timerColor }}>
              {formatMmSs(elapsedSec)} / 10:00
            </span>
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              aria-label={timerRunning ? 'Tạm dừng đồng hồ' : 'Bắt đầu bấm giờ'}
              className="p-0.5 rounded cursor-pointer hover:opacity-75"
              style={{ color: 'var(--vnext-ink-secondary)' }}
            >
              {timerRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setElapsedSec(0);
              }}
              aria-label="Đặt lại đồng hồ"
              className="p-0.5 rounded cursor-pointer hover:opacity-75"
              style={{ color: 'var(--vnext-ink-secondary)' }}
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setNotesOpen((v) => !v)}
            aria-pressed={notesOpen}
            className="vnext-mono inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors"
            style={
              notesOpen
                ? {
                    backgroundColor: 'var(--vnext-accent-soft)',
                    color: 'var(--vnext-accent)',
                    border: '1px solid var(--vnext-accent-border)',
                  }
                : topBtnStyle
            }
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ghi chú</span>
            <span className="opacity-70">(N)</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            className="w-8 h-8 rounded-md flex items-center justify-center cursor-pointer transition-colors"
            style={topBtnStyle}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onExit}
            className="vnext-mono inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors"
            style={topBtnStyle}
          >
            <X className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Thoát</span>
          </button>
        </div>
      </header>

      {/* Main Projector Stage */}
      <main className="flex-1 min-h-0 w-full max-w-6xl mx-auto px-5 sm:px-10 py-5 sm:py-6 flex flex-col justify-start overflow-y-auto">
        {activeSlide.layout === 'hero' && (
          <div className="my-auto max-w-4xl space-y-6">
            <span
              className="vnext-mono text-xs font-bold uppercase tracking-widest block"
              style={{ color: 'var(--vnext-accent)' }}
            >
              {activeSlide.kicker}
            </span>
            <h1 className="vnext-slide-title">{activeSlide.title}</h1>
            <p className="vnext-slide-body max-w-3xl">
              <V2RichText text={activeSlide.subtitle} glossary={glossary} />
            </p>
            {activeSlide.takeaway && (
              <div className="pt-2 max-w-3xl">
                <V2VerdictBar
                  label="THÔNG ĐIỆP CHÍNH"
                  message={<V2RichText text={activeSlide.takeaway} glossary={glossary} />}
                  tone="accent"
                />
              </div>
            )}
          </div>
        )}

        {activeSlide.layout === 'stage' && (
          <div className="flex flex-col gap-4 my-auto">
            <div className="space-y-1">
              <span
                className="vnext-mono text-xs font-bold uppercase tracking-widest block"
                style={{ color: 'var(--vnext-accent)' }}
              >
                {activeSlide.kicker}
              </span>
              <h1 className="vnext-slide-title">{activeSlide.title}</h1>
            </div>

            {renderSlideDiagram(activeSlide.diagramKey, theme === 'dark')}

            {activeSlide.bottomCards && activeSlide.bottomCards.length > 0 && (
              <div
                className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x"
                style={{
                  borderTop: '1px solid var(--vnext-border-subtle)',
                  borderBottom: '1px solid var(--vnext-border-subtle)',
                  borderColor: 'var(--vnext-border-subtle)',
                }}
              >
                {activeSlide.bottomCards.map((card) => (
                  <div
                    key={card.label}
                    className="py-3 md:px-4 first:md:pl-0 last:md:pr-0 space-y-1"
                    style={{ borderColor: 'var(--vnext-border-subtle)' }}
                  >
                    <span
                      className="vnext-mono text-[10.5px] font-bold uppercase tracking-wider block"
                      style={{ color: toneAccent(card.tone) }}
                    >
                      {card.label}
                    </span>
                    <div className="text-xs sm:text-sm font-bold" style={{ color: 'var(--vnext-ink-primary)' }}>
                      {card.title}
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--vnext-ink-secondary)' }}>
                      <V2RichText text={card.detail} glossary={glossary} />
                    </p>
                  </div>
                ))}
              </div>
            )}

            {activeSlide.takeaway && (
              <V2VerdictBar
                label="CHỐT Ý"
                message={<V2RichText text={activeSlide.takeaway} glossary={glossary} />}
                tone="success"
              />
            )}
          </div>
        )}

        {activeSlide.layout === 'ops_grid' && activeSlide.opsPillars && (
          <div className="my-auto flex flex-col gap-6">
            <div className="space-y-1.5">
              <span
                className="vnext-mono text-xs font-bold uppercase tracking-widest block"
                style={{ color: 'var(--vnext-accent)' }}
              >
                {activeSlide.kicker}
              </span>
              <h1 className="vnext-slide-title">{activeSlide.title}</h1>
            </div>

            <div
              className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4"
              style={{ borderTop: '1px solid var(--vnext-border-subtle)' }}
            >
              {activeSlide.opsPillars.map((pillar) => (
                <div
                  key={pillar.id}
                  className="p-5 rounded-xl space-y-2"
                  style={{
                    backgroundColor: 'var(--vnext-bg-surface)',
                    border: '1px solid var(--vnext-border-subtle)',
                  }}
                >
                  <span
                    className="vnext-mono text-[11px] font-bold uppercase tracking-wider block"
                    style={{ color: toneAccent(pillar.tone) }}
                  >
                    {pillar.tag}
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold" style={{ color: 'var(--vnext-ink-primary)' }}>
                    {pillar.title}
                  </h2>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--vnext-ink-secondary)' }}>
                    <V2RichText text={pillar.detail} glossary={glossary} />
                  </p>
                </div>
              ))}
            </div>

            {activeSlide.takeaway && (
              <V2VerdictBar
                label="NGUYÊN TẮC VẬN HÀNH"
                message={<V2RichText text={activeSlide.takeaway} glossary={glossary} />}
                tone="accent"
              />
            )}
          </div>
        )}

        {activeSlide.layout === 'tradeoff' && activeSlide.tradeoff && (
          <div className="my-auto flex flex-col gap-5">
            <div className="space-y-1.5">
              <span
                className="vnext-mono text-xs font-bold uppercase tracking-widest block"
                style={{ color: 'var(--vnext-accent)' }}
              >
                {activeSlide.kicker}
              </span>
              <h1 className="vnext-slide-title">{activeSlide.title}</h1>
            </div>

            <V2SplitCanvas
              ratio="4/8"
              left={
                <div className="space-y-3">
                  <span
                    className="vnext-mono text-[11px] font-bold uppercase tracking-wider block"
                    style={{ color: 'var(--vnext-sem-warn)' }}
                  >
                    CÁI GIÁ PHẢI TRẢ
                  </span>
                  <ul className="space-y-2.5 text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--vnext-ink-secondary)' }}>
                    {activeSlide.tradeoff.costs.map((cost) => (
                      <li key={cost} className="flex items-start gap-2">
                        <span className="vnext-mono font-bold shrink-0" style={{ color: 'var(--vnext-sem-warn)' }}>
                          −
                        </span>
                        <span>
                          <V2RichText text={cost} glossary={glossary} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              }
              right={
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--vnext-border-strong)' }}>
                        <th className="py-2 pr-3 vnext-mono text-[10.5px] uppercase" style={{ color: 'var(--vnext-ink-muted)' }}>
                          Tiêu chí
                        </th>
                        <th className="py-2 px-3 font-bold" style={{ color: 'var(--vnext-accent)' }}>
                          Polling Publisher
                        </th>
                        <th className="py-2 pl-3 font-bold" style={{ color: 'var(--vnext-ink-primary)' }}>
                          CDC (đọc WAL)
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeSlide.tradeoff.comparison.map((row) => (
                        <tr
                          key={row.dimension}
                          className="align-top last:border-b-0"
                          style={{ borderBottom: '1px solid var(--vnext-border-subtle)' }}
                        >
                          <th className="py-2.5 pr-3 font-semibold whitespace-nowrap" style={{ color: 'var(--vnext-ink-primary)' }}>
                            {row.dimension}
                          </th>
                          <td className="py-2.5 px-3 leading-snug" style={{ color: 'var(--vnext-ink-secondary)' }}>
                            <V2RichText text={row.polling} glossary={glossary} />
                          </td>
                          <td className="py-2.5 pl-3 leading-snug" style={{ color: 'var(--vnext-ink-secondary)' }}>
                            <V2RichText text={row.cdc} glossary={glossary} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              }
            />

            <V2VerdictBar
              label="KHI NÀO KHÔNG DÙNG"
              tone="danger"
              message={activeSlide.tradeoff.whenNotToUse.join(' · ')}
            />
          </div>
        )}

        {activeSlide.layout === 'summary' && activeSlide.summaryLines && (
          <div className="my-auto flex flex-col gap-6 max-w-4xl">
            <div className="space-y-1.5">
              <span
                className="vnext-mono text-xs font-bold uppercase tracking-widest block"
                style={{ color: 'var(--vnext-accent)' }}
              >
                {activeSlide.kicker}
              </span>
              <h1 className="vnext-slide-title">{activeSlide.title}</h1>
            </div>

            <dl
              className="divide-y"
              style={{
                borderTop: '1px solid var(--vnext-border-subtle)',
                borderBottom: '1px solid var(--vnext-border-subtle)',
                borderColor: 'var(--vnext-border-subtle)',
              }}
            >
              {activeSlide.summaryLines.map((line) => (
                <div
                  key={line.label}
                  className="py-4 grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-2 sm:gap-5 items-baseline"
                  style={{ borderColor: 'var(--vnext-border-subtle)' }}
                >
                  <dt
                    className="vnext-mono text-xs font-bold uppercase tracking-wider"
                    style={{ color: toneAccent(line.tone) }}
                  >
                    {line.label}
                  </dt>
                  <dd className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--vnext-ink-primary)' }}>
                    <V2RichText text={line.text} glossary={glossary} />
                  </dd>
                </div>
              ))}
            </dl>

            {activeSlide.takeaway && (
              <blockquote
                className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug pt-2"
                style={{ color: 'var(--vnext-accent)' }}
              >
                &ldquo;{activeSlide.takeaway}&rdquo;
              </blockquote>
            )}
          </div>
        )}

        {activeSlide.layout === 'qa_bank' && activeSlide.qaItems && (
          <div className="flex flex-col gap-5 pb-4">
            <div className="space-y-1">
              <span
                className="vnext-mono text-xs font-bold uppercase tracking-widest block"
                style={{ color: 'var(--vnext-accent)' }}
              >
                {activeSlide.kicker}
              </span>
              <h1 className="vnext-slide-title">{activeSlide.title}</h1>
            </div>

            <ul className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
              {activeSlide.qaItems.map((item, idx) => {
                const isOpen = openQaIdx === idx;
                return (
                  <li
                    key={item.question}
                    className="rounded-xl overflow-hidden transition-colors"
                    style={{
                      backgroundColor: isOpen
                        ? 'var(--vnext-bg-elevated)'
                        : 'var(--vnext-bg-surface)',
                      border: `1px solid ${isOpen ? 'var(--vnext-accent-border)' : 'var(--vnext-border-subtle)'}`,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenQaIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full text-left px-4 py-3 flex items-start justify-between gap-3 cursor-pointer"
                    >
                      <span className="flex items-start gap-2.5 text-xs sm:text-sm font-bold leading-snug" style={{ color: 'var(--vnext-ink-primary)' }}>
                        <span
                          className="vnext-mono text-[11px] font-bold shrink-0 mt-0.5"
                          style={{ color: isOpen ? 'var(--vnext-accent)' : 'var(--vnext-ink-muted)' }}
                        >
                          Q{String(idx + 1).padStart(2, '0')}
                        </span>
                        <span>{item.question}</span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 mt-0.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                        style={{ color: 'var(--vnext-ink-muted)' }}
                      />
                    </button>
                    {isOpen && (
                      <p
                        className="px-4 pb-3.5 pt-2.5 text-xs sm:text-[13px] leading-relaxed"
                        style={{
                          borderTop: '1px solid var(--vnext-border-subtle)',
                          color: 'var(--vnext-ink-secondary)',
                        }}
                      >
                        <V2RichText text={item.answer} glossary={glossary} />
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {activeSlide.layout === 'split' && (
          <div className="my-auto flex flex-col gap-8">
            <div className="space-y-2">
              <span
                className="vnext-mono text-xs font-bold uppercase tracking-widest block"
                style={{ color: 'var(--vnext-accent)' }}
              >
                {activeSlide.kicker}
              </span>
              <h1 className="vnext-slide-title">{activeSlide.title}</h1>
            </div>
            <V2SplitCanvas
              ratio="6/6"
              left={
                <div className="space-y-3">
                  <span
                    className="vnext-mono text-xs font-bold uppercase tracking-wider block"
                    style={{ color: 'var(--vnext-accent)' }}
                  >
                    {activeSlide.leftColumn?.label ?? 'TRÁI'}
                  </span>
                  <p className="vnext-slide-body">
                    <V2RichText
                      text={activeSlide.leftColumn?.text ?? activeSlide.subtitle}
                      glossary={glossary}
                    />
                  </p>
                </div>
              }
              right={
                <div className="space-y-3">
                  <span
                    className="vnext-mono text-xs font-bold uppercase tracking-wider block"
                    style={{ color: 'var(--vnext-sem-success)' }}
                  >
                    {activeSlide.rightColumn?.label ?? 'PHẢI'}
                  </span>
                  <p className="vnext-slide-body">
                    <V2RichText
                      text={activeSlide.rightColumn?.text ?? activeSlide.takeaway ?? ''}
                      glossary={glossary}
                    />
                  </p>
                </div>
              }
            />
          </div>
        )}

        {activeSlide.layout === 'quote' && (
          <div className="my-auto max-w-4xl mx-auto text-center space-y-6">
            <span
              className="vnext-mono text-xs font-bold uppercase tracking-widest block"
              style={{ color: 'var(--vnext-accent)' }}
            >
              {activeSlide.kicker}
            </span>
            <blockquote className="vnext-slide-title">&ldquo;{activeSlide.title}&rdquo;</blockquote>
            <p className="vnext-slide-body">
              <V2RichText text={activeSlide.subtitle} glossary={glossary} />
            </p>
          </div>
        )}
      </main>

      {/* Crisp Bottom Navigation Footer */}
      <footer
        className="h-12 px-4 sm:px-7 shrink-0 flex items-center justify-between gap-4"
        style={{
          backgroundColor: 'var(--vnext-bg-surface)',
          borderTop: '1px solid var(--vnext-border-subtle)',
        }}
      >
        <span className="vnext-mono text-[11px] truncate" style={{ color: 'var(--vnext-ink-muted)' }}>
          ← / → đổi slide · N ghi chú · Bấm từ gạch chân xem giải thích · Esc thoát
        </span>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => setIndex((c) => Math.max(0, c - 1))}
            aria-label="Slide trước"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            style={topBtnStyle}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Trước</span>
          </button>
          <button
            type="button"
            disabled={index >= totalSlides - 1}
            onClick={() => setIndex((c) => Math.min(totalSlides - 1, c + 1))}
            aria-label="Slide tiếp theo"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            style={{
              backgroundColor: 'var(--vnext-accent)',
              color: 'var(--vnext-accent-contrast)',
            }}
          >
            <span>Tiếp</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </footer>

      <V2SpeakerDrawer
        open={notesOpen}
        slide={activeSlide}
        slideNumber={index + 1}
        totalSlides={totalSlides}
        onClose={() => setNotesOpen(false)}
      />
    </div>
  );
};
