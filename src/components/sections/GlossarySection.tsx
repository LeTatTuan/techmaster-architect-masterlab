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
    <div className="flex flex-col gap-6">
      {/* Header and Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#0B101D] p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-md transition-colors">
        <div>
          <h3 className="text-base font-bold font-display text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BookMarked className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>Architectural Jargon Buster & Keyword Dictionary</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Clear mental definitions, wire formats, and critical pitfalls for production systems.
          </p>
        </div>

        {/* Search input */}
        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search keywords..."
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* Category filter tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              selectedCategory === cat
                ? 'bg-cyan-500/15 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 font-semibold border border-cyan-500/30'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Keyword Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((kw) => (
          <div
            key={kw.id}
            className="bg-white dark:bg-[#0D1220] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm dark:shadow-lg flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <h4 className="text-sm sm:text-base font-bold font-display text-slate-900 dark:text-slate-100">
                  {kw.term}
                </h4>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800">
                  {kw.category}
                </span>
              </div>

              <p className="text-xs font-medium text-cyan-700 dark:text-cyan-300/90 mb-3 leading-relaxed">
                {kw.shortDefinition}
              </p>

              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                {kw.deepExplanation}
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-3 border-t border-slate-200 dark:border-slate-800/80">
              {/* Pitfall */}
              <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 p-2.5 rounded-lg text-xs text-amber-900 dark:text-amber-200/90 flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-amber-800 dark:text-amber-300">Common Pitfall: </strong>
                  <span>{kw.commonPitfall}</span>
                </div>
              </div>

              {/* Code Snippet if exists */}
              {kw.codeSnippet && (
                <div className="bg-slate-900 dark:bg-slate-950 p-2 rounded-lg border border-slate-800 font-mono text-[11px] text-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 truncate">
                    <Terminal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{kw.codeSnippet}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
