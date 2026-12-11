/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Resolved colors for the talk-deck SVG diagrams (Warm Tactile Technical Notebook in light mode,
 * Midnight Phosphor Terminal in dark mode). Every value is a literal hex/rgba string (never a CSS
 * var(...)) so the same palette renders identically on screen and in standalone SVG/PNG 2x exports.
 */

export type DiagramToneKey = 'blue' | 'purple' | 'yellow' | 'green' | 'orange' | 'slab' | 'red';

export interface DiagramToneColors {
  fill: string;
  stroke: string;
  ink: string;
  badgeBg: string;
}

export interface TalkDiagramPalette {
  paper: string;
  ink: string;
  muted: string;
  rule: string;
  lifeline: string;
  activationFill: string;
  frameFill: string;
  frameStroke: string;
  rowActiveFill: string;
  rowActiveStroke: string;
  link: string;
  success: string;
  successWash: string;
  danger: string;
  dangerWash: string;
  tagFill: string;
  gridStroke: string;
  gridOpacity: number;
  inkStroke: string;
  inkStrokeOn: string;
  dropShadow: string;
  dropShadowOpacity: number;
  amber: string;
  amberWash: string;
  amberInk: string;
  tones: Record<DiagramToneKey, DiagramToneColors>;
}

export const MONO_FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace";
export const SANS_FONT = "'Be Vietnam Pro', system-ui, -apple-system, sans-serif";

const LIGHT_TONES: Record<DiagramToneKey, DiagramToneColors> = {
  blue: { fill: '#dfebf9', stroke: '#1d1b18', ink: '#1f63a0', badgeBg: '#cde0f5' },
  purple: { fill: '#f2eaf9', stroke: '#1d1b18', ink: '#5a43a6', badgeBg: '#e6dbf4' },
  yellow: { fill: '#fff3d6', stroke: '#1d1b18', ink: '#6d4a0c', badgeBg: '#fee7b8' },
  green: { fill: '#e2f2d7', stroke: '#1d1b18', ink: '#24521c', badgeBg: '#cfe3b2' },
  orange: { fill: '#fee6cc', stroke: '#1d1b18', ink: '#b8602f', badgeBg: '#fcd4ad' },
  slab: { fill: '#f7f0e7', stroke: '#1d1b18', ink: '#34302b', badgeBg: '#ebe2d6' },
  red: { fill: '#fbebe7', stroke: '#8f2a22', ink: '#8f2a22', badgeBg: '#f8d5cf' },
};

const DARK_TONES: Record<DiagramToneKey, DiagramToneColors> = {
  blue: { fill: '#17263a', stroke: '#5b9fe0', ink: '#b7d7f8', badgeBg: '#1f334d' },
  purple: { fill: '#1b192b', stroke: '#9d88e2', ink: '#d5caff', badgeBg: '#2a2543' },
  yellow: { fill: '#27210f', stroke: '#e3ae3c', ink: '#f6d58f', badgeBg: '#362c14' },
  green: { fill: '#13231a', stroke: '#62d26f', ink: '#b6edba', badgeBg: '#1a3320' },
  orange: { fill: '#2e1f14', stroke: '#e8834d', ink: '#ffc8a4', badgeBg: '#3d2818' },
  slab: { fill: '#15171c', stroke: '#6a6e7b', ink: '#d3d6dc', badgeBg: '#1c1f26' },
  red: { fill: '#27161a', stroke: '#ef6a61', ink: '#ffb1aa', badgeBg: '#3a1c20' },
};

export function getTalkDiagramPalette(isDark: boolean): TalkDiagramPalette {
  if (isDark) {
    return {
      paper: '#0e1015',
      ink: '#f2f3f5',
      muted: '#9699a3',
      rule: '#343740',
      lifeline: 'rgba(150, 153, 163, 0.34)',
      activationFill: 'rgba(150, 153, 163, 0.14)',
      frameFill: '#121419',
      frameStroke: '#343740',
      rowActiveFill: '#16271b',
      rowActiveStroke: '#62d26f',
      link: '#5b9fe0',
      success: '#62d26f',
      successWash: '#13231a',
      danger: '#ef6a61',
      dangerWash: '#27161a',
      tagFill: '#191b21',
      gridStroke: '#343740',
      gridOpacity: 0.28,
      inkStroke: '#6a6e7b',
      inkStrokeOn: '#62d26f',
      dropShadow: '#000000',
      dropShadowOpacity: 0.42,
      amber: '#f0b455',
      amberWash: '#2b2313',
      amberInk: '#f6d58f',
      tones: DARK_TONES,
    };
  }

  return {
    paper: '#faf3e9',
    ink: '#1d1b18',
    muted: '#6f6961',
    rule: '#c6bbac',
    lifeline: 'rgba(29, 27, 24, 0.24)',
    activationFill: 'rgba(29, 27, 24, 0.08)',
    frameFill: '#f7efe4',
    frameStroke: '#c6bbac',
    rowActiveFill: '#eef3e2',
    rowActiveStroke: '#1d1b18',
    link: '#1f63a0',
    success: '#2f8a43',
    successWash: '#e8efd9',
    danger: '#c0392b',
    dangerWash: '#fbebe7',
    tagFill: '#f1e8db',
    gridStroke: '#a8916f',
    gridOpacity: 0.24,
    inkStroke: '#1d1b18',
    inkStrokeOn: '#1d1b18',
    dropShadow: '#1d1b18',
    dropShadowOpacity: 0.15,
    amber: '#a5650c',
    amberWash: '#fbe5bd',
    amberInk: '#6d4a0c',
    tones: LIGHT_TONES,
  };
}

/** Width budget for mono labels (diagram-design style guide: ~0.62em per character). */
export function monoTextWidth(text: string, fontSize: number): number {
  return Math.ceil(text.length * fontSize * 0.62);
}
