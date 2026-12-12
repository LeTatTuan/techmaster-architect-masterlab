/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TopicId } from '../types/architecture';

export interface InitialUrlState {
  topic: TopicId | null;
  openSlides: boolean;
  slideIndex: number;
}

const VALID_TOPICS: readonly TopicId[] = [
  'caching',
  'grpc',
  'saga',
  'outbox',
  'outbox-v2',
  'outbox-next',
];

function isValidTopicId(value: string | null): value is TopicId {
  return value !== null && (VALID_TOPICS as readonly string[]).includes(value);
}

/**
 * Parse initial deep-link query params safely, e.g.
 * `?topic=outbox-v2&mode=slides&slide=3`.
 *
 * - Unknown/missing `topic` resolves to `null` (caller falls back to default).
 * - `mode=slides` opens Slide Deck Mode immediately.
 * - `slide` is 1-based (`1..maxSlides`) and converted to a clamped 0-based index;
 *   `NaN` or `<= 0` resolves to `0`.
 */
export function parseInitialUrlState(
  search: string,
  maxSlides = 10
): InitialUrlState {
  const params = new URLSearchParams(search);
  const rawTopic = params.get('topic');
  const topic: TopicId | null = isValidTopicId(rawTopic) ? rawTopic : null;
  const openSlides = params.get('mode') === 'slides';

  const upperBound = Math.max(0, maxSlides - 1);
  const rawSlide = params.get('slide');
  let slideIndex = 0;

  if (rawSlide !== null && rawSlide.trim() !== '') {
    const parsed = Number.parseInt(rawSlide, 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      slideIndex = Math.min(upperBound, parsed - 1);
    }
  }

  return {
    topic,
    openSlides,
    slideIndex,
  };
}

/**
 * Synchronize URL query parameters cleanly using `history.replaceState`
 * without triggering a page reload.
 */
export function syncUrlState(topic: TopicId, slideModeOpen: boolean): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) {
    return;
  }

  try {
    const url = new URL(window.location.href);
    const params = url.searchParams;

    if (topic === 'outbox-v2') {
      params.set('topic', 'outbox-v2');
      if (slideModeOpen) {
        params.set('mode', 'slides');
      } else {
        params.delete('mode');
        params.delete('slide');
      }
    } else {
      params.delete('mode');
      params.delete('slide');

      const existingTopic = params.get('topic');
      if (existingTopic === 'outbox-v2' || (existingTopic !== null && !isValidTopicId(existingTopic))) {
        params.delete('topic');
      } else if (existingTopic !== null) {
        params.set('topic', topic);
      }
    }

    const query = params.toString();
    const nextUrl = `${url.pathname}${query ? `?${query}` : ''}${url.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    if (nextUrl !== currentUrl) {
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  } catch {
    // Ignore history API errors in restricted environments
  }
}
