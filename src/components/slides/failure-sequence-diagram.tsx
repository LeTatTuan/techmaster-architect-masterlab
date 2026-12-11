/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Step-through sequence diagram for a Dual Write failure, drawn to the diagram-design
 * sequence grammar (.skills/diagram-design/references/type-sequence.md): dashed lifelines,
 * 8px activation bars, dashed + filled returns, dashed + open async heads, one ALT frame.
 */

import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, ListChecks, RotateCcw } from 'lucide-react';
import { TalkSequenceDiagram, TalkSequenceMessage } from '../../types/architecture';
import { DiagramViewport } from '../diagrams/DiagramViewport';
import {
  DiagramToneKey,
  MONO_FONT,
  SANS_FONT,
  TalkDiagramPalette,
  getTalkDiagramPalette,
  monoTextWidth,
} from './talk-diagram-palette';
import { TactileSvgStageBackdrop } from './tactile-svg-stage-backdrop';

const CANVAS_WIDTH = 840;
const PADDING_X = 88;
const ACTOR_Y = 16;
const ACTOR_WIDTH = 140;
const ACTOR_HEIGHT = 40;
const HEADER_BOTTOM = ACTOR_Y + ACTOR_HEIGHT;
const ROW_GAP = 46;
const FRAGMENT_HEADER_SPACE = 36;
const ALT_DIVIDER_SPACE = 32;
const LEGEND_HEIGHT = 40;
const LABEL_FONT_SIZE = 11;
const GUARD_FONT_SIZE = 9;
const HALF_ACTIVATION = 4;

const CONTROL_BUTTON =
  'px-3 py-1.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--green-3)]';
const CONTROL_SECONDARY = `${CONTROL_BUTTON} tactile-ghost`;
const CONTROL_PRIMARY = `${CONTROL_BUTTON} tactile-pop`;

function resolveLifelineToneKey(lifelineId: string): DiagramToneKey {
  const id = lifelineId.toLowerCase();
  if (id.includes('client') || id.includes('user')) return 'slab';
  if (id.includes('order') || id.includes('api') || id.includes('svc')) return 'blue';
  if (id.includes('db') || id.includes('postgres') || id.includes('outbox')) return 'purple';
  if (id.includes('relay') || id.includes('worker')) return 'yellow';
  if (id.includes('broker') || id.includes('nats') || id.includes('kafka')) return 'orange';
  if (id.includes('inventory') || id.includes('consumer') || id.includes('inbox')) return 'green';
  return 'slab';
}

interface MessageStyle {
  color: string;
  dash?: string;
  marker: string;
}

function resolveMessageStyle(
  message: TalkSequenceMessage,
  isCurrent: boolean,
  slug: string,
  palette: TalkDiagramPalette,
): MessageStyle {
  if (message.kind === 'failure')
    return {
      color: palette.danger,
      dash: '4 3',
      marker: `url(#${slug}-arrow-danger)`,
    };
  if (message.headline) {
    return message.kind === 'async'
      ? {
          color: palette.success,
          dash: '5 4',
          marker: `url(#${slug}-open-success)`,
        }
      : { color: palette.success, marker: `url(#${slug}-arrow-success)` };
  }
  const color = isCurrent ? palette.link : palette.muted;
  const tone = isCurrent ? 'link' : 'muted';
  if (message.kind === 'return') return { color, dash: '4 3', marker: `url(#${slug}-arrow-${tone})` };
  if (message.kind === 'async') return { color, dash: '5 4', marker: `url(#${slug}-open-${tone})` };
  return { color, marker: `url(#${slug}-arrow-${tone})` };
}

