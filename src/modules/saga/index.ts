/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FullTopicData } from '../../types/architecture';
import { sagaTopicData as baseData } from '../../data/sagaModuleData';
import { sagaLab1 } from './labs/lab1_orchestrator';
import { sagaLab2 } from './labs/lab2_compensation';
import { sagaLab3 } from './labs/lab3_outbox_pattern';

export const sagaModule: FullTopicData = {
  ...baseData,
  labs: [sagaLab1, sagaLab2, sagaLab3],
};
