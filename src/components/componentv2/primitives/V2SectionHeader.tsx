/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Editorial section header — strong typographic hierarchy + 1px structural hairline.
 * Deliberately avoids rounded card wrappers and uppercase pill badge spam.
 */

import React from 'react';

interface V2SectionHeaderProps {
  index?: string;
  kicker?: string;
  title: string;
  lead?: string;
  rightSlot?: React.ReactNode;
}

export const V2SectionHeader: React.FC<V2SectionHeaderProps> = ({
  index,
  kicker,
  title,
  lead,
  rightSlot,
}) => (
  <header
    className="pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4"
    style={{ borderBottom: '1px solid var(--vnext-border-subtle)' }}
  >
    <div className="min-w-0 max-w-3xl space-y-2.5">
      {(index || kicker) && (
        <div className="flex items-center gap-2.5 vnext-mono text-xs tracking-wider uppercase">
          {index && (
            <span className="font-bold" style={{ color: 'var(--vnext-accent)' }}>
              {index}
            </span>
          )}
          {index && kicker && (
            <span aria-hidden="true" style={{ color: 'var(--vnext-border-strong)' }}>
              /
            </span>
          )}
          {kicker && (
            <span style={{ color: 'var(--vnext-ink-muted)' }}>{kicker}</span>
          )}
        </div>
      )}
      <h1
        className="text-2xl sm:text-[30px] font-extrabold tracking-[-0.02em] leading-[1.18]"
        style={{ color: 'var(--vnext-ink-primary)' }}
      >
        {title}
      </h1>
      {lead && (
        <p
          className="text-sm sm:text-[15px] leading-[1.68]"
          style={{ color: 'var(--vnext-ink-secondary)' }}
        >
          {lead}
        </p>
      )}
    </div>
    {rightSlot && <div className="shrink-0">{rightSlot}</div>}
  </header>
);
