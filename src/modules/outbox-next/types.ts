/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Flexible, data-driven contract for vNext topics (Part 5 · outbox-next).
 */

import { V2GlossaryTerm } from '../../components/componentv2';

export type VNextPageLayout = 'overview' | 'stage' | 'split' | 'code';

export type VNextPageIcon =
  | 'compass'
  | 'layers'
  | 'columns'
  | 'code'
  | 'book'
  | 'sparkles';

export type VNextBlockTone = 'default' | 'accent' | 'success' | 'warn' | 'danger';

export type VNextDiagramKey =
  | 'sample'
  | 'context'
  | 'dual-write'
  | 'outbox-core'
  | 'production-guards';

export interface VNextBlockSlot {
  id: string;
  label: string;
  title: string;
  description: string;
  secondaryDetail?: string;
  tone?: VNextBlockTone;
  codeHint?: string;
}

export interface VNextComparisonTable {
  caption: string;
  columns: [string, string, string];
  rows: [string, string, string][];
}

export interface VNextCodeTab {
  id: string;
  label: string;
  filename: string;
  language: string;
  code: string;
  highlightLines?: number[];
  notes: { label: string; title: string; description: string }[];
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
  diagramKey?: VNextDiagramKey;
  blocks: VNextBlockSlot[];
  comparisonTable?: VNextComparisonTable;
  codeTabs?: VNextCodeTab[];
  verdict?: {
    label: string;
    message: string;
    tone?: VNextBlockTone;
  };
}

export type VNextSlideLayout = 'hero' | 'stage' | 'split' | 'quote';

export interface VNextSlideDefinition {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  layout: VNextSlideLayout;
  diagramKey?: VNextDiagramKey;
  takeaway?: string;
  leftColumn?: { label: string; text: string };
  rightColumn?: { label: string; text: string };
  speakerNotes: string[];
  qaHint?: string;
}

export interface VNextTopicConfig {
  id: 'outbox-next';
  code: string;
  name: string;
  tagline: string;
  statusBadge: string;
  glossary: Record<string, V2GlossaryTerm>;
  pages: VNextPageDefinition[];
  slides: VNextSlideDefinition[];
}
