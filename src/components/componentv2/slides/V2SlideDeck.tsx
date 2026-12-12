/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Minimal-chrome, data-driven 100vh Slide Deck engine for componentv2.
 * Supports inline V2RichText term tooltips and pure SVG stage diagrams.
 */

import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  MessageSquareText,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import {
  VNextDiagramKey,
  VNextSlideDefinition,
} from '../../../modules/outbox-next/types';
import {
  V2GlossaryTerm,
  V2RichText,
  V2SplitCanvas,
  V2VerdictBar,
} from '../primitives';
import {
  V2SampleFlowDiagram,
} from '../diagrams';
import {
  IsoContextDiagram,
  IsoDualWriteDiagram,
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
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onExit: () => void;
}

function renderSlideDiagram(diagramKey: VNextDiagramKey | undefined, isDark: boolean) {
  switch (diagramKey) {
    case 'context':
      return <IsoContextDiagram isDark={isDark} />;
    case 'dual-write':
      return <IsoDualWriteDiagram isDark={isDark} />;
    case 'outbox-core':
      return <IsoOutboxCoreDiagram isDark={isDark} />;
    case 'production-guards':
      return <IsoProductionGuardDiagram isDark={isDark} />;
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
  theme,
  onToggleTheme,
  onExit,
}) => {
  const totalSlides = slides.length;
  const [index, setIndex] = useState(() =>
    Math.max(0, Math.min(Math.max(0, totalSlides - 1), initialSlideIndex))
  );
  const [notesOpen, setNotesOpen] = useState(false);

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

  return (
    <div
      data-vnext-theme={theme}
      className="h-screen w-screen overflow-hidden flex flex-col relative select-none"
    >
      {/* 2px Progress Hairline along the top edge */}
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

      {/* Minimal 48px Top Presenter Bar */}
      <header
        className="h-12 px-5 sm:px-8 shrink-0 flex items-center justify-between gap-4"
        style={{ borderBottom: '1px solid var(--vnext-border-subtle)' }}
      >
        <div className="flex items-center gap-3 min-w-0 vnext-mono text-xs">
          <span className="font-bold" style={{ color: 'var(--vnext-accent)' }}>
            {topicCode}
          </span>
          <span className="truncate hidden sm:inline" style={{ color: 'var(--vnext-ink-secondary)' }}>
            {topicName}
          </span>
          <span style={{ color: 'var(--vnext-border-strong)' }}>/</span>
          <span className="font-bold" style={{ color: 'var(--vnext-ink-primary)' }}>
            {String(index + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setNotesOpen((v) => !v)}
            aria-pressed={notesOpen}
            className="vnext-mono inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs cursor-pointer transition-colors"
            style={{
              backgroundColor: notesOpen ? 'var(--vnext-accent-soft)' : 'transparent',
              color: notesOpen ? 'var(--vnext-accent)' : 'var(--vnext-ink-secondary)',
              border: `1px solid ${notesOpen ? 'var(--vnext-accent-border)' : 'var(--vnext-border-subtle)'}`,
            }}
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ghi chú</span>
            <span className="opacity-70">(N)</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            className="p-1.5 rounded-md cursor-pointer transition-colors"
            style={{
              color: 'var(--vnext-ink-secondary)',
              border: '1px solid var(--vnext-border-subtle)',
            }}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onExit}
            className="vnext-mono inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs cursor-pointer transition-colors"
            style={{
              color: 'var(--vnext-ink-primary)',
              border: '1px solid var(--vnext-border-strong)',
            }}
          >
            <X className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Thoát</span>
          </button>
        </div>
      </header>

      {/* Main Projector Stage */}
      <main className="flex-1 min-h-0 w-full max-w-6xl mx-auto px-6 sm:px-12 py-6 sm:py-8 flex flex-col justify-center overflow-y-auto">
        {activeSlide.layout === 'hero' && (
          <div className="max-w-4xl space-y-6">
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
              <div className="pt-4 max-w-3xl">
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
          <div className="flex flex-col gap-5 h-full justify-center">
            <div className="space-y-1.5">
              <span
                className="vnext-mono text-xs font-bold uppercase tracking-widest block"
                style={{ color: 'var(--vnext-accent)' }}
              >
                {activeSlide.kicker}
              </span>
              <h1 className="vnext-slide-title">{activeSlide.title}</h1>
            </div>

            {renderSlideDiagram(activeSlide.diagramKey, theme === 'dark')}

            {activeSlide.takeaway && (
              <V2VerdictBar
                label="CHỐT Ý"
                message={<V2RichText text={activeSlide.takeaway} glossary={glossary} />}
                tone="success"
              />
            )}
          </div>
        )}

        {activeSlide.layout === 'split' && (
          <div className="flex flex-col gap-8">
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
          <div className="max-w-4xl mx-auto text-center space-y-6">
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

      {/* Quiet Bottom Navigation Footer */}
      <footer
        className="h-12 px-5 sm:px-8 shrink-0 flex items-center justify-between gap-4"
        style={{ borderTop: '1px solid var(--vnext-border-subtle)' }}
      >
        <span className="vnext-mono text-[11px]" style={{ color: 'var(--vnext-ink-muted)' }}>
          ← / → đổi slide · N ghi chú · Bấm từ gạch chân xem giải thích · Esc thoát
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => setIndex((c) => Math.max(0, c - 1))}
            aria-label="Slide trước"
            className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-semibold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            style={{
              border: '1px solid var(--vnext-border-subtle)',
              color: 'var(--vnext-ink-primary)',
            }}
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Trước</span>
          </button>
          <button
            type="button"
            disabled={index >= totalSlides - 1}
            onClick={() => setIndex((c) => Math.min(totalSlides - 1, c + 1))}
            aria-label="Slide tiếp theo"
            className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-semibold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            style={{
              backgroundColor: 'var(--vnext-accent)',
              color: 'var(--vnext-accent-contrast)',
            }}
          >
            <span>Tiếp</span>
            <ChevronRight className="w-4 h-4" />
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
