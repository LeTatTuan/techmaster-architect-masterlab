/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SectionId } from '../types/architecture';
import {
  Compass,
  Cpu,
  FlaskConical,
  Briefcase,
  BookMarked,
  Milestone,
  Code2,
  Workflow,
} from 'lucide-react';

interface SubNavBarProps {
  activeSection: SectionId;
  onSelectSection: (section: SectionId) => void;
}

export const SubNavBar: React.FC<SubNavBarProps> = ({
  activeSection,
  onSelectSection,
}) => {
  const sections: { id: SectionId; label: string; icon: React.ReactNode }[] = [
    { id: 'evolution', label: '1. Lý Do & Tiến Hóa', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'primitives', label: '2. Mô Phỏng Primitives', icon: <Cpu className="w-3.5 h-3.5" /> },
    { id: 'sequence_contracts', label: '3. Sequence & Contracts', icon: <Workflow className="w-3.5 h-3.5" /> },
    { id: 'sandbox', label: '4. Sandbox Simulator', icon: <FlaskConical className="w-3.5 h-3.5" /> },
    { id: 'case_studies', label: '5. Case Studies', icon: <Briefcase className="w-3.5 h-3.5" /> },
    { id: 'glossary', label: '6. Từ Điển Keywords', icon: <BookMarked className="w-3.5 h-3.5" /> },
    { id: 'roadmap', label: '7. Lộ Trình Kiến Trúc', icon: <Milestone className="w-3.5 h-3.5" /> },
    { id: 'code_lab_quiz', label: '8. Code Lab & Quiz', icon: <Code2 className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="sticky top-[57px] z-40 bg-white/95 dark:bg-[#090D18]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80 px-4 sm:px-6 py-2.5 overflow-x-auto transition-colors">
      <div className="max-w-7xl mx-auto flex items-center gap-1.5 min-w-max">
        {sections.map((sec) => {
          const isActive = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              onClick={() => onSelectSection(sec.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-150 flex items-center gap-2 whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-cyan-500/15 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-200 border border-cyan-500/40 shadow-sm font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <span className={isActive ? 'text-cyan-600 dark:text-cyan-400' : 'text-slate-400 dark:text-slate-500'}>
                {sec.icon}
              </span>
              <span>{sec.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
