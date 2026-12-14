/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ContentTopicId, FullTopicData, SectionId, TopicId } from '../types/architecture';
import { AppViewMode } from './url-state';
import { cachingModule } from '../modules/caching';
import { grpcModule } from '../modules/grpc';
import { sagaModule } from '../modules/saga';
import { outboxModule } from '../modules/outbox';
import { outboxV2Module, outboxV2TalkGuide } from '../modules/outbox-v2';

export type SearchResultGroup = 'topics' | 'slides' | 'concepts' | 'decisions' | 'labs';

export interface SearchItem {
  id: string;
  group: SearchResultGroup;
  title: string;
  subtitle: string;
  keywords: string;
  topicId: TopicId;
  sectionId?: SectionId;
  slideIndex?: number;
  view?: AppViewMode;
  detailId?: string;
  badge?: string;
}

const BASE_MODULES: { id: ContentTopicId; label: string; mod: FullTopicData }[] = [
  { id: 'caching', label: 'Caching & Tracking', mod: cachingModule },
  { id: 'grpc', label: 'gRPC Topology', mod: grpcModule },
  { id: 'saga', label: 'Saga Pattern', mod: sagaModule },
  { id: 'outbox', label: 'Outbox & JetStream', mod: outboxModule },
];

const ALL_MODULES: { id: TopicId; label: string; mod: FullTopicData }[] = [
  ...BASE_MODULES,
  { id: 'outbox-v2', label: 'Outbox v2 · Talk 10 phút', mod: outboxV2Module },
];

export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export function buildSearchIndex(): SearchItem[] {
  const items: SearchItem[] = [];

  // 1. All 5 topics (including outbox-v2)
  for (const entry of ALL_MODULES) {
    items.push({
      id: `topic:${entry.id}`,
      group: 'topics',
      title: entry.mod.name,
      subtitle: entry.mod.tagline,
      keywords: normalizeSearchText(`${entry.id} ${entry.label} ${entry.mod.name} ${entry.mod.tagline} ${entry.mod.summary}`),
      topicId: entry.id,
      sectionId: 'evolution',
      view: 'learn',
      badge: entry.id === 'outbox-v2' ? '10 slides' : '7 phân khu',
    });
  }

  // 2. All 10 Keynote slides of outbox-v2
  const slideSpecs = outboxV2TalkGuide.tenMinuteDeck?.slideSpecs ?? [];
  slideSpecs.forEach((spec, idx) => {
    items.push({
      id: `slide:outbox-v2:${idx}`,
      group: 'slides',
      title: `Slide ${String(idx + 1).padStart(2, '0')} · ${spec.heading || spec.label}`,
      subtitle: spec.goal,
      keywords: normalizeSearchText(
        `slide ${idx + 1} ${spec.label} ${spec.heading ?? ''} ${spec.goal} ${spec.scriptBullets.join(' ')} ${spec.qaTrap}`
      ),
      topicId: 'outbox-v2',
      slideIndex: idx,
      badge: spec.timeLabel,
    });
  });

  // 3. Deduplicated across the 4 base pillars: Concepts (Glossary), Approved Decisions, Code Labs
  for (const { id, label, mod } of BASE_MODULES) {
    for (const kw of mod.glossary) {
      items.push({
        id: `concept:${id}:${kw.id}`,
        group: 'concepts',
        title: kw.term,
        subtitle: kw.shortDefinition,
        keywords: normalizeSearchText(
          `${kw.term} ${kw.category} ${kw.shortDefinition} ${kw.deepExplanation} ${kw.commonPitfall} ${kw.codeSnippet ?? ''} ${label}`
        ),
        topicId: id,
        sectionId: 'glossary',
        view: 'learn',
        badge: kw.category,
      });
    }

    for (const dec of mod.evolution.approvedDecisions ?? []) {
      items.push({
        id: `decision:${id}:${dec.code}`,
        group: 'decisions',
        title: `${dec.code} · ${dec.title}`,
        subtitle: dec.choice,
        keywords: normalizeSearchText(
          `${dec.code} ${dec.title} ${dec.choice} ${dec.keyRules.join(' ')} ${dec.caveat ?? ''} ${label}`
        ),
        topicId: id,
        sectionId: 'evolution',
        view: 'learn',
        badge: 'APPROVED',
      });
    }

    for (const lab of mod.labs ?? []) {
      items.push({
        id: `lab:${id}:${lab.id}`,
        group: 'labs',
        title: lab.title,
        subtitle: lab.overview,
        keywords: normalizeSearchText(
          `${lab.title} ${lab.badge} ${lab.overview} ${lab.objectives.join(' ')} ${lab.architecturalTakeaway} ${label}`
        ),
        topicId: id,
        sectionId: 'code_lab_quiz',
        view: 'practice',
        detailId: `lab-${id}`,
        badge: lab.badge,
      });
    }

    for (const sample of mod.codeLab) {
      items.push({
        id: `codesample:${id}:${sample.id}`,
        group: 'labs',
        title: sample.title,
        subtitle: sample.description,
        keywords: normalizeSearchText(
          `${sample.title} ${sample.language} ${sample.filename} ${sample.description} ${label}`
        ),
        topicId: id,
        sectionId: 'code_lab_quiz',
        view: 'practice',
        detailId: `lab-${id}`,
        badge: sample.language.toUpperCase(),
      });
    }
  }

  return items;
}

export function searchItems(
  items: SearchItem[],
  query: string,
  limitPerGroup = 6
): Record<SearchResultGroup, SearchItem[]> {
  const grouped: Record<SearchResultGroup, SearchItem[]> = {
    topics: [],
    slides: [],
    concepts: [],
    decisions: [],
    labs: [],
  };

  const normalized = normalizeSearchText(query);
  const tokens = normalized ? normalized.split(/\s+/).filter(Boolean) : [];

  for (const item of items) {
    if (grouped[item.group].length >= limitPerGroup) continue;
    if (tokens.length === 0) {
      if (item.group === 'topics' || item.group === 'slides' || item.group === 'decisions') {
        grouped[item.group].push(item);
      }
      continue;
    }

    const matches = tokens.every((tok) => item.keywords.includes(tok));
    if (matches) {
      grouped[item.group].push(item);
    }
  }

  return grouped;
}
