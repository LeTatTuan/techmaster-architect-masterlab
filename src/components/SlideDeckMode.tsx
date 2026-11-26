/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  FeynmanGuide,
  FullTopicData,
  NodeItem,
} from '../types/architecture';
import { getSequenceScenariosByTopic } from '../data/sequenceData';
import { PacketFlowCanvas } from './PacketFlowCanvas';
import { InteractiveSequenceCanvas } from './sequence/InteractiveSequenceCanvas';
import {
  AnalogyFlowVisual,
  EraBottleneckVisual,
  MythRealityFlipVisual,
  TradeoffMatrixVisual,
  CaseImpactVisual,
} from './slides/SlideVisualBlocks';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Sun,
  Moon,
  MessageSquareText,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  Code2,
  Zap,
  Terminal,
  Layers,
  AlertTriangle,
} from 'lucide-react';

interface SlideDeckModeProps {
  topicData: FullTopicData & { icon: React.ReactNode };
  guide: FeynmanGuide;
  initialSlideIndex?: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onExit: () => void;
  onJumpToCodeLab: () => void;
  simulatedNodes: NodeItem[];
  selectedScenarioIndex: number;
  onSelectScenario: (index: number) => void;
  currentStepIndex: number;
  isPlaying: boolean;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  onTogglePlay: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onResetSim: () => void;
}

const SLIDE_LABELS = [
  '01 ELI5',
  '02 Tiến hóa',
  '03 Ngộ nhận',
  '04 Kiến trúc',
  '05 Sequence',
  '06 Đánh đổi',
  '07 Case Study',
  '08 Teach-Back',
];

