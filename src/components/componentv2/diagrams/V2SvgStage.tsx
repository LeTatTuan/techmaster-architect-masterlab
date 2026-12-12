/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Frameless editorial stage wrapper for componentv2 pure SVG diagrams.
 * Provides hover-revealed SVG / 2x PNG export and optional step playback controls.
 */

import React, { useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, Download, Image as ImageIcon } from 'lucide-react';
import { exportDiagramPng, exportDiagramSvg } from '../../../utils/diagramExport';
import { getV2DiagramPalette, V2DiagramPalette } from './palette';

export interface V2DiagramStep {
  id: string;
  label: string;
  caption?: string;
}

interface V2SvgStageProps {
  ariaLabel: string;
  slug: string;
  viewBoxWidth?: number;
  viewBoxHeight?: number;
  isDark: boolean;
  steps?: V2DiagramStep[];
  activeStepIndex?: number;
  onChangeStep?: (nextIndex: number) => void;
  children: (ctx: { palette: V2DiagramPalette; activeStepIndex: number }) => React.ReactNode;
}

export const V2SvgStage: React.FC<V2SvgStageProps> = ({
  ariaLabel,
  slug,
  viewBoxWidth = 960,
  viewBoxHeight = 360,
  isDark,
  steps = [],
  activeStepIndex = 0,
  onChangeStep,
  children,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const palette = useMemo(() => getV2DiagramPalette(isDark), [isDark]);
  const activeStep = steps[activeStepIndex] ?? null;

  return (
    <div className="flex flex-col gap-3">
      {/* Main SVG Stage */}
      <div
        className="group relative w-full overflow-hidden rounded-xl"
        style={{
          backgroundColor: palette.canvas,
          border: '1px solid var(--vnext-border-subtle)',
        }}
      >
        {/* Hover-revealed export actions (kept quiet on slides) */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 opacity-60 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => exportDiagramSvg(svgRef.current, slug, isDark)}
            className="vnext-mono inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] cursor-pointer"
            style={{
              backgroundColor: 'var(--vnext-bg-surface)',
              color: 'var(--vnext-ink-secondary)',
              border: '1px solid var(--vnext-border-subtle)',
            }}
            title="Xuất file SVG chuẩn"
          >
            <Download className="w-3 h-3" />
            <span>SVG</span>
          </button>
          <button
            type="button"
            onClick={() => exportDiagramPng(svgRef.current, slug, isDark)}
            className="vnext-mono inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] cursor-pointer"
            style={{
              backgroundColor: 'var(--vnext-bg-surface)',
              color: 'var(--vnext-ink-secondary)',
              border: '1px solid var(--vnext-border-subtle)',
            }}
            title="Xuất ảnh PNG 2x sắc nét"
          >
            <ImageIcon className="w-3 h-3" />
            <span>PNG 2x</span>
          </button>
        </div>

        <svg
          ref={svgRef}
          viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`}
          className="w-full h-auto block"
          role="img"
          aria-label={ariaLabel}
        >
          {/* Explicit opaque background for crisp standalone SVG/PNG export */}
          <rect
            x="0"
            y="0"
            width={viewBoxWidth}
            height={viewBoxHeight}
            fill={palette.canvas}
            data-export-bg="true"
          />

          {/* Subtle viewer-only dot grid */}
          <defs>
            <pattern
              id={`${slug}-dots`}
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="2" cy="2" r="1" fill={palette.gridDot} />
            </pattern>
          </defs>
          <rect
            x="0"
            y="0"
            width={viewBoxWidth}
            height={viewBoxHeight}
            fill={`url(#${slug}-dots)`}
            data-viewer-only="true"
          />

          {children({ palette, activeStepIndex })}
        </svg>
      </div>

      {/* Minimal Step Controls */}
      {steps.length > 0 && onChangeStep && (
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1"
          style={{ borderTop: '1px solid var(--vnext-border-subtle)' }}
        >
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Chọn nhịp sơ đồ">
            {steps.map((step, idx) => {
              const isSelected = idx === activeStepIndex;
              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onChangeStep(idx)}
                  className="vnext-mono px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors"
                  style={
                    isSelected
                      ? {
                          backgroundColor: 'var(--vnext-accent-soft)',
                          color: 'var(--vnext-accent)',
                          border: '1px solid var(--vnext-accent-border)',
                        }
                      : {
                          backgroundColor: 'transparent',
                          color: 'var(--vnext-ink-muted)',
                          border: '1px solid transparent',
                        }
                  }
                >
                  {step.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 justify-between sm:justify-end">
            {activeStep?.caption && (
              <span className="text-xs sm:text-sm" style={{ color: 'var(--vnext-ink-secondary)' }}>
                {activeStep.caption}
              </span>
            )}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                disabled={activeStepIndex <= 0}
                onClick={() => onChangeStep(Math.max(0, activeStepIndex - 1))}
                aria-label="Bước trước"
                className="p-1.5 rounded-md cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                style={{
                  border: '1px solid var(--vnext-border-subtle)',
                  color: 'var(--vnext-ink-primary)',
                }}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={activeStepIndex >= steps.length - 1}
                onClick={() => onChangeStep(Math.min(steps.length - 1, activeStepIndex + 1))}
                aria-label="Bước tiếp theo"
                className="p-1.5 rounded-md cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                style={{
                  border: '1px solid var(--vnext-border-subtle)',
                  color: 'var(--vnext-ink-primary)',
                }}
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
