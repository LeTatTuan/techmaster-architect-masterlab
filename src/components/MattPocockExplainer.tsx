/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { MentalModelCard } from '../types/architecture';
import {
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
  FileCode,
} from 'lucide-react';

interface MattPocockExplainerProps {
  card: MentalModelCard;
}

export const MattPocockExplainer: React.FC<MattPocockExplainerProps> = ({ card }) => {
  return (
    <div className="flex flex-col gap-6">
      {/* Mental Model Banner Card */}
      <div className="bg-[#0D1322] border border-cyan-900/40 rounded-2xl p-6 relative overflow-hidden shadow-xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-mono uppercase tracking-wider text-cyan-400 font-semibold">
            Matt Pocock Mental Model · Core Principle
          </span>
        </div>

        <h3 className="text-xl sm:text-2xl font-bold text-slate-100 font-display mb-2 leading-tight">
          &ldquo;{card.mattPocockPrinciple}&rdquo;
        </h3>

        <p className="text-sm text-slate-300/90 leading-relaxed max-w-3xl mb-6">
          {card.oneSentenceTruth}
        </p>

        {/* Architectural Invariants */}
        <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-4 mb-6">
          <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono mb-3 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Non-Negotiable System Invariants</span>
          </h4>
          <ul className="space-y-2 text-xs text-slate-300">
            {card.invariants.map((inv, idx) => (
              <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                <span className="text-cyan-400 font-mono font-bold">0{idx + 1}.</span>
                <span>{inv}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Type / Contract Code Box */}
        <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 mb-6">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
              <FileCode className="w-3.5 h-3.5" />
              <span>{card.typeSnippet.filename}</span>
            </div>
            <span className="text-[10px] font-mono text-slate-500">TypeScript Contract</span>
          </div>
          <pre className="font-mono text-xs text-slate-200 leading-relaxed overflow-x-auto bg-[#080B12] p-3 rounded-lg border border-slate-900">
            {card.typeSnippet.code}
          </pre>
        </div>

        {/* Senior Trade-offs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Pros */}
          <div className="bg-emerald-950/20 border border-emerald-900/30 rounded-xl p-4">
            <h5 className="font-semibold text-emerald-300 mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Architectural Strengths</span>
            </h5>
            <ul className="space-y-1.5 text-slate-300">
              {card.seniorTradeOffs.pros.map((pro, i) => (
                <li key={i} className="flex items-start gap-1.5 leading-relaxed">
                  <span className="text-emerald-400">✓</span>
                  <span>{pro}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Cons / Edge-cases */}
          <div className="bg-amber-950/20 border border-amber-900/30 rounded-xl p-4">
            <h5 className="font-semibold text-amber-300 mb-2 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Risks & Complexities</span>
            </h5>
            <ul className="space-y-1.5 text-slate-300">
              {card.seniorTradeOffs.cons.map((con, i) => (
                <li key={i} className="flex items-start gap-1.5 leading-relaxed">
                  <span className="text-amber-400">▲</span>
                  <span>{con}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* When To Use */}
        <div className="mt-4 p-3 bg-slate-900/60 border border-slate-800 rounded-lg text-xs text-slate-300">
          <strong className="text-slate-100">Senior Architect Rule of Thumb: </strong>
          {card.seniorTradeOffs.whenToUse}
        </div>
      </div>
    </div>
  );
};
