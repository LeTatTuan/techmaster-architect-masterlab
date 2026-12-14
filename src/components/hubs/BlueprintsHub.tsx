/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { ContentTopicId, FullTopicData, SectionId, TopicId } from '../../types/architecture';
import { cachingModule } from '../../modules/caching';
import { grpcModule } from '../../modules/grpc';
import { sagaModule } from '../../modules/saga';
import { outboxModule } from '../../modules/outbox';
import { CaseStudiesSection } from '../sections/CaseStudiesSection';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  DatabaseZap,
  GitFork,
  MailCheck,
  Milestone,
  Network,
  Play,
  Rocket,
  AlertTriangle,
} from 'lucide-react';

interface BlueprintEntry {
  id: ContentTopicId;
  title: string;
  subtitle: string;
  scaleRange: string;
  tileTone: 'blue' | 'violet' | 'green' | 'orange';
  mod: FullTopicData;
}

const BLUEPRINTS: BlueprintEntry[] = [
  {
    id: 'caching',
    title: 'Multi-Tier Caching & RESP3 Tracking',
    subtitle: 'Tăng tốc truy vấn từ DB lên Local LRU RAM + Redis Push Invalidation sub-millisecond.',
    scaleRange: '1K → 500K RPS',
    tileTone: 'blue',
    mod: cachingModule,
  },
  {
    id: 'grpc',
    title: 'Internal gRPC Mesh & Edge Transcoding',
    subtitle: 'Kiến trúc Envoy Edge Gateway kết nối nội bộ HTTP/2 Protobuf multiplexing và Deadline propagation.',
    scaleRange: '5K → 1M RPC/s',
    tileTone: 'violet',
    mod: grpcModule,
  },
  {
    id: 'saga',
    title: 'Distributed Saga Orchestration',
    subtitle: 'Điều phối giao dịch phân tán đa dịch vụ không dùng 2PC với Compensating Transactions.',
    scaleRange: '100 → 100K Tx/s',
    tileTone: 'green',
    mod: sagaModule,
  },
  {
    id: 'outbox',
    title: 'Transactional Outbox + NATS JetStream',
    subtitle: 'Khử triệt để Dual Write với SKIP LOCKED, Lease + Fencing Token, Consumer Inbox 90d & Quarantine.',
    scaleRange: '1 → 4 Phases (D01–D19)',
    tileTone: 'orange',
    mod: outboxModule,
  },
];

function renderIcon(id: ContentTopicId) {
  switch (id) {
    case 'caching':
      return <DatabaseZap className="w-4 h-4" />;
    case 'grpc':
      return <Network className="w-4 h-4" />;
    case 'saga':
      return <GitFork className="w-4 h-4" />;
    case 'outbox':
    default:
      return <MailCheck className="w-4 h-4" />;
  }
}

export interface BlueprintsHubProps {
  detailId: string | null;
  onSelectDetail: (detailId: string | null) => void;
  onSeeInLearn: (topicId: TopicId, sectionId: SectionId) => void;
}

