/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Slide-over presenter notes drawer for V2SlideDeck (toggled with key N).
 */

import React from 'react';
import { X } from 'lucide-react';
import { VNextSlideDefinition } from '../../../modules/outbox-next/types';

interface V2SpeakerDrawerProps {
  open: boolean;
  slide: VNextSlideDefinition;
  slideNumber: number;
  totalSlides: number;
  onClose: () => void;
}

export const V2SpeakerDrawer: React.FC<V2SpeakerDrawerProps> = ({
  open,
  slide,
  slideNumber,
  totalSlides,
  onClose,
}) => {
  if (!open) return null;

  return (
    <aside
      aria-label="Ghi chú diễn giả"
      className="fixed inset-y-0 right-0 z-50 w-full max-w-md flex flex-col shadow-2xl"
      style={{
        backgroundColor: 'var(--vnext-bg-surface)',
        borderLeft: '1px solid var(--vnext-border-strong)',
        color: 'var(--vnext-ink-primary)',
      }}
    >
      <div
        className="h-12 px-5 flex items-center justify-between gap-3 shrink-0"
        style={{ borderBottom: '1px solid var(--vnext-border-subtle)' }}
      >
        <div className="flex items-center gap-2 vnext-mono text-xs">
          <span className="font-bold uppercase tracking-wider" style={{ color: 'var(--vnext-accent)' }}>
            Speaker Notes
          </span>
          <span style={{ color: 'var(--vnext-ink-muted)' }}>·</span>
          <span style={{ color: 'var(--vnext-ink-secondary)' }}>
            Slide {String(slideNumber).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng ghi chú diễn giả"
          className="p-1.5 rounded-md cursor-pointer hover:opacity-80"
          style={{ color: 'var(--vnext-ink-secondary)' }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        <div className="space-y-1.5">
          <span
            className="vnext-mono text-[11px] font-bold uppercase tracking-wider block"
            style={{ color: 'var(--vnext-ink-muted)' }}
          >
            Mục tiêu slide
          </span>
          <p className="text-sm font-semibold leading-relaxed">{slide.title}</p>
        </div>

        <div className="space-y-2.5">
          <span
            className="vnext-mono text-[11px] font-bold uppercase tracking-wider block"
            style={{ color: 'var(--vnext-accent)' }}
          >
            Nhịp nói gợi ý
          </span>
          <ul className="space-y-2.5 text-sm leading-relaxed" style={{ color: 'var(--vnext-ink-secondary)' }}>
            {slide.speakerNotes.map((note, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="vnext-mono text-xs font-bold shrink-0 mt-0.5" style={{ color: 'var(--vnext-accent)' }}>
                  0{idx + 1}.
                </span>
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </div>

        {slide.qaHint && (
          <div
            className="pt-4 space-y-1.5"
            style={{ borderTop: '1px solid var(--vnext-border-subtle)' }}
          >
            <span
              className="vnext-mono text-[11px] font-bold uppercase tracking-wider block"
              style={{ color: 'var(--vnext-sem-warn)' }}
            >
              Câu hỏi bẫy (Q&amp;A)
            </span>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--vnext-ink-secondary)' }}>
              {slide.qaHint}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};
