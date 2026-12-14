/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppViewMode } from './url-state';

export type KeyboardAction =
  | { type: 'toggle_search' }
  | { type: 'escape' }
  | { type: 'prev_step' }
  | { type: 'next_step' }
  | { type: 'replay' }
  | { type: 'toggle_pause' }
  | { type: 'select_option'; index: number };

export interface KeyboardContext {
  searchOpen: boolean;
  slideModeOpen: boolean;
  stageFullscreen: boolean;
  drawerOpen: boolean;
  view: AppViewMode;
  hasActiveStage: boolean;
  hasActiveQuiz: boolean;
  isEditableTarget: boolean;
}

export interface KeyboardEventLike {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

export function isEditableEventTarget(target: EventTarget | null): boolean {
  if (!target || typeof HTMLElement === 'undefined') return false;
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}

/**
 * Single 5-tier keyboard priority arbiter:
 * 1. SlideDeckMode open -> yields completely to SlideDeckMode's own listener.
 * 2. Ctrl+K / Cmd+K -> toggles Command Palette search (even from inputs).
 * 3. Search modal open -> blocks all background keys except Escape.
 * 4. Editable focus -> blocks navigation/playback/quiz keys (allows Escape).
 * 5. Active Learn stage (← → R Space) or Practice quiz (1–4, ← →).
 */
export function resolveGlobalKeyboardAction(
  event: KeyboardEventLike,
  ctx: KeyboardContext
): { action: KeyboardAction | null; preventDefault: boolean } {
  // Tier 1: SlideDeckMode owns all shortcuts when active
  if (ctx.slideModeOpen) {
    return { action: null, preventDefault: false };
  }

  // Tier 2: Global Command Palette shortcut (Ctrl+K / Cmd+K)
  if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k') {
    return { action: { type: 'toggle_search' }, preventDefault: true };
  }

  // Escape closes the topmost overlay (search > fullscreen > drawer)
  if (event.key === 'Escape') {
    if (ctx.searchOpen || ctx.stageFullscreen || ctx.drawerOpen) {
      return { action: { type: 'escape' }, preventDefault: true };
    }
    return { action: null, preventDefault: false };
  }

  // Tier 3: Command Palette open blocks every background shortcut
  if (ctx.searchOpen) {
    return { action: null, preventDefault: false };
  }

  // Ignore modified combos beyond Ctrl/Cmd+K
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return { action: null, preventDefault: false };
  }

  // Tier 4: Never hijack typing inside editable elements
  if (ctx.isEditableTarget) {
    return { action: null, preventDefault: false };
  }

  // Tier 5A: Active Learn stage controls
  if (ctx.view === 'learn' && ctx.hasActiveStage) {
    if (event.key === 'ArrowLeft') {
      return { action: { type: 'prev_step' }, preventDefault: true };
    }
    if (event.key === 'ArrowRight') {
      return { action: { type: 'next_step' }, preventDefault: true };
    }
    if (event.key === 'r' || event.key === 'R') {
      return { action: { type: 'replay' }, preventDefault: true };
    }
    if (event.key === ' ') {
      return { action: { type: 'toggle_pause' }, preventDefault: true };
    }
  }

  // Tier 5B: Practice Quiz quick option selection (1-4) & question navigation
  if (ctx.view === 'practice' && ctx.hasActiveQuiz) {
    if (event.key >= '1' && event.key <= '4') {
      return {
        action: { type: 'select_option', index: Number(event.key) - 1 },
        preventDefault: true,
      };
    }
    if (event.key === 'ArrowLeft') {
      return { action: { type: 'prev_step' }, preventDefault: true };
    }
    if (event.key === 'ArrowRight') {
      return { action: { type: 'next_step' }, preventDefault: true };
    }
  }

  return { action: null, preventDefault: false };
}