export const SlideDeckMode: React.FC<SlideDeckModeProps> = ({
  topicData,
  guide,
  initialSlideIndex = 0,
  theme,
  onToggleTheme,
  onExit,
  onJumpToCodeLab,
  simulatedNodes,
  selectedScenarioIndex,
  onSelectScenario,
  currentStepIndex,
  isPlaying,
  selectedNodeId,
  onSelectNode,
  onTogglePlay,
  onPrevStep,
  onNextStep,
  onResetSim,
}) => {
  const [slideIndex, setSlideIndex] = useState(
    Math.max(0, Math.min(SLIDE_LABELS.length - 1, initialSlideIndex))
  );
  const [showSpeakerNotes, setShowSpeakerNotes] = useState(false);

  // Slide 4: 1-click Live Fault Injection & Inspect Popover
  const [activeFaultId, setActiveFaultId] = useState<string | null>(null);
  const [showArchDetails, setShowArchDetails] = useState(false);

  // Slide 5: Sequence local playback & Wire Popover
  const sequenceScenarios = getSequenceScenariosByTopic(topicData.id);
  const [seqScenarioIdx, setSeqScenarioIdx] = useState(0);
  const [seqStepIdx, setSeqStepIdx] = useState(0);
  const [seqPlaying, setSeqPlaying] = useState(false);
  const [showWireDrawer, setShowWireDrawer] = useState(false);
  const seqTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Slide 8: Teach-Back state (persisted per topic)
  const storageKey = `techmaster_teachback_${topicData.id}`;
  const [teachBackText, setTeachBackText] = useState<string>(() => {
    try {
      return localStorage.getItem(storageKey) || '';
    } catch {
      return '';
    }
  });
  const [showHint, setShowHint] = useState(false);
  const [showRubric, setShowRubric] = useState(false);
  const [checkedRubrics, setCheckedRubrics] = useState<boolean[]>([false, false, false]);

  // Reset per-topic states
  useEffect(() => {
    setActiveFaultId(null);
    setShowArchDetails(false);
    setSeqScenarioIdx(0);
    setSeqStepIdx(0);
    setSeqPlaying(false);
    setShowWireDrawer(false);
    setShowHint(false);
    setShowRubric(false);
    setCheckedRubrics([false, false, false]);
    try {
      setTeachBackText(localStorage.getItem(`techmaster_teachback_${topicData.id}`) || '');
    } catch {
      setTeachBackText('');
    }
  }, [topicData.id]);

  // Persist Teach-Back input
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, teachBackText);
    } catch {
      // Ignore storage quota errors
    }
  }, [storageKey, teachBackText]);

  // Close transient popovers when switching slides
  useEffect(() => {
    setShowArchDetails(false);
    setShowWireDrawer(false);
    if (slideIndex !== 4 && seqPlaying) {
      setSeqPlaying(false);
    }
  }, [slideIndex, seqPlaying]);

  const activeSeqScenario = sequenceScenarios[seqScenarioIdx] || sequenceScenarios[0];
  const activeSeqMessages = activeSeqScenario?.messages || [];
  const activeSeqMessage = activeSeqMessages[seqStepIdx] || activeSeqMessages[0];

  // Sequence playback timer inside Slide 5
  useEffect(() => {
    if (seqPlaying && slideIndex === 4 && activeSeqMessages.length > 0) {
      seqTimerRef.current = setInterval(() => {
        setSeqStepIdx((prev) => {
          if (prev >= activeSeqMessages.length - 1) {
            setSeqPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 2400);
    } else if (seqTimerRef.current) {
      clearInterval(seqTimerRef.current);
    }
    return () => {
      if (seqTimerRef.current) clearInterval(seqTimerRef.current);
    };
  }, [seqPlaying, slideIndex, activeSeqMessages.length]);

  // Keyboard shortcuts: Left / Right / N (Speaker Notes) / Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'INPUT' ||
        target?.isContentEditable;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (showArchDetails) {
          setShowArchDetails(false);
        } else if (showWireDrawer) {
          setShowWireDrawer(false);
        } else if (showSpeakerNotes) {
          setShowSpeakerNotes(false);
        } else {
          onExit();
        }
        return;
      }

      if (isEditingText) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSlideIndex((prev) => Math.min(SLIDE_LABELS.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlideIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setShowSpeakerNotes((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onExit, showArchDetails, showWireDrawer, showSpeakerNotes]);

  const currentScenario =
    topicData.scenarios[selectedScenarioIndex] || topicData.scenarios[0];
  const currentArchStep =
    currentScenario.steps[currentStepIndex] || currentScenario.steps[0];

  const activeFault =
    guide.visualDeck.faultPresets.find((f) => f.id === activeFaultId) || null;

  // Apply 1-click fault overlay on Slide 4 nodes & packets
  const slide4Nodes = useMemo(() => {
    if (!activeFault) return simulatedNodes;
    return simulatedNodes.map((n) => ({
      ...n,
      status: activeFault.affectedNodes[n.id] ?? n.status,
    }));
  }, [simulatedNodes, activeFault]);

  const slide4Packets = activeFault
    ? activeFault.faultPackets
    : currentArchStep?.packets || [];

  const selectedNode = slide4Nodes.find((n) => n.id === selectedNodeId) || null;
  const activeCaseStudy = topicData.caseStudies[0];
  const checkedCount = checkedRubrics.filter(Boolean).length;
  const isDark = theme === 'dark';

  const toggleRubricItem = (index: number) => {
    setCheckedRubrics((prev) => prev.map((v, i) => (i === index ? !v : v)));
  };

  // Context-rich deep prose for the right-side Speaker Notes Drawer (moved off slide face!)
  const renderSpeakerDeepNotes = () => {
    switch (slideIndex) {
      case 0:
        return (
          <div className="space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
              Câu chuyện đầy đủ (ELI5 Script)
            </span>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {guide.everydayAnalogy.story}
            </p>
          </div>
        );
      case 1:
        return (
          <div className="space-y-2.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
              Bối cảnh lịch sử đầy đủ
            </span>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {topicData.evolution.coreProblemStatement}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-2 border-t border-slate-200 dark:border-slate-800">
              {topicData.evolution.whyItMattersNow}
            </p>
          </div>
        );
      case 2:
        return (
          <div className="space-y-2.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
              Giải thích sâu 3 ngộ nhận
            </span>
            {guide.misconceptions.map((m, i) => (
              <div key={i} className="text-xs space-y-0.5 pb-2 border-b border-slate-200 dark:border-slate-800 last:border-none">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  #{i + 1} {m.mythShort}
                </p>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  {m.productionReality}
                </p>
              </div>
            ))}
          </div>
        );
      case 3:
        return (
          <div className="space-y-2.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
              3 Nguyên lý gốc (First Principles)
            </span>
            {guide.firstPrinciples.map((p) => (
              <div key={p.number} className="text-xs space-y-0.5 pb-2 border-b border-slate-200 dark:border-slate-800 last:border-none">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {p.number}. {p.title}
                </p>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  {p.explanation}
                </p>
              </div>
            ))}
          </div>
        );
      case 4:
        return activeSeqMessage ? (
          <div className="space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
              Ghi chú bước Sequence #{activeSeqMessage.stepNumber}
            </span>
            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {activeSeqMessage.contract.architecturalNotes.map((note, idx) => (
                <li key={idx} className="flex gap-1.5">
                  <span className="text-cyan-600 dark:text-cyan-400 shrink-0">•</span>
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null;
      case 5:
        return (
          <div className="space-y-2.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
              Chân lý cốt lõi & System Invariants
            </span>
            <p className="text-xs font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
              {topicData.mentalModel.oneSentenceTruth}
            </p>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 pt-1">
              {topicData.mentalModel.invariants.map((inv, idx) => (
                <li key={idx} className="flex gap-1.5">
                  <span className="font-mono text-cyan-600 dark:text-cyan-400 shrink-0">
                    0{idx + 1}.
                  </span>
                  <span>{inv}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      case 6:
        return activeCaseStudy ? (
          <div className="space-y-2.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
              Bài học Production rút ra
            </span>
            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {activeCaseStudy.keyLessonsLearned.map((lesson, idx) => (
                <li key={idx} className="flex gap-1.5">
                  <span className="text-emerald-600 dark:text-emerald-400 shrink-0">✓</span>
                  <span>{lesson}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null;
      case 7:
      default:
        return (
          <div className="space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
              Gợi ý dẫn dắt phần Teach-Back
            </span>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {guide.teachBack.sampleHint}
            </p>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[#F8FAFC] dark:bg-[#070A12] text-slate-900 dark:text-slate-100 transition-colors relative">
      {/* Top Presenter Bar (56px) */}
      <header className="h-14 shrink-0 z-30 flex items-center justify-between gap-4 px-4 sm:px-6 bg-white/95 dark:bg-[#080C16]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80">
        <div className="flex items-center gap-3 min-w-0">
          <span className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shrink-0">
            {topicData.icon}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <span className="text-cyan-700 dark:text-cyan-400 font-semibold">
                Keynote · Visual-First
              </span>
              <span>·</span>
              <span className="tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                {slideIndex + 1} / {SLIDE_LABELS.length}
              </span>
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate leading-tight">
              {topicData.name}
            </p>
          </div>
        </div>

        {/* Center 8-Segment Discrete Progress */}
        <div className="hidden md:grid grid-cols-8 gap-1.5 w-48 lg:w-64 shrink-0">
          {SLIDE_LABELS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setSlideIndex(idx)}
              title={label}
              aria-label={`Đi tới slide ${label}`}
              className={`h-1.5 rounded-full transition-colors ${
                idx === slideIndex
                  ? 'bg-cyan-500 dark:bg-cyan-400'
                  : idx < slideIndex
                  ? 'bg-emerald-500/70 dark:bg-emerald-400/70'
                  : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700'
              }`}
            />
          ))}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowSpeakerNotes((prev) => !prev)}
            aria-pressed={showSpeakerNotes}
            title="Bật/tắt Ghi chú giảng viên (Phím N)"
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
              showSpeakerNotes
                ? 'bg-amber-500/15 border-amber-500/45 text-amber-800 dark:text-amber-200'
                : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <MessageSquareText className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Ghi chú</span>
            <span className="hidden md:inline font-mono text-[10px] opacity-70">(N)</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>

          <button
            type="button"
            onClick={onExit}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-white transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
          >
            <X className="w-3.5 h-3.5 shrink-0" />
            <span>Thoát</span>
            <span className="hidden sm:inline font-mono text-[10px] opacity-75">(Esc)</span>
          </button>
        </div>
      </header>

      {/* Main Locked-Viewport Slide Stage */}
      <main className="flex-1 min-h-0 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col">
        <div
          key={`${topicData.id}-${slideIndex}`}
          className="flex-1 min-h-0 w-full rounded-2xl bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800/90 p-5 sm:p-6 lg:p-7 flex flex-col gap-4 relative overflow-y-auto lg:overflow-hidden"
        >
          {/* SLIDE 1: ELI5 2-TIER SVG ANALOGY FLOW */}
          {slideIndex === 0 && (
            <>
              <div className="shrink-0">
                <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-700 dark:text-cyan-400 font-semibold block mb-1">
                  Slide 01 · Feynman Bước 1 — Ẩn dụ đời thường (ELI5)
                </span>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-white text-balance">
                  {guide.everydayAnalogy.title}
                </h2>
              </div>
              <AnalogyFlowVisual guide={guide} isDark={isDark} />
            </>
          )}

          {/* SLIDE 2: INTERACTIVE 3-ERA BOTTLENECK FLOW */}
          {slideIndex === 1 && (
            <>
              <div className="shrink-0">
                <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-700 dark:text-cyan-400 font-semibold block mb-1">
                  Slide 02 · Nỗi đau lịch sử & Điểm nghẽn (Bottleneck Flow)
                </span>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-white text-balance">
                  Vì sao kiến trúc thế hệ cũ gãy khi tăng tải?
                </h2>
              </div>
              <EraBottleneckVisual eras={guide.visualDeck.eraFlows} isDark={isDark} />
            </>
          )}

          {/* SLIDE 3: INTERACTIVE MYTH -> REALITY FLIP CARDS */}
          {slideIndex === 2 && (
            <>
              <div className="shrink-0">
                <span className="text-[11px] font-mono uppercase tracking-wider text-amber-700 dark:text-amber-400 font-semibold block mb-1">
                  Slide 03 · Feynman Bước 2 — Xóa lỗ hổng kiến thức
                </span>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-white text-balance">
                  3 ngộ nhận khiến hệ thống sập trên Production
                </h2>
              </div>
              <MythRealityFlipVisual guide={guide} />
            </>
          )}

          {/* SLIDE 4: FULL-FOCUS LIVE ARCHITECTURE + 1-CLICK FAULT INJECTION */}
          {slideIndex === 3 && (
            <>
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-violet-700 dark:text-violet-400 font-semibold">
                    Slide 04 · Kiến trúc sống &amp; Tiêm lỗi 1-Click
                  </span>
                </div>

                {/* Controls: Scenario + Stepper + 1-Click Fault Injection */}
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Chọn kịch bản mô phỏng"
                    value={selectedScenarioIndex}
                    onChange={(e) => {
                      setActiveFaultId(null);
                      onSelectScenario(Number(e.target.value));
                    }}
                    className="text-xs rounded-lg px-2 py-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 max-w-[190px]"
                  >
                    {topicData.scenarios.map((sc, idx) => (
                      <option key={sc.id} value={idx}>
                        {sc.name}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFaultId(null);
                        onPrevStep();
                      }}
                      disabled={currentStepIndex === 0 && !activeFaultId}
                      aria-label="Bước trước"
                      className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-35"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFaultId(null);
                        onTogglePlay();
                      }}
                      className="px-2 py-1 rounded text-xs font-semibold bg-cyan-600 dark:bg-cyan-500 text-white dark:text-slate-950 flex items-center gap-1"
                    >
                      {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      <span className="font-mono tabular-nums">
                        {currentStepIndex + 1}/{currentScenario.steps.length}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFaultId(null);
                        onNextStep();
                      }}
                      disabled={currentStepIndex >= currentScenario.steps.length - 1 && !activeFaultId}
                      aria-label="Bước tiếp"
                      className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-35"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFaultId(null);
                        onResetSim();
                      }}
                      aria-label="Đặt lại"
                      className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* 1-Click Fault Injection Buttons */}
                  <div className="flex items-center gap-1 border-l border-slate-200 dark:border-slate-800 pl-2">
                    {guide.visualDeck.faultPresets.map((fp) => {
                      const isActive = activeFaultId === fp.id;
                      return (
                        <button
                          key={fp.id}
                          type="button"
                          onClick={() =>
                            setActiveFaultId((prev) => (prev === fp.id ? null : fp.id))
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors flex items-center gap-1 whitespace-nowrap ${
                            isActive
                              ? 'bg-rose-600 text-white border-rose-500'
                              : 'bg-rose-500/8 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border-rose-500/30 hover:bg-rose-500/18'
                          }`}
                        >
                          <Zap className="w-3 h-3 shrink-0" />
                          <span>{fp.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Maximized Live PacketFlowCanvas (~78% stage area) */}
              <div className="flex-1 min-h-[300px] flex flex-col justify-center">
                <PacketFlowCanvas
                  topicId={topicData.id}
                  nodes={slide4Nodes}
                  connections={topicData.connections}
                  activePackets={slide4Packets}
                  selectedNodeId={selectedNodeId}
                  onSelectNode={(id) => {
                    onSelectNode(id === selectedNodeId ? null : id);
                    if (id !== selectedNodeId) setShowArchDetails(true);
                  }}
                  isDark={isDark}
                  modeLabel={
                    activeFault ? `FAULT DEMO · ${activeFault.shortTag}` : 'SLIDE LIVE ARCHITECTURE'
                  }
                  exportSlug={`${topicData.id}-slide-architecture`}
                />
              </div>

              {/* Single-Line Status Strip + Popover Trigger */}
              <div
                className={`shrink-0 rounded-xl px-3.5 py-2.5 border flex items-center justify-between gap-3 text-xs ${
                  activeFault
                    ? 'bg-rose-500/10 border-rose-500/35 text-rose-800 dark:text-rose-200'
                    : 'bg-slate-50 dark:bg-[#0F1627] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {activeFault ? (
                    <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  ) : (
                    <span className="font-mono font-bold text-cyan-700 dark:text-cyan-400 shrink-0 tabular-nums">
                      B{currentArchStep.stepNumber}
                    </span>
                  )}
                  <span className="truncate font-medium">
                    {activeFault
                      ? `${activeFault.label}: ${activeFault.impactSummary}`
                      : `${currentArchStep.title} · ${currentArchStep.inspector.protocol}`}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {activeFault && (
                    <button
                      type="button"
                      onClick={() => setActiveFaultId(null)}
                      className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-white dark:bg-slate-900 border border-rose-500/40 text-rose-700 dark:text-rose-300"
                    >
                      Tắt lỗi
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowArchDetails((p) => !p)}
                    className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-200/80 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-300/80 dark:hover:bg-slate-700 flex items-center gap-1 whitespace-nowrap"
                  >
                    <Layers className="w-3 h-3" />
                    <span>{showArchDetails ? 'Đóng chi tiết' : 'Soi Node / Nguyên lý'}</span>
                  </button>
                </div>
              </div>

              {/* Floating Inspect Popover for Slide 4 */}
              {showArchDetails && (
                <div className="absolute bottom-16 right-6 z-20 w-[92%] sm:w-[440px] max-h-[65%] overflow-y-auto rounded-xl p-4 bg-slate-950 text-slate-100 border border-slate-700 shadow-2xl space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-mono uppercase tracking-wider text-cyan-400 font-semibold">
                      {selectedNode ? `Node Inspector · ${selectedNode.label}` : '3 Nguyên lý gốc & Bước hiện tại'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowArchDetails(false)}
                      aria-label="Đóng bảng soi chi tiết"
                      className="text-slate-400 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {selectedNode && (
                    <div className="rounded-lg p-3 bg-slate-900 border border-slate-800 font-mono text-[11px] space-y-1">
                      <div className="text-emerald-400 font-semibold">
                        Status: {selectedNode.status}
                      </div>
                      {selectedNode.memoryData &&
                        Object.entries(selectedNode.memoryData).map(([k, v]) => (
                          <div key={k} className="flex justify-between gap-2 text-slate-300">
                            <span className="text-slate-400">{k}:</span>
                            <span className="text-cyan-300 truncate">{String(v)}</span>
                          </div>
                        ))}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    {guide.firstPrinciples.map((p) => (
                      <div key={p.number} className="text-xs">
                        <span className="font-mono text-violet-400 font-bold mr-1.5">
                          {p.number}.
                        </span>
                        <span className="font-semibold text-white">{p.title}: </span>
                        <span className="text-slate-300">{p.explanation}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* SLIDE 5: FULL-FOCUS LIVE SEQUENCE + WIRE POPOVER */}
          {slideIndex === 4 && activeSeqScenario && (
            <>
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-700 dark:text-cyan-400 font-semibold block">
                    Slide 05 · Sequence &amp; Hợp đồng mạng
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {sequenceScenarios.length > 1 && (
                    <select
                      aria-label="Chọn kịch bản sequence"
                      value={seqScenarioIdx}
                      onChange={(e) => {
                        setSeqScenarioIdx(Number(e.target.value));
                        setSeqStepIdx(0);
                        setSeqPlaying(false);
                      }}
                      className="text-xs rounded-lg px-2 py-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 max-w-[240px]"
                    >
                      {sequenceScenarios.map((sc, idx) => (
                        <option key={sc.id} value={idx}>
                          {sc.title}
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setSeqPlaying(false);
                        setSeqStepIdx((p) => Math.max(0, p - 1));
                      }}
                      disabled={seqStepIdx === 0}
                      aria-label="Thông điệp trước"
                      className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-35"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (seqStepIdx >= activeSeqMessages.length - 1) {
                          setSeqStepIdx(0);
                          setSeqPlaying(true);
                        } else {
                          setSeqPlaying((p) => !p);
                        }
                      }}
                      className="px-2 py-1 rounded text-xs font-semibold bg-cyan-600 dark:bg-cyan-500 text-white dark:text-slate-950 flex items-center gap-1"
                    >
                      {seqPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      <span className="font-mono tabular-nums">
                        {seqStepIdx + 1}/{activeSeqMessages.length}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSeqPlaying(false);
                        setSeqStepIdx((p) =>
                          Math.min(activeSeqMessages.length - 1, p + 1)
                        );
                      }}
                      disabled={seqStepIdx >= activeSeqMessages.length - 1}
                      aria-label="Thông điệp tiếp"
                      className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-35"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSeqPlaying(false);
                        setSeqStepIdx(0);
                      }}
                      aria-label="Đặt lại sequence"
                      className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Maximized Live InteractiveSequenceCanvas */}
              <div className="flex-1 min-h-[300px] flex flex-col justify-center">
                <InteractiveSequenceCanvas
                  scenario={activeSeqScenario}
                  currentStepIndex={seqStepIdx}
                  onSelectStep={(idx) => {
                    setSeqPlaying(false);
                    setSeqStepIdx(idx);
                  }}
                  isPlaying={seqPlaying}
                  isDark={isDark}
                />
              </div>

              {/* Single-Line Active Message Strip + Wire Popover Trigger */}
              {activeSeqMessage && (
                <div className="shrink-0 rounded-xl px-3.5 py-2.5 bg-slate-50 dark:bg-[#0F1627] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-bold text-cyan-700 dark:text-cyan-400 shrink-0 tabular-nums">
                      #{activeSeqMessage.stepNumber}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white truncate">
                      {activeSeqMessage.label}
                    </span>
                    <span className="text-slate-400 hidden sm:inline">·</span>
                    <span className="font-mono text-slate-500 dark:text-slate-400 hidden sm:inline shrink-0">
                      {activeSeqMessage.contract.protocol}
                    </span>
                    {activeSeqMessage.latencyEstimate && (
                      <span className="font-mono text-emerald-600 dark:text-emerald-400 hidden md:inline shrink-0 tabular-nums">
                        ({activeSeqMessage.latencyEstimate})
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowWireDrawer((p) => !p)}
                    className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-900 dark:bg-slate-800 text-cyan-300 hover:bg-slate-800 dark:hover:bg-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Terminal className="w-3 h-3" />
                    <span>{showWireDrawer ? 'Đóng Wire' : 'Soi Wire Frame'}</span>
                  </button>
                </div>
              )}

              {/* Floating Dark Wire Frame Popover */}
              {showWireDrawer && activeSeqMessage && (
                <div className="absolute bottom-16 right-6 z-20 w-[92%] sm:w-[480px] max-h-[65%] overflow-y-auto rounded-xl p-4 bg-slate-950 text-slate-100 border border-slate-700 shadow-2xl space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-mono text-cyan-400 font-semibold">
                      WIRE FRAME · {activeSeqMessage.contract.protocol}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowWireDrawer(false)}
                      aria-label="Đóng Wire Frame"
                      className="text-slate-400 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <pre className="text-[11px] font-mono text-emerald-300 bg-slate-900/90 p-3 rounded-lg overflow-x-auto whitespace-pre-wrap leading-relaxed">
                    {activeSeqMessage.contract.wirePayload}
                  </pre>
                  <ul className="space-y-1 text-xs text-slate-300">
                    {activeSeqMessage.contract.architecturalNotes.slice(0, 2).map((n, i) => (
                      <li key={i} className="flex gap-1.5">
                        <span className="text-cyan-400">•</span>
                        <span>{n}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          {/* SLIDE 6: 5-DIMENSION VISUAL SCORE CHART + CONTEXT RECOMMENDER */}
          {slideIndex === 5 && (
            <>
              <div className="shrink-0">
                <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-semibold block mb-1">
                  Slide 06 · Biểu đồ Đánh đổi 5 Chiều (Senior Trade-offs)
                </span>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-white text-balance">
                  Chọn bối cảnh hệ thống để xem kiến trúc tối ưu
                </h2>
              </div>
              <TradeoffMatrixVisual
                dimensions={guide.visualDeck.tradeoffDimensions}
                solutions={guide.visualDeck.tradeoffSolutions}
                scenarios={guide.visualDeck.contextScenarios}
              />
            </>
          )}

          {/* SLIDE 7: QUANTITATIVE BEFORE/AFTER IMPACT CHART */}
          {slideIndex === 6 && activeCaseStudy && (
            <>
              <div className="shrink-0">
                <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                  <span className="text-cyan-700 dark:text-cyan-400 font-semibold uppercase tracking-wider">
                    Slide 07 · Case Study Thực Chiến
                  </span>
                  <span>·</span>
                  <span>{activeCaseStudy.companyOrDomain}</span>
                  <span>·</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                    {activeCaseStudy.scaleMetric}
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-white text-balance">
                  {activeCaseStudy.title}
                </h2>
              </div>
              <CaseImpactVisual
                metrics={guide.visualDeck.impactMetrics}
                flow3Steps={guide.visualDeck.caseFlow3Steps}
              />
            </>
          )}

          {/* SLIDE 8: FEYNMAN STEP 4 — COMPACT 2-COLUMN TEACH-BACK CHECK */}
          {slideIndex === 7 && (
            <>
              <div className="shrink-0">
                <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-semibold block mb-1">
                  Slide 08 · Feynman Bước 4 — Tự giảng lại (Teach-Back Check)
                </span>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-white text-balance">
                  Diễn đạt lại thật đơn giản để chốt kiến thức gốc
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0">
                {/* Left: Prompt + Textarea */}
                <div className="lg:col-span-7 flex flex-col gap-3">
                  <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed">
                    {guide.teachBack.prompt}
                  </p>

                  <div className="flex-1 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                      <label htmlFor="feynman-teachback-input">
                        Tự tóm tắt 3–4 câu (tự động lưu)
                      </label>
                      <span className="tabular-nums">{teachBackText.trim().length} ký tự</span>
                    </div>
                    <textarea
                      id="feynman-teachback-input"
                      value={teachBackText}
                      onChange={(e) => setTeachBackText(e.target.value)}
                      placeholder="Viết lại bằng lời của chính bạn..."
                      className="flex-1 min-h-[140px] w-full rounded-xl p-4 text-sm bg-slate-50 dark:bg-[#080C16] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 leading-relaxed resize-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowHint((p) => !p)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
                    >
                      {showHint ? 'Ẩn gợi ý' : 'Gợi ý mạch trả lời'}
                    </button>
                    {showHint && (
                      <span className="text-xs text-amber-700 dark:text-amber-300">
                        {guide.teachBack.sampleHint}
                      </span>
                    )}
                  </div>
                </div>

                {/* Right: 3-Point Interactive Rubric + Code Lab CTA */}
                <div className="lg:col-span-5 rounded-xl p-4 bg-slate-50 dark:bg-[#0F1627] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono uppercase tracking-wider font-semibold text-emerald-700 dark:text-emerald-400">
                        Rubric 3 ý cốt lõi
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowRubric((p) => !p)}
                        className="text-xs font-semibold text-cyan-700 dark:text-cyan-400 inline-flex items-center gap-1"
                      >
                        {showRubric ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{showRubric ? 'Ẩn' : 'Mở đối chiếu'}</span>
                      </button>
                    </div>

                    {showRubric ? (
                      <div className="space-y-2">
                        {guide.teachBack.rubricCheckpoints.map((cp, idx) => {
                          const isChecked = checkedRubrics[idx];
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => toggleRubricItem(idx)}
                              className={`w-full text-left p-2.5 rounded-lg border transition-colors flex items-start gap-2 text-xs ${
                                isChecked
                                  ? 'bg-emerald-500/12 border-emerald-500/45 text-slate-900 dark:text-slate-100'
                                  : 'bg-white dark:bg-[#0B101D] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {isChecked ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                              ) : (
                                <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                              )}
                              <span className="leading-snug">{cp}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="rounded-lg p-5 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Hãy tự viết 3–4 câu trước rồi mới bấm mở 3 ý đối chiếu để kiểm tra độ hiểu thật.
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowRubric(true)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950"
                        >
                          Soi chiếu 3 ý cốt lõi
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-500">Mức độ nắm gốc</span>
                      <span className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {checkedCount}/3 ý đạt
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={onJumpToCodeLab}
                      className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-cyan-600 dark:bg-cyan-500 text-white dark:text-slate-950 hover:bg-cyan-500 dark:hover:bg-cyan-400 transition-colors flex items-center justify-center gap-2"
                    >
                      <Code2 className="w-4 h-4" />
                      <span>Thực hành ngay: Code Lab &amp; Quiz</span>
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </main>

      {/* Right Slide-Over Speaker Notes Drawer (Overlay — never shifts slide stage!) */}
      {showSpeakerNotes && (
        <aside
          aria-label="Ghi chú giảng viên Feynman"
          className="fixed top-14 right-0 bottom-14 w-80 sm:w-96 z-40 bg-white/98 dark:bg-[#0B101D]/98 backdrop-blur-md border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col"
        >
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquareText className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span className="text-xs font-mono uppercase tracking-wider font-bold text-slate-900 dark:text-white">
                Speaker Notes · Slide 0{slideIndex + 1}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowSpeakerNotes(false)}
              aria-label="Đóng ghi chú giảng viên"
              className="p-1 rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="rounded-xl p-3.5 bg-amber-50/80 dark:bg-amber-950/25 border border-amber-500/35 space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-amber-800 dark:text-amber-300 block">
                Gợi ý dẫn giảng Feynman
              </span>
              <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                {guide.speakerCues[slideIndex]}
              </p>
            </div>

            <div className="rounded-xl p-3.5 bg-slate-50 dark:bg-[#0F1627] border border-slate-200 dark:border-slate-800">
              {renderSpeakerDeepNotes()}
            </div>
          </div>

          <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-500 flex items-center justify-between">
            <span>Phím tắt: ← / → đổi slide</span>
            <span>N: mở/đóng ghi chú</span>
          </div>
        </aside>
      )}

      {/* Bottom Filmstrip & Slide Controls (56px) */}
      <footer className="h-14 shrink-0 z-20 bg-white/95 dark:bg-[#080C16]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800/80 px-4 sm:px-6 flex items-center">
        <div className="max-w-6xl w-full mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSlideIndex((prev) => Math.max(0, prev - 1))}
            disabled={slideIndex === 0}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-35 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Trang trước</span>
          </button>

          {/* 8-Slide Jump Filmstrip */}
          <div className="flex items-center gap-1 overflow-x-auto py-0.5">
            {SLIDE_LABELS.map((label, idx) => {
              const isActive = idx === slideIndex;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  aria-current={isActive ? 'step' : undefined}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'bg-cyan-500/15 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-200 border border-cyan-500/40 font-semibold'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 border border-transparent'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {slideIndex < SLIDE_LABELS.length - 1 ? (
            <button
              type="button"
              onClick={() =>
                setSlideIndex((prev) => Math.min(SLIDE_LABELS.length - 1, prev + 1))
              }
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 dark:bg-cyan-500 text-white dark:text-slate-950 hover:bg-cyan-500 dark:hover:bg-cyan-400 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span className="hidden sm:inline">Trang tiếp</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onJumpToCodeLab}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 hover:bg-emerald-500 dark:hover:bg-emerald-400 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Code2 className="w-4 h-4" />
              <span className="hidden sm:inline">Vào Code Lab</span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};
