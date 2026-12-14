/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  X,
  BookMarked,
  Presentation,
  ClipboardCheck,
  Code2,
  FolderOpen,
  CornerDownLeft,
} from 'lucide-react';
import {
  buildSearchIndex,
  normalizeSearchText,
  SearchItem,
  SearchResultGroup,
  searchItems,
} from '../utils/search-index';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectItem: (item: SearchItem) => void;
}

const GROUP_ORDER: SearchResultGroup[] = ['topics', 'slides', 'decisions', 'concepts', 'labs'];

const GROUP_LABELS: Record<SearchResultGroup, string> = {
  topics: 'Chủ đề · Topics',
  slides: 'Slides Keynote (Outbox v2)',
  decisions: 'Quyết định đã chốt (D01–D19)',
  concepts: 'Thuật ngữ & Khái niệm',
  labs: 'Code Labs & Thực hành',
};

const QUICK_CHIPS = ['Dual Write', 'SKIP LOCKED', 'RESP3', 'HTTP/2', 'Saga', 'Fencing', 'Quarantine'];

function renderHighlighted(text: string, query: string) {
  const trimmed = query.trim();
  if (!trimmed) return text;

  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'ig');
  const parts = text.split(regex);
  if (parts.length === 1) return text;

  const normQuery = normalizeSearchText(trimmed);
  return parts.map((part, idx) =>
    normalizeSearchText(part) === normQuery ? (
      <mark
        key={idx}
        className="bg-[var(--amber-mark)] text-[var(--ink)] rounded-[3px] px-0.5 border-b-[1.5px] border-[var(--amber-mark-line)]"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

function renderGroupIcon(group: SearchResultGroup) {
  switch (group) {
    case 'topics':
      return (
        <span className="w-8 h-8 rounded-[8px] flex items-center justify-center bg-[var(--sand)] border border-[var(--line-strong)] text-[var(--amber-ink)] shrink-0">
          <FolderOpen className="w-4 h-4" />
        </span>
      );
    case 'slides':
      return (
        <span className="w-8 h-8 rounded-[8px] flex items-center justify-center bg-[var(--green-tile)] border border-[var(--green-tile-line)] text-[var(--green-ink)] shrink-0">
          <Presentation className="w-4 h-4" />
        </span>
      );
    case 'decisions':
      return (
        <span className="w-8 h-8 rounded-[8px] flex items-center justify-center bg-[var(--amber)] border border-[var(--line-strong)] text-[var(--amber-ink)] shrink-0">
          <ClipboardCheck className="w-4 h-4" />
        </span>
      );
    case 'concepts':
      return (
        <span className="w-8 h-8 rounded-[8px] flex items-center justify-center bg-[var(--violet)] border border-[var(--violet-tile-line)] text-[var(--ink)] shrink-0">
          <BookMarked className="w-4 h-4" />
        </span>
      );
    case 'labs':
    default:
      return (
        <span className="w-8 h-8 rounded-[8px] flex items-center justify-center bg-[var(--blue)] border border-[var(--line-strong)] text-[var(--ink)] shrink-0">
          <Code2 className="w-4 h-4" />
        </span>
      );
  }
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onSelectItem,
}) => {
  const [query, setQuery] = useState('');
  const [selectedFlatIdx, setSelectedFlatIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const allItems = useMemo(() => buildSearchIndex(), []);
  const grouped = useMemo(() => searchItems(allItems, query, 6), [allItems, query]);

  const flatItems = useMemo(() => {
    const out: SearchItem[] = [];
    for (const g of GROUP_ORDER) {
      out.push(...grouped[g]);
    }
    return out;
  }, [grouped]);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedFlatIdx(0);
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [isOpen]);

  useEffect(() => {
    setSelectedFlatIdx(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedFlatIdx((prev) => (flatItems.length === 0 ? 0 : (prev + 1) % flatItems.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedFlatIdx((prev) =>
          flatItems.length === 0 ? 0 : (prev - 1 + flatItems.length) % flatItems.length
        );
      } else if (e.key === 'Enter' && flatItems[selectedFlatIdx]) {
        e.preventDefault();
        onSelectItem(flatItems[selectedFlatIdx]);
        onClose();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, flatItems, selectedFlatIdx, onSelectItem, onClose]);

  useEffect(() => {
    const activeEl = listRef.current?.querySelector(`[data-flat-idx="${selectedFlatIdx}"]`);
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedFlatIdx]);

  if (!isOpen) return null;

  let runningIdx = 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[64px] sm:pt-[76px] px-2.5 sm:px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Tìm kiếm nhanh bài học, thuật ngữ và quyết định kiến trúc"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[var(--a-backdrop)] backdrop-blur-[2px]"
      />

      {/* Dialog */}
      <div className="relative z-10 w-full max-w-[740px] max-h-[min(660px,calc(100dvh-110px))] flex flex-col bg-[var(--card)] border-[1.5px] border-[var(--stroke)] rounded-[14px] shadow-[3px_4px_0_var(--drop),0_40px_80px_-30px_var(--a-dialog-shadow)] overflow-hidden">
        {/* 1. Search Bar */}
        <div className="h-[58px] shrink-0 px-4 flex items-center gap-3 border-b border-[var(--line-strong)] bg-[var(--surface-elevated)]">
          <Search className="w-4 h-4 text-[var(--muted)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm chủ đề, slide, quyết định D01–D19, thuật ngữ hoặc lab…"
            className="flex-1 bg-transparent text-[15px] font-semibold text-[var(--ink)] placeholder:text-[var(--muted-2)] placeholder:font-normal focus:outline-none min-w-0"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="tactile-ghost px-2 py-1 text-[11px] flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>Xóa</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="tactile-kbd kbd-hint cursor-pointer"
            aria-label="Đóng tìm kiếm"
          >
            esc
          </button>
        </div>

        {/* 2. Quick Chips when query is empty */}
        {!query.trim() && (
          <div className="px-4 py-2.5 border-b border-[var(--line)] bg-[var(--paper-2)] flex items-center gap-1.5 flex-wrap">
            <span className="text-[10.5px] font-mono uppercase tracking-wider text-[var(--muted)] font-bold mr-1">
              Gợi ý:
            </span>
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setQuery(chip)}
                className="tactile-tag text-[11px] cursor-pointer hover:bg-[var(--surface-selected)]"
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        {/* 3. Grouped Results */}
        <div ref={listRef} className="flex-1 overflow-y-auto p-3 space-y-4">
          {flatItems.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-3">
              <p className="text-sm font-bold text-[var(--ink)]">
                Không tìm thấy kết quả cho &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-[var(--muted)]">
                Thử các từ khóa kỹ thuật phổ biến bên dưới:
              </p>
              <div className="flex items-center justify-center flex-wrap gap-2 pt-1">
                {QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setQuery(chip)}
                    className="tactile-tag tactile-tag--sand cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            GROUP_ORDER.map((group) => {
              const rows = grouped[group];
              if (rows.length === 0) return null;

              return (
                <div key={group} className="space-y-1">
                  <div className="px-2 flex items-center justify-between text-[10.5px] font-mono uppercase tracking-wider font-bold text-[var(--muted)]">
                    <span>{GROUP_LABELS[group]}</span>
                    <span className="tabular-nums">{rows.length}</span>
                  </div>
                  <div className="space-y-1">
                    {rows.map((item) => {
                      const idx = runningIdx++;
                      const isSel = idx === selectedFlatIdx;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          data-flat-idx={idx}
                          onMouseEnter={() => setSelectedFlatIdx(idx)}
                          onClick={() => {
                            onSelectItem(item);
                            onClose();
                          }}
                          className={`w-full grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 px-2.5 py-2 rounded-[10px] text-left border transition-colors cursor-pointer ${
                            isSel
                              ? 'bg-[var(--surface-selected)] border-[var(--stroke-on)] shadow-[1.5px_2px_0_var(--drop)]'
                              : 'bg-transparent border-transparent hover:bg-[var(--surface-hover)]'
                          }`}
                        >
                          {renderGroupIcon(item.group)}
                          <div className="min-w-0">
                            <div className="text-[13px] font-bold text-[var(--ink)] truncate">
                              {renderHighlighted(item.title, query)}
                            </div>
                            <div className="text-[11.5px] text-[var(--muted)] truncate mt-0.5">
                              {renderHighlighted(item.subtitle, query)}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {item.badge && (
                              <span className="text-[10.5px] font-mono font-semibold px-2 py-0.5 rounded-[6px] bg-[var(--surface-code)] border border-[var(--line)] text-[var(--ink-2)] hidden sm:inline">
                                {item.badge}
                              </span>
                            )}
                            {isSel && (
                              <span className="tactile-kbd kbd-hint">
                                <CornerDownLeft className="w-3 h-3" />
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* 4. Footer */}
        <div className="h-[40px] shrink-0 px-4 bg-[var(--card-2)] border-t border-[var(--line)] flex items-center justify-between text-[11px] text-[var(--muted)]">
          <div className="flex items-center gap-2 kbd-hint">
            <span className="tactile-kbd">↑</span>
            <span className="tactile-kbd">↓</span>
            <span>di chuyển</span>
            <span>·</span>
            <span className="tactile-kbd">↵</span>
            <span>mở</span>
            <span>·</span>
            <span className="tactile-kbd">esc</span>
            <span>đóng</span>
          </div>
          <span className="font-mono tabular-nums font-semibold">
            {flatItems.length} kết quả
          </span>
        </div>
      </div>
    </div>
  );
};
