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
  minHeightClass = 'min-h-[440px]',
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
      // Do not hijack clicks on interactive SVG nodes or message rows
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
    <div className="w-full bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col transition-colors">
      {/* Archify-inspired Viewer Control Toolbar */}
      <div className="px-3.5 py-2.5 bg-slate-50/90 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 font-display truncate">
            {title}
          </span>
          {subtitle && (
            <>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                ·
              </span>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate hidden sm:inline">
                {subtitle}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Focus Lens Toggle */}
          <button
            type="button"
            onClick={onToggleFocusLens}
            title="Focus Lens: Làm mờ các thành phần ngoài luồng đang chạy"
            className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              focusLens
                ? 'bg-cyan-500/15 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border-cyan-500/40'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Focus className="w-3.5 h-3.5" />
            <span>Focus Lens</span>
          </button>

          {/* Zoom / Pan / Fit Cluster */}
          <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= 0.6}
              title="Thu nhỏ"
              className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300 min-w-[42px] text-center border-x border-slate-200 dark:border-slate-800">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= 1.8}
              title="Phóng to"
              className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleFitView}
              title="Fit to view (Đưa về khung mặc định)"
              className={`px-2 py-1 text-[11px] font-medium border-l border-slate-200 dark:border-slate-800 flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                isTransformed
                  ? 'text-cyan-700 dark:text-cyan-400 bg-cyan-50/70 dark:bg-cyan-950/30 hover:bg-cyan-100/70'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Maximize2 className="w-3 h-3" />
              <span>Fit</span>
            </button>
          </div>

          {/* Export SVG & PNG */}
          <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
            <button
              type="button"
              onClick={handleExportSvg}
              title="Xuất sơ đồ vector SVG sạch"
              className="px-2 py-1 text-[11px] font-mono font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
            >
              {exportStatus === 'svg' ? (
                <Check className="w-3 h-3 text-emerald-500" />
              ) : (
                <Download className="w-3 h-3" />
              )}
              <span>SVG</span>
            </button>
            <button
              type="button"
              onClick={handleExportPng}
              title="Xuất ảnh PNG độ phân giải 2x"
              className="px-2 py-1 text-[11px] font-mono font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border-l border-slate-200 dark:border-slate-800 flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
            >
              {exportStatus === 'png' ? (
                <Check className="w-3 h-3 text-emerald-500" />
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
        className={`relative w-full ${minHeightClass} overflow-hidden bg-slate-50/70 dark:bg-[#080C15] flex items-center justify-center p-2 sm:p-3 select-none ${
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

      {/* Clean Footer Strip */}
      <div className="px-3.5 py-2 bg-slate-50/80 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <Move className="w-3 h-3 text-slate-400 shrink-0" />
          <span>{footerLeft || 'Kéo nền để di chuyển · Ctrl+Cuộn để thu phóng · Nhấp thành phần để inspect'}</span>
        </div>
        {footerRight && <div className="font-mono tabular-nums">{footerRight}</div>}
      </div>
    </div>
  );
};
