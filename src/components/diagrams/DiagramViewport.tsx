/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useCallback } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Focus,
  Download,
  Image as ImageIcon,
  Check,
  Move,
} from 'lucide-react';
import { exportDiagramSvg, exportDiagramPng } from '../../utils/diagramExport';

interface DiagramViewportProps {
  title: string;
  subtitle?: string;
  exportSlug: string;
  isDark: boolean;
  focusLens: boolean;
  onToggleFocusLens: () => void;
  svgRef: React.RefObject<SVGSVGElement | null>;
  footerLeft?: React.ReactNode;
  footerRight?: React.ReactNode;
  minHeightClass?: string;
  children: React.ReactNode;
}

export const DiagramViewport: React.FC<DiagramViewportProps> = ({
  title,
  subtitle,
  exportSlug,
  isDark,
  focusLens,
  onToggleFocusLens,
  svgRef,
  footerLeft,
  footerRight,
  minHeightClass = 'min-h-[420px]',
  children,
}) => {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [exportStatus, setExportStatus] = useState<'idle' | 'svg' | 'png'>('idle');

  const dragOriginRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const clampZoom = (next: number) => Math.min(1.8, Math.max(0.6, Number(next.toFixed(2))));

  const handleZoomIn = () => setZoom((z) => clampZoom(z + 0.15));
  const handleZoomOut = () => setZoom((z) => clampZoom(z - 0.15));
  const handleFitView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | SVGElement;
      if (target.closest('[data-interactive="true"]')) return;
      if (e.button !== 0) return;

      setIsPanning(true);
      dragOriginRef.current = {
        x: e.clientX,
        y: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [pan]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isPanning || !dragOriginRef.current) return;
      const dx = e.clientX - dragOriginRef.current.x;
      const dy = e.clientY - dragOriginRef.current.y;
      setPan({
        x: dragOriginRef.current.panX + dx,
        y: dragOriginRef.current.panY + dy,
      });
    },
    [isPanning]
  );

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (dragOriginRef.current) {
      dragOriginRef.current = null;
      setIsPanning(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setZoom((z) => clampZoom(z + delta));
  }, []);

  const handleExportSvg = () => {
    const ok = exportDiagramSvg(svgRef.current, exportSlug, isDark);
    if (ok) {
      setExportStatus('svg');
      setTimeout(() => setExportStatus('idle'), 1600);
    }
  };

  const handleExportPng = async () => {
    const ok = await exportDiagramPng(svgRef.current, exportSlug, isDark, 2);
    if (ok) {
      setExportStatus('png');
      setTimeout(() => setExportStatus('idle'), 1600);
    }
  };

  const isTransformed = zoom !== 1 || pan.x !== 0 || pan.y !== 0;

  return (
    <div className="w-full tactile-card bg-[var(--stage-bg)] overflow-hidden flex flex-col transition-colors">
      {/* Warm Tactile Stage Control Bar */}
      <div className="px-3.5 py-2 bg-[var(--paper-2)] border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-extrabold text-[var(--ink)] truncate">{title}</span>
          {subtitle && (
            <>
              <span className="text-[var(--muted-2)]" aria-hidden="true">
                ·
              </span>
              <span className="text-[11px] font-mono text-[var(--muted)] truncate hidden sm:inline">
                {subtitle}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={onToggleFocusLens}
            title="Focus Lens: Làm mờ các thành phần ngoài luồng đang chạy"
            className={`px-2.5 py-1 text-[11px] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              focusLens ? 'tactile-pop' : 'tactile-ghost'
            }`}
          >
            <Focus className="w-3.5 h-3.5" />
            <span>Focus</span>
          </button>

          {/* Zoom / Pan / Fit */}
          <div className="inline-flex items-center rounded-[8px] border-[1.3px] border-[var(--stroke-2)] bg-[var(--surface-elevated)] overflow-hidden">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= 0.6}
              title="Thu nhỏ"
              className="p-1.5 text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] disabled:opacity-40 cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-[11px] font-mono tabular-nums font-bold text-[var(--ink)] min-w-[42px] text-center border-x border-[var(--line)]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= 1.8}
              title="Phóng to"
              className="p-1.5 text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] disabled:opacity-40 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleFitView}
              title="Fit to view"
              className={`px-2 py-1 text-[11px] font-semibold border-l border-[var(--line)] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isTransformed
                  ? 'bg-[var(--green)] text-[var(--ink)] dark:text-[var(--green-3)] font-bold'
                  : 'text-[var(--ink-2)] hover:bg-[var(--surface-hover)]'
              }`}
            >
              <Maximize2 className="w-3 h-3" />
              <span>Fit</span>
            </button>
          </div>

          {/* Export SVG & PNG 2x */}
          <div className="inline-flex items-center rounded-[8px] border-[1.3px] border-[var(--stroke-2)] bg-[var(--surface-elevated)] overflow-hidden">
            <button
              type="button"
              onClick={handleExportSvg}
              title="Xuất sơ đồ vector SVG sạch"
              className="px-2 py-1 text-[11px] font-mono font-bold text-[var(--ink)] hover:bg-[var(--surface-hover)] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {exportStatus === 'svg' ? (
                <Check className="w-3 h-3 text-[var(--green-ink)]" />
              ) : (
                <Download className="w-3 h-3" />
              )}
              <span>SVG</span>
            </button>
            <button
              type="button"
              onClick={handleExportPng}
              title="Xuất ảnh PNG độ phân giải 2x"
              className="px-2 py-1 text-[11px] font-mono font-bold text-[var(--ink)] hover:bg-[var(--surface-hover)] border-l border-[var(--line)] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {exportStatus === 'png' ? (
                <Check className="w-3 h-3 text-[var(--green-ink)]" />
              ) : (
                <ImageIcon className="w-3 h-3" />
              )}
              <span>PNG</span>
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Pan/Zoom Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className={`relative w-full ${minHeightClass} overflow-hidden bg-[var(--stage-bg)] flex items-center justify-center p-2 sm:p-3 select-none ${
          isPanning ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          className="w-full h-full flex items-center justify-center transition-transform duration-150 ease-out origin-center"
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
        >
          {children}
        </div>
      </div>

      {/* Bottom Legend & Hints Strip */}
      <div className="px-3.5 py-2 bg-[var(--paper-2)] border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--muted)]">
        <div className="flex items-center gap-2 min-w-0">
          {!footerLeft && <Move className="w-3 h-3 text-[var(--muted-2)] shrink-0" />}
          <div className="min-w-0">
            {footerLeft || 'Kéo nền để di chuyển · Ctrl+Cuộn để thu phóng · Click khối để inspect'}
          </div>
        </div>
        {footerRight && <div className="font-mono tabular-nums shrink-0">{footerRight}</div>}
      </div>
    </div>
  );
};
