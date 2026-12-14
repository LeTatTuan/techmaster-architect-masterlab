/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pure-SVG True Isometric 2:1 (2.5D) primitives, interactive HUD chips, floating pills,
 * mini load gauges, and requestAnimationFrame packet motion engine.
 * Implements docs/designed-to-scale-clone/STYLE-CONTRACT.md §5 & COMPONENTS.md §3.2:
 *   - 6-layer 2.5D entity anatomy (Ambient Shadow, Alert Glow, Side Body + Shading / Cylinder Sheen,
 *     Top Face + Specular, Rim Highlight & Bevel, Ink Outline + Pure-SVG Glyph + Labels).
 *   - True Isometric 2:1 rounded hexagonal prism (`IsoHexBlock`) & Database cylinder (`IsoCylinder25D`).
 *   - Floating pills (`rx="12"`), mini load gauges (`30%` bar), click-to-inspect hover highlight.
 *   - requestAnimationFrame packet interpolation via SVGPathElement.getPointAtLength() (R / Space).
 *   - Zero <foreignObject>, zero CSS var(...) inside SVG so PNG 2x exports stay crisp.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Pause, Play, RotateCcw } from 'lucide-react';
import {
  DiagramToneKey,
  MONO_FONT,
  SANS_FONT,
  TalkDiagramPalette,
  monoTextWidth,
} from './talk-diagram-palette';

interface IsoGradientStopPair {
  topStart: string;
  topEnd: string;
  sideStart: string;
  sideEnd: string;
}

const LIGHT_ISO_GRADIENTS: Record<DiagramToneKey, IsoGradientStopPair> = {
  blue: { topStart: '#dfebf9', topEnd: '#cde0f5', sideStart: '#bcd3ef', sideEnd: '#a9c5e8' },
  purple: { topStart: '#f2eaf9', topEnd: '#e6dbf4', sideStart: '#d9cbef', sideEnd: '#cbbae6' },
  yellow: { topStart: '#fff3d6', topEnd: '#fee7b8', sideStart: '#fcdb9c', sideEnd: '#f6cd82' },
  orange: { topStart: '#fee6cc', topEnd: '#fcd4ad', sideStart: '#f9c697', sideEnd: '#f3b47f' },
  green: { topStart: '#e2f2d7', topEnd: '#d1e9c2', sideStart: '#c3e1b2', sideEnd: '#b3d79f' },
  slab: { topStart: '#f7f0e7', topEnd: '#f0e7dc', sideStart: '#ece2d5', sideEnd: '#e3d7c8' },
  red: { topStart: '#fdebe7', topEnd: '#fad7cf', sideStart: '#f4c2b8', sideEnd: '#eba99d' },
};

const DARK_ISO_GRADIENTS: Record<DiagramToneKey, IsoGradientStopPair> = {
  blue: { topStart: '#233b59', topEnd: '#17283e', sideStart: '#111d2e', sideEnd: '#0b1421' },
  purple: { topStart: '#2b2647', topEnd: '#1e1a33', sideStart: '#161326', sideEnd: '#0e0c1a' },
  yellow: { topStart: '#3d3217', topEnd: '#2a220f', sideStart: '#1f190b', sideEnd: '#151107' },
  orange: { topStart: '#442d1d', topEnd: '#301f13', sideStart: '#24170e', sideEnd: '#181009' },
  green: { topStart: '#1c3828', topEnd: '#13281c', sideStart: '#0e1e15', sideEnd: '#09140e' },
  slab: { topStart: '#232731', topEnd: '#181b22', sideStart: '#12141a', sideEnd: '#0d0e13' },
  red: { topStart: '#3e2026', topEnd: '#2b161b', sideStart: '#201014', sideEnd: '#160a0d' },
};

const TONE_KEYS: readonly DiagramToneKey[] = ['blue', 'purple', 'yellow', 'orange', 'green', 'slab', 'red'];

/**
 * Shared <defs> block declaring 2.5D gradients, ambient shadow filter, alert glow,
 * cylinder sheen and top specular highlight. Scope IDs with `idPrefix` to avoid collisions.
 */
