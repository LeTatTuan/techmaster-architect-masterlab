/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Canonical SVG & 2x PNG export helpers (Archify / Diagram-Design standard).
 * Strips viewer-only overlays, resets transient pan/zoom transforms, injects
 * explicit theme background fill, and exports crisp standalone assets.
 */

function prepareCanonicalSvg(svgEl: SVGSVGElement, isDark: boolean): {
  serialized: string;
  width: number;
  height: number;
} {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;

  // Determine canonical viewBox dimensions
  const vb = clone.getAttribute('viewBox');
  let width = 880;
  let height = 500;
  if (vb) {
    const parts = vb.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && !Number.isNaN(parts[2]) && !Number.isNaN(parts[3])) {
      width = parts[2];
      height = parts[3];
    }
  }

  // Remove any transient viewer-only decorations or dimmed focus opacity
  clone.querySelectorAll('[data-viewer-only="true"]').forEach((el) => el.remove());
  clone.querySelectorAll('[data-focus-dim="true"]').forEach((el) => {
    el.removeAttribute('opacity');
    (el as SVGElement).style.opacity = '1';
  });

  // Reset root inline styles and set explicit XML namespaces & sizing
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  clone.removeAttribute('class');
  clone.style.cssText = '';

  // Ensure canonical background rect sits directly behind all artwork
  const bgColor = isDark ? '#0B0F19' : '#FFFFFF';
  const existingBg = clone.querySelector('[data-export-bg="true"]');
  if (!existingBg) {
    const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bgRect.setAttribute('x', '0');
    bgRect.setAttribute('y', '0');
    bgRect.setAttribute('width', String(width));
    bgRect.setAttribute('height', String(height));
    bgRect.setAttribute('fill', bgColor);
    bgRect.setAttribute('data-export-bg', 'true');

    // Insert after <title>, <desc>, <defs> if present
    const defs = clone.querySelector('defs');
    if (defs && defs.nextSibling) {
      clone.insertBefore(bgRect, defs.nextSibling);
    } else if (clone.firstChild) {
      clone.insertBefore(bgRect, clone.firstChild);
    } else {
      clone.appendChild(bgRect);
    }
  }

  const serializer = new XMLSerializer();
  const raw = serializer.serializeToString(clone);
  const serialized = `<?xml version="1.0" encoding="UTF-8"?>\n${raw}`;
  return { serialized, width, height };
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportDiagramSvg(
  svgEl: SVGSVGElement | null,
  filenameSlug: string,
  isDark: boolean
): boolean {
  if (!svgEl) return false;
  const { serialized } = prepareCanonicalSvg(svgEl, isDark);
  const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `${filenameSlug}.svg`);
  return true;
}

export function exportDiagramPng(
  svgEl: SVGSVGElement | null,
  filenameSlug: string,
  isDark: boolean,
  scale = 2
): Promise<boolean> {
  return new Promise((resolve) => {
    if (!svgEl) {
      resolve(false);
      return;
    }

    const { serialized, width, height } = prepareCanonicalSvg(svgEl, isDark);
    const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          resolve(false);
          return;
        }
        ctx.fillStyle = isDark ? '#0B0F19' : '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (pngBlob) => {
            URL.revokeObjectURL(url);
            if (pngBlob) {
              triggerDownload(pngBlob, `${filenameSlug}.png`);
              resolve(true);
            } else {
              resolve(false);
            }
          },
          'image/png',
          1.0
        );
      } catch {
        URL.revokeObjectURL(url);
        resolve(false);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(false);
    };
    img.src = url;
  });
}
