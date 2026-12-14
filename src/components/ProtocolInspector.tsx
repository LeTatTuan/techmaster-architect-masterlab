/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { InspectorData } from '../types/architecture';
import { Binary, Code2, FileText, Lightbulb, Copy, Check } from 'lucide-react';

interface ProtocolInspectorProps {
  data: InspectorData;
}

export const ProtocolInspector: React.FC<ProtocolInspectorProps> = ({ data }) => {
  const [activeTab, setActiveTab] = useState<'decoded' | 'raw' | 'code'>('decoded');
  const [copied, setCopied] = useState(false);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="tactile-card overflow-hidden flex flex-col h-full transition-colors">
      {/* Header Bar */}
      <div className="px-3.5 py-2.5 bg-[var(--paper-2)] border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-[var(--green-ink)] shrink-0" />
          <h4 className="text-xs font-extrabold text-[var(--ink)] truncate">
            Wire Inspector
          </h4>
          <span className="text-[var(--muted-2)]">·</span>
          <span className="tactile-tag font-mono text-[10.5px]">{data.protocol}</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('decoded')}
            className={`px-2 py-1 text-[11px] flex items-center gap-1 cursor-pointer ${
              activeTab === 'decoded' ? 'tactile-pop' : 'tactile-ghost'
            }`}
          >
            <FileText className="w-3 h-3" />
            <span>Decoded</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('raw')}
            className={`px-2 py-1 text-[11px] flex items-center gap-1 cursor-pointer ${
              activeTab === 'raw' ? 'tactile-pop' : 'tactile-ghost'
            }`}
          >
            <Binary className="w-3 h-3" />
            <span>Wire</span>
          </button>

          {data.codeContract && (
            <button
              type="button"
              onClick={() => setActiveTab('code')}
              className={`px-2 py-1 text-[11px] flex items-center gap-1 cursor-pointer ${
                activeTab === 'code' ? 'tactile-pop' : 'tactile-ghost'
              }`}
            >
              <Code2 className="w-3 h-3" />
              <span>Code</span>
            </button>
          )}
        </div>
      </div>

      {/* Route & Title Sub-bar */}
      <div className="px-3.5 py-2 bg-[var(--card-2)] border-b border-[var(--line)] flex items-center justify-between gap-2 text-[11px]">
        <span className="font-mono text-[var(--muted)] truncate">
          Route: <strong className="text-[var(--ink)]">{data.direction}</strong>
        </span>
        <span className="font-semibold text-[var(--ink-2)] truncate">{data.title}</span>
      </div>

      {/* High-Contrast Dark Code/Wire Surface (Protected in both Light & Dark) */}
      <div className="p-3.5 flex-1 flex flex-col gap-3 overflow-y-auto max-h-[340px]">
        {activeTab === 'decoded' && (
          <div className="relative">
            <button
              type="button"
              onClick={() => handleCopy(data.decodedView)}
              className="absolute top-2 right-2 p-1.5 bg-slate-800/90 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 z-10 cursor-pointer"
              title="Sao chép decoded payload"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <pre
              data-code-surface="dark"
              className="font-mono text-[11.5px] p-3 rounded-[9px] border leading-relaxed whitespace-pre-wrap overflow-x-auto"
            >
              <code>{data.decodedView}</code>
            </pre>
          </div>
        )}

        {activeTab === 'raw' && (
          <div className="relative">
            <button
              type="button"
              onClick={() => handleCopy(data.rawWireFrame)}
              className="absolute top-2 right-2 p-1.5 bg-slate-800/90 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 z-10 cursor-pointer"
              title="Sao chép raw wire frame"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <pre
              data-code-surface="dark"
              className="font-mono text-[11.5px] p-3 rounded-[9px] border leading-relaxed whitespace-pre-wrap overflow-x-auto text-amber-300"
            >
              <code>{data.rawWireFrame}</code>
            </pre>
          </div>
        )}

        {activeTab === 'code' && data.codeContract && (
          <div className="relative">
            <div className="text-[10.5px] font-mono text-[var(--muted)] mb-1.5">
              {data.codeContract.filename}
            </div>
            <button
              type="button"
              onClick={() => handleCopy(data.codeContract!.code)}
              className="absolute top-7 right-2 p-1.5 bg-slate-800/90 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 z-10 cursor-pointer"
              title="Sao chép code contract"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <pre
              data-code-surface="dark"
              className="font-mono text-[11.5px] p-3 rounded-[9px] border leading-relaxed overflow-x-auto"
            >
              <code>{data.codeContract.code}</code>
            </pre>
          </div>
        )}

        {/* Key Insight Callout */}
        <div className="tactile-callout tactile-callout--insight">
          <Lightbulb className="w-4 h-4 text-[var(--ink)] shrink-0 mt-0.5" />
          <div className="text-xs text-[var(--ink-2)] leading-[1.58]">
            <strong className="text-[var(--ink)]">Điểm mấu chốt: </strong>
            {data.keyArchitecturalInsight}
          </div>
        </div>
      </div>
    </div>
  );
};
