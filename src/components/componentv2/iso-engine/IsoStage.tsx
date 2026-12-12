/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Isometric 2.5D Stage wrapper with:
 *   - Dedicated top utility bar (zero floating buttons overlapping the SVG)
 *   - Play / Pause, Replay, and Speed control (0.5x / 1x / 1.5x / 2x)
 *   - Zoom In / Out / Reset Fit (0.7x – 2.0x) + drag-to-pan when zoomed
 *   - Radial-faded 28x14 isometric diamond grid & SVG / 2x PNG export
 */

import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Gauge,
  Image as ImageIcon,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { exportDiagramPng, exportDiagramSvg } from '../../../utils/diagramExport';
import { getIsoPalette, IsoPalette } from './palette';

export interface IsoStageStep {
  id: string;
  label: string;
  caption?: string;
}

const SPEED_OPTIONS = [0.5, 1, 1.5, 2] as const;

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
    speed: number;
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
  const [speed, setSpeed] = useState<number>(1);
  const [replaySeed, setReplaySeed] = useState(0);

  // Zoom & Pan state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragOrigin = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  const palette = useMemo(() => getIsoPalette(isDark), [isDark]);
  const activeStep = steps[activeStepIndex] ?? null;

  const handleReplay = () => {
    setPlaying(true);
    setReplaySeed((s) => s + 1);
  };

  const handleCycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(speed as (typeof SPEED_OPTIONS)[number]);
    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setSpeed(next);
    setReplaySeed((s) => s + 1);
  };

  const handleZoomIn = () => setZoom((z) => Math.min(2, Number((z + 0.2).toFixed(2))));
  const handleZoomOut = () => {
    setZoom((z) => {
      const next = Math.max(0.7, Number((z - 0.2).toFixed(2)));
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };
  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    setIsDragging(true);
    dragOrigin.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setPan({
      x: dragOrigin.current.panX + (e.clientX - dragOrigin.current.x),
      y: dragOrigin.current.panY + (e.clientY - dragOrigin.current.y),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const btnStyle: React.CSSProperties = {
    backgroundColor: 'var(--vnext-bg-surface)',
    color: 'var(--vnext-ink-primary)',
    border: '1px solid var(--vnext-border-subtle)',
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Unified Framed Stage: Dedicated Top Bar + Pure SVG Viewport */}
      <div
        className="w-full overflow-hidden rounded-xl"
        style={{
          backgroundColor: palette.canvas,
          border: '1px solid var(--vnext-border-subtle)',
        }}
      >
        {/* Dedicated Top Control Bar (never overlaps any SVG node or callout) */}
        <div
          className="px-3 py-2 flex flex-wrap items-center justify-between gap-2"
          style={{
            backgroundColor: 'var(--vnext-bg-surface)',
            borderBottom: '1px solid var(--vnext-border-subtle)',
          }}
        >
          {/* Left: Playback + Speed */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="vnext-mono inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer hover:opacity-85 transition-opacity"
              style={
                playing
                  ? {
                      backgroundColor: 'var(--vnext-accent-soft)',
                      color: 'var(--vnext-accent)',
                      border: '1px solid var(--vnext-accent-border)',
                    }
                  : btnStyle
              }
              title={playing ? 'Tạm dừng chuyển động gói tin' : 'Chạy chuyển động gói tin'}
            >
              {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{playing ? 'Pause' : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={handleReplay}
              className="vnext-mono inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer hover:opacity-85 transition-opacity"
              style={btnStyle}
              title="Phát lại từ đầu"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Replay</span>
            </button>

            <button
              type="button"
              onClick={handleCycleSpeed}
              className="vnext-mono inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer hover:opacity-85 transition-opacity"
              style={btnStyle}
              title="Đổi tốc độ chạy gói tin (0.5x → 1x → 1.5x → 2x)"
            >
              <Gauge className="w-3 h-3" style={{ color: 'var(--vnext-accent)' }} />
              <span>{speed}×</span>
            </button>
          </div>

          {/* Right: Zoom + Export */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div
              className="inline-flex items-center rounded-md overflow-hidden"
              style={{ border: '1px solid var(--vnext-border-subtle)' }}
            >
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={zoom <= 0.7}
                aria-label="Thu nhỏ sơ đồ"
                className="px-2 py-1 cursor-pointer disabled:opacity-35 hover:opacity-80"
                style={{
                  backgroundColor: 'var(--vnext-bg-surface)',
                  color: 'var(--vnext-ink-primary)',
                }}
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span
                className="vnext-mono px-2 py-1 text-[11px] font-semibold select-none"
                style={{
                  backgroundColor: 'var(--vnext-bg-elevated)',
                  color: 'var(--vnext-ink-secondary)',
                  borderLeft: '1px solid var(--vnext-border-subtle)',
                  borderRight: '1px solid var(--vnext-border-subtle)',
                }}
              >
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={zoom >= 2}
                aria-label="Phóng to sơ đồ"
                className="px-2 py-1 cursor-pointer disabled:opacity-35 hover:opacity-80"
                style={{
                  backgroundColor: 'var(--vnext-bg-surface)',
                  color: 'var(--vnext-ink-primary)',
                }}
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                aria-label="Đưa về vừa khung"
                title="Vừa khung (100%)"
                className="px-2 py-1 cursor-pointer hover:opacity-80"
                style={{
                  backgroundColor: 'var(--vnext-bg-surface)',
                  color: 'var(--vnext-ink-secondary)',
                  borderLeft: '1px solid var(--vnext-border-subtle)',
                }}
              >
                <Maximize2 className="w-3 h-3" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => exportDiagramSvg(svgRef.current, slug, isDark)}
              className="vnext-mono inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer hover:opacity-85 transition-opacity"
              style={btnStyle}
              title="Xuất file SVG chuẩn"
            >
              <Download className="w-3 h-3" />
              <span>SVG</span>
            </button>

            <button
              type="button"
              onClick={() => exportDiagramPng(svgRef.current, slug, isDark)}
              className="vnext-mono inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer hover:opacity-85 transition-opacity"
              style={btnStyle}
              title="Xuất ảnh PNG 2x sắc nét"
            >
              <ImageIcon className="w-3 h-3" />
              <span>PNG</span>
            </button>
          </div>
        </div>

        {/* Zoomable / Pannable SVG Viewport */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative w-full overflow-hidden"
          style={{
            cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default',
          }}
        >
          <div
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: 'center center',
              transition: isDragging ? 'none' : 'transform 160ms ease-out',
            }}
          >
            <svg
              ref={svgRef}
              key={`${replaySeed}-${speed}`}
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

              {children({ palette, activeStepIndex, playing, speed, replaySeed })}
            </svg>
          </div>
        </div>
      </div>

      {/* Step / Scenario Selector Bar */}
      {steps.length > 0 && onChangeStep && (
        <div
          className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pt-1"
          style={{ borderTop: '1px solid var(--vnext-border-subtle)' }}
        >
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="tablist"
            aria-label="Chọn kịch bản sơ đồ"
          >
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
                          backgroundColor: 'var(--vnext-bg-surface)',
                          color: 'var(--vnext-ink-secondary)',
                          border: '1px solid var(--vnext-border-subtle)',
                        }
                  }
                >
                  {step.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 justify-between lg:justify-end min-w-0">
            {activeStep?.caption && (
              <span
                className="text-xs sm:text-sm leading-snug"
                style={{ color: 'var(--vnext-ink-secondary)' }}
              >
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
                style={btnStyle}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={activeStepIndex >= steps.length - 1}
                onClick={() => onChangeStep(Math.min(steps.length - 1, activeStepIndex + 1))}
                aria-label="Bước tiếp theo"
                className="p-1.5 rounded-md cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                style={btnStyle}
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
