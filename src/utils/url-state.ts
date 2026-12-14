/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SectionId, TopicId } from '../types/architecture';

export type AppViewMode = 'learn' | 'practice' | 'blueprints' | 'cheatsheets';

export interface InitialUrlState {
  topic: TopicId | null;
  view: AppViewMode;
  section: SectionId | null;
  detail: string | null;
  openSlides: boolean;
  slideIndex: number;
}

export interface SyncUrlParams {
  topic: TopicId;
  view: AppViewMode;
  section: SectionId;
  detail?: string | null;
  slideModeOpen: boolean;
  slideIndex?: number;
}

const VALID_TOPICS: readonly TopicId[] = [
  'caching',
  'grpc',
  'saga',
  'outbox',
  'outbox-v2',
];

const VALID_VIEWS: readonly AppViewMode[] = [
  'learn',
  'practice',
  'blueprints',
  'cheatsheets',
];

const VALID_SECTIONS: readonly SectionId[] = [
  'evolution',
  'primitives',
  'sequence_contracts',
  'case_studies',
  'glossary',
  'roadmap',
  'code_lab_quiz',
];

function isValidTopicId(value: string | null): value is TopicId {
  return value !== null && (VALID_TOPICS as readonly string[]).includes(value);
}

function isValidView(value: string | null): value is AppViewMode {
  return value !== null && (VALID_VIEWS as readonly string[]).includes(value);
}

function isValidSectionId(value: string | null): value is SectionId {
  return value !== null && (VALID_SECTIONS as readonly string[]).includes(value);
}

/**
 * Parse initial deep-link query params safely using standard History query params
 * (never hash routing), preserving backward compatibility with
 * `?topic=outbox-v2&mode=slides&slide=3`.
 */
export function parseInitialUrlState(
  search: string,
  maxSlides = 10
): InitialUrlState {
  const params = new URLSearchParams(search);
  const rawTopic = params.get('topic');
  const rawView = params.get('view');
  const rawSection = params.get('section');
  const rawDetail = params.get('detail');

  const topic: TopicId | null = isValidTopicId(rawTopic) ? rawTopic : null;
  const view: AppViewMode = isValidView(rawView) ? rawView : 'learn';
  const section: SectionId | null = isValidSectionId(rawSection) ? rawSection : null;
  const detail: string | null =
    rawDetail && /^[a-z0-9_-]{1,64}$/i.test(rawDetail.trim()) ? rawDetail.trim() : null;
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
    view,
    section,
    detail,
    openSlides,
    slideIndex,
  };
}

/**
 * Synchronize URL query parameters cleanly using `history.replaceState`.
 * Accepts either the structured SyncUrlParams object or legacy `(topic, slideModeOpen)`.
 */
export function syncUrlState(paramsOrTopic: SyncUrlParams | TopicId, legacySlideModeOpen?: boolean): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) {
    return;
  }

  const input: SyncUrlParams =
    typeof paramsOrTopic === 'string'
      ? {
          topic: paramsOrTopic,
          view: 'learn',
          section: 'evolution',
          detail: null,
          slideModeOpen: Boolean(legacySlideModeOpen),
        }
      : paramsOrTopic;

  try {
    const url = new URL(window.location.href);
    const params = url.searchParams;

    if (input.slideModeOpen) {
      params.set('topic', input.topic);
      params.set('mode', 'slides');
      if (typeof input.slideIndex === 'number' && input.slideIndex >= 0) {
        params.set('slide', String(input.slideIndex + 1));
      }
      params.delete('view');
      params.delete('section');
      params.delete('detail');
    } else {
      params.delete('mode');
      params.delete('slide');

      if (input.view === 'learn') {
        params.delete('view');
        params.delete('detail');
        params.set('topic', input.topic);
        if (input.section && input.section !== 'evolution') {
          params.set('section', input.section);
        } else {
          params.delete('section');
        }
      } else {
        params.set('view', input.view);
        params.delete('topic');
        params.delete('section');
        if (input.detail) {
          params.set('detail', input.detail);
        } else {
          params.delete('detail');
        }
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
