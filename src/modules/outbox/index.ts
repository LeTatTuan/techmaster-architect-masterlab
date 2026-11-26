/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FullTopicData } from '../../types/architecture';
import { outboxTopicData as baseData } from '../../data/outboxModuleData';
import { outboxLab1 } from './labs/lab1_outbox_schema';
import { outboxLab2 } from './labs/lab2_polling_publisher';
import { outboxLab3 } from './labs/lab3_consumer_inbox';

export const outboxModule: FullTopicData = {
  ...baseData,
  labs: [outboxLab1, outboxLab2, outboxLab3],
};
