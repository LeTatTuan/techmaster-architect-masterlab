/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { KeywordItem } from '../../types/architecture';
import { Search, AlertTriangle, Terminal, BookMarked } from 'lucide-react';

interface GlossarySectionProps {
  keywords: KeywordItem[];
}

export const GlossarySection: React.FC<GlossarySectionProps> = ({ keywords }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = ['All', 'Protocol', 'Pattern', 'Data Structure', 'Anti-Pattern'];

  const filtered = keywords.filter((k) => {
    const matchesSearch =
      k.term.toLowerCase().includes(searchTerm.toLowerCase()) ||
      k.shortDefinition.toLowerCase().includes(searchTerm.toLowerCase()) ||
      k.deepExplanation.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory =
      selectedCategory === 'All' || k.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="flex flex-col gap-5">
      {/* Header and Filter Controls */}
      <div className="tactile-card bg-[var(--paper-2)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-2.5">
          <span className="tactile-tile tactile-tile--violet mt-0.5">
            <BookMarked className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-[16px] font-extrabold text-[var(--ink)]">
              Từ Điển Thuật Ngữ &amp; Bản Chất Kỹ Thuật
            </h2>
            <p className="text-xs text-[var(--muted)] mt-0.5 leading-[1.6]">
              Định nghĩa chuẩn, định dạng wire và các bẫy phổ biến trong môi trường production.
            </p>
          </div>
        </div>

        {/* Local Search input */}
        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Lọc thuật ngữ…"
            className="w-full h-[36px] bg-[var(--surface-elevated)] border-[1.3px] border-[var(--line-input)] rounded-[9px] pl-9 pr-3 text-xs font-medium text-[var(--ink)] placeholder:text-[var(--muted-2)] focus:outline-none focus:border-[var(--stroke-on)]"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 text-xs whitespace-nowrap cursor-pointer ${
              selectedCategory === cat ? 'tactile-pop' : 'tactile-ghost'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Quick Dotted-Leader Index (.cs-kv) */}
      {filtered.length > 0 && (
        <div className="tactile-card bg-[var(--paper-2)] p-4">
          <div className="text-[11px] font-mono uppercase tracking-wider font-extrabold text-[var(--muted)] mb-2.5">
            Mục lục nhanh ({filtered.length} thuật ngữ)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5">
            {filtered.map((kw) => (
              <div key={`idx-${kw.id}`} className="cs-kv__row">
                <span className="cs-kv__key text-xs">{kw.term}</span>
                <span className="cs-kv__dots" aria-hidden="true" />
                <span className="cs-kv__val text-[10.5px]">{kw.category}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bento Keyword Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((kw) => (
          <div
            key={kw.id}
            className="tactile-card p-5 flex flex-col justify-between gap-4 hover:border-[var(--stroke-2)] transition-colors"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-extrabold text-[var(--ink)]">
                  <span className="tactile-term">{kw.term}</span>
                </h3>
                <span
                  className={`tactile-tag font-mono text-[10.5px] ${
                    kw.category === 'Anti-Pattern'
                      ? 'tactile-tag--red'
                      : kw.category === 'Protocol'
                        ? 'tactile-tag--blue'
                        : kw.category === 'Pattern'
                          ? 'tactile-tag--mint'
                          : 'tactile-tag--violet'
                  }`}
                >
                  {kw.category}
                </span>
              </div>

              <p className="text-[13px] font-semibold text-[var(--green-ink)] leading-[1.58]">
                {kw.shortDefinition}
              </p>

              <p className="text-[12.5px] text-[var(--ink-2)] leading-[1.65]">
                {kw.deepExplanation}
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-3 border-t border-[var(--line)]">
              <div className="tactile-callout tactile-callout--warn text-xs">
                <AlertTriangle className="w-3.5 h-3.5 text-[var(--red-ink)] shrink-0 mt-0.5" />
                <div className="text-[var(--ink-2)] leading-[1.55]">
                  <strong className="text-[var(--red-ink)]">Bẫy phổ biến: </strong>
                  <span>{kw.commonPitfall}</span>
                </div>
              </div>

              {kw.codeSnippet && (
                <pre
                  data-code-surface="dark"
                  className="p-2.5 rounded-[8px] border font-mono text-[11px] flex items-center gap-2 overflow-x-auto"
                >
                  <Terminal className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <code>{kw.codeSnippet}</code>
                </pre>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
