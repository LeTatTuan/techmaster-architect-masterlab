/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Isometric 2.5D Stage wrapper with radial-faded 28x14 diamond grid,
 * Play/Pause + Replay animation controls, step switcher, and SVG / 2x PNG export.
 */

import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Image as ImageIcon,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { exportDiagramPng, exportDiagramSvg } from '../../../utils/diagramExport';
import { getIsoPalette, IsoPalette } from './palette';

export interface IsoStageStep {
  id: string;
  label: string;
  caption?: string;
}

interface IsoStageProps {
  ariaLabel: string;
  slug: string;
  viewBoxWidth?: number;
  viewBoxHeight?: number;
  isDark: boolean;
  steps?: IsoStageStep[];
  activeStepIndex?: number;
  onChangeStep?: (nextIndex: number) => void;
  children: (ctx: {
    palette: IsoPalette;
    activeStepIndex: number;
    playing: boolean;
    replaySeed: number;
  }) => React.ReactNode;
}

export const IsoStage: React.FC<IsoStageProps> = ({
  ariaLabel,
  slug,
  viewBoxWidth = 960,
  viewBoxHeight = 420,
  isDark,
  steps = [],
  activeStepIndex = 0,
  onChangeStep,
  children,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [replaySeed, setReplaySeed] = useState(0);

  const palette = useMemo(() => getIsoPalette(isDark), [isDark]);
  const activeStep = steps[activeStepIndex] ?? null;

  const handleReplay = () => {
    setPlaying(true);
    setReplaySeed((s) => s + 1);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Main Isometric Stage */}
      <div
        className="group relative w-full overflow-hidden rounded-xl"
        style={{
          backgroundColor: palette.canvas,
          border: '1px solid var(--vnext-border-subtle)',
        }}
      >
        {/* Top-right quiet controls: Play/Pause, Replay, SVG, PNG 2x */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 opacity-80 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="vnext-mono inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] cursor-pointer"
            style={{
              backgroundColor: 'var(--vnext-bg-surface)',
              color: 'var(--vnext-ink-primary)',
              border: '1px solid var(--vnext-border-subtle)',
            }}
            title={playing ? 'Tạm dừng chuyển động gói tin' : 'Chạy chuyển động gói tin'}
          >
            {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{playing ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={handleReplay}
            className="vnext-mono inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] cursor-pointer"
            style={{
              backgroundColor: 'var(--vnext-bg-surface)',
              color: 'var(--vnext-ink-secondary)',
              border: '1px solid var(--vnext-border-subtle)',
            }}
            title="Phát lại từ đầu"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">Replay</span>
          </button>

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
          key={replaySeed}
          viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`}
          className="w-full h-auto block"
          role="img"
          aria-label={ariaLabel}
        >
          {/* Explicit opaque background for standalone SVG / 2x PNG export */}
          <rect
            x="0"
            y="0"
            width={viewBoxWidth}
            height={viewBoxHeight}
            fill={palette.canvas}
            data-export-bg="true"
          />

          {/* 28x14 Isometric 2:1 Diamond Grid with Radial Edge Fade */}
          <defs>
            <pattern
              id={`${slug}-iso-grid`}
              width="28"
              height="14"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 14 0 L 28 7 L 14 14 L 0 7 Z"
                fill="none"
                stroke={palette.gridLine}
                strokeWidth="0.9"
              />
            </pattern>
            <radialGradient id={`${slug}-grid-fade`} cx="50%" cy="50%" r="60%">
              <stop offset="55%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
            <mask id={`${slug}-grid-mask`}>
              <rect
                x="0"
                y="0"
                width={viewBoxWidth}
                height={viewBoxHeight}
                fill={`url(#${slug}-grid-fade)`}
              />
            </mask>
          </defs>

          <rect
            x="0"
            y="0"
            width={viewBoxWidth}
            height={viewBoxHeight}
            fill={`url(#${slug}-iso-grid)`}
            mask={`url(#${slug}-grid-mask)`}
            data-viewer-only="true"
          />

          {children({ palette, activeStepIndex, playing, replaySeed })}
        </svg>
      </div>

      {/* Step / Mode Bar */}
      {steps.length > 0 && onChangeStep && (
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1"
          style={{ borderTop: '1px solid var(--vnext-border-subtle)' }}
        >
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Chọn kịch bản sơ đồ">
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
