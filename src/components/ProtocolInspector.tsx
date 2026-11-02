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
    <div className="bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800/90 rounded-xl overflow-hidden flex flex-col h-full shadow-sm dark:shadow-lg transition-colors">
      {/* Header bar */}
      <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-cyan-500" />
          <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 font-display">
            Protocol & Wire Inspector
          </h4>
          <span className="text-slate-300 dark:text-slate-600">·</span>
          <span className="text-[11px] font-mono text-cyan-700 dark:text-cyan-400 font-medium">
            {data.protocol}
          </span>
        </div>

        {/* Tab switchers */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-lg border border-slate-200 dark:border-slate-800/80">
          <button
            onClick={() => setActiveTab('decoded')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors flex items-center gap-1 ${
              activeTab === 'decoded'
                ? 'bg-white dark:bg-slate-800 text-cyan-700 dark:text-cyan-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <FileText className="w-3 h-3" />
            <span>Decoded</span>
          </button>

          <button
            onClick={() => setActiveTab('raw')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors flex items-center gap-1 ${
              activeTab === 'raw'
                ? 'bg-white dark:bg-slate-800 text-cyan-700 dark:text-cyan-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Binary className="w-3 h-3" />
            <span>Raw Wire</span>
          </button>

          {data.codeContract && (
            <button
              onClick={() => setActiveTab('code')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors flex items-center gap-1 ${
                activeTab === 'code'
                  ? 'bg-white dark:bg-slate-800 text-cyan-700 dark:text-cyan-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Code2 className="w-3 h-3" />
              <span>Contract</span>
            </button>
          )}
        </div>
      </div>

      {/* Direction & Title Sub-bar */}
      <div className="px-4 py-2 bg-slate-100/70 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800/60 flex items-center justify-between text-[11px]">
        <span className="text-slate-600 dark:text-slate-400 font-mono">
          Route: <span className="text-slate-900 dark:text-slate-200">{data.direction}</span>
        </span>
        <span className="text-slate-600 dark:text-slate-400 font-medium">{data.title}</span>
      </div>

      {/* Body Content */}
      <div className="p-4 flex-1 flex flex-col justify-between overflow-y-auto max-h-[300px]">
        {activeTab === 'decoded' && (
          <div className="relative group">
            <button
              onClick={() => handleCopy(data.decodedView)}
              className="absolute top-2 right-2 p-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-300 rounded border border-slate-700/60 text-xs transition-colors"
              title="Copy decoded text"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <pre className="font-mono text-xs text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950/80 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800/60 leading-relaxed whitespace-pre-wrap">
              {data.decodedView}
            </pre>
          </div>
        )}

        {activeTab === 'raw' && (
          <div className="relative group">
            <button
              onClick={() => handleCopy(data.rawWireFrame)}
              className="absolute top-2 right-2 p-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-300 rounded border border-slate-700/60 text-xs transition-colors"
              title="Copy wire frame"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <pre className="font-mono text-xs text-amber-700 dark:text-amber-300/90 bg-slate-900 dark:bg-slate-950/90 p-3.5 rounded-lg border border-slate-800/60 leading-relaxed whitespace-pre-wrap overflow-x-auto text-amber-300">
              {data.rawWireFrame}
            </pre>
          </div>
        )}

        {activeTab === 'code' && data.codeContract && (
          <div className="relative group flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 px-1">
              <span>{data.codeContract.filename}</span>
              <span className="uppercase text-[10px] text-slate-400 dark:text-slate-500">{data.codeContract.language}</span>
            </div>
            <pre className="font-mono text-xs text-cyan-200 bg-slate-900 dark:bg-slate-950/90 p-3.5 rounded-lg border border-slate-800/60 leading-relaxed whitespace-pre-wrap overflow-x-auto">
              {data.codeContract.code}
            </pre>
          </div>
        )}

        {/* Architect Key Insight Callout */}
        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-start gap-2.5 bg-cyan-50 dark:bg-cyan-950/20 p-2.5 rounded-lg border border-cyan-200 dark:border-cyan-800/30">
          <Lightbulb className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
          <p className="text-xs text-cyan-950 dark:text-cyan-200/90 leading-relaxed">
            <strong className="text-cyan-700 dark:text-cyan-300 font-semibold">Architect Insight: </strong>
            {data.keyArchitecturalInsight}
          </p>
        </div>
      </div>
    </div>
  );
};
