/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pure SVG architectural diagram primitives for componentv2.
 * Strict rules:
 *   - ZERO <foreignObject> (clean SVG / 2x PNG export)
 *   - Projector-grade readability (title >= 15px, subtitle/label >= 13px)
 */

import React from 'react';
import {
  V2_MONO_FONT,
  V2_SANS_FONT,
  V2DiagramPalette,
  V2DiagramTone,
} from './palette';

export const V2SvgMarkerDefs: React.FC<{
  slug: string;
  palette: V2DiagramPalette;
}> = ({ slug, palette }) => {
  const entries: [V2DiagramTone, string][] = [
    ['default', palette.borderStrong],
    ['accent', palette.tones.accent.stroke],
    ['success', palette.tones.success.stroke],
    ['warn', palette.tones.warn.stroke],
    ['danger', palette.tones.danger.stroke],
  ];

  return (
    <defs>
      {entries.map(([tone, color]) => (
        <marker
          key={tone}
          id={`${slug}-arrow-${tone}`}
          markerWidth="9"
          markerHeight="7"
          refX="8"
          refY="3.5"
          orient="auto"
        >
          <polygon points="0 0, 9 3.5, 0 7" fill={color} />
        </marker>
      ))}
    </defs>
  );
};

interface V2SvgZoneProps {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  tone?: V2DiagramTone;
  dimmed?: boolean;
  palette: V2DiagramPalette;
}

export const V2SvgZone: React.FC<V2SvgZoneProps> = ({
  x,
  y,
  width,
  height,
  label,
  tone = 'accent',
  dimmed = false,
  palette,
}) => {
  const colors = palette.tones[tone];
  const labelW = Math.max(96, label.length * 7.8 + 20);

  return (
    <g
      opacity={dimmed ? 0.28 : 1}
      data-focus-dim={dimmed ? 'true' : undefined}
      style={{ transition: 'opacity 200ms ease' }}
    >
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx="12"
        fill={colors.badgeBg}
        fillOpacity="0.45"
        stroke={colors.stroke}
        strokeWidth="1.5"
        strokeDasharray="6 5"
      />
      <rect
        x={x + 14}
        y={y - 11}
        width={labelW}
        height="22"
        rx="4"
        fill={palette.canvas}
      />
      <text
        x={x + 14 + labelW / 2}
        y={y + 4}
        textAnchor="middle"
        fill={colors.ink}
        fontSize="12"
        fontWeight="700"
        fontFamily={V2_MONO_FONT}
        letterSpacing="0.06em"
      >
        {label}
      </text>
    </g>
  );
};

interface V2SvgNodeProps {
  x: number;
  y: number;
  width: number;
  height: number;
  roleTag: string;
  title: string;
  subtitle: string;
  tone?: V2DiagramTone;
  active?: boolean;
  dimmed?: boolean;
  palette: V2DiagramPalette;
}

export const V2SvgNode: React.FC<V2SvgNodeProps> = ({
  x,
  y,
  width,
  height,
  roleTag,
  title,
  subtitle,
  tone = 'default',
  active = false,
  dimmed = false,
  palette,
}) => {
  const colors = palette.tones[tone];
  const cx = x + width / 2;

  return (
    <g
      opacity={dimmed ? 0.32 : 1}
      data-focus-dim={dimmed ? 'true' : undefined}
      style={{ transition: 'opacity 200ms ease' }}
    >
      {/* Main container */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx="10"
        fill={active ? colors.fill : palette.surface}
        stroke={active ? colors.stroke : palette.border}
        strokeWidth={active ? 2 : 1.4}
      />

      {/* Crisp top accent rule */}
      <rect
        x={x + 1}
        y={y + 1}
        width={width - 2}
        height="3.5"
        rx="2"
        fill={colors.stroke}
        opacity={active ? 1 : 0.45}
      />

      {/* Role tag */}
      <text
        x={cx}
        y={y + 26}
        textAnchor="middle"
        fill={colors.ink}
        fontSize="12"
        fontWeight="700"
        fontFamily={V2_MONO_FONT}
        letterSpacing="0.08em"
      >
        {roleTag}
      </text>

      {/* Primary title (>= 15px for projector legibility) */}
      <text
        x={cx}
        y={y + 52}
        textAnchor="middle"
        fill={palette.inkPrimary}
        fontSize="16"
        fontWeight="800"
        fontFamily={V2_SANS_FONT}
      >
        {title}
      </text>

      {/* Subtitle (>= 13px) */}
      <text
        x={cx}
        y={y + 74}
        textAnchor="middle"
        fill={palette.inkSecondary}
        fontSize="13"
        fontWeight="500"
        fontFamily={V2_SANS_FONT}
      >
        {subtitle}
      </text>
    </g>
  );
};

interface V2SvgConnectorProps {
  slug: string;
  d: string;
  label?: string;
  labelX?: number;
  labelY?: number;
  tone?: V2DiagramTone;
  active?: boolean;
  dimmed?: boolean;
  dashed?: boolean;
  packetPoint?: { x: number; y: number };
  palette: V2DiagramPalette;
}

export const V2SvgConnector: React.FC<V2SvgConnectorProps> = ({
  slug,
  d,
  label,
  labelX,
  labelY,
  tone = 'default',
  active = false,
  dimmed = false,
  dashed = false,
  packetPoint,
  palette,
}) => {
  const effectiveTone: V2DiagramTone = active ? tone : 'default';
  const color =
    effectiveTone === 'default'
      ? palette.borderStrong
      : palette.tones[effectiveTone].stroke;
  const labelW = label ? Math.max(72, label.length * 7.6 + 18) : 0;

  return (
    <g
      opacity={dimmed ? 0.25 : 1}
      data-focus-dim={dimmed ? 'true' : undefined}
      style={{ transition: 'opacity 200ms ease' }}
    >
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={active ? 2.4 : 1.6}
        strokeDasharray={dashed ? '6 5' : undefined}
        strokeLinecap="round"
        strokeLinejoin="round"
        markerEnd={`url(#${slug}-arrow-${effectiveTone})`}
      />

      {active && packetPoint && (
        <circle
          cx={packetPoint.x}
          cy={packetPoint.y}
          r="5"
          fill={color}
          stroke={palette.canvas}
          strokeWidth="2"
        />
      )}

      {label && labelX !== undefined && labelY !== undefined && (
        <g>
          <rect
            x={labelX - labelW / 2}
            y={labelY - 12}
            width={labelW}
            height="24"
            rx="5"
            fill={palette.canvas}
            stroke={active ? color : palette.border}
            strokeWidth="1"
          />
          <text
            x={labelX}
            y={labelY + 4}
            textAnchor="middle"
            fill={active ? color : palette.inkSecondary}
            fontSize="13"
            fontWeight="600"
            fontFamily={V2_MONO_FONT}
          >
            {label}
          </text>
        </g>
      )}
    </g>
  );
};
