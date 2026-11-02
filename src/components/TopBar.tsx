/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { TopicId } from '../types/architecture';
import { RotateCcw, Play, Pause, Sun, Moon } from 'lucide-react';

interface TopBarProps {
  currentTopic: TopicId;
  onSelectTopic: (topic: TopicId) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onReset: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentTopic,
  onSelectTopic,
  isPlaying,
  onTogglePlay,
  onReset,
  theme,
  onToggleTheme,
}) => {
  const topics: { id: TopicId; label: string }[] = [
    { id: 'caching', label: '01 Caching & Tracking' },
    { id: 'grpc', label: '02 gRPC Topology' },
    { id: 'saga', label: '03 Saga Pattern' },
  ];

  return (
    <header className="flex items-center justify-between gap-8 px-6 py-3 bg-white dark:bg-[#080C16] border-b border-slate-200 dark:border-slate-800/80 sticky top-0 z-50 transition-colors">
      {/* Zone 1: Single text element wordmark */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
          <span className="font-bold text-slate-950 text-sm font-mono tracking-tighter">TM</span>
        </div>
        <div>
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 font-display whitespace-nowrap block leading-none">
            TechMaster Architect
          </span>
          <span className="text-[10px] text-slate-500 font-mono tracking-wider">
            SYSTEM DESIGN MASTERLAB
          </span>
        </div>
      </div>

      {/* Zone 2: 3 clean single-line topic navigation links */}
      <nav className="hidden md:flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900/90 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
        {topics.map((item) => {
          const isActive = currentTopic === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTopic(item.id)}
              className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-cyan-500/15 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-200 border border-cyan-500/40 shadow-sm font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: 1 primary action cluster */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Light / Dark Mode Switch */}
        <button
          onClick={onToggleTheme}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
          className="p-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg transition-colors flex items-center gap-1.5"
        >
          {theme === 'dark' ? (
            <Sun className="w-3.5 h-3.5 text-amber-400" />
          ) : (
            <Moon className="w-3.5 h-3.5 text-slate-700" />
          )}
        </button>

        <button
          onClick={onReset}
          title="Reset simulation step to zero"
          className="p-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg transition-colors flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </button>

        <button
          onClick={onTogglePlay}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm ${
            isPlaying
              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-amber-500/20'
              : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow-cyan-500/20'
          }`}
        >
          {isPlaying ? (
            <>
              <Pause className="w-3.5 h-3.5 fill-current" />
              <span>Pause Sim</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play Sim</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
