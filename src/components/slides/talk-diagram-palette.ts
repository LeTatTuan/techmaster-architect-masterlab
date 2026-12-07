/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Resolved colors for the talk-deck SVG diagrams. SVG needs literal values (not Tailwind classes)
 * so the same palette serves the screen and the SVG/PNG export.
 */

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
}

export const MONO_FONT = 'ui-monospace, SFMono-Regular, Menlo, monospace';
export const SANS_FONT = "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";

export function getTalkDiagramPalette(isDark: boolean): TalkDiagramPalette {
  return {
    paper: isDark ? '#0B0F19' : '#FFFFFF',
    ink: isDark ? '#F1F5F9' : '#0F172A',
    muted: isDark ? '#94A3B8' : '#64748B',
    rule: isDark ? '#334155' : '#CBD5E1',
    lifeline: isDark ? 'rgba(148, 163, 184, 0.32)' : 'rgba(15, 23, 42, 0.22)',
    activationFill: isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.06)',
    frameFill: isDark ? 'rgba(241, 245, 249, 0.04)' : 'rgba(15, 23, 42, 0.02)',
    frameStroke: isDark ? 'rgba(148, 163, 184, 0.34)' : 'rgba(15, 23, 42, 0.22)',
    rowActiveFill: isDark ? 'rgba(6, 182, 212, 0.10)' : 'rgba(8, 145, 178, 0.06)',
    rowActiveStroke: isDark ? 'rgba(34, 211, 238, 0.36)' : 'rgba(8, 145, 178, 0.30)',
    link: isDark ? '#22D3EE' : '#0891B2',
    success: isDark ? '#34D399' : '#059669',
    successWash: isDark ? 'rgba(52, 211, 153, 0.07)' : 'rgba(5, 150, 105, 0.05)',
    danger: isDark ? '#FB7185' : '#E11D48',
    dangerWash: isDark ? 'rgba(251, 113, 133, 0.10)' : 'rgba(225, 29, 72, 0.06)',
    tagFill: isDark ? '#141B2D' : '#F1F5F9',
  };
}

/** Width budget for mono labels (diagram-design style guide: ~0.62em per character). */
export function monoTextWidth(text: string, fontSize: number): number {
  return Math.ceil(text.length * fontSize * 0.62);
}
