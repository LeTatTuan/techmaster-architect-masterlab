/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Crisp numbered step selector (horizontal or vertical) using 2px active rules
 * instead of heavy rounded pill buttons.
 */

import React from 'react';

export interface V2StepItem {
  id: string;
  index: string;
  title: string;
  caption?: string;
}

interface V2StepRailProps {
  items: V2StepItem[];
  activeId: string;
  orientation?: 'horizontal' | 'vertical';
  onSelect: (id: string) => void;
}

export const V2StepRail: React.FC<V2StepRailProps> = ({
  items,
  activeId,
  orientation = 'vertical',
  onSelect,
}) => {
  if (orientation === 'horizontal') {
    return (
      <div
        role="tablist"
        className="flex flex-wrap items-stretch gap-1 border-b"
        style={{ borderColor: 'var(--vnext-border-subtle)' }}
      >
        {items.map((item) => {
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelect(item.id)}
              className="px-3.5 py-2.5 text-left transition-colors cursor-pointer relative -mb-px focus-visible:outline-none focus-visible:ring-2"
              style={{
                borderBottom: isActive
                  ? '2px solid var(--vnext-accent)'
                  : '2px solid transparent',
                color: isActive ? 'var(--vnext-ink-primary)' : 'var(--vnext-ink-muted)',
              }}
            >
              <span className="vnext-mono text-[11px] font-semibold mr-2 opacity-75">
                {item.index}
              </span>
              <span className="text-xs sm:text-sm font-semibold">{item.title}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div role="tablist" aria-orientation="vertical" className="flex flex-col">
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(item.id)}
            className="w-full text-left py-3.5 pl-4 pr-3 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2"
            style={{
              borderLeft: isActive
                ? '2px solid var(--vnext-accent)'
                : '2px solid var(--vnext-border-subtle)',
              backgroundColor: isActive ? 'var(--vnext-accent-soft)' : 'transparent',
            }}
          >
            <div className="flex items-baseline gap-2.5">
              <span
                className="vnext-mono text-xs font-bold shrink-0"
                style={{
                  color: isActive ? 'var(--vnext-accent)' : 'var(--vnext-ink-muted)',
                }}
              >
                {item.index}
              </span>
              <div className="min-w-0">
                <div
                  className="text-sm font-bold leading-snug"
                  style={{
                    color: isActive ? 'var(--vnext-ink-primary)' : 'var(--vnext-ink-secondary)',
                  }}
                >
                  {item.title}
                </div>
                {item.caption && (
                  <div
                    className="text-xs mt-0.5 leading-relaxed"
                    style={{ color: 'var(--vnext-ink-muted)' }}
                  >
                    {item.caption}
                  </div>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
};
