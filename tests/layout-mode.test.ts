import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveLayoutMode } from '../src/utils/layout-mode';

describe('resolveLayoutMode', () => {
  it('returns desktop at >= 1200px', () => {
    assert.equal(resolveLayoutMode(1440), 'desktop');
    assert.equal(resolveLayoutMode(1200), 'desktop');
  });

  it('returns tablet between 960px and 1199px', () => {
    assert.equal(resolveLayoutMode(1199), 'tablet');
    assert.equal(resolveLayoutMode(1024), 'tablet');
    assert.equal(resolveLayoutMode(960), 'tablet');
  });

  it('returns stack at <= 959px', () => {
    assert.equal(resolveLayoutMode(959), 'stack');
    assert.equal(resolveLayoutMode(390), 'stack');
    assert.equal(resolveLayoutMode(320), 'stack');
  });
});
