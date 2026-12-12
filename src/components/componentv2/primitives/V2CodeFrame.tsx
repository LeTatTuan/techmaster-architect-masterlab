/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dedicated dark technical code frame with copy action and line numbers.
 */

import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface V2CodeFrameProps {
  filename: string;
  language?: string;
  code: string;
  highlightLines?: number[];
}

export const V2CodeFrame: React.FC<V2CodeFrameProps> = ({
  filename,
  language,
  code,
  highlightLines = [],
}) => {
  const [copied, setCopied] = useState(false);
  const lines = code.replace(/\n$/, '').split('\n');
  const highlightSet = new Set(highlightLines);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard errors in restricted environments
    }
  };

  return (
    <div className="vnext-code-surface overflow-hidden">
      <div
        className="px-4 py-2.5 flex items-center justify-between gap-3 border-b"
        style={{ borderColor: '#1e2536', backgroundColor: '#0e121b' }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="vnext-mono text-xs font-semibold text-slate-200 truncate">
            {filename}
          </span>
          {language && (
            <span className="vnext-mono text-[10px] uppercase tracking-wider text-slate-500">
              {language}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="vnext-mono inline-flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
          aria-label="Sao chép đoạn mã"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400">Đã chép</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <pre className="vnext-mono text-xs sm:text-[13px] leading-[1.7] p-4 overflow-x-auto">
        <code>
          {lines.map((line, idx) => {
            const lineNo = idx + 1;
            const isHighlighted = highlightSet.has(lineNo);
            return (
              <div
                key={lineNo}
                className="flex gap-4 px-2 -mx-2"
                style={
                  isHighlighted
                    ? {
                        backgroundColor: 'rgba(34, 211, 238, 0.1)',
                        borderLeft: '2px solid #22d3ee',
                      }
                    : undefined
                }
              >
                <span className="select-none text-slate-600 w-5 text-right shrink-0">
                  {lineNo}
                </span>
                <span className="text-slate-200 whitespace-pre">{line || ' '}</span>
              </div>
            );
          })}
        </code>
      </pre>
    </div>
  );
};
