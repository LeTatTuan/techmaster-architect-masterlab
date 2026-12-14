import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { KeyboardContext, resolveGlobalKeyboardAction } from '../src/utils/keyboard-arbiter';

const baseCtx: KeyboardContext = {
  searchOpen: false,
  slideModeOpen: false,
  stageFullscreen: false,
  drawerOpen: false,
  view: 'learn',
  hasActiveStage: true,
  hasActiveQuiz: false,
  isEditableTarget: false,
};

const ev = (key: string, mods: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean }> = {}) => ({
  key,
  ctrlKey: mods.ctrlKey ?? false,
  metaKey: mods.metaKey ?? false,
  altKey: mods.altKey ?? false,
  shiftKey: mods.shiftKey ?? false,
});

describe('resolveGlobalKeyboardAction', () => {
  it('triggers toggle_search on Ctrl+K / Cmd+K outside slide mode', () => {
    assert.deepEqual(resolveGlobalKeyboardAction(ev('k', { ctrlKey: true }), baseCtx), {
      action: { type: 'toggle_search' },
      preventDefault: true,
    });
    assert.deepEqual(resolveGlobalKeyboardAction(ev('K', { metaKey: true }), { ...baseCtx, isEditableTarget: true }), {
      action: { type: 'toggle_search' },
      preventDefault: true,
    });
  });

  it('blocks background shortcuts when search modal is open', () => {
    const ctx = { ...baseCtx, searchOpen: true };
    assert.equal(resolveGlobalKeyboardAction(ev('ArrowRight'), ctx).action, null);
    assert.equal(resolveGlobalKeyboardAction(ev(' '), ctx).action, null);
    assert.deepEqual(resolveGlobalKeyboardAction(ev('Escape'), ctx).action, { type: 'escape' });
  });

  it('yields all shortcuts to SlideDeckMode when open', () => {
    const ctx = { ...baseCtx, slideModeOpen: true };
    assert.equal(resolveGlobalKeyboardAction(ev('ArrowRight'), ctx).action, null);
    assert.equal(resolveGlobalKeyboardAction(ev('k', { ctrlKey: true }), ctx).action, null);
    assert.equal(resolveGlobalKeyboardAction(ev('Escape'), ctx).action, null);
  });

  it('ignores navigation keys when typing inside an editable input', () => {
    const ctx = { ...baseCtx, isEditableTarget: true };
    assert.equal(resolveGlobalKeyboardAction(ev('ArrowLeft'), ctx).action, null);
    assert.equal(resolveGlobalKeyboardAction(ev('r'), ctx).action, null);
    assert.equal(resolveGlobalKeyboardAction(ev(' '), ctx).action, null);
    assert.equal(resolveGlobalKeyboardAction(ev('1'), { ...ctx, view: 'practice', hasActiveQuiz: true }).action, null);
  });

  it('handles stage shortcuts (ArrowLeft/ArrowRight/R/Space) in learn mode', () => {
    assert.deepEqual(resolveGlobalKeyboardAction(ev('ArrowLeft'), baseCtx), {
      action: { type: 'prev_step' },
      preventDefault: true,
    });
    assert.deepEqual(resolveGlobalKeyboardAction(ev('ArrowRight'), baseCtx), {
      action: { type: 'next_step' },
      preventDefault: true,
    });
    assert.deepEqual(resolveGlobalKeyboardAction(ev('r'), baseCtx), {
      action: { type: 'replay' },
      preventDefault: true,
    });
    assert.deepEqual(resolveGlobalKeyboardAction(ev(' '), baseCtx), {
      action: { type: 'toggle_pause' },
      preventDefault: true,
    });
  });

  it('handles 1-4 quick option selection in practice quiz mode', () => {
    const ctx: KeyboardContext = { ...baseCtx, view: 'practice', hasActiveStage: false, hasActiveQuiz: true };
    assert.deepEqual(resolveGlobalKeyboardAction(ev('1'), ctx), {
      action: { type: 'select_option', index: 0 },
      preventDefault: true,
    });
    assert.deepEqual(resolveGlobalKeyboardAction(ev('4'), ctx), {
      action: { type: 'select_option', index: 3 },
      preventDefault: true,
    });
    assert.equal(resolveGlobalKeyboardAction(ev('5'), ctx).action, null);
  });
});
