/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FullTopicData } from '../../types/architecture';
import { cachingTopicData as baseData } from '../../data/cachingModuleData';
import { cachingLab1 } from './labs/lab1_resp3_basics';
import { cachingLab2 } from './labs/lab2_bcast_prefix';
import { cachingLab3 } from './labs/lab3_stale_writeback';

export const cachingModule: FullTopicData = {
  ...baseData,
  labs: [cachingLab1, cachingLab2, cachingLab3],
};
