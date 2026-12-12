/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TopicId } from '../types/architecture';

export interface InitialUrlState {
  topic: TopicId | null;
  page: string | null;
  openSlides: boolean;
  slideIndex: number;
}

const NAV_STORAGE_KEY = 'techmaster_nav_state';

const VALID_TOPICS: readonly TopicId[] = [
  'caching',
  'grpc',
  'saga',
  'outbox',
  'outbox-v2',
  'outbox-next',
];

function isValidTopicId(value: unknown): value is TopicId {
  return typeof value === 'string' && (VALID_TOPICS as readonly string[]).includes(value);
}

function loadStoredNavState(maxSlides: number): InitialUrlState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(NAV_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !isValidTopicId(parsed.topic)) return null;
    const upperBound = Math.max(0, maxSlides - 1);
    const rawSlide = typeof parsed.slideIndex === 'number' ? parsed.slideIndex : 0;
    return {
      topic: parsed.topic,
      page: typeof parsed.page === 'string' && parsed.page.trim() !== '' ? parsed.page : null,
      openSlides: Boolean(parsed.openSlides),
      slideIndex: Math.max(0, Math.min(upperBound, Math.floor(rawSlide))),
    };
  } catch {
    return null;
  }
}

/**
 * Parse initial deep-link query params safely, e.g.
 * `?topic=outbox-next&page=outbox-core&mode=slides&slide=3`.
 *
 * - Falls back to persisted `localStorage` navigation state when the URL has no `topic`.
 * - `mode=slides` opens Slide Deck Mode immediately.
 * - `slide` is 1-based (`1..maxSlides`) and converted to a clamped 0-based index;
 *   `NaN` or `<= 0` resolves to `0`.
 */
export function parseInitialUrlState(
  search: string,
  maxSlides = 20
): InitialUrlState {
  const params = new URLSearchParams(search);
  const rawTopic = params.get('topic');
  const urlTopic: TopicId | null = isValidTopicId(rawTopic) ? rawTopic : null;

  if (!urlTopic) {
    const stored = loadStoredNavState(maxSlides);
    if (stored) {
      return stored;
    }
  }

  const rawPage = params.get('page');
  const page = rawPage && rawPage.trim() !== '' ? rawPage.trim() : null;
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
    topic: urlTopic,
    page,
    openSlides,
    slideIndex,
  };
}

/**
 * Synchronize URL query parameters cleanly using `history.replaceState`
 * and persist navigation state to `localStorage` so F5 / reload stays on the exact page or slide.
 */
export function syncUrlState(
  topic: TopicId,
  page: string,
  slideModeOpen: boolean,
  slideIndex = 0
): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(
      NAV_STORAGE_KEY,
      JSON.stringify({
        topic,
        page,
        openSlides: slideModeOpen,
        slideIndex,
      })
    );
  } catch {
    // Ignore storage errors in restricted environments
  }

  if (!window.history?.replaceState) {
    return;
  }

  try {
    const url = new URL(window.location.href);
    const params = url.searchParams;

    params.set('topic', topic);
    if (page && page.trim() !== '') {
      params.set('page', page);
    } else {
      params.delete('page');
    }

    if (slideModeOpen) {
      params.set('mode', 'slides');
      params.set('slide', String(Math.max(1, slideIndex + 1)));
    } else {
      params.delete('mode');
      params.delete('slide');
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