export const IsometricSvgDefs: React.FC<{
  idPrefix: string;
  isDark: boolean;
}> = ({ idPrefix, isDark }) => {
  const map = isDark ? DARK_ISO_GRADIENTS : LIGHT_ISO_GRADIENTS;
  return (
    <>
      <filter id={`${idPrefix}-ambient`} x="-25%" y="-25%" width="150%" height="165%">
        <feGaussianBlur stdDeviation={isDark ? '4.8' : '4.5'} />
      </filter>
      <filter id={`${idPrefix}-alert-glow`} x="-35%" y="-35%" width="170%" height="180%">
        <feGaussianBlur stdDeviation="8.5" />
      </filter>

      <linearGradient id={`${idPrefix}-cyl-sheen`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ffffff" stopOpacity={isDark ? 0.04 : 0.08} />
        <stop offset="22%" stopColor="#ffffff" stopOpacity={isDark ? 0.16 : 0.36} />
        <stop offset="46%" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="76%" stopColor="#3a2a14" stopOpacity={isDark ? 0.18 : 0.08} />
        <stop offset="100%" stopColor="#3a2a14" stopOpacity={isDark ? 0.3 : 0.15} />
      </linearGradient>

      <radialGradient id={`${idPrefix}-top-spec`} cx="40%" cy="32%" r="60%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity={isDark ? 0.11 : 0.3} />
        <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>

      {TONE_KEYS.map((key) => {
        const g = map[key];
        return (
          <React.Fragment key={key}>
            <linearGradient id={`${idPrefix}-g-${key}-top`} x1="0" y1="0" x2="0.35" y2="1">
              <stop offset="0%" stopColor={g.topStart} />
              <stop offset="100%" stopColor={g.topEnd} />
            </linearGradient>
            <linearGradient id={`${idPrefix}-g-${key}-side`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={g.sideStart} />
              <stop offset="100%" stopColor={g.sideEnd} />
            </linearGradient>
          </React.Fragment>
        );
      })}
    </>
  );
};

export type IsoGlyphKind =
  | 'server'
  | 'database'
  | 'outbox'
  | 'relay'
  | 'broker'
  | 'consumer'
  | 'inbox'
  | 'shield'
  | 'alert'
  | 'quarantine'
  | 'archive'
  | 'lanes'
  | 'check';

/** Pure-SVG 1.8px crisp technical glyphs centered at (cx, cy). */
export const IsoGlyph: React.FC<{
  kind: IsoGlyphKind;
  cx: number;
  cy: number;
  color: string;
  scale?: number;
}> = ({ kind, cx, cy, color, scale = 1 }) => (
  <g
    transform={`translate(${cx}, ${cy}) scale(${scale})`}
    fill="none"
    stroke={color}
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {kind === 'server' && (
      <>
        <rect x="-9" y="-8" width="18" height="6.5" rx="1.8" />
        <rect x="-9" y="1.5" width="18" height="6.5" rx="1.8" />
        <circle cx="-5.2" cy="-4.7" r="0.9" fill={color} stroke="none" />
        <circle cx="-5.2" cy="4.7" r="0.9" fill={color} stroke="none" />
        <line x1="-1.5" y1="-4.7" x2="5.5" y2="-4.7" />
        <line x1="-1.5" y1="4.7" x2="5.5" y2="4.7" />
      </>
    )}
    {kind === 'database' && (
      <>
        <ellipse cx="0" cy="-6" rx="8.5" ry="3" />
        <path d="M-8.5,-6 V6 A8.5,3 0 0,0 8.5,6 V-6" />
        <path d="M-8.5,0 A8.5,3 0 0,0 8.5,0" />
      </>
    )}
    {kind === 'outbox' && (
      <>
        <path d="M-9,-1 H-4 L-2.5,2.5 H2.5 L4,-1 H9 V7 A2,2 0 0,1 7,9 H-7 A2,2 0 0,1 -9,7 Z" />
        <path d="M0,-9 V-1 M-3.5,-5.5 L0,-9 L3.5,-5.5" />
      </>
    )}
    {kind === 'relay' && (
      <>
        <path d="M-7,-3 A7.5,7.5 0 0,1 6.5,-4.5" />
        <polyline points="3.5,-6.5 6.8,-4.5 5.2,-1" />
        <path d="M7,3 A7.5,7.5 0 0,1 -6.5,4.5" />
        <polyline points="-3.5,6.5 -6.8,4.5 -5.2,1" />
      </>
    )}
    {kind === 'broker' && (
      <>
        <circle cx="0" cy="0" r="3.2" />
        <circle cx="-7.5" cy="-5.5" r="2" />
        <circle cx="7.5" cy="-5.5" r="2" />
        <circle cx="0" cy="7.5" r="2" />
        <line x1="-2.6" y1="-2" x2="-5.8" y2="-4.3" />
        <line x1="2.6" y1="-2" x2="5.8" y2="-4.3" />
        <line x1="0" y1="3.2" x2="0" y2="5.5" />
      </>
    )}
    {kind === 'consumer' && (
      <>
        <path d="M-8.5,-3.5 L0,-8.5 L8.5,-3.5 V4.5 L0,9.5 L-8.5,4.5 Z" />
        <path d="M-8.5,-3.5 L0,1 L8.5,-3.5 M0,1 V9.5" />
      </>
    )}
    {kind === 'inbox' && (
      <>
        <path d="M-9,0 H-4 L-2.5,3 H2.5 L4,0 H9 V6.5 A2,2 0 0,1 7,8.5 H-7 A2,2 0 0,1 -9,6.5 Z" />
        <path d="M-3.5,-5 L-0.5,-2 L4.5,-7" />
      </>
    )}
    {kind === 'shield' && (
      <>
        <path d="M0,-9 L8,-5.5 V0.5 C8,5 4.6,8 0,9.5 C-4.6,8 -8,5 -8,0.5 V-5.5 Z" />
        <path d="M-3.2,0.5 L-0.8,3 L4,-2.5" />
      </>
    )}
    {kind === 'alert' && (
      <>
        <path d="M0,-8.5 L9,7.5 H-9 Z" />
        <line x1="0" y1="-2.5" x2="0" y2="2" />
        <circle cx="0" cy="4.8" r="0.9" fill={color} stroke="none" />
      </>
    )}
    {kind === 'quarantine' && (
      <>
        <rect x="-6.5" y="-1" width="13" height="9" rx="2" />
        <path d="M-4,-1 V-4.5 A4,4 0 0,1 4,-4.5 V-1" />
        <circle cx="0" cy="3.5" r="1.2" fill={color} stroke="none" />
      </>
    )}
    {kind === 'archive' && (
      <>
        <rect x="-9" y="-7.5" width="18" height="4.5" rx="1.2" />
        <path d="M-7.5,-3 V6.5 A1.5,1.5 0 0,0 -6,8 H6 A1.5,1.5 0 0,0 7.5,6.5 V-3" />
        <line x1="-2.5" y1="1.5" x2="2.5" y2="1.5" />
      </>
    )}
    {kind === 'lanes' && (
      <>
        <line x1="-8.5" y1="-5" x2="6.5" y2="-5" />
        <polyline points="4,-7.5 7,-5 4,-2.5" />
        <line x1="-8.5" y1="0.5" x2="6.5" y2="0.5" />
        <polyline points="4,-2 7,0.5 4,3" />
        <line x1="-8.5" y1="6" x2="6.5" y2="6" />
        <polyline points="4,3.5 7,6 4,8.5" />
      </>
    )}
    {kind === 'check' && (
      <>
        <circle cx="0" cy="0" r="8" />
        <path d="M-3.5,0.2 L-1,2.8 L4.2,-2.8" />
      </>
    )}
  </g>
);

/**
 * Helper to generate a rounded 2:1 isometric diamond path centered at (cx, cy).
 */
function buildIsoDiamondPath(cx: number, cy: number, rx: number, ry: number, corner = 0.14): string {
  const n = { x: cx, y: cy - ry };
  const e = { x: cx + rx, y: cy };
  const s = { x: cx, y: cy + ry };
  const w = { x: cx - rx, y: cy };

  const lerp = (a: { x: number; y: number }, b: { x: number; y: number }, t: number) => ({
    x: +(a.x + (b.x - a.x) * t).toFixed(1),
    y: +(a.y + (b.y - a.y) * t).toFixed(1),
  });

  const n1 = lerp(n, w, corner);
  const n2 = lerp(n, e, corner);
  const e1 = lerp(e, n, corner);
  const e2 = lerp(e, s, corner);
  const s1 = lerp(s, e, corner);
  const s2 = lerp(s, w, corner);
  const w1 = lerp(w, s, corner);
  const w2 = lerp(w, n, corner);

  return `M ${n2.x} ${n2.y} L ${e1.x} ${e1.y} Q ${e.x} ${e.y} ${e2.x} ${e2.y} L ${s1.x} ${s1.y} Q ${s.x} ${s.y} ${s2.x} ${s2.y} L ${w1.x} ${w1.y} Q ${w.x} ${w.y} ${w2.x} ${w2.y} L ${n1.x} ${n1.y} Q ${n.x} ${n.y} ${n2.x} ${n2.y} Z`;
}

export interface IsoHexBlockProps {
  idPrefix: string;
  cx: number;
  cy: number;
  rx?: number;
  ry?: number;
  depth?: number;
  toneKey: DiagramToneKey;
  palette: TalkDiagramPalette;
  isDark: boolean;
  glyph?: IsoGlyphKind;
  title: string;
  subtitle?: string;
  alert?: boolean;
  active?: boolean;
  selected?: boolean;
  dimmed?: boolean;
  dashed?: boolean;
  onClick?: () => void;
}

/**
 * True Isometric 2:1 hexagonal prism matching designed-to-scale's Web Server / DNS / App Server blocks.
 * 6 layers: Ambient Shadow -> Alert Glow -> Extruded Left/Right Side Faces -> Top Diamond + Specular ->
 * White Rim Bevel -> Crisp Ink Outline + Glyph + Centered Label.
 */
export const IsoHexBlock: React.FC<IsoHexBlockProps> = ({
  idPrefix,
  cx,
  cy,
  rx = 60,
  ry = 35,
  depth = 20,
  toneKey,
  palette,
  isDark,
  glyph = 'server',
  title,
  subtitle,
  alert = false,
  active = false,
  selected = false,
  dimmed = false,
  dashed = false,
  onClick,
}) => {
  const tone = palette.tones[toneKey];
  const outlineStroke = alert
    ? palette.danger
    : selected || active
    ? palette.inkStrokeOn
    : isDark
    ? tone.stroke
    : '#211e1b';
  const strokeW = selected || alert || active ? 2.1 : 1.85;
  const ambientFill = isDark ? '#000000' : '#6b5236';
  const ambientOpacity = dimmed ? 0.08 : isDark ? 0.5 : 0.25;

  const topPath = buildIsoDiamondPath(cx, cy, rx, ry, 0.14);
  const shadowPath = buildIsoDiamondPath(cx, cy + depth + 8, rx * 0.96, ry * 0.94, 0.14);
  const glowPath = buildIsoDiamondPath(cx, cy + depth * 0.45, rx + 6, ry + 5, 0.14);

  // Side skirt spans W -> S -> E dropped by `depth`
  const sidePath = `
    M ${cx - rx} ${cy}
    L ${cx - rx} ${cy + depth}
    Q ${cx - rx} ${cy + depth + 4} ${cx - rx * 0.86} ${cy + depth + ry * 0.14}
    L ${cx - rx * 0.14} ${cy + depth + ry * 0.86}
    Q ${cx} ${cy + depth + ry} ${cx + rx * 0.14} ${cy + depth + ry * 0.86}
    L ${cx + rx * 0.86} ${cy + depth + ry * 0.14}
    Q ${cx + rx} ${cy + depth + 4} ${cx + rx} ${cy + depth}
    L ${cx + rx} ${cy}
    L ${cx} ${cy + ry}
    Z
  `;

  // Right-half shadow plane for 3D directional lighting
  const rightShadePath = `
    M ${cx} ${cy + ry}
    L ${cx} ${cy + ry + depth}
    Q ${cx + rx * 0.06} ${cy + ry + depth} ${cx + rx * 0.14} ${cy + depth + ry * 0.86}
    L ${cx + rx * 0.86} ${cy + depth + ry * 0.14}
    Q ${cx + rx} ${cy + depth + 4} ${cx + rx} ${cy + depth}
    L ${cx + rx} ${cy}
    Z
  `;

  return (
    <g
      className={onClick ? 'iso-ent' : undefined}
      onClick={onClick}
      data-interactive={onClick ? 'true' : undefined}
      opacity={dimmed ? 0.42 : 1}
      style={{ transition: 'opacity 180ms ease' }}
    >
      {/* Layer 1: Ambient Shadow */}
      <path d={shadowPath} fill={ambientFill} opacity={ambientOpacity} filter={`url(#${idPrefix}-ambient)`} />

      {/* Layer 2: Alert Glow */}
      {alert && (
        <path
          d={glowPath}
          fill="#f0552f"
          opacity={isDark ? 0.36 : 0.42}
          filter={`url(#${idPrefix}-alert-glow)`}
          className="iso-pulse"
        />
      )}

      {/* Selection halo */}
      {selected && (
        <path
          d={buildIsoDiamondPath(cx, cy + depth * 0.35, rx + 5, ry + 4, 0.14)}
          fill="none"
          stroke={palette.inkStrokeOn}
          strokeWidth="2"
          strokeDasharray="4 3"
          opacity="0.85"
        />
      )}

      {/* Layer 3: Extruded Side Body + Right-Face Shading */}
      <path
        d={sidePath}
        fill={`url(#${idPrefix}-g-${toneKey}-side)`}
        stroke={outlineStroke}
        strokeWidth={strokeW}
        strokeLinejoin="round"
        strokeDasharray={dashed ? '5 3' : undefined}
      />
      <path d={rightShadePath} fill="#3a2a14" opacity={isDark ? 0.28 : 0.09} />
      {/* Center vertical crease on front edge */}
      <line
        x1={cx}
        y1={cy + ry + 1}
        x2={cx}
        y2={cy + ry + depth - 1}
        stroke={isDark ? '#ffffff' : '#5a4123'}
        strokeOpacity={isDark ? 0.12 : 0.14}
        strokeWidth="1"
      />

      {/* Layer 4: Top Diamond Face + Specular */}
      <path d={topPath} fill={`url(#${idPrefix}-g-${toneKey}-top)`} />
      <path d={topPath} fill={`url(#${idPrefix}-top-spec)`} />

      {/* Layer 5: White Rim Bevel along front edges */}
      <path
        d={`M ${cx - rx + 4} ${cy + 1} L ${cx} ${cy + ry - 1.5} L ${cx + rx - 4} ${cy + 1}`}
        fill="none"
        stroke="#ffffff"
        strokeOpacity={isDark ? 0.24 : 0.78}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Layer 6: Ink Outline + Glyph + Labels */}
      <path
        d={topPath}
        fill="none"
        stroke={outlineStroke}
        strokeWidth={strokeW}
        strokeLinejoin="round"
        strokeDasharray={dashed ? '5 3' : undefined}
      />

      <IsoGlyph kind={glyph} cx={cx} cy={cy - (subtitle ? 12 : 7)} color={isDark ? tone.ink : '#211e1b'} scale={0.82} />

      <text
        x={cx}
        y={cy + (subtitle ? 5 : 9)}
        textAnchor="middle"
        fill={palette.ink}
        fontSize={title.length > 13 ? '10.2' : '11.2'}
        fontWeight="800"
        fontFamily={SANS_FONT}
      >
        {title}
      </text>

      {subtitle && (
        <text
          x={cx}
          y={cy + 16}
          textAnchor="middle"
          fill={alert ? palette.tones.red.ink : tone.ink}
          fontSize="7.6"
          fontWeight="700"
          fontFamily={MONO_FONT}
        >
          {subtitle}
        </text>
      )}
    </g>
  );
};

export interface IsoCylinder25DProps {
  idPrefix: string;
  cx: number;
  cy: number;
  rx?: number;
  ry?: number;
  bodyH?: number;
  toneKey?: DiagramToneKey;
  palette: TalkDiagramPalette;
  isDark: boolean;
  title: string;
  subtitle?: string;
  alert?: boolean;
  active?: boolean;
  selected?: boolean;
  dimmed?: boolean;
  dashed?: boolean;
  onClick?: () => void;
}

/**
 * True Isometric 2.5D Database cylinder matching designed-to-scale's purple/green cylinders.
 */
export const IsoCylinder25D: React.FC<IsoCylinder25DProps> = ({
  idPrefix,
  cx,
  cy,
  rx = 42,
  ry = 15,
  bodyH = 40,
  toneKey = 'purple',
  palette,
  isDark,
  title,
  subtitle,
  alert = false,
  active = false,
  selected = false,
  dimmed = false,
  dashed = false,
  onClick,
}) => {
  const tone = palette.tones[toneKey];
  const outlineStroke = alert
    ? palette.danger
    : selected || active
    ? palette.inkStrokeOn
    : isDark
    ? tone.stroke
    : '#211e1b';
  const strokeW = selected || alert || active ? 2.1 : 1.85;
  const topCy = cy - bodyH * 0.35;
  const bottomCy = topCy + bodyH;
  const xL = cx - rx;
  const xR = cx + rx;
  const bodyPath = `M ${xL} ${topCy} L ${xL} ${bottomCy} A ${rx} ${ry} 0 0 0 ${xR} ${bottomCy} L ${xR} ${topCy} Z`;
  const ambientFill = isDark ? '#000000' : '#6b5236';
  const ambientOpacity = dimmed ? 0.08 : isDark ? 0.5 : 0.25;

  return (
    <g
      className={onClick ? 'iso-ent' : undefined}
      onClick={onClick}
      data-interactive={onClick ? 'true' : undefined}
      opacity={dimmed ? 0.42 : 1}
      style={{ transition: 'opacity 180ms ease' }}
    >
      {/* Layer 1: Ambient Shadow */}
      <ellipse
        cx={cx}
        cy={bottomCy + 9}
        rx={rx * 0.96}
        ry={ry * 0.95}
        fill={ambientFill}
        opacity={ambientOpacity}
        filter={`url(#${idPrefix}-ambient)`}
      />

      {/* Layer 2: Alert Glow */}
      {alert && (
        <ellipse
          cx={cx}
          cy={topCy + bodyH * 0.5}
          rx={rx + 8}
          ry={bodyH * 0.65}
          fill="#f0552f"
          opacity={isDark ? 0.36 : 0.42}
          filter={`url(#${idPrefix}-alert-glow)`}
          className="iso-pulse"
        />
      )}

      {selected && (
        <ellipse
          cx={cx}
          cy={bottomCy + 2}
          rx={rx + 6}
          ry={ry + 5}
          fill="none"
          stroke={palette.inkStrokeOn}
          strokeWidth="2"
          strokeDasharray="4 3"
          opacity="0.85"
        />
      )}

      {/* Layer 3: Cylinder Side Body + Sheen */}
      <path d={bodyPath} fill={`url(#${idPrefix}-g-${toneKey}-side)`} />
      <path d={bodyPath} fill={`url(#${idPrefix}-cyl-sheen)`} />
      <path
        d={`M ${xL + 1.5} ${topCy + bodyH * 0.46} A ${rx - 1.5} ${ry * 0.88} 0 0 0 ${xR - 1.5} ${topCy + bodyH * 0.46}`}
        fill="none"
        stroke={isDark ? '#ffffff' : '#5a4123'}
        strokeOpacity={isDark ? 0.14 : 0.13}
        strokeWidth="1.1"
      />

      {/* Layer 4: Cylinder Top Face + Specular */}
      <ellipse cx={cx} cy={topCy} rx={rx} ry={ry} fill={`url(#${idPrefix}-g-${toneKey}-top)`} />
      <ellipse cx={cx} cy={topCy} rx={rx - 2} ry={ry - 1.5} fill={`url(#${idPrefix}-top-spec)`} />

      {/* Layer 5: White Rim Bevel */}
      <path
        d={`M ${xL + 3} ${topCy + 0.5} A ${rx - 3} ${ry - 1.5} 0 0 0 ${xR - 3} ${topCy + 0.5}`}
        fill="none"
        stroke="#ffffff"
        strokeOpacity={isDark ? 0.24 : 0.8}
        strokeWidth="1.5"
      />

      {/* Layer 6: Ink Outline + Labels */}
      <path
        d={bodyPath}
        fill="none"
        stroke={outlineStroke}
        strokeWidth={strokeW}
        strokeLinejoin="round"
        strokeDasharray={dashed ? '5 3' : undefined}
      />
      <ellipse
        cx={cx}
        cy={topCy}
        rx={rx}
        ry={ry}
        fill="none"
        stroke={outlineStroke}
        strokeWidth={strokeW}
        strokeDasharray={dashed ? '5 3' : undefined}
      />

      <IsoGlyph kind="database" cx={cx} cy={topCy} color={isDark ? tone.ink : '#211e1b'} scale={0.62} />

      <text
        x={cx}
        y={topCy + ry + 15}
        textAnchor="middle"
        fill={palette.ink}
        fontSize={title.length > 13 ? '9.6' : '11'}
        fontWeight="800"
        fontFamily={SANS_FONT}
      >
        {title}
      </text>
      {subtitle && (
        <text
          x={cx}
          y={topCy + ry + 26.5}
          textAnchor="middle"
          fill={alert ? palette.tones.red.ink : tone.ink}
          fontSize="7.8"
          fontWeight="700"
          fontFamily={MONO_FONT}
        >
          {subtitle}
        </text>
      )}
    </g>
  );
};

export type IsoPillVariant = 'neutral' | 'danger' | 'success' | 'warn' | 'info';

/**
 * Floating diagram pill (`rx="12"`) matching designed-to-scale's `GET /products` & `400 ms · scanning` callouts.
 */
export const IsoFloatingPill: React.FC<{
  x: number;
  y: number;
  text: string;
  variant?: IsoPillVariant;
  palette: TalkDiagramPalette;
  isDark: boolean;
  mono?: boolean;
  dotColor?: string;
}> = ({ x, y, text, variant = 'neutral', palette, isDark, mono = true, dotColor }) => {
  const fontSize = mono ? 8.8 : 9.5;
  const charW = mono ? monoTextWidth(text, fontSize) : Math.ceil(text.length * fontSize * 0.56);
  const padL = dotColor ? 20 : 11;
  const w = Math.max(46, charW + padL + 11);
  const h = 21;

  const colors = (() => {
    switch (variant) {
      case 'danger':
        return {
          fill: palette.tones.red.fill,
          stroke: palette.danger,
          ink: palette.tones.red.ink,
        };
      case 'success':
        return {
          fill: palette.tones.green.fill,
          stroke: palette.success,
          ink: palette.tones.green.ink,
        };
      case 'warn':
        return {
          fill: palette.tones.yellow.fill,
          stroke: palette.amber,
          ink: palette.amberInk,
        };
      case 'info':
        return {
          fill: palette.tones.blue.fill,
          stroke: palette.link,
          ink: palette.tones.blue.ink,
        };
      default:
        return {
          fill: isDark ? '#16181e' : '#fbf7f1',
          stroke: isDark ? '#4b4f5c' : '#34302b',
          ink: palette.ink,
        };
    }
  })();

  return (
    <g>
      <rect
        x={x - w / 2}
        y={y - h / 2}
        width={w}
        height={h}
        rx="10.5"
        transform="translate(1 1.5)"
        fill={palette.dropShadow}
        opacity={isDark ? 0.35 : 0.14}
      />
      <rect
        x={x - w / 2}
        y={y - h / 2}
        width={w}
        height={h}
        rx="10.5"
        fill={colors.fill}
        stroke={colors.stroke}
        strokeWidth="1.3"
      />
      {dotColor && (
        <circle cx={x - w / 2 + 10} cy={y} r="3.2" fill={dotColor} stroke={colors.stroke} strokeWidth="0.9" />
      )}
      <text
        x={dotColor ? x + 5 : x}
        y={y + 3.2}
        textAnchor="middle"
        fill={colors.ink}
        fontSize={fontSize}
        fontWeight="700"
        fontFamily={mono ? MONO_FONT : SANS_FONT}
      >
        {text}
      </text>
    </g>
  );
};

/**
 * Mini Load / Pressure Gauge pill matching designed-to-scale's `[⚙ ████░░ 30%]` badge above a node.
 */
export const IsoMiniGauge: React.FC<{
  x: number;
  y: number;
  percent: number;
  label?: string;
  level: 'good' | 'warn' | 'bad';
  palette: TalkDiagramPalette;
  isDark: boolean;
}> = ({ x, y, percent, label, level, palette, isDark }) => {
  const clamped = Math.max(4, Math.min(100, percent));
  const barW = 36;
  const fillW = Math.round((clamped / 100) * barW);
  const displayText = label ?? `${percent}%`;
  const textW = monoTextWidth(displayText, 8.5);
  const w = 18 + barW + 10 + textW + 10;
  const h = 20;

  const barColor =
    level === 'bad' ? palette.danger : level === 'warn' ? palette.amber : palette.success;
  const border =
    level === 'bad' ? palette.danger : isDark ? '#4b4f5c' : '#34302b';

  return (
    <g>
      <rect
        x={x - w / 2}
        y={y - h / 2}
        width={w}
        height={h}
        rx="10"
        transform="translate(1 1.5)"
        fill={palette.dropShadow}
        opacity={isDark ? 0.35 : 0.14}
      />
      <rect
        x={x - w / 2}
        y={y - h / 2}
        width={w}
        height={h}
        rx="10"
        fill={isDark ? '#16181e' : '#fbf7f1'}
        stroke={border}
        strokeWidth="1.3"
      />
      {/* Status dot */}
      <circle cx={x - w / 2 + 10} cy={y} r="3.4" fill={barColor} />
      {/* Mini progress bar track */}
      <rect
        x={x - w / 2 + 18}
        y={y - 3.5}
        width={barW}
        height="7"
        rx="3.5"
        fill={isDark ? '#262933' : '#e6ddd0'}
      />
      <rect
        x={x - w / 2 + 18}
        y={y - 3.5}
        width={fillW}
        height="7"
        rx="3.5"
        fill={barColor}
      />
      {/* Numeric label */}
      <text
        x={x - w / 2 + 18 + barW + 6}
        y={y + 3}
        fill={level === 'bad' ? palette.tones.red.ink : palette.ink}
        fontSize="8.5"
        fontWeight="800"
        fontFamily={MONO_FONT}
      >
        {displayText}
      </text>
    </g>
  );
};

export interface IsometricNode25DProps {
  idPrefix: string;
  x: number;
  y: number;
  w: number;
  h: number;
  shape?: 'block' | 'cylinder';
  tag: string;
  title: string;
  subtitle: string;
  toneKey: DiagramToneKey;
  palette: TalkDiagramPalette;
  isDark: boolean;
  depth?: number;
  dashed?: boolean;
  alert?: boolean;
  active?: boolean;
  dimmed?: boolean;
  strokeOverride?: string;
  subtitleColor?: string;
  subtitleIsProse?: boolean;
  compact?: boolean;
  glyph?: IsoGlyphKind;
  onClick?: () => void;
}

/**
 * Extruded 2.5D isometric block or database cylinder (6 layers, upright typography, optional click).
 */
export const IsometricNode25D: React.FC<IsometricNode25DProps> = ({
  idPrefix,
  x,
  y,
  w,
  h,
  shape = 'block',
  tag,
  title,
  subtitle,
  toneKey,
  palette,
  isDark,
  depth = 10,
  dashed = false,
  alert = false,
  active = false,
  dimmed = false,
  strokeOverride,
  subtitleColor,
  subtitleIsProse = true,
  compact = false,
  onClick,
}) => {
  const tone = palette.tones[toneKey];
  const outlineStroke = strokeOverride ?? (alert ? palette.danger : active ? palette.inkStrokeOn : tone.stroke);
  const strokeWidth = alert || active ? 2.0 : 1.75;
  const cx = x + w / 2;
  const tagFontSize = compact ? 6.8 : 7.2;
  const tagW = Math.min(w - 14, monoTextWidth(tag, tagFontSize) + 10);
  const titleSize = compact ? 11.5 : 12.5;
  const subSize = compact ? 8.5 : 9.2;

  const ambientFill = isDark ? '#000000' : '#6b5236';
  const ambientOpacity = dimmed ? 0.08 : isDark ? 0.45 : 0.24;
  const rimOpacity = isDark ? 0.22 : 0.78;

  if (shape === 'cylinder') {
    const rx = w / 2;
    const ry = Math.min(11, Math.max(7, Math.round(h * 0.16)));
    const topCy = y + ry;
    const bodyBottomY = y + h - ry + 2;
    const bodyPath = `M ${x} ${topCy} L ${x} ${bodyBottomY} A ${rx} ${ry} 0 0 0 ${x + w} ${bodyBottomY} L ${x + w} ${topCy} Z`;

    return (
      <g
        className={onClick ? 'iso-ent' : undefined}
        onClick={onClick}
        data-interactive={onClick ? 'true' : undefined}
        opacity={dimmed ? 0.56 : 1}
      >
        <ellipse
          cx={cx + 2}
          cy={bodyBottomY + 6}
          rx={rx * 0.94}
          ry={ry * 0.9}
          fill={ambientFill}
          opacity={ambientOpacity}
          filter={`url(#${idPrefix}-ambient)`}
        />
        {alert && (
          <ellipse
            cx={cx}
            cy={y + h / 2 + 2}
            rx={rx + 5}
            ry={h / 2 + 2}
            fill="#f0552f"
            opacity={isDark ? 0.34 : 0.38}
            filter={`url(#${idPrefix}-alert-glow)`}
            className="iso-pulse"
          />
        )}
        <path d={bodyPath} fill={`url(#${idPrefix}-g-${toneKey}-side)`} />
        <path d={bodyPath} fill={`url(#${idPrefix}-cyl-sheen)`} />
        <path
          d={`M ${x + 1} ${topCy + ry + 6} A ${rx - 1} ${ry * 0.85} 0 0 0 ${x + w - 1} ${topCy + ry + 6}`}
          fill="none"
          stroke={isDark ? '#ffffff' : '#5a4123'}
          strokeOpacity={isDark ? 0.1 : 0.12}
          strokeWidth="1"
        />
        <ellipse cx={cx} cy={topCy} rx={rx} ry={ry} fill={`url(#${idPrefix}-g-${toneKey}-top)`} />
        <ellipse cx={cx} cy={topCy} rx={rx - 1.5} ry={ry - 1.2} fill={`url(#${idPrefix}-top-spec)`} />
        <path
          d={`M ${x + 3} ${topCy} A ${rx - 3} ${ry - 1.5} 0 0 0 ${x + w - 3} ${topCy}`}
          fill="none"
          stroke="#ffffff"
          strokeOpacity={rimOpacity}
          strokeWidth="1.4"
        />
        <path
          d={bodyPath}
          fill="none"
          stroke={outlineStroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
          strokeDasharray={dashed ? '5 3' : undefined}
        />
        <ellipse
          cx={cx}
          cy={topCy}
          rx={rx}
          ry={ry}
          fill="none"
          stroke={outlineStroke}
          strokeWidth={strokeWidth}
          strokeDasharray={dashed ? '5 3' : undefined}
        />
        <rect
          x={cx - tagW / 2}
          y={y + 1}
          width={tagW}
          height="13"
          rx="3"
          fill={tone.badgeBg}
          stroke={outlineStroke}
          strokeOpacity="0.45"
          strokeWidth="0.9"
        />
        <text
          x={cx}
          y={y + 10}
          textAnchor="middle"
          fill={tone.ink}
          fontSize={tagFontSize}
          fontWeight="700"
          fontFamily={MONO_FONT}
          letterSpacing="0.06em"
        >
          {tag}
        </text>
        <text
          x={cx}
          y={topCy + ry + (compact ? 14 : 18)}
          textAnchor="middle"
          fill={palette.ink}
          fontSize={titleSize}
          fontWeight="800"
          fontFamily={SANS_FONT}
        >
          {title}
        </text>
        <text
          x={cx}
          y={topCy + ry + (compact ? 27 : 32)}
          textAnchor="middle"
          fill={subtitleColor ?? tone.ink}
          fontSize={subSize}
          fontWeight={subtitleColor ? '700' : '600'}
          fontFamily={subtitleIsProse ? SANS_FONT : MONO_FONT}
        >
          {subtitle}
        </text>
      </g>
    );
  }

  const skewX = Math.round(depth * 0.55);
  const topY = y - Math.round(depth * 0.35);
  const r = 7;

  return (
    <g
      className={onClick ? 'iso-ent' : undefined}
      onClick={onClick}
      data-interactive={onClick ? 'true' : undefined}
      opacity={dimmed ? 0.56 : 1}
    >
      <rect
        x={x + skewX + 1}
        y={topY + depth + 4}
        width={w}
        height={h}
        rx={r}
        fill={ambientFill}
        opacity={ambientOpacity}
        filter={`url(#${idPrefix}-ambient)`}
      />
      {alert && (
        <rect
          x={x - 3}
          y={topY - 3}
          width={w + skewX + 6}
          height={h + depth + 6}
          rx={r + 3}
          fill="#f0552f"
          opacity={isDark ? 0.32 : 0.36}
          filter={`url(#${idPrefix}-alert-glow)`}
          className="iso-pulse"
        />
      )}
      <path
        d={`
          M ${x + r} ${topY + h}
          L ${x + w - r} ${topY + h}
          Q ${x + w} ${topY + h} ${x + w} ${topY + h - r}
          L ${x + w} ${topY + r}
          L ${x + w + skewX} ${topY + r + depth}
          L ${x + w + skewX} ${topY + h - r + depth}
          Q ${x + w + skewX} ${topY + h + depth} ${x + w + skewX - r} ${topY + h + depth}
          L ${x + skewX + r} ${topY + h + depth}
          Q ${x + skewX} ${topY + h + depth} ${x + skewX} ${topY + h + depth - r}
          L ${x} ${topY + h - r}
          Q ${x} ${topY + h} ${x + r} ${topY + h}
          Z
        `}
        fill={`url(#${idPrefix}-g-${toneKey}-side)`}
        stroke={outlineStroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        strokeDasharray={dashed ? '5 3' : undefined}
      />
      <path
        d={`
          M ${x + w} ${topY + r}
          L ${x + w + skewX} ${topY + r + depth}
          L ${x + w + skewX} ${topY + h - r + depth}
          Q ${x + w + skewX} ${topY + h + depth} ${x + w + skewX - r} ${topY + h + depth}
          L ${x + w - r} ${topY + h}
          Q ${x + w} ${topY + h} ${x + w} ${topY + h - r}
          Z
        `}
        fill="#3a2a14"
        opacity={isDark ? 0.28 : 0.1}
      />
      <rect x={x} y={topY} width={w} height={h} rx={r} fill={`url(#${idPrefix}-g-${toneKey}-top)`} />
      <rect x={x + 1} y={topY + 1} width={w - 2} height={h - 2} rx={r - 1} fill={`url(#${idPrefix}-top-spec)`} />
      <path
        d={`M ${x + r} ${topY + 1.5} H ${x + w - r}`}
        fill="none"
        stroke="#ffffff"
        strokeOpacity={rimOpacity}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d={`M ${x + r} ${topY + h - 1.5} H ${x + w - r}`}
        fill="none"
        stroke="#5a4123"
        strokeOpacity={isDark ? 0.25 : 0.09}
        strokeWidth="1.1"
      />
      <rect
        x={x}
        y={topY}
        width={w}
        height={h}
        rx={r}
        fill="none"
        stroke={outlineStroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        strokeDasharray={dashed ? '5 3' : undefined}
      />
      <rect
        x={x + 8}
        y={topY + 6}
        width={tagW}
        height="13"
        rx="3"
        fill={tone.badgeBg}
        stroke={tone.stroke}
        strokeOpacity="0.38"
        strokeWidth="0.9"
      />
      <text
        x={x + 8 + tagW / 2}
        y={topY + 15}
        textAnchor="middle"
        fill={tone.ink}
        fontSize={tagFontSize}
        fontWeight="700"
        fontFamily={MONO_FONT}
        letterSpacing="0.06em"
      >
        {tag}
      </text>
      <text
        x={cx}
        y={topY + h - (compact ? 19 : 21)}
        textAnchor="middle"
        fill={palette.ink}
        fontSize={titleSize}
        fontWeight="800"
        fontFamily={SANS_FONT}
      >
        {title}
      </text>
      <text
        x={cx}
        y={topY + h - (compact ? 6.5 : 7.5)}
        textAnchor="middle"
        fill={subtitleColor ?? tone.ink}
        fontSize={subSize}
        fontWeight={subtitleColor ? '700' : '600'}
        fontFamily={subtitleIsProse ? SANS_FONT : MONO_FONT}
      >
        {subtitle}
      </text>
    </g>
  );
};

export type IsoPacketKind = 'request' | 'response' | 'message' | 'write' | 'fail' | 'handshake';

const PACKET_STYLES: Record<IsoPacketKind, { fill: string; stroke: string; square?: boolean }> = {
  request: { fill: '#f3b47f', stroke: '#1d1b18' },
  response: { fill: '#9fd28f', stroke: '#1d1b18' },
  handshake: { fill: '#fbf6ef', stroke: '#1d1b18' },
  message: { fill: '#efb041', stroke: '#1d1b18', square: true },
  write: { fill: '#5d5466', stroke: '#1d1b18', square: true },
  fail: { fill: '#e5534b', stroke: '#8f2a22' },
};

/**
 * Smooth requestAnimationFrame packet moving along an SVG path via getPointAtLength().
 */
export const IsometricPacket: React.FC<{
  path: string;
  kind?: IsoPacketKind;
  durationMs?: number;
  delayRatio?: number;
  isPaused: boolean;
  replayTick: number;
  isDark: boolean;
  loop?: boolean;
  stopAtRatio?: number;
}> = ({
  path,
  kind = 'request',
  durationMs = 1900,
  delayRatio = 0,
  isPaused,
  replayTick,
  isDark,
  loop = true,
  stopAtRatio = 1,
}) => {
  const pathRef = useRef<SVGPathElement | null>(null);
  const dotRef = useRef<SVGGElement | null>(null);
  const progressRef = useRef<number>(delayRatio);
  const lastTsRef = useRef<number | null>(null);

  useEffect(() => {
    progressRef.current = delayRatio % 1;
    lastTsRef.current = null;
  }, [replayTick, path, delayRatio]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const pathEl = pathRef.current;
    const dotEl = dotRef.current;
    if (!pathEl || !dotEl) return;

    const totalLen = pathEl.getTotalLength();
    if (!Number.isFinite(totalLen) || totalLen <= 0) return;

    const applyPosition = (ratio: number) => {
      const clamped = Math.max(0, Math.min(stopAtRatio, ratio));
      const pt = pathEl.getPointAtLength(clamped * totalLen);
      dotEl.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);
    };

    if (reduced) {
      applyPosition(stopAtRatio * 0.52);
      return;
    }

    applyPosition(progressRef.current * stopAtRatio);
    if (isPaused) {
      lastTsRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (lastTsRef.current === null) {
        lastTsRef.current = now;
      }
      const dt = Math.min(80, now - lastTsRef.current);
      lastTsRef.current = now;

      let next = progressRef.current + dt / durationMs;
      if (loop) {
        next = next % 1;
      } else if (next > 1) {
        next = 1;
      }
      progressRef.current = next;
      applyPosition(next * stopAtRatio);

      if (loop || next < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [path, durationMs, isPaused, replayTick, loop, stopAtRatio]);

  const style = PACKET_STYLES[kind];
  const fill = kind === 'write' && isDark ? '#b8b0cc' : style.fill;
  const stroke = isDark ? '#f2f3f5' : style.stroke;

  return (
    <g aria-hidden="true" data-viewer-only="true">
      <path ref={pathRef} d={path} fill="none" stroke="none" />
      <g ref={dotRef}>
        {style.square ? (
          <rect
            x="-4.4"
            y="-4.4"
            width="8.8"
            height="8.8"
            rx="2"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
          />
        ) : (
          <circle r="4.5" fill={fill} stroke={stroke} strokeWidth="1.5" />
        )}
        {kind === 'fail' && (
          <path d="M-2,-2 L2,2 M2,-2 L-2,2" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
        )}
      </g>
    </g>
  );
};

/**
 * Shared Replay (R) + Pause/Resume (Space) hook for Isometric 2.5D stages.
 */
export function useIsoPlayback(resetKey?: string | number) {
  const [isPaused, setIsPaused] = useState(false);
  const [replayTick, setReplayTick] = useState(0);

  const replay = useCallback(() => {
    setIsPaused(false);
    setReplayTick((t) => t + 1);
  }, []);

  const togglePause = useCallback(() => {
    setIsPaused((p) => !p);
  }, []);

  useEffect(() => {
    setReplayTick((t) => t + 1);
  }, [resetKey]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        replay();
      } else if (e.code === 'Space' && tag !== 'BUTTON' && tag !== 'A') {
        e.preventDefault();
        togglePause();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [replay, togglePause]);

  return { isPaused, replayTick, replay, togglePause };
}

/**
 * Designed-to-Scale style HUD Metric Chips with 3px left semantic bar & flash on value change.
 */
export interface IsoHudMetric {
  label: string;
  value: string;
  tone: 'good' | 'warn' | 'bad' | 'neutral';
}

export const IsoHudStrip: React.FC<{
  metrics: IsoHudMetric[];
  changeKey: string | number;
  compact?: boolean;
}> = ({ metrics, changeKey, compact = false }) => {
  const [flashTick, setFlashTick] = useState(0);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setFlashTick((t) => t + 1);
  }, [changeKey]);

  return (
    <div
      aria-label="Chỉ số hệ thống trực tiếp"
      className={`flex flex-wrap items-stretch gap-2 ${compact ? '' : 'w-full'}`}
    >
      {metrics.map((metric) => {
        const valueColor =
          metric.tone === 'good'
            ? 'text-[var(--green-ink,#2f8a43)] dark:text-[var(--tone-green-ink,#5cc86b)]'
            : metric.tone === 'warn'
            ? 'text-[var(--amber-ink,#a5650c)] dark:text-[var(--tone-amber-ink,#f6d58f)]'
            : metric.tone === 'bad'
            ? 'text-[var(--red-danger,#c0392b)] dark:text-[var(--tone-red-ink,#ffb1aa)]'
            : 'text-[var(--ink,#1d1b18)] dark:text-[var(--ink,#f2f3f5)]';

        return (
          <div
            key={`${metric.label}-${flashTick}`}
            data-level={metric.tone === 'neutral' ? undefined : metric.tone}
            className={`dts-chip flex-1 min-w-[116px] ${flashTick > 0 ? 'is-changed' : ''}`}
          >
            <div className="text-[10px] font-bold uppercase tracking-[0.06em] text-[var(--muted,#6f6961)] dark:text-[var(--muted,#9699a3)] truncate">
              {metric.label}
            </div>
            <div
              className={`dts-chip__value font-mono tabular-nums font-extrabold leading-tight truncate mt-0.5 ${
                compact ? 'text-[12.5px]' : 'text-[13.5px]'
              } ${flashTick > 0 ? 'is-swap' : ''} ${valueColor}`}
            >
              {metric.value}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/**
 * Tactile Replay (R) + Pause (Space) + optional Fullscreen stage tool strip.
 */
export const IsoPlaybackControls: React.FC<{
  isPaused: boolean;
  onReplay: () => void;
  onTogglePause: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}> = ({ isPaused, onReplay, onTogglePause, isFullscreen, onToggleFullscreen }) => (
  <div className="inline-flex items-center gap-1.5 shrink-0">
    <button
      type="button"
      onClick={onReplay}
      title="Phát lại luồng gói tin (Phím R)"
      className="tactile-ghost px-2.5 py-1 text-[11.5px] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
    >
      <RotateCcw className="w-3.5 h-3.5" />
      <span>Replay</span>
      <kbd className="tactile-kbd hidden sm:inline">R</kbd>
    </button>
    <button
      type="button"
      onClick={onTogglePause}
      aria-pressed={isPaused}
      title="Tạm dừng / Chạy tiếp gói tin (Phím Space)"
      className={`px-2.5 py-1 text-[11.5px] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] ${
        isPaused ? 'tactile-pop' : 'tactile-ghost'
      }`}
    >
      {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
      <span>{isPaused ? 'Play' : 'Pause'}</span>
      <kbd className="tactile-kbd hidden md:inline">Space</kbd>
    </button>
    {onToggleFullscreen && (
      <button
        type="button"
        onClick={onToggleFullscreen}
        aria-label={isFullscreen ? 'Thu nhỏ sơ đồ' : 'Mở toàn màn hình sơ đồ'}
        title={isFullscreen ? 'Thu nhỏ (Esc)' : 'Toàn màn hình'}
        className="tactile-ghost p-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
      >
        {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
      </button>
    )}
  </div>
);

/**
 * Compact bottom-left packet legend matching designed-to-scale's `.stage__legend`.
 */
export const IsoPacketLegend: React.FC<{
  items?: { kind: IsoPacketKind; label: string }[];
  isDark?: boolean;
}> = ({
  items = [
    { kind: 'request', label: 'request' },
    { kind: 'write', label: 'write / tx' },
    { kind: 'message', label: 'event' },
    { kind: 'response', label: 'ack / ok' },
    { kind: 'fail', label: 'fault' },
  ],
  isDark = false,
}) => (
  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-[var(--muted,#6f6961)] dark:text-[var(--muted,#9699a3)]">
    {items.map((item) => {
      const style = PACKET_STYLES[item.kind];
      const bg = item.kind === 'write' && isDark ? '#b8b0cc' : style.fill;
      return (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={style.square ? 'w-2.5 h-2.5 rounded-[2px]' : 'w-2.5 h-2.5 rounded-full'}
            style={{
              backgroundColor: bg,
              border: `1.4px solid ${isDark ? '#f2f3f5' : style.stroke}`,
            }}
          />
          <span className="font-mono text-[10.5px]">{item.label}</span>
        </span>
      );
    })}
  </div>
);
