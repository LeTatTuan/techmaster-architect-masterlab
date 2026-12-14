/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ApprovedDecisionItem,
  ContentTopicId,
  FullTopicData,
  SectionId,
  TopicId,
} from '../../types/architecture';
import { cachingModule } from '../../modules/caching';
import { grpcModule } from '../../modules/grpc';
import { sagaModule } from '../../modules/saga';
import { outboxModule } from '../../modules/outbox';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  ClipboardCheck,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

interface CheatsheetPillarMeta {
  id: ContentTopicId;
  code: string;
  title: string;
  summary: string;
  folderFill: string;
  folderStroke: string;
  mod: FullTopicData;
}

const PILLAR_SHEETS: CheatsheetPillarMeta[] = [
  {
    id: 'caching',
    code: 'PILLAR 01',
    title: 'Caching & RESP3 Tracking',
    summary: 'In-process LRU RAM, RESP3 Push Invalidation, BCAST mode và chống Stampede.',
    folderFill: 'var(--folder-blue-fill)',
    folderStroke: 'var(--folder-blue-stroke)',
    mod: cachingModule,
  },
  {
    id: 'grpc',
    code: 'PILLAR 02',
    title: 'gRPC & HTTP/2 Topology',
    summary: 'Binary Protobuf framing, HTTP/2 multiplexing, Envoy transcoding và Deadlines.',
    folderFill: 'var(--folder-violet-fill)',
    folderStroke: 'var(--folder-violet-stroke)',
    mod: grpcModule,
  },
  {
    id: 'saga',
    code: 'PILLAR 03',
    title: 'Distributed Saga Pattern',
    summary: 'Orchestration vs Choreography, Pivot transaction và Compensating rollback.',
    folderFill: 'var(--folder-green-fill)',
    folderStroke: 'var(--folder-green-stroke)',
    mod: sagaModule,
  },
  {
    id: 'outbox',
    code: 'PILLAR 04',
    title: 'Transactional Outbox & NATS',
    summary: 'Atomic TX, SKIP LOCKED, Lease + Fencing Token, Consumer Inbox 90d & Quarantine.',
    folderFill: 'var(--folder-orange-fill)',
    folderStroke: 'var(--folder-orange-stroke)',
    mod: outboxModule,
  },
];

type DecisionGroupFilter = 'all' | ApprovedDecisionItem['group'];

export interface CheatsheetsHubProps {
  detailId: string | null;
  onSelectDetail: (detailId: string | null) => void;
  onSeeInLearn: (topicId: TopicId, sectionId: SectionId) => void;
}

