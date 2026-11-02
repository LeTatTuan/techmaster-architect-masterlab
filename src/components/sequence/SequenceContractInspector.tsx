/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { SequenceMessage, SequenceLifeline } from '../../types/architecture';
import {
  FileCode,
  Binary,
  FileJson,
  ListOrdered,
  Lightbulb,
  Copy,
  Check,
  ArrowRight,
  ShieldCheck,
  Clock,
  Sparkles,
} from 'lucide-react';

interface SequenceContractInspectorProps {
  message: SequenceMessage;
  lifelines: SequenceLifeline[];
}

export const SequenceContractInspector: React.FC<SequenceContractInspectorProps> = ({
  message,
  lifelines,
}) => {
  const [activeTab, setActiveTab] = useState<'schema' | 'wire' | 'json' | 'headers' | 'notes'>('schema');
  const [copied, setCopied] = useState(false);

  const contract = message.contract;
  const fromLifeline = lifelines.find((l) => l.id === message.from);
  const toLifeline = lifelines.find((l) => l.id === message.to);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="w-full bg-white dark:bg-[#090D18] border border-slate-200 dark:border-slate-800/80 rounded-xl overflow-hidden shadow-sm flex flex-col h-full transition-colors">
      {/* 1. Header Box */}
      <div className="p-4 bg-slate-50/90 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-md bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 font-mono text-xs flex items-center justify-center font-bold">
              {message.stepNumber}
            </span>
            <span className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Đặc Tả Hợp Đồng (Contract Spec)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[10.5px] font-mono rounded bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
              {contract.protocol}
            </span>
            {message.latencyEstimate && (
              <span className="px-2 py-0.5 text-[10.5px] font-mono rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-medium flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {message.latencyEstimate}
              </span>
            )}
          </div>
        </div>

        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            {contract.title}
          </h3>
          {message.sublabel && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {message.sublabel}
            </p>
          )}
        </div>

        {/* Direction Indicator */}
        <div className="flex items-center gap-2 text-xs font-mono pt-1 border-t border-slate-200/60 dark:border-slate-800/60">
          <span className="text-slate-700 dark:text-slate-300 font-medium truncate max-w-[140px]">
            {fromLifeline?.label || message.from}
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
          <span className="text-slate-700 dark:text-slate-300 font-medium truncate max-w-[140px]">
            {toLifeline?.label || message.to}
          </span>
          {contract.statusLine && (
            <span className="ml-auto text-[10.5px] text-emerald-600 dark:text-emerald-400 font-semibold truncate">
              {contract.statusLine}
            </span>
          )}
        </div>
      </div>

      {/* 2. Sub-Tab Switcher */}
      <div className="flex items-center gap-1 px-3 py-2 bg-slate-100/70 dark:bg-[#070A12] border-b border-slate-200 dark:border-slate-800/80 overflow-x-auto">
        <button
          onClick={() => setActiveTab('schema')}
          className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center gap-1.5 whitespace-nowrap transition-colors ${
            activeTab === 'schema'
              ? 'bg-white dark:bg-slate-800 text-cyan-600 dark:text-cyan-400 shadow-xs'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <FileCode className="w-3.5 h-3.5" />
          <span>Schema Contract</span>
        </button>

        <button
          onClick={() => setActiveTab('wire')}
          className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center gap-1.5 whitespace-nowrap transition-colors ${
            activeTab === 'wire'
              ? 'bg-white dark:bg-slate-800 text-cyan-600 dark:text-cyan-400 shadow-xs'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Binary className="w-3.5 h-3.5" />
          <span>Wire Frames</span>
        </button>

        <button
          onClick={() => setActiveTab('json')}
          className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center gap-1.5 whitespace-nowrap transition-colors ${
            activeTab === 'json'
              ? 'bg-white dark:bg-slate-800 text-cyan-600 dark:text-cyan-400 shadow-xs'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <FileJson className="w-3.5 h-3.5" />
          <span>Decoded Payload</span>
        </button>

        {(contract.headers || contract.trailers) && (
          <button
            onClick={() => setActiveTab('headers')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'headers'
                ? 'bg-white dark:bg-slate-800 text-cyan-600 dark:text-cyan-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <ListOrdered className="w-3.5 h-3.5" />
            <span>Headers & Trailers</span>
          </button>
        )}

        <button
          onClick={() => setActiveTab('notes')}
          className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center gap-1.5 whitespace-nowrap transition-colors ${
            activeTab === 'notes'
              ? 'bg-white dark:bg-slate-800 text-cyan-600 dark:text-cyan-400 shadow-xs'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Lightbulb className="w-3.5 h-3.5" />
          <span>Kiến Trúc ({contract.architecturalNotes.length})</span>
        </button>
      </div>

      {/* 3. Tab Content Viewport */}
      <div className="p-4 flex-1 overflow-y-auto max-h-[460px] text-xs">
        {/* Tab A: Schema Spec */}
        {activeTab === 'schema' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="font-mono text-[11px]">
                {contract.schemaLang === 'protobuf'
                  ? 'Protobuf v3 Definition'
                  : contract.schemaLang === 'redis'
                  ? 'RESP3 Command Definition'
                  : contract.schemaLang === 'sql'
                  ? 'SQL Schema Statement'
                  : 'API Interface'}
              </span>
              <button
                onClick={() => handleCopy(contract.schemaCode)}
                className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
              </button>
            </div>

            <pre className="p-3 bg-slate-950 text-slate-200 rounded-lg font-mono text-[11.5px] leading-relaxed overflow-x-auto border border-slate-800">
              <code>{contract.schemaCode}</code>
            </pre>
          </div>
        )}

        {/* Tab B: Wire Frame Payload */}
        {activeTab === 'wire' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="font-mono text-[11px]">Dòng byte trên đường truyền mạng (Wire Frame)</span>
              <button
                onClick={() => handleCopy(contract.wirePayload)}
                className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
              </button>
            </div>

            <pre className="p-3 bg-slate-950 text-cyan-300 rounded-lg font-mono text-[11.5px] leading-relaxed overflow-x-auto border border-slate-800 whitespace-pre-wrap">
              <code>{contract.wirePayload}</code>
            </pre>

            <div className="p-2.5 bg-slate-100 dark:bg-slate-900/60 rounded-lg border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
              💡 <span className="font-semibold text-slate-800 dark:text-slate-200">Ghi chú Wire Frame:</span>{' '}
              {contract.protocol === 'RESP3'
                ? 'Ký tự đầu tiên quy định kiểu dữ liệu (* = Array, $ = Blob String, > = Push Type, + = Simple String, _ = Null).'
                : contract.protocol === 'gRPC Protobuf v3'
                ? '5-byte đầu tiên của mỗi gRPC message gồm 1 byte cờ nén (0=không nén, 1=nén) và 4 bytes Big-Endian biểu diễn độ dài payload.'
                : 'Khung truyền dữ liệu được gửi qua kênh mạng bảo mật.'}
            </div>
          </div>
        )}

        {/* Tab C: Decoded JSON */}
        {activeTab === 'json' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="font-mono text-[11px]">Parsed Business Object</span>
              <button
                onClick={() => handleCopy(contract.decodedJson)}
                className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
              </button>
            </div>

            <pre className="p-3 bg-slate-950 text-emerald-300 rounded-lg font-mono text-[11.5px] leading-relaxed overflow-x-auto border border-slate-800">
              <code>{contract.decodedJson}</code>
            </pre>
          </div>
        )}

        {/* Tab D: Headers & Trailers */}
        {activeTab === 'headers' && (
          <div className="flex flex-col gap-4">
            {contract.headers && (
              <div className="flex flex-col gap-1.5">
                <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs flex items-center gap-1">
                  HTTP/2 HEADERS / Request Meta
                </span>
                <div className="bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800/80 font-mono text-[11px]">
                  {Object.entries(contract.headers).map(([key, val]) => (
                    <div key={key} className="px-3 py-1.5 flex items-center justify-between gap-2">
                      <span className="text-cyan-600 dark:text-cyan-400 font-semibold">{key}</span>
                      <span className="text-slate-600 dark:text-slate-300 text-right">{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {contract.trailers && (
              <div className="flex flex-col gap-1.5">
                <span className="font-semibold text-rose-600 dark:text-rose-400 text-xs flex items-center gap-1">
                  HTTP/2 TRAILERS / gRPC Status Meta
                </span>
                <div className="bg-rose-50/50 dark:bg-rose-950/20 rounded-lg border border-rose-200 dark:border-rose-900/40 divide-y divide-rose-200/50 dark:divide-rose-900/30 font-mono text-[11px]">
                  {Object.entries(contract.trailers).map(([key, val]) => (
                    <div key={key} className="px-3 py-1.5 flex items-center justify-between gap-2">
                      <span className="text-rose-600 dark:text-rose-400 font-semibold">{key}</span>
                      <span className="text-slate-800 dark:text-slate-200 font-bold text-right">{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab E: Architectural Notes */}
        {activeTab === 'notes' && (
          <div className="flex flex-col gap-2.5">
            <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Góc nhìn Kiến trúc sư & Quy luật vận hành thực tế
            </span>
            <ul className="flex flex-col gap-2">
              {contract.architecturalNotes.map((note, idx) => (
                <li
                  key={idx}
                  className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-lg border border-slate-200 dark:border-slate-800 text-[12px] leading-relaxed text-slate-700 dark:text-slate-300"
                >
                  <div className="flex gap-2">
                    <span className="text-cyan-500 font-mono font-bold">{idx + 1}.</span>
                    <span>{note}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
