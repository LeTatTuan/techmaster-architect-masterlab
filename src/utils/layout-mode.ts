/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';

export type LayoutMode = 'desktop' | 'tablet' | 'stack';

export function resolveLayoutMode(viewportWidth: number): LayoutMode {
  if (viewportWidth >= 1200) return 'desktop';
  if (viewportWidth >= 960) return 'tablet';
  return 'stack';
}

export function useLayoutMode(): LayoutMode {
  const [layout, setLayout] = useState<LayoutMode>(() =>
    typeof window === 'undefined' ? 'desktop' : resolveLayoutMode(window.innerWidth)
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = () => {
      const next = resolveLayoutMode(window.innerWidth);
      setLayout(next);
      document.documentElement.dataset.layout = next;
    };

    sync();
    window.addEventListener('resize', sync, { passive: true });
    return () => window.removeEventListener('resize', sync);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.layout = layout;
    }
  }, [layout]);

  return layout;
}
