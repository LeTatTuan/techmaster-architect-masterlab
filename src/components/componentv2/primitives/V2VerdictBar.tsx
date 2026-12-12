/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Quiet editorial takeaway / warning strip with 2px semantic rule.
 */

import React from 'react';
import { V2Tone } from './V2MetricStrip';

interface V2VerdictBarProps {
  label: string;
  message: React.ReactNode;
  tone?: V2Tone;
}

function resolveTone(tone: V2Tone = 'accent') {
  switch (tone) {
    case 'success':
      return {
        rule: 'var(--vnext-sem-success)',
        bg: 'var(--vnext-sem-success-soft)',
      };
    case 'warn':
      return {
        rule: 'var(--vnext-sem-warn)',
        bg: 'var(--vnext-sem-warn-soft)',
      };
    case 'danger':
      return {
        rule: 'var(--vnext-sem-danger)',
        bg: 'var(--vnext-sem-danger-soft)',
      };
    case 'default':
      return {
        rule: 'var(--vnext-border-strong)',
        bg: 'var(--vnext-bg-elevated)',
      };
    case 'accent':
    default:
      return {
        rule: 'var(--vnext-accent)',
        bg: 'var(--vnext-accent-soft)',
      };
  }
}

export const V2VerdictBar: React.FC<V2VerdictBarProps> = ({
  label,
  message,
  tone = 'accent',
}) => {
  const colors = resolveTone(tone);
  return (
    <aside
      className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-3"
      style={{
        borderLeft: `2px solid ${colors.rule}`,
        backgroundColor: colors.bg,
      }}
    >
      <span
        className="vnext-mono text-[11px] font-bold uppercase tracking-wider shrink-0"
        style={{ color: colors.rule }}
      >
        {label}
      </span>
      <p
        className="text-sm leading-relaxed"
        style={{ color: 'var(--vnext-ink-primary)' }}
      >
        {message}
      </p>
    </aside>
  );
};
