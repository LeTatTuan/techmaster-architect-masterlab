/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ContentTopicId, TopicId } from '../types/architecture';

const TALK_VARIANT_BASE_TOPIC: Record<Exclude<TopicId, ContentTopicId>, ContentTopicId> = {
  'outbox-v2': 'outbox',
  'outbox-next': 'outbox',
};

function isTalkVariant(topicId: TopicId): topicId is keyof typeof TALK_VARIANT_BASE_TOPIC {
  return topicId in TALK_VARIANT_BASE_TOPIC;
}

export function resolveContentTopicId(topicId: TopicId): ContentTopicId {
  return isTalkVariant(topicId) ? TALK_VARIANT_BASE_TOPIC[topicId] : topicId;
}