export const FailureSequenceDiagram: React.FC<{
  sequence: TalkSequenceDiagram;
  isDark: boolean;
  /** Rendered at the start of the control row, e.g. the slide's tab bar, to keep the diagram above the fold. */
  leadingControls?: React.ReactNode;
}> = ({ sequence, isDark, leadingControls }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [focusLens, setFocusLens] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  const palette = useMemo(() => getTalkDiagramPalette(isDark), [isDark]);
  const { lifelines, messages, fragment } = sequence;
  const slug = `talk-seq-${sequence.id}`;
  const lastStep = messages.length - 1;
  const currentMessage = messages[currentStep];

  const lifelineGap = lifelines.length > 1 ? (CANVAS_WIDTH - PADDING_X * 2) / (lifelines.length - 1) : 0;
  const lifelineX = useMemo(() => {
    const positions: Record<string, number> = {};
    lifelines.forEach((lifeline, idx) => {
      positions[lifeline.id] = Math.round(PADDING_X + idx * lifelineGap);
    });
    return positions;
  }, [lifelines, lifelineGap]);

  const { messageY, contentBottom } = useMemo(() => {
    const ys: number[] = [];
    let cursor = HEADER_BOTTOM + 38;
    messages.forEach((_, idx) => {
      if (fragment?.fromIndex === idx) cursor += FRAGMENT_HEADER_SPACE;
      if (fragment?.dividerAfterIndex !== undefined && fragment.dividerAfterIndex + 1 === idx) {
        cursor += ALT_DIVIDER_SPACE;
      }
      ys.push(cursor);
      cursor += ROW_GAP;
    });
    return { messageY: ys, contentBottom: cursor };
  }, [messages, fragment]);

  const canvasHeight = contentBottom + LEGEND_HEIGHT;

  // When the walk-through reaches the ALT "else" region, the happy-path region did not happen in this timeline.
  const isInElseRegion =
    fragment?.dividerAfterIndex !== undefined &&
    currentStep > fragment.dividerAfterIndex &&
    currentStep <= fragment.toIndex;
  const isSkippedHappyPath = (idx: number) =>
    isInElseRegion &&
    fragment !== undefined &&
    fragment.dividerAfterIndex !== undefined &&
    idx >= fragment.fromIndex &&
    idx <= fragment.dividerAfterIndex;

  const activeLifelines = new Set(currentMessage ? [currentMessage.from, currentMessage.to] : []);
  const isFailureStep = currentMessage?.kind === 'failure';

  const renderFragment = () => {
    if (!fragment) return null;
    const xs = fragment.lifelineIds.map((id) => lifelineX[id]).filter((x): x is number => x !== undefined);
    if (xs.length === 0) return null;
    const left = Math.min(...xs) - 30;
    const right = Math.max(...xs) + 30;
    const top = messageY[fragment.fromIndex] - 52;
    const bottom = messageY[fragment.toIndex] + 20;
    const dividerY = fragment.dividerAfterIndex !== undefined ? messageY[fragment.dividerAfterIndex] + 28 : null;
    const isActive = currentStep >= fragment.fromIndex && currentStep <= fragment.toIndex;
    const dimmed = focusLens && !isActive;

    const guardW = monoTextWidth(fragment.guard, GUARD_FONT_SIZE) + 12;
    const elseGuardW = fragment.elseGuard ? monoTextWidth(fragment.elseGuard, GUARD_FONT_SIZE) + 12 : 0;

    return (
      <g opacity={dimmed ? 0.25 : 1} data-focus-dim={dimmed ? 'true' : undefined}>
        <rect
          x={left}
          y={top}
          width={right - left}
          height={bottom - top}
          rx="6"
          fill={palette.frameFill}
          fillOpacity="0.72"
          stroke={palette.frameStroke}
          strokeWidth="1.2"
        />
        <rect
          x={left}
          y={top}
          width="42"
          height="17"
          rx="3"
          fill={palette.tones.yellow.badgeBg}
          stroke={palette.tones.yellow.stroke}
          strokeWidth="1.1"
        />
        <text
          x={left + 21}
          y={top + 12}
          textAnchor="middle"
          fill={palette.tones.yellow.ink}
          fontSize="8.5"
          fontWeight="700"
          fontFamily={MONO_FONT}
          letterSpacing="0.12em"
        >
          {fragment.operator}
        </text>
        <rect x={left + 46} y={top + 2} width={guardW} height="14" rx="2" fill={palette.paper} />
        <text
          x={left + 50}
          y={top + 12}
          fill={palette.ink}
          fontSize={GUARD_FONT_SIZE}
          fontWeight="600"
          fontFamily={SANS_FONT}
        >
          {fragment.guard}
        </text>
        {dividerY !== null && (
          <>
            <line
              x1={left + 8}
              y1={dividerY}
              x2={right - 8}
              y2={dividerY}
              stroke={palette.frameStroke}
              strokeWidth="1.1"
              strokeDasharray="4 3"
            />
            {fragment.elseGuard && (
              <>
                <rect
                  x={left + 10}
                  y={dividerY + 4}
                  width={elseGuardW}
                  height="15"
                  rx="3"
                  fill={palette.tones.red.fill}
                  stroke={palette.tones.red.stroke}
                  strokeOpacity="0.45"
                  strokeWidth="0.9"
                />
                <text
                  x={left + 15}
                  y={dividerY + 14.5}
                  fill={palette.tones.red.ink}
                  fontSize={GUARD_FONT_SIZE}
                  fontWeight="700"
                  fontFamily={SANS_FONT}
                >
                  {fragment.elseGuard}
                </text>
              </>
            )}
          </>
        )}
      </g>
    );
  };

  const renderMessage = (message: TalkSequenceMessage, idx: number) => {
    const y = messageY[idx];
    const fromX = lifelineX[message.from] ?? PADDING_X;
    const toX = lifelineX[message.to] ?? PADDING_X;
    const direction = fromX <= toX ? 1 : -1;
    const isCurrent = idx === currentStep;
    const isFuture = idx > currentStep;
    const style = resolveMessageStyle(message, isCurrent, slug, palette);
    const startX = fromX + direction * HALF_ACTIVATION;
    const endX = toX - direction * (HALF_ACTIVATION + 2);

    // Label sits over the first gap from the sender so it never covers another lifeline.
    const labelX = Math.round(fromX + (direction * Math.min(Math.abs(toX - fromX), lifelineGap)) / 2);
    const fullLabel = `${idx + 1}. ${message.label}`;
    const labelWidth = monoTextWidth(fullLabel, LABEL_FONT_SIZE) + 14;

    let opacity = 1;
    if (isFuture) opacity = 0.14;
    else if (isSkippedHappyPath(idx)) opacity = 0.3;
    else if (focusLens && !isCurrent) opacity = 0.22;

    return (
      <g
        key={message.id}
        data-interactive="true"
        onClick={() => setCurrentStep(idx)}
        opacity={opacity}
        data-focus-dim={opacity < 1 ? 'true' : undefined}
        style={{ cursor: 'pointer', transition: 'opacity 180ms ease' }}
      >
        {isCurrent && (
          <rect
            x="16"
            y={y - 30}
            width={CANVAS_WIDTH - 32}
            height="44"
            rx="6"
            fill={message.kind === 'failure' ? palette.dangerWash : palette.rowActiveFill}
            stroke={message.kind === 'failure' ? palette.danger : palette.rowActiveStroke}
            strokeOpacity={message.kind === 'failure' ? 0.45 : 1}
            strokeWidth="1"
            data-viewer-only="true"
          />
        )}
        <rect
          x={fromX - HALF_ACTIVATION}
          y={y - 12}
          width="8"
          height="24"
          rx="1.5"
          fill={palette.activationFill}
          stroke={palette.muted}
          strokeWidth="0.8"
        />
        {message.kind !== 'failure' && (
          <rect
            x={toX - HALF_ACTIVATION}
            y={y - 12}
            width="8"
            height="24"
            rx="1.5"
            fill={palette.activationFill}
            stroke={palette.muted}
            strokeWidth="0.8"
          />
        )}
        <line
          x1={startX}
          y1={y}
          x2={endX}
          y2={y}
          stroke={style.color}
          strokeWidth={isCurrent ? 2.2 : 1.4}
          strokeDasharray={style.dash}
          markerEnd={style.marker}
        />
        {isCurrent && (
          <circle
            r="4"
            cy={y}
            fill={style.color}
            stroke={palette.paper}
            strokeWidth="1.2"
            aria-hidden="true"
            data-viewer-only="true"
            className="motion-reduce:hidden"
          >
            <animate attributeName="cx" from={startX} to={endX} dur="1.4s" repeatCount="indefinite" />
          </circle>
        )}
        <rect
          x={labelX - labelWidth / 2}
          y={y - 25}
          width={labelWidth}
          height="17"
          rx="3"
          fill={palette.paper}
          stroke={palette.rule}
          strokeWidth="0.7"
        />
        <text
          x={labelX}
          y={y - 13}
          textAnchor="middle"
          fill={message.kind === 'failure' ? palette.danger : isCurrent ? palette.ink : palette.muted}
          fontSize={LABEL_FONT_SIZE}
          fontWeight={isCurrent || message.kind === 'failure' ? 700 : 600}
          fontFamily={MONO_FONT}
        >
          {fullLabel}
        </text>
      </g>
    );
  };

  const renderActor = (lifelineId: string, label: string, sublabel: string) => {
    const centerX = lifelineX[lifelineId];
    const boxX = Math.round(centerX - ACTOR_WIDTH / 2);
    const isActive = activeLifelines.has(lifelineId);
    const tone =
      isActive && isFailureStep ? palette.tones.red : palette.tones[resolveLifelineToneKey(lifelineId)];
    const dimmed = focusLens && !isActive;
    return (
      <g key={`actor-${lifelineId}`} opacity={dimmed ? 0.25 : 1} data-focus-dim={dimmed ? 'true' : undefined}>
        <rect
          x={boxX}
          y={ACTOR_Y}
          width={ACTOR_WIDTH}
          height={ACTOR_HEIGHT}
          rx="6"
          transform="translate(2 3)"
          fill={palette.dropShadow}
          opacity={palette.dropShadowOpacity}
        />
        <rect
          x={boxX}
          y={ACTOR_Y}
          width={ACTOR_WIDTH}
          height={ACTOR_HEIGHT}
          rx="6"
          fill={tone.fill}
          stroke={isActive ? (isFailureStep ? palette.tones.red.stroke : palette.inkStrokeOn) : tone.stroke}
          strokeWidth={isActive ? 2.1 : 1.8}
        />
        <text
          x={centerX}
          y={ACTOR_Y + 18}
          textAnchor="middle"
          fill={palette.ink}
          fontSize="12.5"
          fontWeight="700"
          fontFamily={SANS_FONT}
        >
          {label}
        </text>
        <text
          x={centerX}
          y={ACTOR_Y + 32}
          textAnchor="middle"
          fill={tone.ink}
          fontSize="9.5"
          fontWeight="600"
          fontFamily={SANS_FONT}
        >
          {sublabel}
        </text>
      </g>
    );
  };

  const legendItems: {
    label: string;
    color: string;
    dash?: string;
    marker: string;
  }[] = [
    { label: 'Gọi', color: palette.muted, marker: `url(#${slug}-arrow-muted)` },
    {
      label: 'Trả về',
      color: palette.muted,
      dash: '4 3',
      marker: `url(#${slug}-arrow-muted)`,
    },
    {
      label: 'Bất đồng bộ',
      color: palette.muted,
      dash: '5 4',
      marker: `url(#${slug}-open-muted)`,
    },
    {
      label: 'Lỗi / không xảy ra',
      color: palette.danger,
      dash: '4 3',
      marker: `url(#${slug}-arrow-danger)`,
    },
  ];

  const filledMarker = (id: string, color: string) => (
    <marker id={`${slug}-${id}`} markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
      <polygon points="0 0, 8 3, 0 6" fill={color} />
    </marker>
  );
  const openMarker = (id: string, color: string) => (
    <marker id={`${slug}-${id}`} markerWidth="9" markerHeight="7" refX="8" refY="3.5" orient="auto">
      <polyline points="1 1, 8 3.5, 1 6" fill="none" stroke={color} strokeWidth="1.3" strokeLinejoin="round" />
    </marker>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {leadingControls}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            className={CONTROL_SECONDARY}
            onClick={() => setCurrentStep((step) => Math.max(0, step - 1))}
            disabled={currentStep === 0}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Trước</span>
          </button>
          <button
            type="button"
            className={CONTROL_PRIMARY}
            onClick={() => setCurrentStep((step) => Math.min(lastStep, step + 1))}
            disabled={currentStep === lastStep}
          >
            <span>Bước tiếp</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            className={CONTROL_SECONDARY}
            onClick={() => setCurrentStep(0)}
            disabled={currentStep === 0}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Từ đầu</span>
          </button>
          <button
            type="button"
            className={CONTROL_SECONDARY}
            onClick={() => setCurrentStep(lastStep)}
            disabled={currentStep === lastStep}
          >
            <ListChecks className="w-3.5 h-3.5" />
            <span>Xem hết</span>
          </button>
        </div>
      </div>
      <p
        aria-live="polite"
        className={`rounded-xl px-3.5 py-2.5 text-sm leading-relaxed border ${
          isFailureStep
            ? 'bg-[var(--red-tint)] border-[var(--red-border)] text-[var(--ink)]'
            : 'bg-[var(--paper-2)] border-[var(--line)] text-[var(--ink)]'
        }`}
      >
        <span className="font-mono font-bold mr-1.5 text-[var(--ink)]">
          {currentStep + 1}/{messages.length}
        </span>
        {currentMessage?.narration}
        {currentStep === lastStep && (
          <span className="mt-1.5 flex items-start gap-1.5 font-semibold text-[var(--red-ink)]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--red-danger)]" />
            <span>{sequence.outcome}</span>
          </span>
        )}
      </p>

      <DiagramViewport
        title={sequence.title}
        subtitle={`${messages.length} bước · ${lifelines.length} lifelines`}
        exportSlug={slug}
        isDark={isDark}
        focusLens={focusLens}
        onToggleFocusLens={() => setFocusLens((on) => !on)}
        svgRef={svgRef}
        minHeightClass="min-h-[280px]"
        footerLeft="Bấm vào một mũi tên để nhảy tới bước đó · Ctrl+Cuộn để thu phóng"
        footerRight={`Bước ${currentStep + 1} / ${messages.length}`}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${CANVAS_WIDTH} ${canvasHeight}`}
          role="img"
          aria-labelledby={`${slug}-title ${slug}-desc`}
          className="w-full max-w-[900px] h-auto block"
          style={{ maxHeight: 'max(320px, calc(100vh - 440px))' }}
        >
          <title id={`${slug}-title`}>{sequence.title}</title>
          <desc id={`${slug}-desc`}>{sequence.description}</desc>
          <defs>
            {filledMarker('arrow-muted', palette.muted)}
            {filledMarker('arrow-link', palette.link)}
            {filledMarker('arrow-success', palette.success)}
            {filledMarker('arrow-danger', palette.danger)}
            {openMarker('open-muted', palette.muted)}
            {openMarker('open-link', palette.link)}
            {openMarker('open-success', palette.success)}
          </defs>

          <g data-export-bg="true">
            <TactileSvgStageBackdrop idPrefix="fseq" width={CANVAS_WIDTH} height={canvasHeight} palette={palette} />
          </g>

          {lifelines.map((lifeline) => (
            <line
              key={`lifeline-${lifeline.id}`}
              x1={lifelineX[lifeline.id]}
              y1={HEADER_BOTTOM}
              x2={lifelineX[lifeline.id]}
              y2={contentBottom - 16}
              stroke={palette.lifeline}
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          ))}

          {renderFragment()}
          {messages.map(renderMessage)}
          {lifelines.map((lifeline) => renderActor(lifeline.id, lifeline.label, lifeline.sublabel))}

          <g transform={`translate(0, ${contentBottom})`}>
            <rect x="0" y="0" width={CANVAS_WIDTH} height={LEGEND_HEIGHT} fill={palette.paper} fillOpacity="0.86" />
            <line x1="24" y1="0" x2={CANVAS_WIDTH - 24} y2="0" stroke={palette.rule} strokeWidth="0.9" />
            <text x="28" y="24" fill={palette.muted} fontSize="8.5" fontWeight="700" fontFamily={MONO_FONT} letterSpacing="0.14em">
              CHÚ GIẢI
            </text>
            {legendItems.map((item, idx) => {
              const x = 112 + idx * 168;
              return (
                <g key={item.label}>
                  <line
                    x1={x}
                    y1="21"
                    x2={x + 32}
                    y2="21"
                    stroke={item.color}
                    strokeWidth="1.8"
                    strokeDasharray={item.dash}
                    markerEnd={item.marker}
                  />
                  <text x={x + 42} y="24.5" fill={palette.muted} fontSize="10.5" fontFamily={SANS_FONT}>
                    {item.label}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </DiagramViewport>
    </div>
  );
};
