/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Concrete hex palette matching src/styles/vnext-tokens.css so pure SVG
 * diagrams render identically in the browser AND when exported to SVG / 2x PNG.
 */

export const V2_SANS_FONT =
  '"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
export const V2_MONO_FONT =
  '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

export type V2DiagramTone = 'default' | 'accent' | 'success' | 'warn' | 'danger';

export interface V2DiagramToneColors {
  fill: string;
  stroke: string;
  ink: string;
  badgeBg: string;
}

export interface V2DiagramPalette {
  canvas: string;
  surface: string;
  gridDot: string;
  inkPrimary: string;
  inkSecondary: string;
  inkMuted: string;
  border: string;
  borderStrong: string;
  tones: Record<V2DiagramTone, V2DiagramToneColors>;
}

export function getV2DiagramPalette(isDark: boolean): V2DiagramPalette {
  if (isDark) {
    return {
      canvas: '#090b10',
      surface: '#111520',
      gridDot: 'rgba(148, 163, 184, 0.16)',
      inkPrimary: '#f1f5f9',
      inkSecondary: '#94a3b8',
      inkMuted: '#64748b',
      border: '#232b3e',
      borderStrong: '#334155',
      tones: {
        default: {
          fill: '#111520',
          stroke: '#334155',
          ink: '#cbd5e1',
          badgeBg: '#181e2e',
        },
        accent: {
          fill: '#0d1d29',
          stroke: '#22d3ee',
          ink: '#22d3ee',
          badgeBg: 'rgba(34, 211, 238, 0.14)',
        },
        success: {
          fill: '#0d211b',
          stroke: '#34d399',
          ink: '#34d399',
          badgeBg: 'rgba(52, 211, 153, 0.14)',
        },
        warn: {
          fill: '#221b0d',
          stroke: '#fbbf24',
          ink: '#fbbf24',
          badgeBg: 'rgba(251, 191, 36, 0.14)',
        },
        danger: {
          fill: '#241118',
          stroke: '#fb7185',
          ink: '#fb7185',
          badgeBg: 'rgba(251, 113, 133, 0.14)',
        },
      },
    };
  }

  return {
    canvas: '#f8fafc',
    surface: '#ffffff',
    gridDot: 'rgba(15, 23, 42, 0.1)',
    inkPrimary: '#0f172a',
    inkSecondary: '#475569',
    inkMuted: '#64748b',
    border: '#cbd5e1',
    borderStrong: '#94a3b8',
    tones: {
      default: {
        fill: '#ffffff',
        stroke: '#cbd5e1',
        ink: '#334155',
        badgeBg: '#f1f5f9',
      },
      accent: {
        fill: '#ecfeff',
        stroke: '#0891b2',
        ink: '#0e7490',
        badgeBg: 'rgba(8, 145, 178, 0.12)',
      },
      success: {
        fill: '#ecfdf5',
        stroke: '#059669',
        ink: '#047857',
        badgeBg: 'rgba(5, 150, 105, 0.12)',
      },
      warn: {
        fill: '#fffbeb',
        stroke: '#d97706',
        ink: '#b45309',
        badgeBg: 'rgba(217, 119, 6, 0.12)',
      },
      danger: {
        fill: '#fff1f2',
        stroke: '#e11d48',
        ink: '#be123c',
        badgeBg: 'rgba(225, 29, 72, 0.12)',
      },
    },
  };
}
