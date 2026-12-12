/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Flexible, data-driven contract for vNext topics (Part 5 · outbox-next).
 * Pages and slides are declared as dynamic arrays so information architecture
 * can be added, removed, or reordered without changing shell layout code.
 */

export type VNextPageLayout = 'overview' | 'stage' | 'split' | 'code';

export type VNextPageIcon =
  | 'compass'
  | 'layers'
  | 'columns'
  | 'code'
  | 'book'
  | 'sparkles';

export type VNextBlockTone = 'default' | 'accent' | 'success' | 'warn' | 'danger';

export interface VNextBlockSlot {
  id: string;
  label: string;
  title: string;
  description: string;
  tone?: VNextBlockTone;
  codeHint?: string;
}

export interface VNextPageDefinition {
  id: string;
  order: string;
  title: string;
  shortTitle: string;
  icon: VNextPageIcon;
  layout: VNextPageLayout;
  eyebrow: string;
  summary: string;
  blocks: VNextBlockSlot[];
}

export interface VNextTopicConfig {
  id: 'outbox-next';
  code: string;
  name: string;
  tagline: string;
  statusBadge: string;
  pages: VNextPageDefinition[];
}