export const BlueprintsHub: React.FC<BlueprintsHubProps> = ({
  detailId,
  onSelectDetail,
  onSeeInLearn,
}) => {
  const active = BLUEPRINTS.find((bp) => bp.id === detailId) || null;
  const [scaleIndex, setScaleIndex] = useState(0);
  const [explorerTab, setExplorerTab] = useState<'roadmap' | 'plan'>('roadmap');

  useEffect(() => {
    setScaleIndex(0);
    setExplorerTab('roadmap');
  }, [detailId]);

  if (active) {
    const hasPlan = Boolean(active.mod.implementationPlan && active.mod.implementationPlan.length > 0);
    const items =
      explorerTab === 'plan' && hasPlan && active.mod.implementationPlan
        ? active.mod.implementationPlan.map((p) => ({
            code: `P${p.phaseNumber}`,
            badge: p.duration,
            title: p.title,
            meta: p.decisionsCovered.join(' · '),
            points: p.deliverables,
            watchOut: p.keyRisk,
            exitCriteria: p.exitCriteria,
          }))
        : active.mod.roadmap.map((lvl) => ({
            code: `L${lvl.levelNumber}`,
            badge: lvl.badge,
            title: lvl.levelName,
            meta: lvl.targetRole,
            points: lvl.objectives,
            watchOut: lvl.interviewChallenge.question,
            exitCriteria: [lvl.interviewChallenge.seniorAnswerKey],
          }));

    const safeIdx = Math.min(scaleIndex, Math.max(0, items.length - 1));
    const currentStop = items[safeIdx];

    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-7 py-6 space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectDetail(null)}
            className="tactile-ghost px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Tất cả Kiến trúc mẫu</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSeeInLearn(active.id, 'case_studies')}
              className="tactile-see cursor-pointer"
            >
              <Play className="w-3 h-3" />
              <span>See it · Case Studies</span>
            </button>
            <button
              type="button"
              onClick={() => onSeeInLearn(active.id, 'roadmap')}
              className="tactile-see cursor-pointer"
            >
              <Play className="w-3 h-3" />
              <span>See it · Lộ trình</span>
            </button>
          </div>
        </div>

        {/* Clean H1 + separate <p class="subtitle"> (avoids designed-to-scale H1 collapse bug) */}
        <header className="space-y-2 pb-5 border-b border-[var(--line-strong)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`tactile-tile tactile-tile--${active.tileTone}`}>
              {renderIcon(active.id)}
            </span>
            <span className="tactile-tag tactile-tag--sand font-mono">{active.scaleRange}</span>
            <span className="tactile-tag tactile-tag--mint font-mono">
              {active.mod.caseStudies.length} Case Studies
            </span>
          </div>
          <h1 className="text-[24px] sm:text-[28px] font-extrabold text-[var(--ink)] tracking-[-0.02em] leading-[1.2]">
            {active.title}
          </h1>
          <p className="subtitle text-[13.5px] text-[var(--muted)] max-w-3xl leading-[1.65]">
            {active.subtitle}
          </p>
        </header>

        {/* Interactive Scale / Phase Explorer (COMPONENTS.md §6.2 .bp-scale) */}
        <section className="tactile-sheet p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Milestone className="w-4 h-4 text-[var(--green-ink)]" />
              <h2 className="text-[17px] font-extrabold text-[var(--ink)]">
                Thanh trượt Tiến hóa &amp; Triển khai thực tế
              </h2>
            </div>

            {hasPlan && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setExplorerTab('roadmap');
                    setScaleIndex(0);
                  }}
                  className={
                    explorerTab === 'roadmap'
                      ? 'tactile-pop px-3 py-1.5 text-xs cursor-pointer'
                      : 'tactile-ghost px-3 py-1.5 text-xs cursor-pointer'
                  }
                >
                  Lộ trình học ({active.mod.roadmap.length} chặng)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExplorerTab('plan');
                    setScaleIndex(0);
                  }}
                  className={
                    explorerTab === 'plan'
                      ? 'tactile-pop px-3 py-1.5 text-xs flex items-center gap-1 cursor-pointer'
                      : 'tactile-ghost px-3 py-1.5 text-xs flex items-center gap-1 cursor-pointer'
                  }
                >
                  <Rocket className="w-3.5 h-3.5" />
                  <span>4-Phase Plan (D01–D19)</span>
                </button>
              </div>
            )}
          </div>

          {/* Horizontal Scale Rail */}
          <div className="tactile-card bg-[var(--paper-2)] p-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setScaleIndex((prev) => Math.max(0, prev - 1))}
              disabled={safeIdx === 0}
              aria-label="Mốc trước"
              className="tactile-ghost w-[34px] h-[34px] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="flex-1 relative py-2">
              <div className="h-[5px] rounded-full bg-[var(--line-rail)] overflow-hidden">
                <div
                  className="h-full bg-[var(--green-2)] transition-[width] duration-300"
                  style={{
                    width:
                      items.length > 1
                        ? `${Math.round((safeIdx / (items.length - 1)) * 100)}%`
                        : '100%',
                  }}
                />
              </div>
              <div
                className="grid mt-2"
                style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
              >
                {items.map((stop, idx) => {
                  const isNow = idx === safeIdx;
                  return (
                    <button
                      key={stop.code}
                      type="button"
                      onClick={() => setScaleIndex(idx)}
                      className="flex flex-col items-center gap-1 cursor-pointer group"
                    >
                      <span
                        className={`w-4 h-4 rounded-full border-[1.5px] transition-transform ${
                          isNow
                            ? 'bg-[var(--green)] border-[var(--stroke-on)] scale-[1.45] shadow-[1px_1.5px_0_var(--drop)]'
                            : idx < safeIdx
                              ? 'bg-[var(--green-done-bg)] border-[var(--stroke-2)]'
                              : 'bg-[var(--card)] border-[var(--line-strong)]'
                        }`}
                      />
                      <span
                        className={`font-mono text-[11px] ${
                          isNow ? 'font-extrabold text-[var(--ink)]' : 'text-[var(--muted)]'
                        }`}
                      >
                        {stop.code}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setScaleIndex((prev) => Math.min(items.length - 1, prev + 1))}
              disabled={safeIdx >= items.length - 1}
              aria-label="Mốc tiếp theo"
              className="tactile-ghost w-[34px] h-[34px] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Active Scale / Phase Detail */}
          {currentStop && (
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-4">
              <div className="tactile-card bg-[var(--card)] p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="tactile-chapter tactile-chapter--green">{currentStop.code}</span>
                  <span className="tactile-tag tactile-tag--sand font-mono">
                    {currentStop.badge}
                  </span>
                  <span className="text-xs font-mono text-[var(--muted)]">{currentStop.meta}</span>
                </div>
                <h3 className="text-[17px] font-extrabold text-[var(--ink)]">
                  {currentStop.title}
                </h3>
                <ul className="space-y-2">
                  {currentStop.points.map((pt, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-[13px] text-[var(--ink-2)] leading-[1.6]"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[var(--green-ink)] shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3">
                <div className="tactile-callout tactile-callout--next">
                  <span className="w-7 h-7 rounded-[8px] border-[1.3px] border-[var(--stroke-2)] bg-[var(--surface-elevated)] flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-3.5 h-3.5 text-[var(--amber-ink)]" />
                  </span>
                  <div className="space-y-1">
                    <div className="text-[10px] font-extrabold uppercase tracking-[0.07em] text-[var(--amber-ink)]">
                      {explorerTab === 'plan' ? 'Rủi ro cốt lõi cần chặn' : 'Câu hỏi phỏng vấn Senior'}
                    </div>
                    <p className="text-[12.5px] text-[var(--ink-2)] leading-[1.58]">
                      {currentStop.watchOut}
                    </p>
                  </div>
                </div>

                <div className="tactile-callout tactile-callout--tip">
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-extrabold uppercase tracking-[0.07em] text-[var(--green-ink)]">
                      {explorerTab === 'plan' ? 'Tiêu chí hoàn thành (Exit Criteria)' : 'Định hướng trả lời chuẩn'}
                    </div>
                    {currentStop.exitCriteria.map((ec, i) => (
                      <p key={i} className="text-[12.5px] text-[var(--ink-2)] leading-[1.58]">
                        {ec}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Production Case Studies */}
        <section className="space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="tactile-tile tactile-tile--sand">
              <Briefcase className="w-4 h-4" />
            </span>
            <h2 className="text-[17px] font-extrabold text-[var(--ink)]">
              Case Studies Thực chiến &amp; Counterexamples
            </h2>
          </div>
          <CaseStudiesSection caseStudies={active.mod.caseStudies} />
        </section>
      </div>
    );
  }

  // --- Hub Grid View ---
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-7 py-6 space-y-7">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--line-strong)]">
        <div className="space-y-2">
          <div className="text-[12px] font-mono text-[var(--muted)]">
            MasterLab <span className="text-[var(--muted-2)]">/</span> Kiến trúc mẫu
          </div>
          <h1 className="text-[26px] sm:text-[30px] font-extrabold text-[var(--ink)] tracking-[-0.02em] leading-[1.18]">
            Kiến trúc mẫu &amp; Case Studies Production
          </h1>
          <p className="subtitle text-[13.5px] text-[var(--muted)] max-w-2xl leading-[1.65]">
            Khám phá 4 bản thiết kế hệ thống hoàn chỉnh theo từng mốc quy mô, kết hợp Case Studies
            thực chiến và lộ trình triển khai từng giai đoạn.
          </p>
        </div>
        <span className="tactile-tag tactile-tag--sand font-mono shrink-0">
          4 Blueprints · Scale Explorer
        </span>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {BLUEPRINTS.map((bp) => (
          <button
            key={bp.id}
            type="button"
            onClick={() => onSelectDetail(bp.id)}
            className="tactile-card-lift p-5 text-left flex flex-col justify-between gap-5 cursor-pointer"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className={`tactile-tile tactile-tile--${bp.tileTone}`}>
                  {renderIcon(bp.id)}
                </span>
                <span className="tactile-tag font-mono text-[11px]">{bp.scaleRange}</span>
              </div>
              <h2 className="text-[18px] font-extrabold text-[var(--ink)] leading-snug">
                {bp.title}
              </h2>
              <p className="text-[13px] text-[var(--muted)] leading-[1.62]">{bp.subtitle}</p>
            </div>

            <div className="pt-3 border-t border-[var(--line)] flex items-center justify-between gap-3">
              {/* Growing Scale Dots Indicator (.bp-tile__range) */}
              <div className="flex items-center gap-2.5">
                <span className="bp-tile__range" aria-hidden="true">
                  {[5, 6.5, 8, 9.5, 11].map((sz) => (
                    <span
                      key={sz}
                      className="bp-tile__dot"
                      style={{ width: `${sz}px`, height: `${sz}px` }}
                    />
                  ))}
                </span>
                <span className="font-mono text-[11px] text-[var(--muted)]">
                  {bp.mod.caseStudies.length} case · {bp.mod.roadmap.length} chặng
                </span>
              </div>
              <ArrowRight className="w-4 h-4 text-[var(--ink)] shrink-0" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
