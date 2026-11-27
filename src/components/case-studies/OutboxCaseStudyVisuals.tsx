/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dual-View Interactive Case Study Labs (Business App UI ↔ System Architecture Whiteboard)
 * for Topic 04: Transactional Outbox + NATS JetStream.
 * Inspired by Concurrency Hub's Business-First Cockpit + Koboyo-style SketchArchIcons.
 */

import React, { useState } from 'react';
import { CaseStudyVisualKey } from '../../types/architecture';
import {
  SketchDatabaseWal,
  SketchOutboxTray,
  SketchGhostOrder,
  SketchNatsStream,
  SketchRelayWorker,
  SketchFencingShield,
  SketchConsumerInbox,
  SketchWarehouseBox,
  SketchCreditCard,
  SketchReplayTape,
  SketchPartitionScissors,
  SketchPoisonFlask,
  SketchQuarantineVault,
  SketchBrokenWire,
  SketchTrafficJam,
  SketchParallelLanes,
  SketchBellAlert,
  SketchCheckStamp,
  SketchCrossStamp,
} from '../icons/SketchArchIcons';
import {
  RotateCcw,
  ArrowRight,
  Zap,
  ShieldCheck,
  AlertTriangle,
  Smartphone,
  Server,
  ShoppingBag,
  Wallet,
  Radio,
  Heart,
  Eye,
} from 'lucide-react';

interface LabProps {
  decisionRefs?: string[];
  compact?: boolean;
}

const WHITEBOARD_BG =
  'bg-slate-50/90 dark:bg-[#070B14] bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px]';

