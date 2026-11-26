/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useRef, useState } from 'react';
import { SequenceScenario, SequenceLifeline } from '../../types/architecture';
import { DiagramViewport } from '../diagrams/DiagramViewport';

interface InteractiveSequenceCanvasProps {
  scenario: SequenceScenario;
  currentStepIndex: number;
  onSelectStep: (stepIndex: number) => void;
  isPlaying: boolean;
  isDark: boolean;
}

function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars - 1)}…`;
}

export const InteractiveSequenceCanvas: React.FC<InteractiveSequenceCanvasProps> = ({
  scenario,
  currentStepIndex,
  onSelectStep,
  isDark,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [focusLens, setFocusLens] = useState(false);

  const lifelines = scenario.lifelines;
  const messages = scenario.messages;
  const fragments = scenario.fragments || [];
  const numLifelines = lifelines.length;

  // Editorial semantic color system (Dual-theme resolved for screen & SVG/PNG export)
  const palette = useMemo(
    () => ({
      paper: isDark ? '#0B0F19' : '#FFFFFF',
      ink: isDark ? '#F1F5F9' : '#0F172A',
      muted: isDark ? '#94A3B8' : '#64748B',
      rule: isDark ? '#1E293B' : '#CBD5E1',
      lifeline: isDark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(15, 23, 42, 0.22)',
      activationFill: isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.06)',
      fragmentFill: isDark ? 'rgba(241, 245, 249, 0.035)' : 'rgba(15, 23, 42, 0.02)',
      fragmentStroke: isDark ? 'rgba(148, 163, 184, 0.30)' : 'rgba(15, 23, 42, 0.22)',
      rowActiveFill: isDark ? 'rgba(6, 182, 212, 0.11)' : 'rgba(8, 145, 178, 0.07)',
      rowActiveStroke: isDark ? 'rgba(34, 211, 238, 0.38)' : 'rgba(8, 145, 178, 0.32)',
      dot: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.08)',
      cyan: isDark ? '#22D3EE' : '#0891B2',
      emerald: isDark ? '#34D399' : '#059669',
      amber: isDark ? '#FBBF24' : '#D97706',
      rose: isDark ? '#FB7185' : '#E11D48',
      violet: isDark ? '#A78BFA' : '#7C3AED',
    }),
    [isDark]
  );

  const getActorAccent = (color: SequenceLifeline['color']) => {
    switch (color) {
      case 'cyan':
        return palette.cyan;
      case 'emerald':
        return palette.emerald;
      case 'amber':
        return palette.amber;
      case 'rose':
        return palette.rose;
      case 'violet':
        return palette.violet;
      case 'blue':
        return isDark ? '#60A5FA' : '#2563EB';
      default:
        return palette.muted;
    }
  };

  // Pure 4px-grid SVG geometry
  const canvasWidth = 820;
  const paddingX = 96;
  const lifelineGap = numLifelines > 1 ? (canvasWidth - paddingX * 2) / (numLifelines - 1) : 0;
  const actorW = numLifelines >= 4 ? 164 : 188;
  const actorH = 68;
  const actorY = 16;
  const headerBottom = actorY + actorH;

  // Compute per-message Y positions allowing clean clearance for fragment headers & ALT dividers
  const { messageYs, totalContentHeight } = useMemo(() => {
    const ys: number[] = [];
    let cursorY = headerBottom + 44;

    messages.forEach((_, idx) => {
      const startsFragment = fragments.some((f) => f.fromStepIndex === idx);
      const afterAltDivider = fragments.some(
        (f) => f.dividerAfterStepIndex !== undefined && f.dividerAfterStepIndex + 1 === idx
      );
      if (startsFragment) cursorY += 32;
      if (afterAltDivider) cursorY += 28;
      ys.push(cursorY);
      cursorY += 72;
    });

    return {
      messageYs: ys,
      totalContentHeight: cursorY + 24,
    };
  }, [messages, fragments, headerBottom]);

  const legendHeight = 44;
  const canvasHeight = totalContentHeight + legendHeight;

  const lifelineXMap: Record<string, number> = {};
  lifelines.forEach((ll, idx) => {
    lifelineXMap[ll.id] = Math.round(paddingX + idx * lifelineGap);
  });

  const activeMessage = messages[currentStepIndex];
  const activeLifelineSet = useMemo(() => {
    const set = new Set<string>();
    if (activeMessage) {
      set.add(activeMessage.from);
      set.add(activeMessage.to);
    }
    return set;
  }, [activeMessage]);

  const slug = `sequence-${scenario.id}`;

  return (
    <DiagramViewport
      title="Interactive Sequence Diagram"
      subtitle={`${messages.length} bước · ${lifelines.length} lifelines`}
      exportSlug={slug}
      isDark={isDark}
      focusLens={focusLens}
      onToggleFocusLens={() => setFocusLens((f) => !f)}
      svgRef={svgRef}
      minHeightClass="min-h-[440px]"
      footerLeft="Nhấp trực tiếp vào bất kỳ thông điệp nào để đồng bộ Contract & Wire Frame bên phải"
      footerRight={`Bước ${currentStepIndex + 1} / ${messages.length}`}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
        role="img"
        aria-labelledby={`${slug}-title ${slug}-desc`}
        className="w-full max-w-[820px] h-auto block"
      >
        <title id={`${slug}-title`}>{scenario.title}</title>
        <desc id={`${slug}-desc`}>{scenario.description}</desc>

        <defs>
          <pattern id="seq-dot-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill={palette.dot} />
          </pattern>

          {/* Filled arrowheads for Sync Call, Sync Return (dashed), Stream, Error */}
          <marker id="seq-arrow-cyan" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="7" markerHeight="6" orient="auto">
            <path d="M 0 0.5 L 10 4 L 0 7.5 z" fill={palette.cyan} />
          </marker>
          <marker id="seq-arrow-emerald" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="7" markerHeight="6" orient="auto">
            <path d="M 0 0.5 L 10 4 L 0 7.5 z" fill={palette.emerald} />
          </marker>
          <marker id="seq-arrow-violet" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="7" markerHeight="6" orient="auto">
            <path d="M 0 0.5 L 10 4 L 0 7.5 z" fill={palette.violet} />
          </marker>
          <marker id="seq-arrow-rose" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="7" markerHeight="6" orient="auto">
            <path d="M 0 0.5 L 10 4 L 0 7.5 z" fill={palette.rose} />
          </marker>
          <marker id="seq-arrow-muted" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="7" markerHeight="6" orient="auto">
            <path d="M 0 0.5 L 10 4 L 0 7.5 z" fill={palette.muted} />
          </marker>

          {/* Open hollow arrowhead strictly for Async / Push Invalidation (diagram-design/type-sequence.md) */}
          <marker id="seq-arrow-open-amber" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="8" markerHeight="6" orient="auto">
            <polyline
              points="1 1, 9 4, 1 7"
              fill="none"
              stroke={palette.amber}
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </marker>
          <marker id="seq-arrow-open-muted" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="8" markerHeight="6" orient="auto">
            <polyline
              points="1 1, 9 4, 1 7"
              fill="none"
              stroke={palette.muted}
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </marker>
        </defs>

        {/* Layer 0: Paper background + dot grid */}
        <rect x="0" y="0" width={canvasWidth} height={canvasHeight} fill={palette.paper} data-export-bg="true" />
        <rect x="0" y="0" width={canvasWidth} height={totalContentHeight} fill="url(#seq-dot-grid)" />

        {/* Layer 1: Vertical Lifelines */}
        <g>
          {lifelines.map((ll) => {
            const x = lifelineXMap[ll.id];
            const dimmed = focusLens && !activeLifelineSet.has(ll.id);
            return (
              <g
                key={`ll-${ll.id}`}
                opacity={dimmed ? 0.22 : 1}
                data-focus-dim={dimmed ? 'true' : undefined}
                style={{ transition: 'opacity 180ms ease' }}
              >
                <line
                  x1={x}
                  y1={headerBottom}
                  x2={x}
                  y2={totalContentHeight - 12}
                  stroke={palette.lifeline}
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />
                <rect
                  x={x - 4}
                  y={totalContentHeight - 14}
                  width="8"
                  height="4"
                  rx="1"
                  fill={palette.muted}
                  opacity="0.5"
                />
              </g>
            );
          })}
        </g>

        {/* Layer 2: Combined Fragments (ALT / OPT / LOOP) per diagram-design/type-sequence.md */}
        <g>
          {fragments.map((frag) => {
            const xs = frag.lifelineIds
              .map((id) => lifelineXMap[id])
              .filter((v): v is number => v !== undefined);
            if (xs.length === 0) return null;

            const minX = Math.min(...xs) - 32;
            const maxX = Math.max(...xs) + 32;
            const startY = (messageYs[frag.fromStepIndex] ?? headerBottom + 48) - 48;
            const endY = (messageYs[frag.toStepIndex] ?? startY + 72) + 28;
            const width = maxX - minX;
            const height = Math.max(64, endY - startY);
            const dividerY =
              frag.dividerAfterStepIndex !== undefined &&
              messageYs[frag.dividerAfterStepIndex] !== undefined &&
              messageYs[frag.dividerAfterStepIndex + 1] !== undefined
                ? Math.round(
                    (messageYs[frag.dividerAfterStepIndex] + messageYs[frag.dividerAfterStepIndex + 1]) / 2
                  ) - 6
                : null;

            const isFragActive =
              currentStepIndex >= frag.fromStepIndex && currentStepIndex <= frag.toStepIndex;
            const dimmed = focusLens && !isFragActive;

            return (
              <g
                key={frag.id}
                opacity={dimmed ? 0.25 : 1}
                data-focus-dim={dimmed ? 'true' : undefined}
                style={{ transition: 'opacity 180ms ease' }}
              >
                {/* Fragment outer rectangle */}
                <rect
                  x={minX}
                  y={startY}
                  width={width}
                  height={height}
                  rx="4"
                  fill={palette.fragmentFill}
                  stroke={palette.fragmentStroke}
                  strokeWidth="1"
                />
                {/* Operator mono tab top-left */}
                <rect
                  x={minX}
                  y={startY}
                  width="42"
                  height="17"
                  rx="2"
                  fill={palette.paper}
                  stroke={palette.fragmentStroke}
                  strokeWidth="1"
                />
                <text
                  x={minX + 21}
                  y={startY + 12}
                  textAnchor="middle"
                  fill={palette.muted}
                  fontSize="8.5"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fontWeight="700"
                  letterSpacing="0.12em"
                >
                  {frag.operator}
                </text>

                {/* Guard condition on opaque mask */}
                <rect
                  x={minX + 48}
                  y={startY + 2}
                  width={Math.min(width - 56, frag.guard.length * 5.6 + 12)}
                  height="14"
                  rx="2"
                  fill={palette.paper}
                />
                <text
                  x={minX + 54}
                  y={startY + 12}
                  fill={palette.muted}
                  fontSize="8.5"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {frag.guard}
                </text>

                {/* ALT divider line + elseGuard */}
                {dividerY !== null && (
                  <>
                    <line
                      x1={minX + 8}
                      y1={dividerY}
                      x2={minX + width - 8}
                      y2={dividerY}
                      stroke={palette.fragmentStroke}
                      strokeWidth="1"
                      strokeDasharray="4 3"
                    />
                    {frag.elseGuard && (
                      <>
                        <rect
                          x={minX + 12}
                          y={dividerY + 4}
                          width={Math.min(width - 24, frag.elseGuard.length * 5.6 + 12)}
                          height="14"
                          rx="2"
                          fill={palette.paper}
                        />
                        <text
                          x={minX + 16}
                          y={dividerY + 14}
                          fill={palette.muted}
                          fontSize="8.5"
                          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        >
                          {frag.elseGuard}
                        </text>
                      </>
                    )}
                  </>
                )}
              </g>
            );
          })}
        </g>

        {/* Layer 3: Messages, Activation Bars (w=8), & Opaque Label Masks */}
        <g>
          {messages.map((msg, index) => {
            const y = messageYs[index];
            const fromX = lifelineXMap[msg.from] ?? paddingX;
            const toX = lifelineXMap[msg.to] ?? paddingX;
            const isLeftToRight = fromX <= toX;
            const isCurrent = currentStepIndex === index;
            const isPast = index < currentStepIndex;
            const dimmed = focusLens && !isCurrent;

            // Arrow visual grammar per diagram-design/type-sequence.md
            let accentColor = palette.cyan;
            let activeMarker = 'url(#seq-arrow-cyan)';
            let passiveMarker = 'url(#seq-arrow-muted)';
            let dashArray: string | undefined = undefined;

            if (msg.type === 'sync_reply') {
              accentColor = palette.emerald;
              activeMarker = 'url(#seq-arrow-emerald)';
              dashArray = '4 3'; // Return = dashed + filled marker
            } else if (msg.type === 'async_push') {
              accentColor = palette.amber;
              activeMarker = 'url(#seq-arrow-open-amber)'; // Async = dashed + open arrowhead
              passiveMarker = 'url(#seq-arrow-open-muted)';
              dashArray = '5 3';
            } else if (msg.type === 'error_trailer') {
              accentColor = palette.rose;
              activeMarker = 'url(#seq-arrow-rose)';
              dashArray = '3 2';
            } else if (msg.type === 'stream_data') {
              accentColor = palette.violet;
              activeMarker = 'url(#seq-arrow-violet)';
            }

            const stroke = isCurrent ? accentColor : isPast ? palette.muted : palette.muted;
            const markerEnd = isCurrent ? activeMarker : passiveMarker;
            const halfAct = 4; // Activation bar width = 8px (diagram-design standard)
            const arrowStartX = isLeftToRight ? fromX + halfAct : fromX - halfAct;
            const arrowEndX = isLeftToRight ? toX - halfAct - 2 : toX + halfAct + 2;
            const midX = Math.round((fromX + toX) / 2);

            const labelText = truncateText(msg.label, 48);
            const labelMaskW = Math.min(Math.abs(toX - fromX) + 120, labelText.length * 6.0 + 28);
            const metaText = `${msg.latencyEstimate ? `~${msg.latencyEstimate} · ` : ''}${msg.contract.protocol}`;
            const metaMaskW = metaText.length * 5.2 + 16;

            return (
              <g
                key={msg.id}
                data-interactive="true"
                onClick={() => onSelectStep(index)}
                opacity={dimmed ? 0.2 : 1}
                data-focus-dim={dimmed ? 'true' : undefined}
                style={{ cursor: 'pointer', transition: 'opacity 180ms ease' }}
              >
                {/* Row selection highlight (viewer-only) */}
                {isCurrent && (
                  <rect
                    x="20"
                    y={y - 26}
                    width={canvasWidth - 40}
                    height="52"
                    rx="6"
                    fill={palette.rowActiveFill}
                    stroke={palette.rowActiveStroke}
                    strokeWidth="1"
                    data-viewer-only="true"
                  />
                )}

                {/* Activation bars (w=8, hairline stroke) */}
                <rect
                  x={fromX - halfAct}
                  y={y - 14}
                  width="8"
                  height="28"
                  rx="1.5"
                  fill={isCurrent ? accentColor : palette.activationFill}
                  stroke={isCurrent ? accentColor : palette.muted}
                  strokeWidth="0.9"
                />
                <rect
                  x={toX - halfAct}
                  y={y - 14}
                  width="8"
                  height="28"
                  rx="1.5"
                  fill={isCurrent ? palette.emerald : palette.activationFill}
                  stroke={isCurrent ? palette.emerald : palette.muted}
                  strokeWidth="0.9"
                />

                {/* Message Arrow */}
                <line
                  x1={arrowStartX}
                  y1={y}
                  x2={arrowEndX}
                  y2={y}
                  stroke={stroke}
                  strokeWidth={isCurrent ? 2.2 : 1.35}
                  strokeDasharray={dashArray}
                  markerEnd={markerEnd}
                />

                {/* Travelling signal dot on active message (viewer-only) */}
                {isCurrent && (
                  <circle r="4" fill={accentColor} stroke={palette.paper} strokeWidth="1.2" data-viewer-only="true">
                    <animate
                      attributeName="cx"
                      from={arrowStartX}
                      to={arrowEndX}
                      dur="1.3s"
                      repeatCount="indefinite"
                    />
                    <animate attributeName="cy" values={`${y};${y}`} dur="1.3s" repeatCount="indefinite" />
                  </circle>
                )}

                {/* Opaque paper mask behind primary label so lifelines never cross text */}
                <rect
                  x={midX - labelMaskW / 2}
                  y={y - 22}
                  width={labelMaskW}
                  height="16"
                  rx="2"
                  fill={palette.paper}
                />

                {/* Step number + message label */}
                <text
                  x={midX}
                  y={y - 10.5}
                  textAnchor="middle"
                  fill={isCurrent ? palette.ink : palette.muted}
                  fontSize="10.5"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fontWeight={isCurrent ? '700' : '600'}
                >
                  {`${msg.stepNumber}. ${labelText}`}
                </text>

                {/* Opaque paper mask behind protocol & latency tag */}
                <rect
                  x={midX - metaMaskW / 2}
                  y={y + 6}
                  width={metaMaskW}
                  height="14"
                  rx="2"
                  fill={palette.paper}
                />
                <text
                  x={midX}
                  y={y + 16}
                  textAnchor="middle"
                  fill={isCurrent ? accentColor : palette.muted}
                  fontSize="8.8"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {metaText}
                </text>
              </g>
            );
          })}
        </g>

        {/* Layer 4: Pure SVG Actor Boxes (zero foreignObject for 100% crisp SVG & PNG export) */}
        <g>
          {lifelines.map((ll) => {
            const cx = lifelineXMap[ll.id];
            const boxX = Math.round(cx - actorW / 2);
            const accent = getActorAccent(ll.color);
            const isParticipating = activeLifelineSet.has(ll.id);
            const dimmed = focusLens && !isParticipating;

            return (
              <g
                key={`actor-${ll.id}`}
                opacity={dimmed ? 0.25 : 1}
                data-focus-dim={dimmed ? 'true' : undefined}
                style={{ transition: 'opacity 180ms ease' }}
              >
                {/* Opaque paper backing */}
                <rect x={boxX} y={actorY} width={actorW} height={actorH} rx="6" fill={palette.paper} />

                {/* Editorial hairline actor box */}
                <rect
                  x={boxX}
                  y={actorY}
                  width={actorW}
                  height={actorH}
                  rx="6"
                  fill={isParticipating ? (isDark ? 'rgba(34,211,238,0.06)' : 'rgba(8,145,178,0.04)') : palette.paper}
                  stroke={isParticipating ? accent : palette.rule}
                  strokeWidth={isParticipating ? 1.6 : 1.1}
                />

                {/* Top accent bar inside border */}
                <line
                  x1={boxX + 10}
                  y1={actorY + 1}
                  x2={boxX + actorW - 10}
                  y2={actorY + 1}
                  stroke={accent}
                  strokeWidth="2"
                  strokeLinecap="round"
                />

                {/* Actor Name (Sans Bold) */}
                <text
                  x={cx}
                  y={actorY + 24}
                  textAnchor="middle"
                  fill={palette.ink}
                  fontSize="11.5"
                  fontFamily="'Plus Jakarta Sans', system-ui, -apple-system, sans-serif"
                  fontWeight="700"
                >
                  {truncateText(ll.label, 21)}
                </text>

                {/* Sublabel (Mono) */}
                <text
                  x={cx}
                  y={actorY + 40}
                  textAnchor="middle"
                  fill={palette.muted}
                  fontSize="8.8"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {truncateText(ll.sublabel, 25)}
                </text>

                {/* Tech Stack rectangular badge (rx=2, not pill) */}
                <rect
                  x={boxX + 12}
                  y={actorY + 47}
                  width={actorW - 24}
                  height="15"
                  rx="2"
                  fill={isDark ? '#141B2D' : '#F1F5F9'}
                />
                <text
                  x={cx}
                  y={actorY + 57.5}
                  textAnchor="middle"
                  fill={palette.muted}
                  fontSize="8.2"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {truncateText(ll.techStack, 24)}
                </text>
              </g>
            );
          })}
        </g>

        {/* Layer 5: Canonical Bottom Legend Strip */}
        <g transform={`translate(0, ${totalContentHeight})`}>
          <line x1="24" y1="0" x2={canvasWidth - 24} y2="0" stroke={palette.rule} strokeWidth="0.8" />

          {/* Sync Call */}
          <line x1="28" y1="22" x2="56" y2="22" stroke={palette.cyan} strokeWidth="2" markerEnd="url(#seq-arrow-cyan)" />
          <text x="64" y="25.5" fill={palette.muted} fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
            Sync Call
          </text>

          {/* Sync Return */}
          <line x1="148" y1="22" x2="176" y2="22" stroke={palette.emerald} strokeWidth="2" strokeDasharray="4 3" markerEnd="url(#seq-arrow-emerald)" />
          <text x="184" y="25.5" fill={palette.muted} fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
            Return (Reply)
          </text>

          {/* Async Push */}
          <line x1="296" y1="22" x2="324" y2="22" stroke={palette.amber} strokeWidth="2" strokeDasharray="5 3" markerEnd="url(#seq-arrow-open-amber)" />
          <text x="332" y="25.5" fill={palette.muted} fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
            Async Push (Open Head)
          </text>

          {/* Stream */}
          <line x1="494" y1="22" x2="522" y2="22" stroke={palette.violet} strokeWidth="2" markerEnd="url(#seq-arrow-violet)" />
          <text x="530" y="25.5" fill={palette.muted} fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
            HTTP/2 Stream
          </text>

          {/* Error Trailer */}
          <line x1="640" y1="22" x2="668" y2="22" stroke={palette.rose} strokeWidth="2" strokeDasharray="3 2" markerEnd="url(#seq-arrow-rose)" />
          <text x="676" y="25.5" fill={palette.muted} fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
            Error / Trailer
          </text>
        </g>
      </svg>
    </DiagramViewport>
  );
};
