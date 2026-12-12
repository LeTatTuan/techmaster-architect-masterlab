/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Inline interactive glossary tooltip (click-to-open) + V2RichText parser
 * for `[[term_id]]` tokens, replacing the standalone Glossary page.
 */

import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

export interface V2GlossaryTerm {
  id: string;
  term: string;
  definition: string;
  productionNote: string;
}

interface V2TermTooltipProps {
  entry: V2GlossaryTerm;
  displayText?: string;
}

export const V2TermTooltip: React.FC<V2TermTooltipProps> = ({
  entry,
  displayText,
}) => {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <span ref={wrapperRef} className="relative inline-block">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        aria-expanded={open}
        className="inline font-semibold cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 rounded-xs"
        style={{
          color: 'var(--vnext-accent)',
          borderBottom: '1px dashed var(--vnext-accent)',
          paddingBottom: '1px',
        }}
      >
        {displayText ?? entry.term}
      </button>

      {open && (
        <span
          role="dialog"
          aria-label={`Giải thích thuật ngữ ${entry.term}`}
          className="absolute left-0 top-full mt-2 z-50 w-72 sm:w-80 p-3.5 rounded-xl shadow-2xl text-left block"
          style={{
            backgroundColor: 'var(--vnext-bg-elevated)',
            border: '1px solid var(--vnext-accent-border)',
            color: 'var(--vnext-ink-primary)',
          }}
        >
          <span className="flex items-start justify-between gap-2 mb-1.5">
            <span
              className="vnext-mono text-xs font-bold"
              style={{ color: 'var(--vnext-accent)' }}
            >
              {entry.term}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
              }}
              aria-label="Đóng giải thích"
              className="p-0.5 rounded cursor-pointer hover:opacity-80 shrink-0"
              style={{ color: 'var(--vnext-ink-muted)' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </span>

          <span
            className="block text-xs sm:text-[13px] leading-relaxed mb-2.5"
            style={{ color: 'var(--vnext-ink-primary)' }}
          >
            {entry.definition}
          </span>

          <span
            className="block text-[11.5px] leading-relaxed pt-2"
            style={{
              borderTop: '1px solid var(--vnext-border-subtle)',
              color: 'var(--vnext-ink-secondary)',
            }}
          >
            <strong
              className="vnext-mono text-[10px] uppercase tracking-wider mr-1.5"
              style={{ color: 'var(--vnext-sem-warn)' }}
            >
              Production:
            </strong>
            {entry.productionNote}
          </span>
        </span>
      )}
    </span>
  );
};

interface V2RichTextProps {
  text: string;
  glossary?: Record<string, V2GlossaryTerm>;
}

const TOKEN_REGEX = /\[\[([a-z0-9_]+)\]\]/g;

export const V2RichText: React.FC<V2RichTextProps> = ({ text, glossary }) => {
  if (!glossary || !text.includes('[[')) {
    return <>{text}</>;
  }

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  TOKEN_REGEX.lastIndex = 0;
  while ((match = TOKEN_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const termId = match[1];
    const entry = glossary[termId];
    if (entry) {
      nodes.push(<V2TermTooltip key={`${termId}-${match.index}`} entry={entry} />);
    } else {
      nodes.push(termId);
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return <>{nodes}</>;
};
