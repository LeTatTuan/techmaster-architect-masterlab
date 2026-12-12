/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Horizontal telemetry / metric strip separated by crisp 1px hairlines.
 */

import React from 'react';

export type V2Tone = 'default' | 'accent' | 'success' | 'warn' | 'danger';

export interface V2MetricItem {
  id: string;
  label: string;
  value: string;
  detail?: string;
  tone?: V2Tone;
}

function toneColor(tone: V2Tone = 'default'): string {
  switch (tone) {
    case 'accent':
      return 'var(--vnext-accent)';
    case 'success':
      return 'var(--vnext-sem-success)';
    case 'warn':
      return 'var(--vnext-sem-warn)';
    case 'danger':
      return 'var(--vnext-sem-danger)';
    case 'default':
    default:
      return 'var(--vnext-ink-primary)';
  }
}

export const V2MetricStrip: React.FC<{ items: V2MetricItem[] }> = ({ items }) => {
  if (items.length === 0) return null;

  return (
    <dl
      className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x"
      style={{
        borderTop: '1px solid var(--vnext-border-subtle)',
        borderBottom: '1px solid var(--vnext-border-subtle)',
        borderColor: 'var(--vnext-border-subtle)',
      }}
    >
      {items.map((item) => (
        <div
          key={item.id}
          className="py-4 sm:px-5 first:sm:pl-0 last:sm:pr-0 flex flex-col gap-1"
          style={{ borderColor: 'var(--vnext-border-subtle)' }}
        >
          <dt
            className="vnext-mono text-[11px] uppercase tracking-wider"
            style={{ color: 'var(--vnext-ink-muted)' }}
          >
            {item.label}
          </dt>
          <dd
            className="vnext-mono text-xl sm:text-2xl font-bold tracking-tight"
            style={{ color: toneColor(item.tone) }}
          >
            {item.value}
          </dd>
          {item.detail && (
            <span className="text-xs leading-relaxed" style={{ color: 'var(--vnext-ink-secondary)' }}>
              {item.detail}
            </span>
          )}
        </div>
      ))}
    </dl>
  );
};
