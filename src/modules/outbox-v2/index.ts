/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Talk variant (v2) of the Outbox topic. Reuses every v1 section by reference and only swaps
 * the evolution ladder (corrected copy) and the slide guide (10-slide 10-minute talk).
 */

import { FullTopicData } from '../../types/architecture';
import { outboxModule } from '../outbox';
import { outboxV2EvolutionStages } from '../../data/outbox-v2/evolution-stages';

export const outboxV2Module: FullTopicData = {
  ...outboxModule,
  id: 'outbox-v2',
  name: 'Transactional Outbox v2 · Bản thuyết trình 10 phút',
  tagline:
    'Bài toán Dual Write qua ví dụ Đặt hàng → Trừ kho: các cách thử và vì sao gãy, cơ chế Outbox 3 bước, 4 edge case production và cái giá phải trả.',
  evolution: {
    ...outboxModule.evolution,
    evolutionStages: outboxV2EvolutionStages,
  },
};

export { outboxV2TalkGuide } from '../../data/outbox-v2/talk-guide';
