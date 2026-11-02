/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { TopicId } from '../../types/architecture';
import { ArchitectureSandbox } from '../ArchitectureSandbox';

interface SandboxSectionProps {
  topicId: TopicId;
}

export const SandboxSection: React.FC<SandboxSectionProps> = ({ topicId }) => {
  return (
    <div className="flex flex-col gap-6">
      <ArchitectureSandbox />
    </div>
  );
};
