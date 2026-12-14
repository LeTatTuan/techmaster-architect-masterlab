import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseInitialUrlState } from '../src/utils/url-state';

describe('parseInitialUrlState', () => {
  it('preserves backward compatibility for ?topic=outbox-v2&mode=slides&slide=3', () => {
    const state = parseInitialUrlState('?topic=outbox-v2&mode=slides&slide=3');
    assert.deepEqual(state, {
      topic: 'outbox-v2',
      view: 'learn',
      section: null,
      detail: null,
      openSlides: true,
      slideIndex: 2,
    });
  });

  it('parses cross-topic hub deep links (?view=cheatsheets&detail=outbox)', () => {
    const state = parseInitialUrlState('?view=cheatsheets&detail=outbox');
    assert.deepEqual(state, {
      topic: null,
      view: 'cheatsheets',
      section: null,
      detail: 'outbox',
      openSlides: false,
      slideIndex: 0,
    });
  });

  it('parses topic + view + section deep links', () => {
    const state = parseInitialUrlState('?topic=grpc&view=learn&section=sequence_contracts');
    assert.deepEqual(state, {
      topic: 'grpc',
      view: 'learn',
      section: 'sequence_contracts',
      detail: null,
      openSlides: false,
      slideIndex: 0,
    });
  });

  it('falls back safely on invalid/garbage query parameters', () => {
    const state = parseInitialUrlState('?topic=unknown&view=bogus&section=999&slide=-5');
    assert.deepEqual(state, {
      topic: null,
      view: 'learn',
      section: null,
      detail: null,
      openSlides: false,
      slideIndex: 0,
    });
  });

  it('clamps slide index to maxSlides - 1', () => {
    const state = parseInitialUrlState('?topic=outbox-v2&mode=slides&slide=99', 10);
    assert.equal(state.slideIndex, 9);
  });
});
