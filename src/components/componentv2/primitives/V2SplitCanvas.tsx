/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Intentional asymmetric 2-column split with clean 1px hairline divider.
 */

import React from 'react';

interface V2SplitCanvasProps {
  ratio?: '4/8' | '5/7' | '6/6' | '7/5';
  left: React.ReactNode;
  right: React.ReactNode;
}

const RATIO_CLASSES: Record<NonNullable<V2SplitCanvasProps['ratio']>, [string, string]> = {
  '4/8': ['lg:col-span-4', 'lg:col-span-8'],
  '5/7': ['lg:col-span-5', 'lg:col-span-7'],
  '6/6': ['lg:col-span-6', 'lg:col-span-6'],
  '7/5': ['lg:col-span-7', 'lg:col-span-5'],
};

export const V2SplitCanvas: React.FC<V2SplitCanvasProps> = ({
  ratio = '5/7',
  left,
  right,
}) => {
  const [leftCol, rightCol] = RATIO_CLASSES[ratio];
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-0">
      <div className={`${leftCol} lg:pr-7`}>{left}</div>
      <div
        className={`${rightCol} lg:pl-7 pt-6 lg:pt-0 border-t lg:border-t-0 lg:border-l`}
        style={{ borderColor: 'var(--vnext-border-subtle)' }}
      >
        {right}
      </div>
    </div>
  );
};
