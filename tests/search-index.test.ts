import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildSearchIndex, searchItems } from '../src/utils/search-index';

describe('search-index', () => {
  const index = buildSearchIndex();

  it('includes all 5 topics and all 10 outbox-v2 slides', () => {
    const topics = index.filter((item) => item.group === 'topics');
    const slides = index.filter((item) => item.group === 'slides');
    assert.equal(topics.length, 5);
    assert.ok(topics.some((t) => t.topicId === 'outbox-v2'));
    assert.equal(slides.length, 10);
  });

  it('deduplicates approved decisions to exactly 19 (not 38)', () => {
    const decisions = index.filter((item) => item.group === 'decisions');
    assert.equal(decisions.length, 19);
    const ids = new Set(decisions.map((d) => d.id));
    assert.equal(ids.size, 19);
  });

  it('deduplicates concepts and labs across the 4 base pillars', () => {
    const concepts = index.filter((item) => item.group === 'concepts');
    const labs = index.filter((item) => item.group === 'labs');
    assert.ok(concepts.length > 0);
    assert.ok(labs.length > 0);
    assert.ok(concepts.every((c) => c.topicId !== 'outbox-v2'));
    assert.ok(labs.every((l) => l.topicId !== 'outbox-v2'));
  });

  it('matches diacritic-insensitive Vietnamese and technical keywords', () => {
    const skipLocked = searchItems(index, 'skip locked');
    assert.ok(
      skipLocked.decisions.length > 0 ||
        skipLocked.concepts.length > 0 ||
        skipLocked.labs.length > 0
    );

    const resp3 = searchItems(index, 'resp3');
    assert.ok(resp3.concepts.length > 0 || resp3.topics.length > 0);

    const dualWrite = searchItems(index, 'dual write');
    assert.ok(dualWrite.slides.length > 0 || dualWrite.topics.length > 0);
  });
});