export const CheatsheetsHub: React.FC<CheatsheetsHubProps> = ({
  detailId,
  onSelectDetail,
  onSeeInLearn,
}) => {
  const [decisionFilter, setDecisionFilter] = useState<DecisionGroupFilter>('all');

  // --- Aggregate Sheet 1: 19 Approved Decisions & 15 Invariants ---
  if (detailId === 'decisions-invariants') {
    const decisions = outboxModule.evolution.approvedDecisions ?? [];
    const invariants = outboxModule.mentalModel.invariants;
    const filtered =
      decisionFilter === 'all'
        ? decisions
        : decisions.filter((d) => d.group === decisionFilter);

    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-7 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectDetail(null)}
            className="tactile-ghost px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Tất cả Tờ Tra cứu</span>
          </button>
          <button
            type="button"
            onClick={() => onSeeInLearn('outbox', 'evolution')}
            className="tactile-see cursor-pointer"
          >
            <Play className="w-3 h-3" />
            <span>See it · Outbox Deep Dive</span>
          </button>
        </div>

        <header className="space-y-2 pb-4 border-b border-[var(--line-strong)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tactile-tag tactile-tag--sand font-mono">
              {decisions.length} Approved Decisions
            </span>
            <span className="tactile-tag tactile-tag--mint font-mono">
              {invariants.length} Non-Negotiable Invariants
            </span>
          </div>
          <h1 className="text-[24px] sm:text-[28px] font-extrabold text-[var(--ink)] tracking-[-0.02em] leading-[1.2]">
            Sổ Quyết Định (D01–D19) &amp; 15 Nguyên Tắc Bất Biến
          </h1>
          <p className="subtitle text-[13.5px] text-[var(--muted)] max-w-3xl leading-[1.65]">
            Bản tra cứu nhanh mọi quyết định đã chốt cho kiến trúc Transactional Outbox + NATS
            JetStream. (Topics 20–32 vẫn giữ trạng thái NOT STARTED trong Lộ trình.)
          </p>
        </header>

        {/* 15 Invariants Bento Card */}
        <section className="tactile-sheet p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-extrabold text-[var(--ink)] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[var(--green-ink)]" />
              <span>15 Nguyên tắc Bất biến (Invariants)</span>
            </h2>
            <button
              type="button"
              onClick={() => onSeeInLearn('outbox', 'code_lab_quiz')}
              className="tactile-see cursor-pointer"
            >
              <Play className="w-2.5 h-2.5" />
              <span>See it ▶</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {invariants.map((inv, idx) => (
              <div
                key={idx}
                className="tactile-card bg-[var(--paper-2)] px-3.5 py-2.5 flex items-start gap-2.5 text-[12.5px] text-[var(--ink-2)] leading-[1.55]"
              >
                <span className="font-mono font-extrabold text-[var(--green-ink)] tabular-nums shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{inv}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 19 Approved Decisions Filter + Bento Grid */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[16px] font-extrabold text-[var(--ink)] flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-[var(--amber-ink)]" />
              <span>19 Approved Decisions (D01–D19)</span>
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['all', 'Tất cả'],
                  ['architecture', '01–05 Nền tảng'],
                  ['outbox_publisher', '06–10 Outbox'],
                  ['schema_nats', '11–13 Schema'],
                  ['consumer_lifecycle', '14–19 Consumer'],
                ] as [DecisionGroupFilter, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDecisionFilter(id)}
                  className={
                    decisionFilter === id
                      ? 'tactile-pop px-3 py-1 text-xs cursor-pointer'
                      : 'tactile-ghost px-3 py-1 text-xs cursor-pointer'
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filtered.map((dec) => (
              <div key={dec.code} className="tactile-card p-4 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-extrabold text-[var(--amber-ink)]">
                      {dec.code}
                    </span>
                    <span className="tactile-tag tactile-tag--mint font-mono text-[10px]">
                      APPROVED
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[var(--ink)] leading-snug">
                    {dec.title}
                  </h3>
                  <p className="font-mono text-[11.5px] text-[var(--green-ink)] leading-relaxed">
                    {dec.choice}
                  </p>
                  <div className="cs-kv pt-1">
                    {dec.keyRules.map((rule, rIdx) => (
                      <div key={rIdx} className="text-xs text-[var(--ink-2)] leading-[1.55] flex gap-2">
                        <span className="font-mono text-[var(--muted-2)]">·</span>
                        <span>{rule}</span>
                      </div>
                    ))}
                  </div>
                </div>
                {dec.caveat && (
                  <div className="pt-2 border-t border-[var(--line)] text-[11.5px] text-[var(--amber-ink)]">
                    <strong>Lưu ý: </strong>
                    {dec.caveat}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  // --- Aggregate Sheet 2: Failure Scenarios & Comparison Matrices ---
  if (detailId === 'failures-compare') {
    const matrices = outboxModule.evolution.failureMatrices ?? [];

    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-7 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectDetail(null)}
            className="tactile-ghost px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Tất cả Tờ Tra cứu</span>
          </button>
          <button
            type="button"
            onClick={() => onSeeInLearn('outbox-v2', 'evolution')}
            className="tactile-see cursor-pointer"
          >
            <Play className="w-3 h-3" />
            <span>See it · Mô phỏng Lỗi GĐ 0→5</span>
          </button>
        </div>

        <header className="space-y-2 pb-4 border-b border-[var(--line-strong)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tactile-tag tactile-tag--red font-mono">10 Failure Scenarios</span>
            <span className="tactile-tag tactile-tag--violet font-mono">4 Bảng So sánh</span>
          </div>
          <h1 className="text-[24px] sm:text-[28px] font-extrabold text-[var(--ink)] tracking-[-0.02em] leading-[1.2]">
            Ma trận Kịch bản Lỗi &amp; So sánh Trade-off
          </h1>
          <p className="subtitle text-[13.5px] text-[var(--muted)] max-w-3xl leading-[1.65]">
            Tra cứu nhanh cách hệ thống xử lý 10 điểm lỗi cốt lõi ở Publisher/Consumer và ma trận
            so sánh các phương án thay thế trên cả 4 trụ cột.
          </p>
        </header>

        {/* Failure Matrices */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {matrices.map((grp, idx) => (
            <div key={idx} className="tactile-card overflow-hidden">
              <div className="px-4 py-3 bg-[var(--paper-2)] border-b border-[var(--line)] flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-[var(--ink)]">{grp.title}</h2>
                <span className="font-mono text-[11px] text-[var(--muted)]">{grp.subtitle}</span>
              </div>
              <div className="p-4 cs-kv">
                {grp.rows.map((r, rIdx) => (
                  <div key={rIdx} className="pb-2.5 border-b border-dashed border-[var(--line)] last:border-b-0 last:pb-0 space-y-1">
                    <div className="font-mono text-xs font-bold text-[var(--red-ink)]">
                      {r.failurePoint}
                    </div>
                    <div className="text-xs text-[var(--ink-2)] leading-[1.58]">
                      {r.expectedResult}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Comparison Tables across all 4 base pillars */}
        <div className="space-y-4">
          {PILLAR_SHEETS.map((sheet) => (
            <div key={sheet.id} className="tactile-card overflow-hidden">
              <div className="px-4 py-3 bg-[var(--paper-2)] border-b border-[var(--line)] flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-[var(--ink)]">
                  So sánh phương án · {sheet.title}
                </h2>
                <button
                  type="button"
                  onClick={() => onSeeInLearn(sheet.id, 'evolution')}
                  className="tactile-see cursor-pointer"
                >
                  <Play className="w-2.5 h-2.5" />
                  <span>See it ▶</span>
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="cs-table--vs">
                  <thead>
                    <tr>
                      <th>Giải pháp</th>
                      {sheet.mod.evolution.comparisonMatrix.dimensions.slice(0, 2).map((d, i) => (
                        <th key={i}>{d}</th>
                      ))}
                      <th>Nhận định Kiến trúc</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sheet.mod.evolution.comparisonMatrix.solutions.map((sol, sIdx) => (
                      <tr key={sIdx}>
                        <td data-label="Giải pháp" className="font-bold text-[var(--ink)]">
                          {sol.name}
                          {sol.isRecommended && (
                            <span className="ml-1.5 tactile-tag tactile-tag--mint font-mono text-[10px]">
                              Chuẩn
                            </span>
                          )}
                        </td>
                        <td
                          data-label={sheet.mod.evolution.comparisonMatrix.dimensions[0]}
                          className="font-mono text-xs"
                        >
                          {sol.values[0]}
                        </td>
                        <td
                          data-label={sheet.mod.evolution.comparisonMatrix.dimensions[1]}
                          className="font-mono text-xs"
                        >
                          {sol.values[1]}
                        </td>
                        <td data-label="Nhận định" className="text-xs text-[var(--ink-2)]">
                          {sol.verdict}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // --- Pillar Detail Sheet (Bento Cards + .cs-kv + .cs-table--vs) ---
  const activePillar = PILLAR_SHEETS.find((s) => s.id === detailId);
  if (activePillar) {
    const mod = activePillar.mod;

    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-7 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectDetail(null)}
            className="tactile-ghost px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Tất cả Tờ Tra cứu</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSeeInLearn(activePillar.id, 'glossary')}
              className="tactile-see cursor-pointer"
            >
              <Play className="w-3 h-3" />
              <span>See it · Từ điển đầy đủ</span>
            </button>
            <button
              type="button"
              onClick={() => onSeeInLearn(activePillar.id, 'primitives')}
              className="tactile-see cursor-pointer"
            >
              <Play className="w-3 h-3" />
              <span>See it · Sơ đồ sống</span>
            </button>
          </div>
        </div>

        <header className="space-y-2 pb-4 border-b border-[var(--line-strong)]">
          <span className="tactile-tag tactile-tag--violet font-mono">{activePillar.code}</span>
          <h1 className="text-[24px] sm:text-[28px] font-extrabold text-[var(--ink)] tracking-[-0.02em] leading-[1.2]">
            Cheatsheet · {activePillar.title}
          </h1>
          <p className="subtitle text-[13.5px] text-[var(--muted)] max-w-3xl leading-[1.65]">
            {mod.mentalModel.oneSentenceTruth}
          </p>
        </header>

        {/* Bento Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Card 1 (Span 2): Dotted Leader Glossary Quick-Ref (.cs-kv) */}
          <div className="tactile-card p-5 lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15.5px] font-extrabold text-[var(--ink)] flex items-center gap-2">
                <BookMarked className="w-4 h-4 text-[var(--green-ink)]" />
                <span>Thuật ngữ cốt lõi ({mod.glossary.length})</span>
              </h2>
              <button
                type="button"
                onClick={() => onSeeInLearn(activePillar.id, 'glossary')}
                className="tactile-see cursor-pointer"
              >
                <Play className="w-2.5 h-2.5" />
                <span>See it ▶</span>
              </button>
            </div>
            <div className="cs-kv">
              {mod.glossary.map((kw) => (
                <div key={kw.id} className="cs-kv__row">
                  <span className="cs-kv__key">{kw.term}</span>
                  <span className="cs-kv__dots" aria-hidden="true" />
                  <span className="cs-kv__val text-[11px]">{kw.category}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Card 2: Invariants & Core Principle */}
          <div className="tactile-card bg-[var(--paper-2)] p-5 space-y-3">
            <span className="tactile-chapter tactile-chapter--green">Nguyên lý bất biến</span>
            <h2 className="text-[15px] font-extrabold text-[var(--ink)] leading-snug">
              &ldquo;{mod.mentalModel.mattPocockPrinciple}&rdquo;
            </h2>
            <ul className="space-y-2 pt-1">
              {mod.mentalModel.invariants.slice(0, 6).map((inv, idx) => (
                <li
                  key={idx}
                  className="text-xs text-[var(--ink-2)] leading-[1.58] flex items-start gap-2"
                >
                  <span className="font-mono font-bold text-[var(--green-ink)] shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span>{inv}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Card 3 (Span 3): Comparison Table (.cs-table--vs) */}
          <div className="tactile-card lg:col-span-3 overflow-hidden">
            <div className="px-5 py-3.5 bg-[var(--paper-2)] border-b border-[var(--line)] flex items-center justify-between gap-2">
              <h2 className="text-[15.5px] font-extrabold text-[var(--ink)] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--amber-ink)]" />
                <span>Bảng so sánh các phương án ({mod.evolution.comparisonMatrix.solutions.length})</span>
              </h2>
              <button
                type="button"
                onClick={() => onSeeInLearn(activePillar.id, 'evolution')}
                className="tactile-see cursor-pointer"
              >
                <Play className="w-2.5 h-2.5" />
                <span>See it ▶</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="cs-table--vs">
                <thead>
                  <tr>
                    <th>Giải pháp</th>
                    {mod.evolution.comparisonMatrix.dimensions.slice(0, 2).map((dim, i) => (
                      <th key={i}>{dim}</th>
                    ))}
                    <th>Nhận định Kiến trúc</th>
                  </tr>
                </thead>
                <tbody>
                  {mod.evolution.comparisonMatrix.solutions.map((sol, idx) => (
                    <tr key={idx}>
                      <td data-label="Giải pháp" className="font-bold text-[var(--ink)]">
                        {sol.name}
                      </td>
                      <td
                        data-label={mod.evolution.comparisonMatrix.dimensions[0]}
                        className="font-mono text-xs"
                      >
                        {sol.values[0]}
                      </td>
                      <td
                        data-label={mod.evolution.comparisonMatrix.dimensions[1]}
                        className="font-mono text-xs"
                      >
                        {sol.values[1]}
                      </td>
                      <td data-label="Nhận định" className="text-xs text-[var(--ink-2)]">
                        {sol.verdict}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- Hub Grid View (4 Pillars + 2 Aggregate Reference Sheets) ---
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-7 py-6 space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--line-strong)]">
        <div className="space-y-2">
          <div className="text-[12px] font-mono text-[var(--muted)]">
            MasterLab <span className="text-[var(--muted-2)]">/</span> Tra cứu nhanh
          </div>
          <h1 className="text-[26px] sm:text-[30px] font-extrabold text-[var(--ink)] tracking-[-0.02em] leading-[1.18]">
            Cheatsheets &amp; Bảng Tra cứu Kiến trúc
          </h1>
          <p className="subtitle text-[13.5px] text-[var(--muted)] max-w-2xl leading-[1.65]">
            Tóm tắt cô đọng dạng sổ tay kỹ thuật: thuật ngữ, 19 quyết định đã chốt, 15 bất biến, ma
            trận lỗi và bảng so sánh trade-off — bấm See it ▶ để nhảy thẳng vào mô phỏng.
          </p>
        </div>
        <span className="tactile-tag tactile-tag--violet font-mono shrink-0">6 tờ tra cứu</span>
      </header>

      {/* Aggregate Highlight Sheets */}
      <section className="space-y-3.5">
        <div className="flex items-center gap-2.5">
          <span className="tactile-tile tactile-tile--amber">
            <ClipboardCheck className="w-4 h-4" />
          </span>
          <h2 className="text-[17px] font-extrabold text-[var(--ink)]">
            Tờ tổng hợp chuyên sâu (Decisions · Invariants · Failures)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onSelectDetail('decisions-invariants')}
            className="tactile-card-lift p-5 text-left flex flex-col justify-between gap-4 cursor-pointer"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="tactile-tag tactile-tag--sand font-mono">D01–D19 · 15 Invariants</span>
                <ClipboardCheck className="w-4 h-4 text-[var(--amber-ink)]" />
              </div>
              <h3 className="text-[17px] font-extrabold text-[var(--ink)]">
                19 Approved Decisions &amp; 15 Nguyên tắc Bất biến
              </h3>
              <p className="text-xs text-[var(--muted)] leading-[1.62]">
                Toàn bộ quyết định đã chốt cho Outbox + NATS JetStream, chia 4 nhóm lọc nhanh cùng
                15 điều kiện không được vi phạm.
              </p>
            </div>
            <div className="pt-2.5 border-t border-[var(--line)] flex items-center justify-between text-xs font-mono text-[var(--muted)]">
              <span>Tra cứu chuẩn Production</span>
              <ArrowRight className="w-4 h-4 text-[var(--ink)]" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectDetail('failures-compare')}
            className="tactile-card-lift p-5 text-left flex flex-col justify-between gap-4 cursor-pointer"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="tactile-tag tactile-tag--red font-mono">10 Failure Points · 4 Ma trận</span>
                <ShieldAlert className="w-4 h-4 text-[var(--red-ink)]" />
              </div>
              <h3 className="text-[17px] font-extrabold text-[var(--ink)]">
                Ma trận Lỗi &amp; Bảng So sánh Trade-off
              </h3>
              <p className="text-xs text-[var(--muted)] leading-[1.62]">
                Tổng hợp điểm gãy ở Publisher/Consumer và so sánh trực tiếp các giải pháp thay thế
                của Caching, gRPC, Saga và Outbox.
              </p>
            </div>
            <div className="pt-2.5 border-t border-[var(--line)] flex items-center justify-between text-xs font-mono text-[var(--muted)]">
              <span>Bảng đối chiếu nhanh</span>
              <ArrowRight className="w-4 h-4 text-[var(--ink)]" />
            </div>
          </button>
        </div>
      </section>

      {/* 4 Pillar Reference Sheets */}
      <section className="space-y-3.5">
        <div className="flex items-center gap-2.5">
          <span className="tactile-tile tactile-tile--violet">
            <BookMarked className="w-4 h-4" />
          </span>
          <h2 className="text-[17px] font-extrabold text-[var(--ink)]">
            Tờ tra cứu theo 4 Trụ cột Kiến trúc
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {PILLAR_SHEETS.map((sheet) => (
            <button
              key={sheet.id}
              type="button"
              onClick={() => onSelectDetail(sheet.id)}
              className="tactile-card-lift p-4 text-left flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <svg width="20" height="17" viewBox="0 0 18 16" fill="none" aria-hidden="true">
                    <path
                      d="M1.5 3.5C1.5 2.67 2.17 2 3 2H6.7L8.2 3.8H15C15.83 3.8 16.5 4.47 16.5 5.3V13C16.5 13.83 15.83 14.5 15 14.5H3C2.17 14.5 1.5 13.83 1.5 13V3.5Z"
                      fill={sheet.folderFill}
                      stroke={sheet.folderStroke}
                      strokeWidth="1.4"
                    />
                  </svg>
                  <span className="font-mono text-[10.5px] font-bold text-[var(--muted)]">
                    {sheet.code}
                  </span>
                </div>
                <h3 className="text-[15px] font-extrabold text-[var(--ink)] leading-snug">
                  {sheet.title}
                </h3>
                <p className="text-xs text-[var(--muted)] leading-[1.6]">{sheet.summary}</p>
              </div>
              <div className="pt-2.5 border-t border-[var(--line)] flex items-center justify-between font-mono text-[11px] text-[var(--muted)]">
                <span>{sheet.mod.glossary.length} thuật ngữ</span>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--ink)]" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