/* -------------------------------------------------------------------------- */
/* LAB 1: Flash Sale 11.11 — Business Checkout App ↔ Outbox/JetStream         */
/* -------------------------------------------------------------------------- */
const EcommerceGhostOrderLab: React.FC<LabProps> = ({ decisionRefs = [], compact = false }) => {
  const [mode, setMode] = useState<'before' | 'after'>('before');
  const [step, setStep] = useState<0 | 1 | 2 | 3>(2);

  const isBefore = mode === 'before';
  const isCrashActive = step >= 2;
  const isRecovered = step === 3;

  const dbPoolPct = isBefore
    ? step === 0
      ? 18
      : step === 1
      ? 42
      : step === 2
      ? 98
      : 64
    : step === 0
    ? 14
    : 16;

  const ghostRevenueAtRisk = isBefore && isCrashActive ? '12.900.000đ' : '0đ';
  const outboxPendingCount = !isBefore && (step === 1 || step === 2) ? 1 : 0;

  const statusNarrative =
    step === 0
      ? 'Bấm "1. Khách đặt đơn #ORD-8842" hoặc "2. Giả lập NATS Crash" để thấy cùng 1 sự cố tạo ra 2 trải nghiệm Business hoàn toàn khác nhau.'
      : isBefore
      ? step === 1
        ? 'App Khách đã ghi nhận đơn #ORD-8842 (12.9tr) trong PostgreSQL và đang chờ gọi mạng sang Broker...'
        : step === 2
        ? 'NATS Crash ngay sau DB COMMIT! App Khách báo "Đặt hàng thành công" nhưng Màn hình Kho hoàn toàn trống trơn (#ORD-8842 biến thành Ghost Order) còn DB Pool vọt lên 98%.'
        : 'NATS đã sống lại nhưng RAM tiến trình API không còn dữ liệu #ORD-8842 → Kho vẫn không có đơn, 3 ngày sau khách hủy đơn & đánh giá 1 sao!'
      : step === 1
      ? 'PostgreSQL COMMIT nguyên tử đồng thời bảng orders + outbox_events (D01). App Khách nhận 200 OK trong < 15ms mà không chờ Broker.'
      : step === 2
      ? 'NATS JetStream sập nhưng Flash Sale vẫn nhận đơn bình thường (DB Pool 16%). Đơn #ORD-8842 nằm an toàn trong outbox_events (PENDING), Kho hiện trạng thái "Đang đồng bộ hàng đợi".'
      : 'NATS hồi phục: 4 Polling Publisher claim bằng SKIP LOCKED + Lease 30s + Fencing Token (D04/D06) → Kho nhận đơn qua processed_events, giữ hàng 1 lần duy nhất & chuyển trạng thái "Đang đóng gói"!';

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-[#0B101D]">
      {/* Control Header */}
      <div className="px-4 py-3 bg-slate-50/90 dark:bg-[#080C16] border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            Dual-View Lab · Flash Sale Checkout
          </span>
          {decisionRefs.length > 0 && (
            <>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span className="font-mono text-[11px] text-cyan-700 dark:text-cyan-400">
                {decisionRefs.join(' · ')}
              </span>
            </>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Chọn chế độ kiến trúc Trước và Sau"
          className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isBefore}
            onClick={() => setMode('before')}
            className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
              isBefore
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Trước · Dual-Write
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isBefore}
            onClick={() => setMode('after')}
            className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
              !isBefore
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Sau · Outbox + JetStream
          </button>
        </div>
      </div>

      {/* Interactive Triggers */}
      <div className="px-4 py-2.5 bg-white dark:bg-[#0B101D] border-b border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setStep(1)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
            step === 1
              ? 'bg-cyan-600 text-white border-cyan-600'
              : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          1. Khách bấm đặt #ORD-8842
        </button>
        <button
          type="button"
          onClick={() => setStep(2)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
            step === 2
              ? 'bg-rose-600 text-white border-rose-600'
              : 'bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800/70 hover:bg-rose-50 dark:hover:bg-rose-950/30'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>2. Giả lập NATS Crash</span>
        </button>
        <button
          type="button"
          onClick={() => setStep(3)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
            step === 3
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800/70 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>3. NATS Hồi phục</span>
        </button>
        <button
          type="button"
          onClick={() => setStep(0)}
          aria-label="Đặt lại mô phỏng Flash Sale"
          className="ml-auto px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 inline-flex items-center gap-1 whitespace-nowrap"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Đặt lại</span>
        </button>
      </div>

      {/* Dual-View Split Body: Left = Business Reality UI, Right = System Whiteboard */}
      <div className={compact ? 'p-3.5 space-y-3' : 'p-4 sm:p-5 space-y-4'}>
        <div className="grid grid-cols-1 xl:grid-cols-[310px_1fr] gap-4 items-stretch">
          {/* LEFT: Business Reality App Mockup */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0D1322] p-3.5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-200 dark:border-slate-800">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <Smartphone className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                Góc nhìn Business (Khách &amp; Kho)
              </span>
              <span>11.11</span>
            </div>

            {/* Customer Order Card */}
            <div className="rounded-lg bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 p-3 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
                  <ShoppingBag className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                  App Khách Hàng
                </span>
                <span className="font-mono text-slate-500 tabular-nums">#ORD-8842</span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-slate-600 dark:text-slate-400">Tai nghe ANC Pro</span>
                <span className="text-xs font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                  12.900.000đ
                </span>
              </div>
              <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-500">Trạng thái:</span>
                <span
                  className={
                    step >= 1
                      ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-400'
                  }
                >
                  {step >= 1 ? '✓ ĐÃ THANH TOÁN' : 'Chờ bấm đặt mua'}
                </span>
              </div>
            </div>

            {/* Warehouse Ops Screen */}
            <div
              className={`rounded-lg border p-3 space-y-1.5 transition-colors ${
                isBefore && isCrashActive
                  ? 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800/70'
                  : !isBefore && isRecovered
                  ? 'bg-emerald-50/75 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-800/70'
                  : 'bg-white dark:bg-[#0B101D] border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Màn Hình Nhân Viên Kho
                </span>
                <span className="font-mono text-slate-500">WMS</span>
              </div>
              <p
                className={`text-xs font-medium leading-snug ${
                  isBefore && isCrashActive
                    ? 'text-rose-700 dark:text-rose-300'
                    : !isBefore && isRecovered
                    ? 'text-emerald-800 dark:text-emerald-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {step === 0
                  ? 'Đang chờ đơn hàng mới đổ về kho...'
                  : isBefore
                  ? step === 1
                    ? 'Chưa thấy đơn #ORD-8842 trên hệ thống kho...'
                    : 'KHÔNG TÌM THẤY ĐƠN #ORD-8842! (Ghost Order — khách gọi khiếu nại & hủy đơn)'
                  : step === 1 || step === 2
                  ? 'Đơn #ORD-8842 đang chờ hàng đợi Outbox xả sang Kho...'
                  : '✓ Đã giữ kho 1 sản phẩm #ORD-8842 → Chuyển đóng gói & giao vận!'}
              </p>
            </div>
          </div>

          {/* RIGHT: System Architecture Whiteboard */}
          <div className={`rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col justify-between gap-3 ${WHITEBOARD_BG}`}>
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <Server className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                Góc nhìn Hạ tầng (PostgreSQL → NATS → Inventory)
              </span>
              <span className="tabular-nums">Pool: {dbPoolPct}%</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-stretch">
              {/* Node 1: PG */}
              <div
                className={`rounded-lg p-3 border bg-white/95 dark:bg-[#0B101D]/95 flex flex-col justify-between gap-2 ${
                  step >= 1
                    ? isBefore && step === 2
                      ? 'border-rose-400 dark:border-rose-500/70'
                      : 'border-cyan-500/60'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <SketchDatabaseWal size={26} className="text-cyan-700 dark:text-cyan-400" />
                  <span className="text-[10px] font-mono text-slate-500">Order DB</span>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {isBefore ? 'INSERT orders' : 'orders + outbox'}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug mt-0.5">
                    {step >= 1 ? 'COMMIT OK' : 'Chờ đơn'}
                  </p>
                </div>
              </div>

              {/* Node 2: Relay / Direct */}
              <div
                className={`rounded-lg p-3 border bg-white/95 dark:bg-[#0B101D]/95 flex flex-col justify-between gap-2 ${
                  isBefore && isCrashActive
                    ? 'border-rose-500/70 bg-rose-50/40 dark:bg-rose-950/20'
                    : !isBefore && step === 2
                    ? 'border-amber-500/70 bg-amber-50/40 dark:bg-amber-950/20'
                    : !isBefore && isRecovered
                    ? 'border-emerald-500/70'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  {isBefore ? (
                    isCrashActive ? (
                      <SketchBrokenWire size={26} className="text-rose-600 dark:text-rose-400" />
                    ) : (
                      <SketchRelayWorker size={26} className="text-slate-600 dark:text-slate-400" />
                    )
                  ) : (
                    <div className="flex items-center gap-1 text-amber-700 dark:text-amber-400">
                      <SketchOutboxTray size={24} />
                      {isRecovered && <SketchFencingShield size={20} className="text-emerald-600 dark:text-emerald-400" />}
                    </div>
                  )}
                  <span className="text-[10px] font-mono text-slate-500">
                    {isBefore ? 'Direct' : 'Relay'}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {isBefore ? 'Gọi mạng thẳng' : 'SKIP LOCKED'}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug mt-0.5">
                    {isBefore
                      ? isCrashActive
                        ? 'Mất trong RAM!'
                        : 'Không bộ đệm'
                      : step === 2
                      ? 'Giữ PENDING'
                      : isRecovered
                      ? 'Fencing #1 OK'
                      : 'Tách ngoài TX'}
                  </p>
                </div>
              </div>

              {/* Node 3: NATS */}
              <div
                className={`rounded-lg p-3 border bg-white/95 dark:bg-[#0B101D]/95 flex flex-col justify-between gap-2 ${
                  step === 2
                    ? 'border-rose-500/70 bg-rose-50/40 dark:bg-rose-950/20'
                    : isRecovered && !isBefore
                    ? 'border-cyan-500/70'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  {step === 2 ? (
                    <SketchBrokenWire size={26} className="text-rose-600 dark:text-rose-400" />
                  ) : (
                    <SketchNatsStream size={26} className="text-violet-700 dark:text-violet-400" />
                  )}
                  <span className="text-[10px] font-mono text-slate-500">JetStream</span>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {step === 2 ? 'NATS Sập (503)' : 'Nats-Msg-Id'}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug mt-0.5">
                    {step === 2 ? 'Mất kết nối 5p' : isBefore && isRecovered ? '0 message' : isRecovered ? 'PubAck OK' : 'Online'}
                  </p>
                </div>
              </div>

              {/* Node 4: Inventory */}
              <div
                className={`rounded-lg p-3 border bg-white/95 dark:bg-[#0B101D]/95 flex flex-col justify-between gap-2 ${
                  isBefore && isCrashActive
                    ? 'border-rose-500/70 bg-rose-50/40 dark:bg-rose-950/20'
                    : !isBefore && isRecovered
                    ? 'border-emerald-500/70 bg-emerald-50/35 dark:bg-emerald-950/20'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  {isBefore && isCrashActive ? (
                    <SketchGhostOrder size={28} className="text-rose-600 dark:text-rose-400" />
                  ) : (
                    <div className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                      <SketchWarehouseBox size={24} />
                      {!isBefore && <SketchConsumerInbox size={18} />}
                    </div>
                  )}
                  <span className="text-[10px] font-mono text-slate-500">Kho</span>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {isBefore && isCrashActive ? 'Ghost Order!' : 'Inbox + Kho'}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug mt-0.5">
                    {isBefore && isCrashActive
                      ? 'Mất đơn ngầm'
                      : !isBefore && isRecovered
                      ? 'AckExplicit OK'
                      : 'Chờ sự kiện'}
                  </p>
                </div>
              </div>
            </div>

            {/* Narrative */}
            <div
              className={`rounded-lg px-3 py-2 border text-xs leading-relaxed flex items-start gap-2 ${
                isBefore && isCrashActive
                  ? 'bg-rose-50/90 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 text-rose-900 dark:text-rose-200'
                  : !isBefore && isRecovered
                  ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-900 dark:text-emerald-200'
                  : 'bg-white/95 dark:bg-[#0B101D]/95 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {isBefore && isCrashActive ? (
                <SketchCrossStamp size={16} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              ) : (
                <SketchCheckStamp size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              )}
              <span>{statusNarrative}</span>
            </div>
          </div>
        </div>

        {/* Live Telemetry Strip (Business + Infra KPIs) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-lg px-3 py-2.5 bg-slate-50 dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              GMV đơn #8842 bị treo
            </span>
            <span
              className={`text-sm font-mono font-bold tabular-nums ${
                isBefore && isCrashActive
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {ghostRevenueAtRisk}
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-slate-50 dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
              <span>DB Connection Pool</span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  dbPoolPct >= 80
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {dbPoolPct}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <svg viewBox="0 0 100 6" className="w-full h-full block" preserveAspectRatio="none">
                <rect
                  x="0"
                  y="0"
                  width={dbPoolPct}
                  height="6"
                  rx="3"
                  className={dbPoolPct >= 80 ? 'fill-rose-500' : 'fill-emerald-500'}
                />
              </svg>
            </div>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-slate-50 dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Hàng đợi Outbox
            </span>
            <span className="text-sm font-mono font-bold tabular-nums text-amber-700 dark:text-amber-300">
              {outboxPendingCount} event
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-slate-50 dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Trải nghiệm khách hàng
            </span>
            <span
              className={`text-xs font-mono font-bold block truncate ${
                isBefore && isCrashActive
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {isBefore && isCrashActive ? 'Hủy đơn · Đánh giá 1★' : 'Giao đúng hẹn · 5★'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* LAB 2: Fintech VIP Wallet — SMS Billing Statement ↔ 90-Day Replay Horizon  */
/* -------------------------------------------------------------------------- */
const PaymentReplayHorizonLab: React.FC<LabProps> = ({ decisionRefs = [], compact = false }) => {
  const [mode, setMode] = useState<'before' | 'after'>('before');
  const [dayMilestone, setDayMilestone] = useState<0 | 45 | 90>(45);

  const isBefore = mode === 'before';
  const isDoubleCharged = isBefore && dayMilestone >= 45;
  const totalChargedVnd = isDoubleCharged ? '398.000đ' : '199.000đ';
  const walletBalanceVnd = isDoubleCharged ? '602.000đ' : '801.000đ';

  const dayNarrative =
    dayMilestone === 0
      ? 'Ngày 0: Thanh toán hóa đơn #INV-991 (199.000đ). NATS Hot Dedup (2 phút) chặn retry mạng tức thời, Consumer ghi processed_events và gia hạn gói VIP +30 ngày.'
      : dayMilestone === 45
      ? isBefore
        ? 'Ngày 45 (Replay Archive): Bảng processed_events đã bị xóa từ ngày 30! Sự kiện cũ lọt qua → Sao kê Ví của khách bị trừ 2 LẦN (−398.000đ) và phát sinh bão khiếu nại Chargeback!'
        : 'Ngày 45 (Replay Archive): processed_events giữ đủ 90 ngày + Business Key invoice_id (#INV-991) kích hoạt ON CONFLICT DO NOTHING → Sao kê Ví giữ nguyên 1 giao dịch 199.000đ duy nhất!'
      : isBefore
      ? 'Ngày 90 (Dọn 100M dòng Outbox): Lệnh DELETE hàng loạt làm phình WAL & Autovacuum lag 4 giờ, làm chậm giao dịch thanh toán hiện tại.'
      : 'Ngày 90 (Dọn 100M dòng Outbox): Archive sang Object Storage rồi DETACH/DROP PARTITION theo tháng (< 50ms), không ảnh hưởng giao dịch thanh toán!';

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-[#0B101D]">
      {/* Header */}
      <div className="px-4 py-3 bg-slate-50/90 dark:bg-[#080C16] border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            Dual-View Lab · Ví VIP &amp; 90-Day Replay Horizon
          </span>
          {decisionRefs.length > 0 && (
            <>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span className="font-mono text-[11px] text-cyan-700 dark:text-cyan-400">
                {decisionRefs.join(' · ')}
              </span>
            </>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Chọn cấu hình Retention Trước và Sau"
          className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isBefore}
            onClick={() => setMode('before')}
            className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
              isBefore
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Trước · Inbox 30d + DELETE
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isBefore}
            onClick={() => setMode('after')}
            className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
              !isBefore
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Sau · Inbox 90d + Partition Drop
          </button>
        </div>
      </div>

      {/* Timeline Buttons */}
      <div className="px-4 py-2.5 bg-white dark:bg-[#0B101D] border-b border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mr-1">
          Mốc thời gian:
        </span>
        {(
          [
            { day: 0 as const, label: 'Ngày 0 · Trừ gói lần đầu' },
            { day: 45 as const, label: 'Ngày 45 · Replay từ Archive' },
            { day: 90 as const, label: 'Ngày 90 · Dọn 100M dòng Outbox' },
          ] as const
        ).map((item) => (
          <button
            key={item.day}
            type="button"
            onClick={() => setDayMilestone(item.day)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
              dayMilestone === item.day
                ? 'bg-cyan-600 text-white border-cyan-600'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Dual-View Body */}
      <div className={compact ? 'p-3.5 space-y-3' : 'p-4 sm:p-5 space-y-4'}>
        <div className="grid grid-cols-1 xl:grid-cols-[310px_1fr] gap-4 items-stretch">
          {/* LEFT: Customer Wallet & Bank SMS Statement */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0D1322] p-3.5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-200 dark:border-slate-800">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <Wallet className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                Sao Kê Ví &amp; SMS Khách Hàng
              </span>
              <span className="tabular-nums">#INV-991</span>
            </div>

            <div className="rounded-lg bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 p-3 flex items-baseline justify-between">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Số dư Ví (gốc 1.000.000đ)</span>
              <span
                className={`text-sm font-mono font-bold tabular-nums ${
                  isDoubleCharged
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {walletBalanceVnd}
              </span>
            </div>

            {/* Statement Rows */}
            <div className="space-y-2 text-xs">
              <div className="rounded-lg px-3 py-2 bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">Gói VIP Tháng 1</p>
                  <p className="text-[10.5px] font-mono text-slate-500">Ngày 0 · #INV-991</p>
                </div>
                <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                  −199.000đ
                </span>
              </div>

              {isDoubleCharged ? (
                <div className="rounded-lg px-3 py-2 bg-rose-50/90 dark:bg-rose-950/35 border border-rose-300 dark:border-rose-800/70 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-rose-800 dark:text-rose-300">
                      TRỪ KÉP · Gói VIP Tháng 1
                    </p>
                    <p className="text-[10.5px] font-mono text-rose-600 dark:text-rose-400">
                      Ngày 45 · Replay trùng #INV-991!
                    </p>
                  </div>
                  <span className="font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                    −199.000đ
                  </span>
                </div>
              ) : (
                <div className="rounded-lg px-3 py-2 bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/50 text-[11px] text-emerald-800 dark:text-emerald-300">
                  {dayMilestone === 0
                    ? '✓ Giao dịch hợp lệ duy nhất · Gói VIP +30 ngày.'
                    : '✓ Replay ngày 45 bị chặn ở Consumer Inbox → Không trừ thêm đồng nào!'}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: System Timeline Whiteboard */}
          <div className={`rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col justify-between gap-3 ${WHITEBOARD_BG}`}>
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <Server className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                Chu Kỳ Dữ Liệu (Hot Dedup → Replay → Partition Drop)
              </span>
              <span className="tabular-nums">T + {dayMilestone}d</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 items-stretch">
              <div
                className={`rounded-lg p-3 border bg-white/95 dark:bg-[#0B101D]/95 flex flex-col justify-between gap-2 ${
                  dayMilestone === 0
                    ? 'border-cyan-500/75 ring-1 ring-cyan-500/20'
                    : 'border-slate-200 dark:border-slate-800 opacity-85'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-cyan-700 dark:text-cyan-400">
                    <SketchCreditCard size={24} />
                    <SketchNatsStream size={20} />
                  </div>
                  <span className="text-[10.5px] font-mono font-bold tabular-nums text-cyan-700 dark:text-cyan-400">
                    T+0d
                  </span>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Nats-Msg-Id (2m)
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug mt-0.5">
                    Dedup nóng 2 phút &amp; ghi `processed_events`.
                  </p>
                </div>
              </div>

              <div
                className={`rounded-lg p-3 border bg-white/95 dark:bg-[#0B101D]/95 flex flex-col justify-between gap-2 ${
                  dayMilestone === 45
                    ? isBefore
                      ? 'border-rose-500/75 bg-rose-50/40 dark:bg-rose-950/20'
                      : 'border-emerald-500/75 bg-emerald-50/35 dark:bg-emerald-950/20'
                    : 'border-slate-200 dark:border-slate-800 opacity-85'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className={`flex items-center gap-1 ${isBefore ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                    <SketchReplayTape size={24} />
                    <SketchConsumerInbox size={20} />
                  </div>
                  <span className="text-[10.5px] font-mono font-bold tabular-nums text-amber-700 dark:text-amber-400">
                    T+45d
                  </span>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Archive Replay
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug mt-0.5">
                    {isBefore
                      ? 'Inbox xóa ở T+30d → Lọt trùng 2x!'
                      : 'Inbox 90d + invoice_id → NO-OP ✅'}
                  </p>
                </div>
              </div>

              <div
                className={`rounded-lg p-3 border bg-white/95 dark:bg-[#0B101D]/95 flex flex-col justify-between gap-2 ${
                  dayMilestone === 90
                    ? isBefore
                      ? 'border-rose-500/75 bg-rose-50/40 dark:bg-rose-950/20'
                      : 'border-emerald-500/75 bg-emerald-50/35 dark:bg-emerald-950/20'
                    : 'border-slate-200 dark:border-slate-800 opacity-85'
                }`}
              >
                <div className="flex items-center justify-between">
                  {isBefore ? (
                    <SketchDatabaseWal size={24} className="text-rose-600 dark:text-rose-400" />
                  ) : (
                    <SketchPartitionScissors size={24} className="text-emerald-700 dark:text-emerald-400" />
                  )}
                  <span className="text-[10.5px] font-mono font-bold tabular-nums text-violet-700 dark:text-violet-400">
                    T+90d
                  </span>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Dọn 100M Outbox
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug mt-0.5">
                    {isBefore
                      ? 'DELETE → Vacuum lag 4h'
                      : 'DROP Partition < 50ms'}
                  </p>
                </div>
              </div>
            </div>

            <div
              className={`rounded-lg px-3 py-2 border text-xs leading-relaxed flex items-start gap-2 ${
                isBefore && dayMilestone >= 45
                  ? 'bg-rose-50/90 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 text-rose-900 dark:text-rose-200'
                  : !isBefore && dayMilestone >= 45
                  ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-900 dark:text-emerald-200'
                  : 'bg-white/95 dark:bg-[#0B101D]/95 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {isBefore && dayMilestone >= 45 ? (
                <SketchCrossStamp size={16} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              ) : (
                <SketchCheckStamp size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              )}
              <span>{dayNarrative}</span>
            </div>
          </div>
        </div>

        {/* Live Telemetry Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-lg px-3 py-2.5 bg-slate-50 dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Tổng tiền đã trừ (#INV-991)
            </span>
            <span
              className={`text-sm font-mono font-bold tabular-nums ${
                isDoubleCharged
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {totalChargedVnd}
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-slate-50 dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Rủi ro Chargeback / CSKH
            </span>
            <span
              className={`text-xs font-mono font-bold ${
                isDoubleCharged
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {isDoubleCharged ? 'CAO (Bão khiếu nại)' : '0 ca (An toàn)'}
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-slate-50 dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Inbox / Business Key
            </span>
            <span
              className={`text-xs font-mono font-semibold ${
                isBefore && dayMilestone >= 45
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {dayMilestone === 0 ? 'Đã lưu key' : isBefore ? 'ĐÃ XÓA (TTL 30d)' : 'Giữ 90d + invoice_id'}
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-slate-50 dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Chi phí dọn 100M Outbox
            </span>
            <span
              className={`text-xs font-mono font-bold tabular-nums ${
                dayMilestone === 90 && isBefore
                  ? 'text-rose-600 dark:text-rose-400'
                  : dayMilestone === 90 && !isBefore
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {dayMilestone < 90 ? 'Chưa tới chu kỳ' : isBefore ? 'DELETE · Lag 4h' : 'DROP < 50ms'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* LAB 3: Live Commerce — 3 Shops & Push Notifs ↔ 3-Lane Poison Quarantine    */
/* -------------------------------------------------------------------------- */
const InventoryPoisonQuarantineLab: React.FC<LabProps> = ({
  decisionRefs = [],
  compact = false,
}) => {
  const [mode, setMode] = useState<'before' | 'after'>('before');
  const [stage, setStage] = useState<'normal' | 'poison_injected' | 'quarantined'>('poison_injected');

  const isBefore = mode === 'before';
  const isPoisonActive = stage !== 'normal';

  const lanes = [
    {
      id: 'SKU-A',
      shop: 'Shop Áo Khoác',
      events: 'v12 → v13 → v14',
      status: stage === 'normal' ? 'running' : isBefore ? 'blocked' : 'running',
      pushText:
        stage === 'normal' || !isBefore
          ? 'Đã chốt 420 đơn · Push Notif 1.1s'
          : 'ĐÓNG BĂNG · Khách không nhận xác nhận!',
    },
    {
      id: 'SKU-B',
      shop: 'Shop Giày Sneaker',
      events: isPoisonActive ? 'v08 [INVALID_SCHEMA]' : 'v07 → v08 → v09',
      status:
        stage === 'normal'
          ? 'running'
          : isBefore
          ? 'poison_loop'
          : stage === 'quarantined'
          ? 'quarantined'
          : 'poison_detected',
      pushText:
        stage === 'normal'
          ? 'Đã chốt 310 đơn · Push Notif 1.2s'
          : isBefore
          ? 'Lỗi schema lặp vô hạn kéo sập cả 3 shop!'
          : stage === 'quarantined'
          ? 'Đã đưa vào Quarantine + cảnh báo Ops'
          : 'Đang phân loại lỗi non-retryable...',
    },
    {
      id: 'SKU-C',
      shop: 'Shop Ba Lô',
      events: 'v41 → v42 → v43',
      status: stage === 'normal' ? 'running' : isBefore ? 'blocked' : 'running',
      pushText:
        stage === 'normal' || !isBefore
          ? 'Đã chốt 580 đơn · Push Notif 0.9s'
          : 'ĐÓNG BĂNG · Khách bỏ giỏ hàng!',
    },
  ] as const;

  const narrative =
    stage === 'normal'
      ? 'Phiên Mega Livestream đang chốt 40.000 sự kiện tồn kho/giây trên 3 gian hàng. Bấm "2. Bắn Poison Event" để kiểm chứng khả năng cô lập.'
      : isBefore
      ? '1 sự kiện sai định dạng của Shop Giày Sneaker bị redeliver vô hạn trên hàng đợi chung → Đóng băng luôn việc chốt đơn & Push Notification của Shop Áo Khoác và Shop Ba Lô!'
      : stage === 'poison_injected'
      ? 'Per-Aggregate Partitioning (D16/D17) giữ Shop Áo Khoác và Ba Lô chạy mượt, trong khi Error Classifier (D15) bắt chính xác lỗi INVALID_SCHEMA ở Shop Giày.'
      : 'Chuẩn D10: Lưu nguyên payload SKU-B vào bảng event_quarantine (idempotent) + gửi cảnh báo Ops, rồi gọi msg.term(). 2 gian hàng còn lại tiếp tục bán bình thường ở mức 39.8k/s!';

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-[#0B101D]">
      {/* Header */}
      <div className="px-4 py-3 bg-slate-50/90 dark:bg-[#080C16] border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            Dual-View Lab · Live Commerce &amp; Poison Event
          </span>
          {decisionRefs.length > 0 && (
            <>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span className="font-mono text-[11px] text-cyan-700 dark:text-cyan-400">
                {decisionRefs.join(' · ')}
              </span>
            </>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Chọn mô hình hàng đợi Trước và Sau"
          className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isBefore}
            onClick={() => setMode('before')}
            className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
              isBefore
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Trước · Hàng đợi chung
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isBefore}
            onClick={() => setMode('after')}
            className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
              !isBefore
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Sau · Per-Aggregate + Quarantine
          </button>
        </div>
      </div>

      {/* Triggers */}
      <div className="px-4 py-2.5 bg-white dark:bg-[#0B101D] border-b border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setStage('normal')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
            stage === 'normal'
              ? 'bg-cyan-600 text-white border-cyan-600'
              : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          1. Livestream bình thường (40k/s)
        </button>
        <button
          type="button"
          onClick={() => setStage('poison_injected')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
            stage === 'poison_injected'
              ? 'bg-rose-600 text-white border-rose-600'
              : 'bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800/70 hover:bg-rose-50 dark:hover:bg-rose-950/30'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>2. Bắn Poison Event (Shop Giày)</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('after');
            setStage('quarantined');
          }}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
            stage === 'quarantined' && !isBefore
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800/70 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>3. Cách ly Quarantine → Term()</span>
        </button>
      </div>

      {/* Dual-View Body */}
      <div className={compact ? 'p-3.5 space-y-3' : 'p-4 sm:p-5 space-y-4'}>
        <div className="grid grid-cols-1 xl:grid-cols-[310px_1fr] gap-4 items-stretch">
          {/* LEFT: Live Commerce Business Board + Push Notification Feed */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0D1322] p-3.5 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-200 dark:border-slate-800">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <Radio className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                Bảng Chốt Đơn &amp; Push Notif
              </span>
              <span>LIVE</span>
            </div>

            <div className="space-y-2">
              {lanes.map((lane) => {
                const blocked = lane.status === 'blocked' || lane.status === 'poison_loop';
                const isolated = lane.status === 'quarantined';
                return (
                  <div
                    key={lane.id}
                    className={`rounded-lg px-3 py-2 border text-xs ${
                      blocked
                        ? 'bg-rose-50/85 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800/70'
                        : isolated
                        ? 'bg-amber-50/80 dark:bg-amber-950/25 border-amber-300 dark:border-amber-800/70'
                        : 'bg-white dark:bg-[#0B101D] border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold text-slate-900 dark:text-slate-100">
                      <span>{lane.shop}</span>
                      <span className="font-mono text-[10.5px] text-slate-500">{lane.id}</span>
                    </div>
                    <p
                      className={`text-[11px] mt-0.5 leading-snug ${
                        blocked
                          ? 'text-rose-700 dark:text-rose-300 font-medium'
                          : isolated
                          ? 'text-amber-800 dark:text-amber-300 font-medium'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {lane.pushText}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT: 3-Lane Aggregate Pipeline Whiteboard */}
          <div className={`rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col justify-between gap-3 ${WHITEBOARD_BG}`}>
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <Server className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                Hạ tầng 3 Làn Aggregate &amp; Durable Quarantine
              </span>
              <span>D10 · D15 · D16</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_195px] gap-2.5 items-stretch">
              <div className="space-y-2">
                {lanes.map((lane) => {
                  const isBlocked = lane.status === 'blocked' || lane.status === 'poison_loop';
                  const isQuarantined = lane.status === 'quarantined';
                  const isDetected = lane.status === 'poison_detected';
                  return (
                    <div
                      key={lane.id}
                      className={`rounded-lg px-3 py-2 border bg-white/95 dark:bg-[#0B101D]/95 flex items-center justify-between gap-2 ${
                        isBlocked
                          ? 'border-rose-400 dark:border-rose-500/70 bg-rose-50/40 dark:bg-rose-950/20'
                          : isQuarantined
                          ? 'border-amber-500/70 bg-amber-50/40 dark:bg-amber-950/20'
                          : 'border-emerald-500/40'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={
                            isBlocked || isDetected
                              ? 'text-rose-600 dark:text-rose-400 shrink-0'
                              : isQuarantined
                              ? 'text-amber-700 dark:text-amber-400 shrink-0'
                              : 'text-emerald-700 dark:text-emerald-400 shrink-0'
                          }
                        >
                          {lane.id === 'SKU-B' && isPoisonActive ? (
                            <SketchPoisonFlask size={22} />
                          ) : isBlocked ? (
                            <SketchTrafficJam size={22} />
                          ) : (
                            <SketchParallelLanes size={22} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {lane.id}
                          </p>
                          <p className="text-[10.5px] font-mono text-slate-500 truncate">{lane.events}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 text-[10.5px] font-mono shrink-0">
                        <ArrowRight className="w-3 h-3 text-slate-400 hidden sm:block" />
                        <span
                          className={`font-semibold ${
                            isBlocked || isDetected
                              ? 'text-rose-600 dark:text-rose-400'
                              : isQuarantined
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {lane.status === 'running' && 'FLOWING · ACK'}
                          {lane.status === 'blocked' && 'TẮC LÂY'}
                          {lane.status === 'poison_loop' && 'LOOP VÔ HẠN'}
                          {lane.status === 'poison_detected' && 'INVALID_SCHEMA'}
                          {lane.status === 'quarantined' && 'QUARANTINE → TERM'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div
                className={`rounded-lg p-3 border bg-white/95 dark:bg-[#0B101D]/95 flex flex-col justify-between gap-2 ${
                  !isBefore && stage === 'quarantined'
                    ? 'border-amber-500/75 bg-amber-50/40 dark:bg-amber-950/20'
                    : isBefore && isPoisonActive
                    ? 'border-rose-500/70 bg-rose-50/35 dark:bg-rose-950/20'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  {!isBefore ? (
                    <SketchQuarantineVault size={26} className="text-amber-700 dark:text-amber-400" />
                  ) : (
                    <SketchBellAlert size={26} className="text-rose-600 dark:text-rose-400" />
                  )}
                  <span className="text-[10px] font-mono text-slate-500">
                    {!isBefore ? 'Quarantine' : 'Notif Pool'}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {!isBefore ? 'event_quarantine' : 'Worker Thông Báo'}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug mt-0.5">
                    {!isBefore
                      ? stage === 'quarantined'
                        ? 'Đã lưu nguyên payload SKU-B + báo Ops rồi gọi Term().'
                        : 'Sẵn sàng cô lập payload lỗi.'
                      : isPoisonActive
                      ? 'Đói tài nguyên do retry vô hạn.'
                      : 'Gửi push bình thường.'}
                  </p>
                </div>
              </div>
            </div>

            <div
              className={`rounded-lg px-3 py-2 border text-xs leading-relaxed flex items-start gap-2 ${
                isBefore && isPoisonActive
                  ? 'bg-rose-50/90 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 text-rose-900 dark:text-rose-200'
                  : !isBefore && stage === 'quarantined'
                  ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-900 dark:text-emerald-200'
                  : 'bg-white/95 dark:bg-[#0B101D]/95 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {isBefore && isPoisonActive ? (
                <SketchCrossStamp size={16} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              ) : (
                <SketchCheckStamp size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              )}
              <span>{narrative}</span>
            </div>
          </div>
        </div>

        {/* Telemetry Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-lg px-3 py-2.5 bg-slate-50 dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Thông lượng gian hàng khác
            </span>
            <span
              className={`text-sm font-mono font-bold tabular-nums ${
                isBefore && isPoisonActive
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {stage === 'normal' ? '40,000 /s' : isBefore ? '0 /s (Đóng băng)' : '39,850 /s'}
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-slate-50 dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Đơn hàng bị ảnh hưởng
            </span>
            <span
              className={`text-xs font-mono font-bold ${
                isBefore && isPoisonActive
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-800 dark:text-slate-200'
              }`}
            >
              {stage === 'normal' ? '0 đơn' : isBefore ? '10.000+ đơn bị treo' : 'Chỉ 1 SKU lỗi'}
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-slate-50 dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Poison Payload Audit
            </span>
            <span
              className={`text-xs font-mono font-semibold ${
                isBefore && isPoisonActive
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {stage === 'normal'
                ? '0 bản ghi'
                : isBefore
                ? 'Mất sạch nếu Term()'
                : stage === 'quarantined'
                ? '100% lưu Quarantine'
                : 'Đang cách ly...'}
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-slate-50 dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Tín hiệu JetStream
            </span>
            <span className="text-xs font-mono font-semibold text-cyan-700 dark:text-cyan-400">
              {stage === 'normal'
                ? 'AckExplicit'
                : isBefore
                ? 'Redeliver vô hạn'
                : stage === 'quarantined'
                ? 'Quarantine → Term()'
                : 'Non-Retryable'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* LAB 4: Counterexample Business — Livestream Likes & Views (Skip Outbox!)   */
/* -------------------------------------------------------------------------- */
const LivestreamCounterexampleLab: React.FC<LabProps> = ({
  decisionRefs = [],
  compact = false,
}) => {
  // 'overengineered' (Before: forcing Outbox) vs 'rightsized' (After: Direct Publish / Stream)
  const [mode, setMode] = useState<'overengineered' | 'rightsized'>('overengineered');
  const [burstClicks, setBurstClicks] = useState<number>(500000);

  const isOverEngineered = mode === 'overengineered';
  const displayedHearts = isOverEngineered
    ? burstClicks
    : Math.round(burstClicks * 0.9992); // 0.08% acceptable drop
  const walGbPerDay = isOverEngineered
    ? Math.round((burstClicks / 500000) * 150)
    : 0;
  const monthlyDbCost = isOverEngineered
    ? `$${Math.round((burstClicks / 500000) * 4800).toLocaleString()}`
    : '$1,450';
  const uiLatencyMs = isOverEngineered ? '280 ms' : '12 ms';

  return (
    <div className="rounded-xl border border-amber-300/70 dark:border-amber-800/50 overflow-hidden bg-white dark:bg-[#0B101D]">
      {/* Header */}
      <div className="px-4 py-3 bg-amber-50/70 dark:bg-amber-950/20 border-b border-amber-200/80 dark:border-amber-900/50 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono font-semibold text-amber-900 dark:text-amber-200">
            Counterexample Lab · Khi KHÔNG Nên Dùng Outbox
          </span>
          {decisionRefs.length > 0 && (
            <>
              <span className="text-amber-400 dark:text-amber-700" aria-hidden="true">·</span>
              <span className="font-mono text-[11px] text-amber-800 dark:text-amber-300">
                {decisionRefs.join(' · ')}
              </span>
            </>
          )}
        </div>

        <div
          role="tablist"
          aria-label="So sánh Lạm dụng Outbox và Direct Stream"
          className="inline-flex items-center p-1 rounded-lg bg-white/80 dark:bg-slate-900 border border-amber-200 dark:border-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isOverEngineered}
            onClick={() => setMode('overengineered')}
            className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
              isOverEngineered
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Sai · Ép dùng Outbox
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isOverEngineered}
            onClick={() => setMode('rightsized')}
            className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
              !isOverEngineered
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Đúng · Direct Publish / Stream
          </button>
        </div>
      </div>

      {/* Traffic Burst Buttons */}
      <div className="px-4 py-2.5 bg-white dark:bg-[#0B101D] border-b border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mr-1">
          Lưu lượng thả tim/phút:
        </span>
        {[
          { val: 100000, label: '100k clicks/phút' },
          { val: 500000, label: '500k clicks/phút (Peak)' },
          { val: 1000000, label: '1M clicks/phút (Viral)' },
        ].map((opt) => (
          <button
            key={opt.val}
            type="button"
            onClick={() => setBurstClicks(opt.val)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
              burstClicks === opt.val
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Dual-View Body */}
      <div className={compact ? 'p-3.5 space-y-3' : 'p-4 sm:p-5 space-y-4'}>
        <div className="grid grid-cols-1 xl:grid-cols-[310px_1fr] gap-4 items-stretch">
          {/* LEFT: Livestream Business Screen */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0D1322] p-3.5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-200 dark:border-slate-800">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <Eye className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                Màn Hình Livestream (Viewer)
              </span>
              <span>ANALYTICS</span>
            </div>

            <div className="rounded-lg bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                  <Heart className="w-3.5 h-3.5 text-rose-500" />
                  Lượt thả tim hiển thị
                </span>
                <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                  {displayedHearts.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Thiệt hại tiền nếu mất 0.08%</span>
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  0đ (Không ảnh hưởng)
                </span>
              </div>
            </div>

            <div
              className={`rounded-lg p-3 border text-xs leading-snug ${
                isOverEngineered
                  ? 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800/70 text-rose-800 dark:text-rose-300'
                  : 'bg-emerald-50/75 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300'
              }`}
            >
              {isOverEngineered
                ? 'Hóa đơn AWS RDS tăng vọt 3.2× và làm chậm luôn luồng đặt hàng chính vì tranh chấp Disk I/O!'
                : 'Viewer thấy hiệu ứng tim mượt sau 12ms, tiết kiệm 70% chi phí hạ tầng DB mà trải nghiệm người xem y hệt!'}
            </div>
          </div>

          {/* RIGHT: System Whiteboard */}
          <div className={`rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col justify-between gap-3 ${WHITEBOARD_BG}`}>
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <Server className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                So Sánh Gánh Nặng Hạ Tầng
              </span>
              <span className="tabular-nums">WAL: +{walGbPerDay} GB/ngày</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 items-stretch">
              <div className="rounded-lg p-3 border bg-white/95 dark:bg-[#0B101D]/95 border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <SketchBellAlert size={24} className="text-amber-600 dark:text-amber-400" />
                  <span className="text-[10px] font-mono text-slate-500">Clickstream</span>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {(burstClicks / 1000).toFixed(0)}k events/phút
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug mt-0.5">
                    Dữ liệu chấp nhận mất &lt; 0.1%.
                  </p>
                </div>
              </div>

              <div
                className={`rounded-lg p-3 border bg-white/95 dark:bg-[#0B101D]/95 flex flex-col justify-between gap-2 ${
                  isOverEngineered
                    ? 'border-rose-500/75 bg-rose-50/40 dark:bg-rose-950/20'
                    : 'border-emerald-500/75 bg-emerald-50/35 dark:bg-emerald-950/20'
                }`}
              >
                <div className="flex items-center justify-between">
                  {isOverEngineered ? (
                    <SketchDatabaseWal size={24} className="text-rose-600 dark:text-rose-400" />
                  ) : (
                    <SketchNatsStream size={24} className="text-emerald-700 dark:text-emerald-400" />
                  )}
                  <span className="text-[10px] font-mono text-slate-500">
                    {isOverEngineered ? 'PG Outbox' : 'Direct Core'}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {isOverEngineered ? 'Ghi WAL + Polling' : 'Bắn thẳng Stream'}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug mt-0.5">
                    {isOverEngineered
                      ? `Phình +${walGbPerDay}GB WAL/ngày, nghẽn IOPS!`
                      : '0 ghi PostgreSQL, batch 12ms.'}
                  </p>
                </div>
              </div>

              <div
                className={`rounded-lg p-3 border bg-white/95 dark:bg-[#0B101D]/95 flex flex-col justify-between gap-2 ${
                  isOverEngineered
                    ? 'border-rose-400/70'
                    : 'border-emerald-500/70'
                }`}
              >
                <div className="flex items-center justify-between">
                  {isOverEngineered ? (
                    <SketchTrafficJam size={24} className="text-rose-600 dark:text-rose-400" />
                  ) : (
                    <SketchCheckStamp size={24} className="text-emerald-700 dark:text-emerald-400" />
                  )}
                  <span className="text-[10px] font-mono text-slate-500">Verdict</span>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {isOverEngineered ? 'Over-Engineered' : 'Right-Sized'}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug mt-0.5">
                    {isOverEngineered
                      ? 'Tranh I/O với bảng Orders lõi.'
                      : 'Tách biệt hoàn toàn khỏi DB lõi.'}
                  </p>
                </div>
              </div>
            </div>

            <div
              className={`rounded-lg px-3 py-2 border text-xs leading-relaxed flex items-start gap-2 ${
                isOverEngineered
                  ? 'bg-rose-50/90 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 text-rose-900 dark:text-rose-200'
                  : 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-900 dark:text-emerald-200'
              }`}
            >
              {isOverEngineered ? (
                <SketchCrossStamp size={16} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              ) : (
                <SketchCheckStamp size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              )}
              <span>
                {isOverEngineered
                  ? 'Bài học Senior: Dùng Outbox cho clickstream/tim livestream là lãng phí tài nguyên PostgreSQL nghiêm trọng — chỉ dùng Outbox cho nghiệp vụ tài chính/đơn hàng không được phép mất!'
                  : 'Đúng chuẩn kiến trúc: Dùng Fire-and-Forget / Batch Stream cho analytics chấp nhận mất < 0.1%, dành 100% tài nguyên PostgreSQL + Outbox cho Order/Payment/Inventory!'}
              </span>
            </div>
          </div>
        </div>

        {/* Telemetry Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-lg px-3 py-2.5 bg-slate-50 dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Chi phí DB / tháng
            </span>
            <span
              className={`text-sm font-mono font-bold tabular-nums ${
                isOverEngineered
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {monthlyDbCost}
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-slate-50 dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              WAL phát sinh / ngày
            </span>
            <span
              className={`text-sm font-mono font-bold tabular-nums ${
                isOverEngineered
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              +{walGbPerDay} GB
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-slate-50 dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Độ trễ hiện tim
            </span>
            <span className="text-sm font-mono font-bold tabular-nums text-cyan-700 dark:text-cyan-400">
              {uiLatencyMs}
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-slate-50 dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Khuyến nghị kiến trúc
            </span>
            <span
              className={`text-xs font-mono font-bold ${
                isOverEngineered
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {isOverEngineered ? 'TRÁNH LẠM DỤNG' : 'BỎ QUA OUTBOX'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Unified Extensible Dispatcher (Section 4 Cockpit + Slide Q&A Popover)      */
/* -------------------------------------------------------------------------- */
export const CaseStudyInteractiveLab: React.FC<{
  visualKey: CaseStudyVisualKey;
  decisionRefs?: string[];
  compact?: boolean;
}> = ({ visualKey, decisionRefs, compact = false }) => {
  switch (visualKey) {
    case 'outbox_ecommerce_ghost':
      return <EcommerceGhostOrderLab decisionRefs={decisionRefs} compact={compact} />;
    case 'outbox_payment_replay':
      return <PaymentReplayHorizonLab decisionRefs={decisionRefs} compact={compact} />;
    case 'outbox_inventory_quarantine':
      return <InventoryPoisonQuarantineLab decisionRefs={decisionRefs} compact={compact} />;
    case 'outbox_counterexample_analytics':
      return <LivestreamCounterexampleLab decisionRefs={decisionRefs} compact={compact} />;
    default:
      return null;
  }
};
