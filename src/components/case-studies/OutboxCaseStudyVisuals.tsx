/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Interactive Whiteboard Case Study Labs for Topic 04 (Transactional Outbox + NATS JetStream).
 * Uses Koboyo-inspired hand-drawn SVG icons (SketchArchIcons) + live telemetry gauges.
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
import { RotateCcw, ArrowRight, Zap, ShieldCheck, AlertTriangle } from 'lucide-react';

interface LabProps {
  decisionRefs?: string[];
  compact?: boolean;
}

const WHITEBOARD_BG =
  'bg-slate-50/90 dark:bg-[#070B14] bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px]';

/* -------------------------------------------------------------------------- */
/* LAB 1: E-commerce Order Processing — Ghost Orders vs Atomic Outbox         */
/* -------------------------------------------------------------------------- */
const EcommerceGhostOrderLab: React.FC<LabProps> = ({ decisionRefs = [], compact = false }) => {
  const [mode, setMode] = useState<'before' | 'after'>('before');
  // step 0: Ready, 1: Order #8842 Created (DB Commit), 2: Broker Crash Mid-Flight, 3: Broker Recovered
  const [step, setStep] = useState<0 | 1 | 2 | 3>(2);

  const isBefore = mode === 'before';
  const isCrashActive = step >= 2;
  const isRecovered = step === 3;

  // Derived Live Telemetry Metrics (3B)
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

  const ghostOrderCount = isBefore && step >= 2 ? 1 : 0;
  const outboxPendingCount = !isBefore && (step === 1 || step === 2) ? 1 : 0;
  const orderStatusLabel =
    step === 0
      ? 'Chờ đơn #8842'
      : isBefore
      ? step === 1
        ? 'DB OK · Đang gọi Broker...'
        : 'GHOST ORDER (Mất đồng bộ)'
      : step === 1
      ? 'TX COMMIT (orders + outbox)'
      : step === 2
      ? 'An toàn trong Outbox (PENDING)'
      : 'PUBLISHED → Kho đã trừ 1 lần';

  const statusNarrative =
    step === 0
      ? 'Chọn bước 1 hoặc kích hoạt ngay "Giả lập NATS Crash" để so sánh phản ứng của 2 kiến trúc.'
      : isBefore
      ? step === 1
        ? 'API đã ghi đơn #8842 vào PostgreSQL và đang mở kết nối chờ Broker phản hồi...'
        : step === 2
        ? 'Broker sập giữa lúc gọi mạng! DB đã COMMIT nhưng Kho không nhận được sự kiện → Đơn #8842 trở thành Ghost Order, Connection Pool vọt lên 98% do request treo.'
        : 'Dù Broker đã sống lại, bộ nhớ tiến trình API đã mất thông tin sự kiện #8842 → Không thể tự hồi phục, bắt buộc đối soát thủ công.'
      : step === 1
      ? 'PostgreSQL COMMIT nguyên tử đồng thời cả bảng orders và outbox_events (D01). API trả 200 OK ngay lập tức, không chờ mạng Broker.'
      : step === 2
      ? 'NATS JetStream sập nhưng API đặt hàng vẫn chạy khỏe (DB Pool chỉ 16%). Sự kiện #8842 nằm bền vững trong outbox_events (PENDING) chờ relay.'
      : 'NATS hồi phục: 4 Polling Publisher claim bằng FOR UPDATE SKIP LOCKED + Lease 30s + Fencing Token (D04/D06), publish kèm Nats-Msg-Id (D05), Kho dedup qua processed_events trước AckExplicit (D09/D14).';

  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden ${WHITEBOARD_BG}`}
    >
      {/* Top Control Header */}
      <div className="px-4 py-3 bg-white/95 dark:bg-[#0B101D]/95 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            Mô phỏng trực quan · Ghost Orders
          </span>
          {decisionRefs.length > 0 && (
            <>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-[11px] text-cyan-700 dark:text-cyan-400">
                {decisionRefs.join(' · ')}
              </span>
            </>
          )}
        </div>

        {/* Before / After Segmented Control */}
        <div
          role="tablist"
          aria-label="Chọn chế độ kiến trúc Trước và Sau"
          className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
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

      {/* Action Step Controls */}
      <div className="px-4 py-2.5 bg-white/75 dark:bg-[#0B101D]/70 border-b border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setStep(1)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
            step === 1
              ? 'bg-cyan-600 text-white border-cyan-600'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          1. Đặt đơn #8842
        </button>
        <button
          type="button"
          onClick={() => setStep(2)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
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
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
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
          aria-label="Đặt lại mô phỏng đơn hàng"
          className="ml-auto px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 inline-flex items-center gap-1 whitespace-nowrap"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Đặt lại</span>
        </button>
      </div>

      {/* Whiteboard Sketch Flow Stage */}
      <div className={compact ? 'p-3.5 space-y-3' : 'p-4 sm:p-5 space-y-4'}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-stretch">
          {/* Node 1: Order API + PostgreSQL */}
          <div
            className={`rounded-xl p-3.5 border bg-white/95 dark:bg-[#0B101D]/95 transition-colors flex flex-col justify-between gap-2 ${
              step >= 1
                ? isBefore && step === 2
                  ? 'border-rose-400 dark:border-rose-500/70'
                  : 'border-cyan-500/60 dark:border-cyan-400/60'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="text-cyan-700 dark:text-cyan-400">
                <SketchDatabaseWal size={30} />
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                PostgreSQL
              </span>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Order API &amp; DB TX
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                {isBefore
                  ? 'Chỉ ghi bảng orders rồi gọi thẳng mạng ra Broker.'
                  : 'Ghi orders + outbox_events trong 1 ACID TX (D01).'}
              </p>
            </div>
            <div className="text-[11px] font-mono pt-1.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
              <span className="text-slate-500">Order #8842:</span>
              <span
                className={
                  step >= 1
                    ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-400'
                }
              >
                {step >= 1 ? 'COMMITTED' : 'IDLE'}
              </span>
            </div>
          </div>

          {/* Node 2: Outbox Tray + Relay OR Direct Dual-Write Wire */}
          <div
            className={`rounded-xl p-3.5 border bg-white/95 dark:bg-[#0B101D]/95 transition-colors flex flex-col justify-between gap-2 ${
              isBefore
                ? isCrashActive
                  ? 'border-rose-500/70 bg-rose-50/40 dark:bg-rose-950/20'
                  : 'border-slate-200 dark:border-slate-800'
                : step === 2
                ? 'border-amber-500/70 bg-amber-50/40 dark:bg-amber-950/20'
                : isRecovered
                ? 'border-emerald-500/70 bg-emerald-50/40 dark:bg-emerald-950/20'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              {isBefore ? (
                <div className={isCrashActive ? 'text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-slate-400'}>
                  {isCrashActive ? <SketchBrokenWire size={30} /> : <SketchRelayWorker size={30} />}
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                  <SketchOutboxTray size={28} />
                  {isRecovered && <SketchFencingShield size={22} className="text-emerald-600 dark:text-emerald-400" />}
                </div>
              )}
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {isBefore ? 'Direct Call' : 'Outbox + Relay'}
              </span>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {isBefore ? 'Gọi trực tiếp không bộ đệm' : 'SKIP LOCKED · Lease 30s'}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                {isBefore
                  ? isCrashActive
                    ? 'Đứt kết nối sau COMMIT → Mất vĩnh viễn sự kiện trong RAM!'
                    : 'Phụ thuộc trực tiếp độ trễ Broker khi trả API.'
                  : step === 2
                  ? 'Giữ bền #8842 ở trạng thái PENDING, chờ NATS sống lại.'
                  : isRecovered
                  ? '4 Publisher claim song song + Fencing Token #1 (D04/D06).'
                  : 'Tách hoàn toàn Network I/O khỏi DB transaction.'}
              </p>
            </div>
            <div className="text-[11px] font-mono pt-1.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
              <span className="text-slate-500">Hàng đệm:</span>
              <span
                className={
                  isBefore && isCrashActive
                    ? 'font-semibold text-rose-600 dark:text-rose-400'
                    : !isBefore && step === 2
                    ? 'font-semibold text-amber-700 dark:text-amber-400'
                    : !isBefore && isRecovered
                    ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-500'
                }
              >
                {isBefore
                  ? isCrashActive
                    ? 'DROPPED'
                    : 'NONE'
                  : step === 0
                  ? 'EMPTY'
                  : step <= 2
                  ? 'PENDING (1)'
                  : 'PUBLISHED'}
              </span>
            </div>
          </div>

          {/* Node 3: NATS JetStream */}
          <div
            className={`rounded-xl p-3.5 border bg-white/95 dark:bg-[#0B101D]/95 transition-colors flex flex-col justify-between gap-2 ${
              step === 2
                ? 'border-rose-500/70 bg-rose-50/40 dark:bg-rose-950/20'
                : isRecovered && !isBefore
                ? 'border-cyan-500/70 bg-cyan-50/30 dark:bg-cyan-950/20'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div
                className={
                  step === 2
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-violet-700 dark:text-violet-400'
                }
              >
                {step === 2 ? <SketchBrokenWire size={30} /> : <SketchNatsStream size={30} />}
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                JetStream
              </span>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {step === 2 ? 'NATS Đang Sập / Bảo trì' : 'events.order.order.*'}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                {step === 2
                  ? 'Không phản hồi PubAck trong 5 phút bảo trì.'
                  : isBefore && isRecovered
                  ? 'Đã sống lại nhưng không hề nhận được sự kiện #8842.'
                  : !isBefore && isRecovered
                  ? 'Nhận sự kiện kèm Nats-Msg-Id + trả PubAck bền vững (D05).'
                  : 'Sẵn sàng lưu bền stream & phân phối At-Least-Once.'}
              </p>
            </div>
            <div className="text-[11px] font-mono pt-1.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
              <span className="text-slate-500">Broker:</span>
              <span
                className={
                  step === 2
                    ? 'font-semibold text-rose-600 dark:text-rose-400'
                    : 'font-semibold text-emerald-700 dark:text-emerald-400'
                }
              >
                {step === 2 ? 'DOWN (503)' : 'ONLINE'}
              </span>
            </div>
          </div>

          {/* Node 4: Inventory Consumer + Outcome */}
          <div
            className={`rounded-xl p-3.5 border bg-white/95 dark:bg-[#0B101D]/95 transition-colors flex flex-col justify-between gap-2 ${
              isBefore && isCrashActive
                ? 'border-rose-500/70 bg-rose-50/40 dark:bg-rose-950/20'
                : !isBefore && isRecovered
                ? 'border-emerald-500/70 bg-emerald-50/40 dark:bg-emerald-950/20'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              {isBefore && isCrashActive ? (
                <div className="text-rose-600 dark:text-rose-400">
                  <SketchGhostOrder size={32} />
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                  <SketchWarehouseBox size={28} />
                  {!isBefore && <SketchConsumerInbox size={22} />}
                </div>
              )}
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                Inventory
              </span>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {isBefore && isCrashActive
                  ? 'Ghost Order #8842!'
                  : 'Kho & Consumer Inbox'}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                {isBefore && isCrashActive
                  ? 'Khách đã thấy đơn thành công nhưng Kho mãi mãi không giữ hàng.'
                  : !isBefore && isRecovered
                  ? 'Ghi processed_events + trừ kho chung 1 TX rồi mới AckExplicit.'
                  : 'Chờ nhận sự kiện đặt hàng từ JetStream.'}
              </p>
            </div>
            <div className="text-[11px] font-mono pt-1.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
              <span className="text-slate-500">Kết quả:</span>
              <span
                className={
                  isBefore && isCrashActive
                    ? 'font-semibold text-rose-600 dark:text-rose-400'
                    : !isBefore && isRecovered
                    ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-500'
                }
              >
                {isBefore && isCrashActive
                  ? 'MẤT ĐƠN'
                  : !isBefore && isRecovered
                  ? 'ĐỒNG BỘ 100%'
                  : 'CHỜ SỰ KIỆN'}
              </span>
            </div>
          </div>
        </div>

        {/* Live Narrative Bar */}
        <div
          className={`rounded-lg px-3.5 py-2.5 border text-xs leading-relaxed flex items-start gap-2.5 ${
            isBefore && isCrashActive
              ? 'bg-rose-50/90 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 text-rose-900 dark:text-rose-200'
              : !isBefore && isRecovered
              ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-900 dark:text-emerald-200'
              : 'bg-white/95 dark:bg-[#0B101D]/95 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          {isBefore && isCrashActive ? (
            <SketchCrossStamp size={18} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          ) : (
            <SketchCheckStamp size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          )}
          <span>{statusNarrative}</span>
        </div>

        {/* Live Telemetry Gauges Strip (3B) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-lg px-3 py-2.5 bg-white/95 dark:bg-[#0B101D]/95 border border-slate-200 dark:border-slate-800">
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
                  className={
                    dbPoolPct >= 80
                      ? 'fill-rose-500 transition-all duration-300'
                      : 'fill-emerald-500 transition-all duration-300'
                  }
                />
              </svg>
            </div>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-white/95 dark:bg-[#0B101D]/95 border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Ghost Orders (Mất đơn)
            </span>
            <span
              className={`text-sm font-mono font-bold tabular-nums ${
                ghostOrderCount > 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {ghostOrderCount} đơn {ghostOrderCount > 0 ? '(Rủi ro)' : '(An toàn)'}
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-white/95 dark:bg-[#0B101D]/95 border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Outbox Pending Queue
            </span>
            <span className="text-sm font-mono font-bold tabular-nums text-amber-700 dark:text-amber-300">
              {outboxPendingCount} event
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-white/95 dark:bg-[#0B101D]/95 border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Trạng thái #8842
            </span>
            <span className="text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 truncate block">
              {orderStatusLabel}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* LAB 2: Payment & Subscription Renewal — 90-Day Replay Horizon Explorer     */
/* -------------------------------------------------------------------------- */
const PaymentReplayHorizonLab: React.FC<LabProps> = ({ decisionRefs = [], compact = false }) => {
  const [mode, setMode] = useState<'before' | 'after'>('before');
  // dayMilestone: 0 (Payment Day 0), 45 (Archive Replay Day 45), 90 (Outbox Partition Drop Day 90)
  const [dayMilestone, setDayMilestone] = useState<0 | 45 | 90>(45);

  const isBefore = mode === 'before';

  // Derived Live Telemetry Metrics (3B)
  const subscriptionExtensions = dayMilestone === 0 ? 1 : isBefore ? 2 : 1;
  const hotDedupStatus = dayMilestone === 0 ? 'Còn hạn (2 phút)' : 'Hết hạn (đã quá 2m)';
  const inboxStatus =
    dayMilestone === 0
      ? 'Đã lưu invoice_id'
      : isBefore
      ? 'ĐÃ XÓA (TTL 30 ngày)'
      : 'CÒN DỮ LIỆU (90 ngày + Key)';
  const cleanupCost =
    dayMilestone < 90
      ? 'Chưa tới chu kỳ dọn'
      : isBefore
      ? 'DELETE · Vacuum lag 4h'
      : 'DROP Partition < 50ms';

  const dayNarrative =
    dayMilestone === 0
      ? 'Ngày 0: Payment bắn events.payment.payment.succeeded kèm Nats-Msg-Id. Cửa sổ dedup nóng 2 phút của JetStream chặn retry tức thời, đồng thời Consumer ghi processed_events và gia hạn gói +30 ngày.'
      : dayMilestone === 45
      ? isBefore
        ? 'Ngày 45 (Replay Archive): Vì bảng processed_events đã bị xóa ở ngày thứ 30 và JetStream hot dedup đã hết hạn từ lâu, sự kiện cũ đi lọt qua → Khách bị gia hạn/trừ tiền 2 LẦN (+60 ngày)!'
        : 'Ngày 45 (Replay Archive): NATS dedup 2 phút đã hết hạn nhưng bảng processed_events (giữ 90 ngày khớp Replay Horizon) + Business Key invoice_id (D05/D18) kích hoạt ON CONFLICT DO NOTHING → Chặn trùng 100%!'
      : isBefore
      ? 'Ngày 90 (Dọn Outbox 100M dòng): Chạy DELETE hàng loạt làm phình WAL, khóa bảng và gây Autovacuum lag suốt 4 giờ.'
      : 'Ngày 90 (Dọn Outbox 100M dòng): Áp dụng PostgreSQL Range Partitioning theo tháng (D18) → Archive xong chỉ chạy DETACH / DROP PARTITION mất chưa tới 50ms, không phình WAL.';

  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden ${WHITEBOARD_BG}`}
    >
      {/* Top Control Header */}
      <div className="px-4 py-3 bg-white/95 dark:bg-[#0B101D]/95 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            Mô phỏng trực quan · 90-Day Replay Horizon
          </span>
          {decisionRefs.length > 0 && (
            <>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-[11px] text-cyan-700 dark:text-cyan-400">
                {decisionRefs.join(' · ')}
              </span>
            </>
          )}
        </div>

        {/* Before / After Segmented Control */}
        <div
          role="tablist"
          aria-label="Chọn cấu hình Retention Trước và Sau"
          className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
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
            Trước · Inbox 30d + DELETE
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
            Sau · Inbox 90d + Partition Drop
          </button>
        </div>
      </div>

      {/* Interactive 90-Day Timeline Selector */}
      <div className="px-4 py-2.5 bg-white/75 dark:bg-[#0B101D]/70 border-b border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mr-1">
          Mốc thời gian:
        </span>
        {(
          [
            { day: 0 as const, label: 'Ngày 0 · Thanh toán lần đầu' },
            { day: 45 as const, label: 'Ngày 45 · Replay từ Archive' },
            { day: 90 as const, label: 'Ngày 90 · Dọn 100M dòng Outbox' },
          ] as const
        ).map((item) => {
          const active = dayMilestone === item.day;
          return (
            <button
              key={item.day}
              type="button"
              onClick={() => setDayMilestone(item.day)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                active
                  ? 'bg-cyan-600 text-white border-cyan-600'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Whiteboard Timeline Stage */}
      <div className={compact ? 'p-3.5 space-y-3' : 'p-4 sm:p-5 space-y-4'}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
          {/* Milestone Card 1: Day 0 */}
          <div
            className={`rounded-xl p-3.5 border bg-white/95 dark:bg-[#0B101D]/95 transition-colors flex flex-col justify-between gap-2 ${
              dayMilestone === 0
                ? 'border-cyan-500/70 ring-1 ring-cyan-500/20'
                : 'border-slate-200 dark:border-slate-800 opacity-85'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 text-cyan-700 dark:text-cyan-400">
                <SketchCreditCard size={28} />
                <SketchNatsStream size={22} />
              </div>
              <span className="text-[11px] font-mono font-bold tabular-nums text-cyan-700 dark:text-cyan-400">
                T + 0 ngày
              </span>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Invoice #991 · Hot Dedup (2 phút)
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                JetStream chặn retry nóng qua Nats-Msg-Id. Consumer cộng +30 ngày gói &amp; lưu processed_events.
              </p>
            </div>
            <div className="text-[11px] font-mono pt-1.5 border-t border-slate-100 dark:border-slate-800/80 text-emerald-700 dark:text-emerald-400 font-semibold">
              +1 chu kỳ gói (Hợp lệ)
            </div>
          </div>

          {/* Milestone Card 2: Day 45 Archive Replay */}
          <div
            className={`rounded-xl p-3.5 border bg-white/95 dark:bg-[#0B101D]/95 transition-colors flex flex-col justify-between gap-2 ${
              dayMilestone === 45
                ? isBefore
                  ? 'border-rose-500/75 bg-rose-50/40 dark:bg-rose-950/20 ring-1 ring-rose-500/20'
                  : 'border-emerald-500/75 bg-emerald-50/40 dark:bg-emerald-950/20 ring-1 ring-emerald-500/20'
                : 'border-slate-200 dark:border-slate-800 opacity-85'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div
                className={`flex items-center gap-1.5 ${
                  isBefore ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                <SketchReplayTape size={28} />
                <SketchConsumerInbox size={22} />
              </div>
              <span className="text-[11px] font-mono font-bold tabular-nums text-amber-700 dark:text-amber-400">
                T + 45 ngày
              </span>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Replay Sự Kiện Từ Archive
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                {isBefore
                  ? 'Inbox đã xóa ở ngày 30 → Replay ngày 45 không bị chặn, cộng dồn +60 ngày / trừ tiền kép!'
                  : 'Inbox giữ đủ 90 ngày + UNIQUE(invoice_id) → ON CONFLICT DO NOTHING chặn tuyệt đối.'}
              </p>
            </div>
            <div
              className={`text-[11px] font-mono pt-1.5 border-t border-slate-100 dark:border-slate-800/80 font-semibold ${
                isBefore ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {isBefore ? 'GIA HẠN KÉP (2x ❌)' : 'IDEMPOTENT NO-OP (1x ✅)'}
            </div>
          </div>

          {/* Milestone Card 3: Day 90 Outbox Partition Cleanup */}
          <div
            className={`rounded-xl p-3.5 border bg-white/95 dark:bg-[#0B101D]/95 transition-colors flex flex-col justify-between gap-2 ${
              dayMilestone === 90
                ? isBefore
                  ? 'border-rose-500/75 bg-rose-50/40 dark:bg-rose-950/20 ring-1 ring-rose-500/20'
                  : 'border-emerald-500/75 bg-emerald-50/40 dark:bg-emerald-950/20 ring-1 ring-emerald-500/20'
                : 'border-slate-200 dark:border-slate-800 opacity-85'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div
                className={
                  isBefore ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'
                }
              >
                {isBefore ? <SketchDatabaseWal size={28} /> : <SketchPartitionScissors size={28} />}
              </div>
              <span className="text-[11px] font-mono font-bold tabular-nums text-violet-700 dark:text-violet-400">
                T + 90 ngày
              </span>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Dọn Bảng Outbox (100M dòng)
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                {isBefore
                  ? 'Chạy DELETE FROM outbox_events → Phình WAL, khóa IO, Autovacuum lag 4 giờ.'
                  : 'Archive sang Object Storage rồi DETACH/DROP PARTITION theo tháng (< 50ms).'}
              </p>
            </div>
            <div
              className={`text-[11px] font-mono pt-1.5 border-t border-slate-100 dark:border-slate-800/80 font-semibold tabular-nums ${
                isBefore ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {isBefore ? 'VACUUM LAG: 4 GIỜ' : 'DROP PARTITION: < 50ms'}
            </div>
          </div>
        </div>

        {/* Live Narrative Bar */}
        <div
          className={`rounded-lg px-3.5 py-2.5 border text-xs leading-relaxed flex items-start gap-2.5 ${
            isBefore && dayMilestone >= 45
              ? 'bg-rose-50/90 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 text-rose-900 dark:text-rose-200'
              : !isBefore && dayMilestone >= 45
              ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-900 dark:text-emerald-200'
              : 'bg-white/95 dark:bg-[#0B101D]/95 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          {isBefore && dayMilestone >= 45 ? (
            <SketchCrossStamp size={18} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          ) : (
            <SketchCheckStamp size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          )}
          <span>{dayNarrative}</span>
        </div>

        {/* Live Telemetry Gauges Strip (3B) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-lg px-3 py-2.5 bg-white/95 dark:bg-[#0B101D]/95 border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Số lần cộng gói (#991)
            </span>
            <span
              className={`text-sm font-mono font-bold tabular-nums ${
                subscriptionExtensions > 1
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {subscriptionExtensions} lần {subscriptionExtensions > 1 ? '(Trùng lặp!)' : '(Chuẩn)'}
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-white/95 dark:bg-[#0B101D]/95 border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              NATS Hot Dedup
            </span>
            <span className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-200">
              {hotDedupStatus}
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-white/95 dark:bg-[#0B101D]/95 border border-slate-200 dark:border-slate-800">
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
              {inboxStatus}
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-white/95 dark:bg-[#0B101D]/95 border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Chi phí dọn Outbox
            </span>
            <span
              className={`text-xs font-mono font-semibold tabular-nums ${
                dayMilestone === 90 && isBefore
                  ? 'text-rose-600 dark:text-rose-400'
                  : dayMilestone === 90 && !isBefore
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {cleanupCost}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* LAB 3: Inventory Sync & Notification — 3-Lane Poison Event Quarantine      */
/* -------------------------------------------------------------------------- */
const InventoryPoisonQuarantineLab: React.FC<LabProps> = ({
  decisionRefs = [],
  compact = false,
}) => {
  const [mode, setMode] = useState<'before' | 'after'>('before');
  // state: 'normal' | 'poison_injected' | 'quarantined'
  const [stage, setStage] = useState<'normal' | 'poison_injected' | 'quarantined'>('poison_injected');

  const isBefore = mode === 'before';
  const isPoisonActive = stage !== 'normal';

  const lanes = [
    {
      id: 'SKU-A',
      name: 'SKU-A · Áo Khoác',
      events: 'v12 → v13 → v14',
      status:
        stage === 'normal'
          ? 'running'
          : isBefore
          ? 'blocked'
          : 'running',
    },
    {
      id: 'SKU-B',
      name: 'SKU-B · Giày Sneaker',
      events: isPoisonActive ? 'v08 [INVALID_SCHEMA]' : 'v07 → v08 → v09',
      status:
        stage === 'normal'
          ? 'running'
          : isBefore
          ? 'poison_loop'
          : stage === 'quarantined'
          ? 'quarantined'
          : 'poison_detected',
    },
    {
      id: 'SKU-C',
      name: 'SKU-C · Ba Lô',
      events: 'v41 → v42 → v43',
      status:
        stage === 'normal'
          ? 'running'
          : isBefore
          ? 'blocked'
          : 'running',
    },
  ] as const;

  // Derived Live Telemetry Metrics (3B)
  const healthyThroughput =
    stage === 'normal'
      ? '40,000 /s'
      : isBefore
      ? '0 /s (Nghẽn toàn cục)'
      : '39,850 /s (Thông suốt)';
  const impactedScope =
    stage === 'normal'
      ? '0 SKU'
      : isBefore
      ? 'TOÀN BỘ Worker & Notif'
      : 'Chỉ 1 SKU (SKU-B)';
  const quarantineAudit =
    stage === 'normal'
      ? '0 bản ghi'
      : isBefore
      ? 'Mất sạch nếu gọi Term()'
      : stage === 'quarantined'
      ? 'Đã lưu event_quarantine (100%)'
      : 'Chuẩn bị ghi Quarantine...';
  const jetstreamSignal =
    stage === 'normal'
      ? 'AckExplicit'
      : isBefore
      ? 'Redeliver vô hạn (Loop)'
      : stage === 'quarantined'
      ? 'Quarantine → msg.term()'
      : 'Classifier: Non-Retryable';

  const narrative =
    stage === 'normal'
      ? 'Hệ thống chạy bình thường 40k events/s trên 3 làn SKU song song. Bấm "Bắn Poison Event vào SKU-B" để kiểm chứng khả năng cô lập lỗi.'
      : isBefore
      ? 'Sự kiện sai schema của SKU-B bị JetStream redeliver lặp vô hạn trên hàng đợi chung → Kẹt cứng Head-of-Line, làm nghẽn lây cả SKU-A, SKU-C và worker gửi thông báo!'
      : stage === 'poison_injected'
      ? 'Consumer Error Classifier (D15) nhận diện lỗi INVALID_SCHEMA không thể tự khỏi khi retry, trong khi Per-Aggregate Partitioning (D16/D17) giữ SKU-A và SKU-C vẫn chạy song song bình thường.'
      : 'Đúng chuẩn D10: Consumer ghi bền toàn bộ payload + lỗi của SKU-B vào bảng event_quarantine (idempotent), phát cảnh báo vận hành rồi mới gọi msg.term() để giải phóng JetStream an toàn.';

  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden ${WHITEBOARD_BG}`}
    >
      {/* Top Control Header */}
      <div className="px-4 py-3 bg-white/95 dark:bg-[#0B101D]/95 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            Mô phỏng trực quan · 3-Lane Poison Event
          </span>
          {decisionRefs.length > 0 && (
            <>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-[11px] text-cyan-700 dark:text-cyan-400">
                {decisionRefs.join(' · ')}
              </span>
            </>
          )}
        </div>

        {/* Before / After Segmented Control */}
        <div
          role="tablist"
          aria-label="Chọn mô hình hàng đợi Trước và Sau"
          className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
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
            Trước · Hàng đợi chung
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
            Sau · Per-Aggregate + Quarantine
          </button>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="px-4 py-2.5 bg-white/75 dark:bg-[#0B101D]/70 border-b border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setStage('normal')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
            stage === 'normal'
              ? 'bg-cyan-600 text-white border-cyan-600'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          1. Chạy bình thường (40k/s)
        </button>
        <button
          type="button"
          onClick={() => setStage('poison_injected')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
            stage === 'poison_injected'
              ? 'bg-rose-600 text-white border-rose-600'
              : 'bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800/70 hover:bg-rose-50 dark:hover:bg-rose-950/30'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>2. Bắn Poison Event (SKU-B)</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('after');
            setStage('quarantined');
          }}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
            stage === 'quarantined' && !isBefore
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800/70 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>3. Cách ly Quarantine → Term()</span>
        </button>
      </div>

      {/* Whiteboard 3-Lane Pipeline Stage */}
      <div className={compact ? 'p-3.5 space-y-3' : 'p-4 sm:p-5 space-y-4'}>
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_220px] gap-3 items-stretch">
          {/* Left: 3 Parallel SKU Lanes */}
          <div className="space-y-2.5">
            {lanes.map((lane) => {
              const isBlocked = lane.status === 'blocked' || lane.status === 'poison_loop';
              const isQuarantined = lane.status === 'quarantined';
              const isDetected = lane.status === 'poison_detected';

              return (
                <div
                  key={lane.id}
                  className={`rounded-xl px-3.5 py-2.5 border bg-white/95 dark:bg-[#0B101D]/95 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 transition-colors ${
                    isBlocked
                      ? 'border-rose-400 dark:border-rose-500/70 bg-rose-50/40 dark:bg-rose-950/20'
                      : isQuarantined
                      ? 'border-amber-500/70 bg-amber-50/40 dark:bg-amber-950/20'
                      : isDetected
                      ? 'border-rose-400 dark:border-rose-500/60'
                      : 'border-emerald-500/40 dark:border-emerald-500/35'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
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
                        <SketchPoisonFlask size={26} />
                      ) : isBlocked ? (
                        <SketchTrafficJam size={26} />
                      ) : (
                        <SketchParallelLanes size={26} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {lane.name}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        {lane.events}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono">
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
                    <span
                      className={`font-semibold ${
                        isBlocked || isDetected
                          ? 'text-rose-600 dark:text-rose-400'
                          : isQuarantined
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {lane.status === 'running' && 'FLOWING · ACK OK'}
                      {lane.status === 'blocked' && 'TẮC NGHẼN LÂY'}
                      {lane.status === 'poison_loop' && 'REDELIVER VÔ HẠN'}
                      {lane.status === 'poison_detected' && 'BẮT LỖI SCHEMA'}
                      {lane.status === 'quarantined' && 'ĐÃ CÁCH LY (TERM)'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Durable Quarantine Vault + Notification Health */}
          <div
            className={`rounded-xl p-3.5 border bg-white/95 dark:bg-[#0B101D]/95 flex flex-col justify-between gap-3 transition-colors ${
              !isBefore && stage === 'quarantined'
                ? 'border-amber-500/75 bg-amber-50/40 dark:bg-amber-950/20'
                : isBefore && isPoisonActive
                ? 'border-rose-500/70 bg-rose-50/35 dark:bg-rose-950/20'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <div
                className={
                  !isBefore && stage === 'quarantined'
                    ? 'text-amber-700 dark:text-amber-400'
                    : isBefore && isPoisonActive
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-cyan-700 dark:text-cyan-400'
                }
              >
                {!isBefore ? <SketchQuarantineVault size={30} /> : <SketchBellAlert size={30} />}
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {!isBefore ? 'event_quarantine' : 'Notification'}
              </span>
            </div>

            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {!isBefore
                  ? 'Durable Quarantine + Alert'
                  : 'Worker Gửi Thông Báo'}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-snug">
                {!isBefore
                  ? stage === 'quarantined'
                    ? 'Lưu nguyên payload SKU-B v08 + stacktrace rồi mới gọi msg.term() & báo Ops.'
                    : 'Sẵn sàng cô lập sự kiện độc hại mà không mất dữ liệu.'
                  : isPoisonActive
                  ? 'Bị đói tài nguyên vì worker bận retry mãi 1 sự kiện lỗi.'
                  : 'Nhận và gửi thông báo tồn kho bình thường.'}
              </p>
            </div>

            <div className="text-[11px] font-mono pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
              <span className="text-slate-500">Audit:</span>
              <span
                className={
                  !isBefore && stage === 'quarantined'
                    ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                    : isBefore && isPoisonActive
                    ? 'font-semibold text-rose-600 dark:text-rose-400'
                    : 'text-slate-500'
                }
              >
                {!isBefore && stage === 'quarantined'
                  ? 'SAVED + ALERTED'
                  : isBefore && isPoisonActive
                  ? 'STARVED'
                  : 'READY'}
              </span>
            </div>
          </div>
        </div>

        {/* Live Narrative Bar */}
        <div
          className={`rounded-lg px-3.5 py-2.5 border text-xs leading-relaxed flex items-start gap-2.5 ${
            isBefore && isPoisonActive
              ? 'bg-rose-50/90 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 text-rose-900 dark:text-rose-200'
              : !isBefore && stage === 'quarantined'
              ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-900 dark:text-emerald-200'
              : 'bg-white/95 dark:bg-[#0B101D]/95 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          {isBefore && isPoisonActive ? (
            <SketchCrossStamp size={18} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          ) : (
            <SketchCheckStamp size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          )}
          <span>{narrative}</span>
        </div>

        {/* Live Telemetry Gauges Strip (3B) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-lg px-3 py-2.5 bg-white/95 dark:bg-[#0B101D]/95 border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Thông lượng SKU-A &amp; C
            </span>
            <span
              className={`text-sm font-mono font-bold tabular-nums ${
                isBefore && isPoisonActive
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {healthyThroughput}
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-white/95 dark:bg-[#0B101D]/95 border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Phạm vi ảnh hưởng
            </span>
            <span
              className={`text-xs font-mono font-semibold ${
                isBefore && isPoisonActive
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-800 dark:text-slate-200'
              }`}
            >
              {impactedScope}
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-white/95 dark:bg-[#0B101D]/95 border border-slate-200 dark:border-slate-800">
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
              {quarantineAudit}
            </span>
          </div>

          <div className="rounded-lg px-3 py-2.5 bg-white/95 dark:bg-[#0B101D]/95 border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Tín hiệu JetStream
            </span>
            <span className="text-xs font-mono font-semibold text-cyan-700 dark:text-cyan-400">
              {jetstreamSignal}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Unified Extensible Dispatcher (works for Section 4 + Slide Q&A Popover)    */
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
    default:
      return null;
  }
};
