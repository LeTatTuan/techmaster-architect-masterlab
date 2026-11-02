/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FullTopicData } from '../../types/architecture';
import { grpcTopicData as baseData } from '../../data/grpcModuleData';
import { grpcLab1 } from './labs/lab1_unary_transcode';
import { grpcLab2 } from './labs/lab2_bidi_streaming';
import { grpcLab3 } from './labs/lab3_deadline_mesh';

export const grpcModule: FullTopicData = {
  ...baseData,
  labs: [grpcLab1, grpcLab2, grpcLab3],
};
