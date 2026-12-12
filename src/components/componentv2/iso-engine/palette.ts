/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Concrete hex palette for the pure-SVG Isometric 2.5D Engine
 * (inspired by designed-to-scale.vercel.app — Warm Tactile Paper in Light,
 * Midnight Phosphor Terminal in Dark).
 */

export const ISO_SANS_FONT =
  '"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
export const ISO_MONO_FONT =
  '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

export type IsoTone = 'orange' | 'blue' | 'purple' | 'green' | 'red' | 'stone';

export interface IsoBlockColors {
  top: string;
  sideLeft: string;
  sideRight: string;
  rim: string;
  ink: string;
  calloutBg: string;
  calloutText: string;
}

export interface IsoPalette {
  canvas: string;
  gridLine: string;
  stroke: string;
  wire: string;
  shadow: string;
  shadowOpacity: number;
  inkPrimary: string;
  inkSecondary: string;
  calloutBg: string;
  calloutShadow: string;
  packets: {
    green: string;
    orange: string;
    purple: string;
    red: string;
    cyan: string;
  };
  tones: Record<IsoTone, IsoBlockColors>;
}

export function getIsoPalette(isDark: boolean): IsoPalette {
  if (isDark) {
    return {
      canvas: '#0b0d13',
      gridLine: 'rgba(148, 163, 184, 0.11)',
      stroke: '#94a3b8',
      wire: '#cbd5e1',
      shadow: '#000000',
      shadowOpacity: 0.45,
      inkPrimary: '#f1f5f9',
      inkSecondary: '#94a3b8',
      calloutBg: '#151923',
      calloutShadow: '#000000',
      packets: {
        green: '#62d26f',
        orange: '#f59e0b',
        purple: '#a78bfa',
        red: '#fb7185',
        cyan: '#22d3ee',
      },
      tones: {
        orange: {
          top: '#47301a',
          sideLeft: '#352212',
          sideRight: '#26180c',
          rim: '#f59e0b',
          ink: '#fde68a',
          calloutBg: '#2b1e10',
          calloutText: '#fcd34d',
        },
        blue: {
          top: '#172b45',
          sideLeft: '#112035',
          sideRight: '#0c1626',
          rim: '#38bdf8',
          ink: '#bae6fd',
          calloutBg: '#102136',
          calloutText: '#7dd3fc',
        },
        purple: {
          top: '#2a2147',
          sideLeft: '#201838',
          sideRight: '#161128',
          rim: '#a78bfa',
          ink: '#ddd6fe',
          calloutBg: '#1f1836',
          calloutText: '#c4b5fd',
        },
        green: {
          top: '#153322',
          sideLeft: '#102619',
          sideRight: '#0b1b12',
          rim: '#62d26f',
          ink: '#bbf7d0',
          calloutBg: '#102619',
          calloutText: '#86efac',
        },
        red: {
          top: '#3f1920',
          sideLeft: '#301218',
          sideRight: '#220c10',
          rim: '#fb7185',
          ink: '#fecdd3',
          calloutBg: '#311319',
          calloutText: '#fda4af',
        },
        stone: {
          top: '#1e2330',
          sideLeft: '#161a24',
          sideRight: '#10131b',
          rim: '#64748b',
          ink: '#e2e8f0',
          calloutBg: '#151923',
          calloutText: '#cbd5e1',
        },
      },
    };
  }

  return {
    canvas: '#faf3e9',
    gridLine: 'rgba(124, 106, 86, 0.14)',
    stroke: '#1d1b18',
    wire: '#1d1b18',
    shadow: '#503c23',
    shadowOpacity: 0.18,
    inkPrimary: '#1d1b18',
    inkSecondary: '#4a433b',
    calloutBg: '#fffdf9',
    calloutShadow: '#1d1b18',
    packets: {
      green: '#6bc46d',
      orange: '#f2a154',
      purple: '#9b7be8',
      red: '#e5534b',
      cyan: '#22b8cf',
    },
    tones: {
      orange: {
        top: '#fbd9b4',
        sideLeft: '#f2be89',
        sideRight: '#e3a264',
        rim: '#fff5e8',
        ink: '#1d1b18',
        calloutBg: '#fbe8d2',
        calloutText: '#7c3f0c',
      },
      blue: {
        top: '#cfe3fa',
        sideLeft: '#accaf0',
        sideRight: '#8cb3e4',
        rim: '#f2f8ff',
        ink: '#1d1b18',
        calloutBg: '#e1effd',
        calloutText: '#164e85',
      },
      purple: {
        top: '#e3d8f7',
        sideLeft: '#cdbced',
        sideRight: '#b59ee0',
        rim: '#f7f3ff',
        ink: '#1d1b18',
        calloutBg: '#ede6fa',
        calloutText: '#4c2d8a',
      },
      green: {
        top: '#d5ecc9',
        sideLeft: '#b3d9a3',
        sideRight: '#92c47e',
        rim: '#f3fbf0',
        ink: '#1d1b18',
        calloutBg: '#e3f3dc',
        calloutText: '#1f5e2c',
      },
      red: {
        top: '#fad4ce',
        sideLeft: '#eeada3',
        sideRight: '#df897d',
        rim: '#fff2f0',
        ink: '#1d1b18',
        calloutBg: '#f9d8d3',
        calloutText: '#8f221b',
      },
      stone: {
        top: '#f3ece2',
        sideLeft: '#e2d7c7',
        sideRight: '#cfc1ad',
        rim: '#fffdf9',
        ink: '#1d1b18',
        calloutBg: '#fffdf9',
        calloutText: '#1d1b18',
      },
    },
  };
}
