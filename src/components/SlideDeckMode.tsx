/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  FeynmanGuide,
  FullTopicData,
  NodeItem,
  SlideKind,
} from '../types/architecture';
import { getSequenceScenariosByTopic } from '../data/sequenceData';
import { resolveContentTopicId } from '../utils/topic-id';
import { EvolutionInteractiveLadder } from './sections/EvolutionInteractiveLadder';
import {
  TalkSlideHeader,
  ProblemPatternVisual,
  DualWriteVisual,
  FailureLadderVisual,
  OutboxFlowVisual,
  EdgeCasesVisual,
  FailureRecoveryVisual,
  OperationsVisual,
  TalkTradeoffVisual,
  TalkSummaryVisual,
  QaBankVisual,
} from './slides/talk-slide-blocks';
import { SlideStepTimeline } from './slides/slide-step-timeline';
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
  HookEssenceVisual,
  DecisionsAndGlossaryVisual,
  ImplementationPlanSlideVisual,
} from './slides/TenMinuteSlideBlocks';
import { CaseStudyInteractiveLab } from './case-studies/OutboxCaseStudyVisuals';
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
  Clock,
  BookOpen,
  ShieldCheck,
  FlaskConical,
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

/** Slides whose interactive content is taller than the locked viewport and must scroll. */
const SCROLLABLE_SLIDE_KINDS: SlideKind[] = ['outbox_flow', 'qa_bank'];

const TALK_SLIDE_KINDS: SlideKind[] = [
  'problem_pattern',
  'dual_write',
  'ladder',
  'outbox_flow',
  'edge_cases',
  'failure_recovery',
  'operations',
  'talk_tradeoff',
  'talk_summary',
  'qa_bank',
];

const DEFAULT_8_SLIDE_LABELS = [
  '01 ELI5',
  '02 Tiến hóa',
  '03 Ngộ nhận',
  '04 Kiến trúc',
  '05 Sequence',
  '06 Đánh đổi',
  '07 Case Study',
  '08 Teach-Back',
];

const DEFAULT_8_SLIDE_KINDS: SlideKind[] = [
  'eli5',
  'evolution',
  'myths',
  'architecture',
  'sequence',
  'tradeoff',
  'case_study',
  'teachback',
];

const TEN_MIN_SLIDE_KINDS: SlideKind[] = [
  'hook',
  'eli5',
  'evolution',
  'architecture',
  'sequence',
  'tradeoff',
  'myths',
  'decisions',
  'plan',
  'teachback',
];

function formatMmSs(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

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
  const tenMinConfig = guide.tenMinuteDeck;
  const isTenMinDeck = Boolean(tenMinConfig);
  const isTactile = topicData.id === 'outbox-v2';

  const slideLabels = useMemo(
    () =>
      tenMinConfig
        ? tenMinConfig.slideSpecs.map((s) => s.label)
        : DEFAULT_8_SLIDE_LABELS,
    [tenMinConfig]
  );

  const slideKinds: SlideKind[] = useMemo(() => {
    if (!tenMinConfig) return DEFAULT_8_SLIDE_KINDS;
    const declaredKinds = tenMinConfig.slideSpecs.map((spec) => spec.kind);
    return declaredKinds.every((kind): kind is SlideKind => Boolean(kind))
      ? declaredKinds
      : TEN_MIN_SLIDE_KINDS;
  }, [tenMinConfig]);

  const totalSlides = slideLabels.length;

  const [slideIndex, setSlideIndex] = useState(
    Math.max(0, Math.min(totalSlides - 1, initialSlideIndex))
  );
  const [showSpeakerNotes, setShowSpeakerNotes] = useState(false);

  // 10-Minute Presenter Timer
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  // Quick Glossary Popover (10-min deck Q&A), Case Lab Popover & 15 Principles Popover
  const [glossaryPopoverOpen, setGlossaryPopoverOpen] = useState(false);
  const [activeGlossaryId, setActiveGlossaryId] = useState<string>('');
  const [caseLabPopoverOpen, setCaseLabPopoverOpen] = useState(false);
  const [activeCaseLabIdx, setActiveCaseLabIdx] = useState<number>(0);
  const [showPrinciplesPopover, setShowPrinciplesPopover] = useState(false);

  const interactiveCaseStudies = useMemo(
    () => topicData.caseStudies.filter((cs) => Boolean(cs.visualKey)),
    [topicData.caseStudies]
  );
  const activeCaseLabItem =
    interactiveCaseStudies[activeCaseLabIdx] || interactiveCaseStudies[0] || null;

  // Slide Architecture: 1-click Live Fault Injection & Inspect Popover
  const [activeFaultId, setActiveFaultId] = useState<string | null>(null);
  const [showArchDetails, setShowArchDetails] = useState(false);

  // Slide Sequence: local playback & Wire Popover
  const contentTopicId = resolveContentTopicId(topicData.id);
  const sequenceScenarios = getSequenceScenariosByTopic(contentTopicId);
  const [seqScenarioIdx, setSeqScenarioIdx] = useState(0);
  const [seqStepIdx, setSeqStepIdx] = useState(0);
  const [seqPlaying, setSeqPlaying] = useState(false);
  const [showWireDrawer, setShowWireDrawer] = useState(false);
  const seqTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Teach-Back state (persisted per topic)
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

  const currentSlideKind: SlideKind = slideKinds[slideIndex] || slideKinds[0];
  const currentTenMinSpec = tenMinConfig?.slideSpecs[slideIndex] || null;
  const talkContent = tenMinConfig?.talkContent ?? null;
  const evolutionStages = topicData.evolution.evolutionStages ?? [];

  const quickGlossaryTerms = useMemo(() => {
    if (!tenMinConfig) return topicData.glossary.slice(0, 8);
    const ordered = tenMinConfig.quickGlossaryIds
      .map((id) => topicData.glossary.find((g) => g.id === id))
      .filter((g): g is NonNullable<typeof g> => Boolean(g));
    return ordered.length > 0 ? ordered : topicData.glossary.slice(0, 8);
  }, [tenMinConfig, topicData.glossary]);

  const activeGlossaryTerm =
    quickGlossaryTerms.find((g) => g.id === activeGlossaryId) ||
    quickGlossaryTerms[0] ||
    null;

  // Reset per-topic states
  useEffect(() => {
    setSlideIndex((prev) => Math.max(0, Math.min(totalSlides - 1, prev)));
    setActiveFaultId(null);
    setShowArchDetails(false);
    setSeqScenarioIdx(0);
    setSeqStepIdx(0);
    setSeqPlaying(false);
    setShowWireDrawer(false);
    setGlossaryPopoverOpen(false);
    setCaseLabPopoverOpen(false);
    setActiveCaseLabIdx(0);
    setShowPrinciplesPopover(false);
    setShowHint(false);
    setShowRubric(false);
    setCheckedRubrics([false, false, false]);
    setElapsedSec(0);
    setTimerRunning(false);
    try {
      setTeachBackText(localStorage.getItem(`techmaster_teachback_${topicData.id}`) || '');
    } catch {
      setTeachBackText('');
    }
  }, [topicData.id, totalSlides]);

  // 10:00 Presenter Timer Tick
  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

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
    setShowPrinciplesPopover(false);
    if (currentSlideKind !== 'sequence' && seqPlaying) {
      setSeqPlaying(false);
    }
  }, [slideIndex, currentSlideKind, seqPlaying]);

  const activeSeqScenario = sequenceScenarios[seqScenarioIdx] || sequenceScenarios[0];
  const activeSeqMessages = activeSeqScenario?.messages || [];
  const activeSeqMessage = activeSeqMessages[seqStepIdx] || activeSeqMessages[0];

  // Sequence playback timer
  useEffect(() => {
    if (seqPlaying && currentSlideKind === 'sequence' && activeSeqMessages.length > 0) {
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
  }, [seqPlaying, currentSlideKind, activeSeqMessages.length]);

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
        if (caseLabPopoverOpen) {
          setCaseLabPopoverOpen(false);
        } else if (glossaryPopoverOpen) {
          setGlossaryPopoverOpen(false);
        } else if (showPrinciplesPopover) {
          setShowPrinciplesPopover(false);
        } else if (showArchDetails) {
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
        setSlideIndex((prev) => Math.min(totalSlides - 1, prev + 1));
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
  }, [
    onExit,
    totalSlides,
    caseLabPopoverOpen,
    glossaryPopoverOpen,
    showPrinciplesPopover,
    showArchDetails,
    showWireDrawer,
    showSpeakerNotes,
  ]);

  const currentScenario =
    topicData.scenarios[selectedScenarioIndex] || topicData.scenarios[0];
  const currentArchStep =
    currentScenario.steps[currentStepIndex] || currentScenario.steps[0];

  const activeFault =
    guide.visualDeck.faultPresets.find((f) => f.id === activeFaultId) || null;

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

  const slideNumPadded = String(slideIndex + 1).padStart(2, '0');

  const toggleRubricItem = (index: number) => {
    setCheckedRubrics((prev) => prev.map((v, i) => (i === index ? !v : v)));
  };

  const handleOpenGlossaryTerm = (termId: string) => {
    setActiveGlossaryId(termId);
    setGlossaryPopoverOpen(true);
  };

  // Context-rich deep prose for the right-side Speaker Notes Drawer
  const renderSpeakerDeepNotes = () => {
    switch (currentSlideKind) {
      case 'hook':
        return (
          <div className="space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
              Bối cảnh &amp; Bản chất Pattern
            </span>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {guide.oneSentenceEssence}
            </p>
          </div>
        );
      case 'eli5':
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
      case 'evolution':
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
      case 'myths':
        return (
          <div className="space-y-2.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
              Giải thích sâu 3 ngộ nhận
            </span>
            {guide.misconceptions.map((m, i) => (
              <div
                key={i}
                className="text-xs space-y-0.5 pb-2 border-b border-slate-200 dark:border-slate-800 last:border-none"
              >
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
      case 'architecture':
        return (
          <div className="space-y-2.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
              3 Nguyên lý gốc (First Principles)
            </span>
            {guide.firstPrinciples.map((p) => (
              <div
                key={p.number}
                className="text-xs space-y-0.5 pb-2 border-b border-slate-200 dark:border-slate-800 last:border-none"
              >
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
      case 'sequence':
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
      case 'tradeoff':
        return (
          <div className="space-y-2.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
              Chân lý cốt lõi &amp; System Invariants
            </span>
            <p className="text-xs font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
              {topicData.mentalModel.oneSentenceTruth}
            </p>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 pt-1">
              {topicData.mentalModel.invariants.slice(0, 6).map((inv, idx) => (
                <li key={idx} className="flex gap-1.5">
                  <span className="font-mono text-cyan-600 dark:text-cyan-400 shrink-0 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span>{inv}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      case 'decisions':
        return (
          <div className="space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
              Gợi ý trả lời nhanh 19 Quyết định
            </span>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              Bấm trực tiếp các nút D01–D19 ngay trên mặt slide để soi nhanh lựa chọn và lưu ý của từng quyết định mà không cần rời chế độ trình chiếu.
            </p>
          </div>
        );
      case 'plan':
      case 'case_study':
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
      case 'problem_pattern':
        return tenMinConfig ? (
          <div className="space-y-2.5">
            <span
              className={`text-[10px] font-mono uppercase tracking-wider font-bold block ${
                isTactile ? 'text-[var(--red-ink)]' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              Ghi chú diễn giải (Ẩn khỏi mặt slide)
            </span>
            <p
              className={`text-xs font-bold ${
                isTactile ? 'text-[var(--ink)] leading-[1.65]' : 'text-slate-900 dark:text-slate-100 leading-relaxed'
              }`}
            >
              {tenMinConfig.hookHighlight.problemTitle}
            </p>
            <p
              className={`text-xs ${
                isTactile ? 'text-[var(--ink-2)] leading-[1.68]' : 'text-slate-700 dark:text-slate-300 leading-relaxed'
              }`}
            >
              {tenMinConfig.hookHighlight.patternDefinition}
            </p>
            <p
              className={`text-xs italic ${
                isTactile ? 'text-[var(--muted)] leading-[1.68]' : 'text-slate-600 dark:text-slate-400 leading-relaxed'
              }`}
            >
              {tenMinConfig.hookHighlight.meaningLine}
            </p>
            <div
              className={`space-y-2 pt-2.5 border-t ${
                isTactile ? 'border-[var(--line)]' : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              {tenMinConfig.hookHighlight.threeAnchors.map((a, idx) => (
                <div key={a.label} className={`text-xs ${isTactile ? 'leading-[1.62]' : 'leading-snug'}`}>
                  <span
                    className={`font-mono font-bold mr-1.5 tabular-nums ${
                      isTactile ? 'text-[var(--green-ink)] dark:text-[var(--green-3)]' : 'text-cyan-600 dark:text-cyan-400'
                    }`}
                  >
                    0{idx + 1}.
                  </span>
                  <strong className={isTactile ? 'text-[var(--ink)]' : 'text-slate-900 dark:text-slate-100'}>
                    {a.value}:
                  </strong>{' '}
                  <span className={isTactile ? 'text-[var(--ink-2)]' : 'text-slate-600 dark:text-slate-400'}>
                    {a.detail}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null;
      case 'dual_write':
        return talkContent ? (
          <div className="space-y-2.5">
            <span
              className={`text-[10px] font-mono uppercase tracking-wider font-bold block ${
                isTactile ? 'text-[var(--red-ink)]' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              Diễn giải Dual-Write &amp; 3 cách chữa gãy
            </span>
            <p
              className={`text-xs ${
                isTactile ? 'text-[var(--ink-2)] leading-[1.68]' : 'text-slate-700 dark:text-slate-300 leading-relaxed'
              }`}
            >
              {talkContent.dualWrite.definition}
            </p>
            <div
              className={`space-y-2 pt-2.5 border-t ${
                isTactile ? 'border-[var(--line)]' : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              {talkContent.dualWrite.failedFixes.map((fix) => (
                <div key={fix.attempt} className={`text-xs ${isTactile ? 'leading-[1.62]' : 'leading-snug'}`}>
                  <strong className={isTactile ? 'text-[var(--ink)]' : 'text-slate-900 dark:text-slate-100'}>
                    ✕ {fix.attempt}:
                  </strong>{' '}
                  <span className={isTactile ? 'text-[var(--ink-2)]' : 'text-slate-600 dark:text-slate-400'}>
                    {fix.whyItFails}
                  </span>
                </div>
              ))}
            </div>
            <p
              className={`text-xs font-bold pt-1 ${
                isTactile
                  ? 'text-[var(--green-ink)] dark:text-[var(--green-3)] leading-[1.62]'
                  : 'text-emerald-700 dark:text-emerald-300'
              }`}
            >
              → {talkContent.dualWrite.takeaway}
            </p>
          </div>
        ) : null;
      case 'ladder':
        return (
          <div className="space-y-2.5">
            <span
              className={`text-[10px] font-mono uppercase tracking-wider font-bold block ${
                isTactile ? 'text-[var(--green-ink)] dark:text-[var(--green-3)]' : 'text-cyan-600 dark:text-cyan-400'
              }`}
            >
              Mạch tiến hóa 6 giai đoạn (GĐ 0 → GĐ 5)
            </span>
            <ul
              className={`space-y-2 text-xs ${
                isTactile ? 'text-[var(--ink-2)] leading-[1.62]' : 'text-slate-700 dark:text-slate-300 leading-snug'
              }`}
            >
              {evolutionStages.map((st) => (
                <li key={st.stageCode} className="flex gap-1.5">
                  <span
                    className={`font-mono font-bold shrink-0 tabular-nums ${
                      isTactile ? 'text-[var(--amber-ink)]' : 'text-cyan-700 dark:text-cyan-400'
                    }`}
                  >
                    {st.stageCode}
                  </span>
                  <span>
                    <strong className={isTactile ? 'text-[var(--ink)]' : 'text-slate-900 dark:text-slate-100'}>
                      {st.shortTitle}:
                    </strong>{' '}
                    {st.evolutionTriggerLabel}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      case 'edge_cases':
        return talkContent ? (
          <div className="space-y-2.5">
            <span
              className={`text-[10px] font-mono uppercase tracking-wider font-bold block ${
                isTactile ? 'text-[var(--green-ink)] dark:text-[var(--green-3)]' : 'text-cyan-600 dark:text-cyan-400'
              }`}
            >
              Diễn giải Reliability &amp; Concurrency (Ẩn khỏi mặt slide)
            </span>
            {talkContent.edgeCases.slice(0, 3).map((ec, idx) => (
              <div
                key={ec.id}
                className={`text-xs space-y-1 pb-2.5 border-b last:border-none ${
                  isTactile ? 'border-[var(--line)]' : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <p className={`font-bold ${isTactile ? 'text-[var(--ink)]' : 'text-slate-900 dark:text-slate-100'}`}>
                  {idx + 1}. {ec.title}
                </p>
                <p
                  className={
                    isTactile ? 'text-[var(--ink-2)] leading-[1.68]' : 'text-slate-600 dark:text-slate-400 leading-relaxed'
                  }
                >
                  {ec.fix}
                </p>
              </div>
            ))}
          </div>
        ) : null;
      case 'failure_recovery':
        return (
          <div className="space-y-2.5">
            <span
              className={`text-[10px] font-mono uppercase tracking-wider font-bold block ${
                isTactile ? 'text-[var(--red-ink)]' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              Cơ chế tự phục hồi theo 5 sự cố
            </span>
            <ul
              className={`space-y-2 text-xs ${
                isTactile ? 'text-[var(--ink-2)] leading-[1.65]' : 'text-slate-700 dark:text-slate-300 leading-snug'
              }`}
            >
              <li>
                <strong className={isTactile ? 'text-[var(--ink)]' : 'text-slate-900 dark:text-slate-100'}>
                  1. Crash:
                </strong>{' '}
                Lease 30s hết hạn → Standby Relay reclaim với generation mới.
              </li>
              <li>
                <strong className={isTactile ? 'text-[var(--ink)]' : 'text-slate-900 dark:text-slate-100'}>
                  2. Timeout:
                </strong>{' '}
                Publish/ACK có deadline cứng, không giữ DB connection của API.
              </li>
              <li>
                <strong className={isTactile ? 'text-[var(--ink)]' : 'text-slate-900 dark:text-slate-100'}>
                  3. Broker Down:
                </strong>{' '}
                Outbox DB đệm backlog bền, API vẫn trả 200 OK.
              </li>
              <li>
                <strong className={isTactile ? 'text-[var(--ink)]' : 'text-slate-900 dark:text-slate-100'}>
                  4. Poison:
                </strong>{' '}
                Ghi bền{' '}
                <code className={isTactile ? 'px-1 py-0.5 rounded bg-[var(--surface-code)] text-[var(--ink)] text-[11px]' : ''}>
                  event_quarantine
                </code>{' '}
                TRƯỚC{' '}
                <code className={isTactile ? 'px-1 py-0.5 rounded bg-[var(--surface-code)] text-[var(--ink)] text-[11px]' : ''}>
                  msg.term()
                </code>
                .
              </li>
              <li>
                <strong className={isTactile ? 'text-[var(--ink)]' : 'text-slate-900 dark:text-slate-100'}>
                  5. Replay:
                </strong>{' '}
                Consumer Inbox (90d) chặn xử lý trùng khi replay từ Archive.
              </li>
            </ul>
          </div>
        );
      case 'operations':
        return (
          <div className="space-y-2.5">
            <span
              className={`text-[10px] font-mono uppercase tracking-wider font-bold block ${
                isTactile ? 'text-[var(--green-ink)] dark:text-[var(--green-3)]' : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              Checklist Vận hành Production
            </span>
            <ul
              className={`space-y-2 text-xs ${
                isTactile ? 'text-[var(--ink-2)] leading-[1.65]' : 'text-slate-700 dark:text-slate-300 leading-snug'
              }`}
            >
              <li>
                <strong className={isTactile ? 'text-[var(--ink)]' : 'text-slate-900 dark:text-slate-100'}>
                  Retry:
                </strong>{' '}
                Exponential backoff (1s→2s→4s→8s) + jitter; quá ngưỡng đẩy Quarantine.
              </li>
              <li>
                <strong className={isTactile ? 'text-[var(--ink)]' : 'text-slate-900 dark:text-slate-100'}>
                  Monitoring:
                </strong>{' '}
                Ưu tiên số 1 là <em>Oldest PENDING Age</em> + cảnh báo Quarantine &gt; 0.
              </li>
              <li>
                <strong className={isTactile ? 'text-[var(--ink)]' : 'text-slate-900 dark:text-slate-100'}>
                  Retention:
                </strong>{' '}
                Giữ{' '}
                <code className={isTactile ? 'px-1 py-0.5 rounded bg-[var(--surface-code)] text-[var(--ink)] text-[11px]' : ''}>
                  processed_events
                </code>{' '}
                ≥ cửa sổ Archive Replay (90 ngày).
              </li>
              <li>
                <strong className={isTactile ? 'text-[var(--ink)]' : 'text-slate-900 dark:text-slate-100'}>
                  Partitioning:
                </strong>{' '}
                Archive rồi{' '}
                <code className={isTactile ? 'px-1 py-0.5 rounded bg-[var(--surface-code)] text-[var(--ink)] text-[11px]' : ''}>
                  DETACH/DROP PARTITION
                </code>{' '}
                (O(1)), tránh{' '}
                <code className={isTactile ? 'px-1 py-0.5 rounded bg-[var(--surface-code)] text-[var(--ink)] text-[11px]' : ''}>
                  DELETE
                </code>{' '}
                hàng loạt gây bloat.
              </li>
            </ul>
          </div>
        );
      case 'outbox_flow':
      case 'talk_tradeoff':
      case 'talk_summary':
      case 'qa_bank':
        return (
          <div className="space-y-2">
            <span
              className={`text-[10px] font-mono uppercase tracking-wider font-bold block ${
                isTactile ? 'text-[var(--muted)]' : 'text-slate-400'
              }`}
            >
              Bản chất pattern trong 1 câu
            </span>
            <p
              className={`text-xs ${
                isTactile ? 'text-[var(--ink-2)] leading-[1.68]' : 'text-slate-700 dark:text-slate-300 leading-relaxed'
              }`}
            >
              {guide.oneSentenceEssence}
            </p>
          </div>
        );
      case 'teachback':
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

  // Timer color status for 10-minute presentation
  const totalBudget = tenMinConfig?.totalSeconds ?? 600;
  const timerTone = isTactile
    ? elapsedSec > totalBudget
      ? 'bg-[var(--red-bg)] border-[var(--red-accent)] text-[var(--red-ink)]'
      : elapsedSec >= totalBudget - 90
      ? 'bg-[var(--amber)] border-[var(--amber-accent)] text-[var(--amber-ink)]'
      : 'bg-[var(--surface-elevated)] border-[var(--line-input)] text-[var(--ink)] shadow-[0_1.5px_0_var(--drop-2)] dark:shadow-none'
    : elapsedSec > totalBudget
    ? 'text-rose-700 dark:text-rose-300 border-rose-500/50 bg-rose-500/12'
    : elapsedSec >= totalBudget - 90
    ? 'text-amber-800 dark:text-amber-300 border-amber-500/50 bg-amber-500/12'
    : 'text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900';

  return (
    <div
      className={
        isTactile
          ? 'min-h-screen lg:h-screen lg:overflow-hidden flex flex-col tactile-shell bg-[var(--paper)] text-[var(--ink)] transition-colors relative'
          : 'min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[#F8FAFC] dark:bg-[#070A12] text-slate-900 dark:text-slate-100 transition-colors relative'
      }
    >
      {/* Top Presenter Bar (56px) */}
      <header
        className={
          isTactile
            ? 'h-14 shrink-0 z-30 flex items-center justify-between gap-3 px-4 sm:px-6 bg-[var(--paper-2)]/95 backdrop-blur-sm border-b border-[var(--line-strong)]'
            : 'h-14 shrink-0 z-30 flex items-center justify-between gap-3 px-4 sm:px-6 bg-white/95 dark:bg-[#080C16]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80'
        }
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={
              isTactile
                ? 'p-1.5 rounded-lg bg-[var(--surface-elevated)] border-[1.3px] border-[var(--line-input)] text-[var(--ink)] shadow-[0_1.5px_0_var(--drop-2)] dark:shadow-none shrink-0'
                : 'p-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shrink-0'
            }
          >
            {topicData.icon}
          </span>
          <div className="min-w-0">
            <div
              className={`flex items-center gap-1.5 sm:gap-2 text-[11px] font-mono uppercase tracking-wider whitespace-nowrap overflow-hidden ${
                isTactile ? 'text-[var(--muted)]' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <span
                className={`hidden sm:inline ${
                  isTactile
                    ? 'text-[var(--green-ink)] dark:text-[var(--green-3)] font-bold'
                    : 'text-cyan-700 dark:text-cyan-400 font-semibold'
                }`}
              >
                {isTenMinDeck ? '10-Min Keynote' : 'Keynote · Visual-First'}
              </span>
              <span className="hidden sm:inline">·</span>
              <span
                className={`tabular-nums font-bold ${
                  isTactile ? 'text-[var(--ink)]' : 'text-slate-700 dark:text-slate-200'
                }`}
              >
                {slideIndex + 1} / {totalSlides}
              </span>
              {currentTenMinSpec && (
                <>
                  <span className="hidden sm:inline">·</span>
                  <span
                    className={`hidden sm:inline tabular-nums font-semibold ${
                      isTactile ? 'text-[var(--amber-ink)]' : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {currentTenMinSpec.timeLabel}
                  </span>
                </>
              )}
            </div>
            <p
              className={`text-xs sm:text-sm truncate leading-tight ${
                isTactile ? 'font-extrabold text-[var(--ink)]' : 'font-bold text-slate-900 dark:text-white'
              }`}
            >
              {topicData.name}
            </p>
          </div>
        </div>

        {/* Center Discrete Progress (8 or 10 segments) */}
        <div
          className={`hidden xl:grid gap-1.5 w-56 shrink-0 ${
            totalSlides === 10 ? 'grid-cols-10' : 'grid-cols-8'
          }`}
        >
          {slideLabels.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setSlideIndex(idx)}
              title={label}
              aria-label={`Đi tới slide ${label}`}
              className={`h-1.5 rounded-full transition-colors cursor-pointer ${
                isTactile
                  ? idx === slideIndex
                    ? 'bg-[var(--green-2)] dark:bg-[var(--green-3)] ring-1 ring-[var(--stroke-on)]'
                    : idx < slideIndex
                    ? 'bg-[var(--green-3)]/80 dark:bg-[var(--green-2)]'
                    : 'bg-[var(--line)] hover:bg-[var(--line-strong)]'
                  : idx === slideIndex
                  ? 'bg-cyan-500 dark:bg-cyan-400'
                  : idx < slideIndex
                  ? 'bg-emerald-500/70 dark:bg-emerald-400/70'
                  : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700'
              }`}
            />
          ))}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Live 10:00 Presenter Timer (for 10-Min Keynote Deck) */}
          {isTenMinDeck && (
            <div
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${
                isTactile ? 'border-[1.3px]' : 'border'
              } text-xs font-mono tabular-nums transition-colors ${timerTone}`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span className="font-semibold">
                {formatMmSs(elapsedSec)} / {formatMmSs(totalBudget)}
              </span>
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                aria-label={timerRunning ? 'Tạm dừng đồng hồ 10 phút' : 'Bắt đầu bấm giờ 10 phút'}
                className={
                  isTactile
                    ? 'p-0.5 rounded hover:bg-[var(--surface-hover)] cursor-pointer'
                    : 'p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10'
                }
              >
                {timerRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setElapsedSec(0);
                }}
                aria-label="Đặt lại đồng hồ 10 phút"
                className={
                  isTactile
                    ? 'p-0.5 rounded hover:bg-[var(--surface-hover)] cursor-pointer'
                    : 'p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10'
                }
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Quick Case Study Interactive Lab Button (for Q&A without breaking 10:00 flow) */}
          {isTenMinDeck && interactiveCaseStudies.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setGlossaryPopoverOpen(false);
                setCaseLabPopoverOpen((prev) => !prev);
              }}
              aria-pressed={caseLabPopoverOpen}
              title={`Mở mô phỏng trực quan ${interactiveCaseStudies.length} Case Studies (phục vụ Q&A)`}
              className={
                isTactile
                  ? `px-2.5 py-1.5 text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] ${
                      caseLabPopoverOpen ? 'tactile-pop' : 'tactile-ghost'
                    }`
                  : `px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                      caseLabPopoverOpen
                        ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-800 dark:text-emerald-200'
                        : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                    }`
              }
            >
              <FlaskConical className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">Case Lab</span>
            </button>
          )}

          {/* Quick Glossary Button (WAL, Replay, Quarantine...) */}
          {isTenMinDeck && (
            <button
              type="button"
              onClick={() => {
                setCaseLabPopoverOpen(false);
                setGlossaryPopoverOpen((prev) => !prev);
              }}
              aria-pressed={glossaryPopoverOpen}
              title="Tra nhanh thuật ngữ (WAL, Replay, Quarantine...)"
              className={
                isTactile
                  ? `px-2.5 py-1.5 text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] ${
                      glossaryPopoverOpen ? 'tactile-pop' : 'tactile-ghost'
                    }`
                  : `px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                      glossaryPopoverOpen
                        ? 'bg-cyan-500/15 border-cyan-500/45 text-cyan-800 dark:text-cyan-200'
                        : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                    }`
              }
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">Thuật ngữ</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowSpeakerNotes((prev) => !prev)}
            aria-pressed={showSpeakerNotes}
            title="Bật/tắt Ghi chú giảng viên (Phím N)"
            className={
              isTactile
                ? `px-2.5 py-1.5 text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] ${
                    showSpeakerNotes ? 'tactile-pop' : 'tactile-ghost'
                  }`
                : `px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                    showSpeakerNotes
                      ? 'bg-amber-500/15 border-amber-500/45 text-amber-800 dark:text-amber-200'
                      : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                  }`
            }
          >
            <MessageSquareText className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Ghi chú</span>
            {isTactile ? (
              <kbd className="hidden md:inline-flex tactile-kbd text-[9.5px] px-1.5 py-0">N</kbd>
            ) : (
              <span className="hidden md:inline font-mono text-[10px] opacity-70">(N)</span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            className={
              isTactile
                ? `group w-[34px] h-[34px] rounded-[9px] flex items-center justify-center border-[1.3px] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)] ${
                    isDark
                      ? 'bg-[var(--green)] border-[var(--stroke-on)] text-[var(--green-3)] hover:bg-[var(--green-done-bg)]'
                      : 'bg-[var(--surface-elevated)] border-[var(--line-input)] text-[var(--ink)] hover:bg-[var(--surface-hover)] hover:border-[var(--stroke)] shadow-[0_1.5px_0_var(--drop-2)]'
                  }`
                : 'p-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500'
            }
          >
            {isDark ? (
              <Sun
                className={
                  isTactile
                    ? 'w-4 h-4 transition-transform duration-200 group-hover:-rotate-[18deg]'
                    : 'w-4 h-4 text-amber-400'
                }
              />
            ) : (
              <Moon
                className={
                  isTactile
                    ? 'w-4 h-4 transition-transform duration-200 group-hover:-rotate-[18deg]'
                    : 'w-4 h-4 text-slate-700'
                }
              />
            )}
          </button>

          <button
            type="button"
            onClick={onExit}
            className={
              isTactile
                ? 'tactile-ghost px-3 py-1.5 text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]'
                : 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-white transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500'
            }
          >
            <X className="w-3.5 h-3.5 shrink-0" />
            <span>Thoát</span>
            {isTactile ? (
              <kbd className="hidden sm:inline-flex tactile-kbd text-[9.5px] px-1.5 py-0">Esc</kbd>
            ) : (
              <span className="hidden sm:inline font-mono text-[10px] opacity-75">(Esc)</span>
            )}
          </button>
        </div>
      </header>

      {/* Main Locked-Viewport Slide Stage */}
      <main
        className={`flex-1 min-h-0 w-full max-w-6xl mx-auto flex flex-col ${
          isTactile ? 'px-3 sm:px-6 py-3' : 'px-4 sm:px-6 py-4'
        }`}
      >
        <div
          key={`${topicData.id}-${slideIndex}`}
          className={`flex-1 min-h-0 w-full flex flex-col relative overflow-y-auto ${
            isTactile
              ? 'tactile-sheet p-4 sm:p-5 lg:p-6 gap-3.5'
              : 'rounded-2xl bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800/90 p-5 sm:p-6 lg:p-7 gap-4'
          } ${SCROLLABLE_SLIDE_KINDS.includes(currentSlideKind) ? '' : 'lg:overflow-hidden'}`}
        >
          {TALK_SLIDE_KINDS.includes(currentSlideKind) && currentTenMinSpec && talkContent && (
            <TalkSlideHeader
              isTactile={isTactile}
              slideTag={isTactile ? `Slide ${slideNumPadded}` : undefined}
              timeLabel={isTactile ? currentTenMinSpec.timeLabel : undefined}
              eyebrow={
                isTactile
                  ? currentTenMinSpec.label.replace(/^\d+\s*/, '')
                  : `Slide ${slideNumPadded} · ${currentTenMinSpec.label.replace(/^\d+\s*/, '')} · ${currentTenMinSpec.timeLabel}`
              }
              heading={currentTenMinSpec.heading ?? currentTenMinSpec.label}
            />
          )}

          {currentSlideKind === 'problem_pattern' && <ProblemPatternVisual isDark={isDark} />}

          {currentSlideKind === 'dual_write' && talkContent && <DualWriteVisual isDark={isDark} />}

          {currentSlideKind === 'ladder' && currentTenMinSpec?.ladderView && talkContent && (
            <FailureLadderVisual
              stages={evolutionStages}
              ladderStageCodes={currentTenMinSpec.ladderView.stageCodes}
              ladderScenarioId={currentTenMinSpec.ladderView.initialScenarioId}
              isDark={isDark}
            />
          )}

          {currentSlideKind === 'ladder' && currentTenMinSpec?.ladderView && !talkContent && (
            <EvolutionInteractiveLadder
              stages={evolutionStages}
              visibleStageCodes={currentTenMinSpec.ladderView.stageCodes}
              initialScenarioId={currentTenMinSpec.ladderView.initialScenarioId}
              compact
            />
          )}

          {currentSlideKind === 'outbox_flow' && talkContent && (
            <OutboxFlowVisual
              flow={talkContent.outboxFlow}
              stages={evolutionStages}
              ladderStageCodes={currentTenMinSpec?.ladderView?.stageCodes ?? []}
              ladderScenarioId={currentTenMinSpec?.ladderView?.initialScenarioId}
              isDark={isDark}
            />
          )}

          {currentSlideKind === 'edge_cases' && talkContent && (
            <EdgeCasesVisual stages={evolutionStages} isDark={isDark} />
          )}

          {currentSlideKind === 'failure_recovery' && (
            <FailureRecoveryVisual stages={evolutionStages} isDark={isDark} />
          )}

          {currentSlideKind === 'operations' && <OperationsVisual isDark={isDark} />}

          {currentSlideKind === 'talk_tradeoff' && talkContent && <TalkTradeoffVisual tradeoff={talkContent.tradeoff} />}

          {currentSlideKind === 'talk_summary' && talkContent && <TalkSummaryVisual summary={talkContent.summary} />}

          {currentSlideKind === 'qa_bank' && talkContent && <QaBankVisual items={talkContent.qaBank} />}

          {/* SLIDE: HOOK & PATTERN DEFINITION (10-Min Slide 01) */}
          {currentSlideKind === 'hook' && tenMinConfig && (
            <>
              <div className="shrink-0 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-rose-700 dark:text-rose-400 font-semibold block mb-1">
                    Slide {slideNumPadded} · Hook &amp; Bản Chất Pattern ({currentTenMinSpec?.timeLabel})
                  </span>
                  <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-white text-balance">
                    {currentTenMinSpec?.heading ?? 'Transactional Outbox + NATS JetStream giải quyết gì?'}
                  </h2>
                </div>
              </div>
              <HookEssenceVisual hook={tenMinConfig.hookHighlight} />
            </>
          )}

          {/* SLIDE: ELI5 2-TIER SVG ANALOGY FLOW */}
          {currentSlideKind === 'eli5' && (
            <>
              <div className="shrink-0">
                <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-700 dark:text-cyan-400 font-semibold block mb-1">
                  Slide {slideNumPadded} · Feynman Bước 1 — Ẩn dụ đời thường (ELI5)
                  {currentTenMinSpec ? ` · ${currentTenMinSpec.timeLabel}` : ''}
                </span>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-white text-balance">
                  {guide.everydayAnalogy.title}
                </h2>
              </div>
              <AnalogyFlowVisual guide={guide} isDark={isDark} />
            </>
          )}

          {/* SLIDE: INTERACTIVE 3-ERA BOTTLENECK FLOW */}
          {currentSlideKind === 'evolution' && (
            <>
              <div className="shrink-0">
                <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-700 dark:text-cyan-400 font-semibold block mb-1">
                  Slide {slideNumPadded} · Nỗi đau lịch sử &amp; Điểm nghẽn (Tại sao cần dùng?)
                  {currentTenMinSpec ? ` · ${currentTenMinSpec.timeLabel}` : ''}
                </span>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-white text-balance">
                  Vì sao kiến trúc thế hệ cũ gãy khi tăng tải?
                </h2>
              </div>
              <EraBottleneckVisual eras={guide.visualDeck.eraFlows} isDark={isDark} />
            </>
          )}

          {/* SLIDE: INTERACTIVE MYTH -> REALITY FLIP CARDS */}
          {currentSlideKind === 'myths' && (
            <>
              <div className="shrink-0">
                <span className="text-[11px] font-mono uppercase tracking-wider text-amber-700 dark:text-amber-400 font-semibold block mb-1">
                  Slide {slideNumPadded} · Feynman Bước 2 — Ngộ nhận &amp; Lưu ý chí mạng
                  {currentTenMinSpec ? ` · ${currentTenMinSpec.timeLabel}` : ''}
                </span>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-white text-balance">
                  3 ngộ nhận khiến hệ thống sập trên Production
                </h2>
              </div>
              <MythRealityFlipVisual guide={guide} />
            </>
          )}

          {/* SLIDE: FULL-FOCUS LIVE ARCHITECTURE + 1-CLICK FAULT INJECTION */}
          {currentSlideKind === 'architecture' && (
            <>
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-violet-700 dark:text-violet-400 font-semibold">
                    Slide {slideNumPadded} · Kiến trúc sống &amp; Tiêm lỗi 1-Click
                    {currentTenMinSpec ? ` · ${currentTenMinSpec.timeLabel}` : ''}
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

              {/* Maximized Live PacketFlowCanvas */}
              <div className="flex-1 min-h-[300px] flex flex-col justify-center">
                <PacketFlowCanvas
                  topicId={contentTopicId}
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

              {/* Floating Inspect Popover */}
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

          {/* SLIDE: FULL-FOCUS LIVE SEQUENCE + WIRE POPOVER */}
          {currentSlideKind === 'sequence' && activeSeqScenario && (
            <>
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-700 dark:text-cyan-400 font-semibold block">
                    Slide {slideNumPadded} · Sequence &amp; Hợp đồng mạng
                    {currentTenMinSpec ? ` · ${currentTenMinSpec.timeLabel}` : ''}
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

          {/* SLIDE: 5-DIMENSION VISUAL SCORE CHART + CONTEXT RECOMMENDER */}
          {currentSlideKind === 'tradeoff' && (
            <>
              <div className="shrink-0">
                <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-semibold block mb-1">
                  Slide {slideNumPadded} · Biểu đồ Đánh đổi 5 Chiều &amp; Pros / Cons
                  {currentTenMinSpec ? ` · ${currentTenMinSpec.timeLabel}` : ''}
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

          {/* SLIDE: 19 APPROVED DECISIONS (4 PILLARS) + QUICK GLOSSARY (10-Min Slide 08) */}
          {currentSlideKind === 'decisions' &&
            tenMinConfig &&
            topicData.evolution.approvedDecisions && (
              <>
                <div className="shrink-0">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-amber-700 dark:text-amber-400 font-semibold block mb-1">
                    Slide {slideNumPadded} · Bản đồ 19 Quyết Định Kiến Trúc &amp; Tra nhanh thuật ngữ ({currentTenMinSpec?.timeLabel})
                  </span>
                  <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-white text-balance">
                    19 Approved Decisions gom gọn trong 4 Trụ Cột
                  </h2>
                </div>
                <DecisionsAndGlossaryVisual
                  pillars={tenMinConfig.decisionPillars}
                  approvedDecisions={topicData.evolution.approvedDecisions}
                  quickGlossaryTerms={quickGlossaryTerms}
                  onOpenGlossaryTerm={handleOpenGlossaryTerm}
                />
              </>
            )}

          {/* SLIDE: 4-PHASE IMPLEMENTATION PLAN + BEFORE/AFTER IMPACT (10-Min Slide 09) */}
          {currentSlideKind === 'plan' && topicData.implementationPlan && (
            <>
              <div className="shrink-0">
                <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-700 dark:text-cyan-400 font-semibold block mb-1">
                  Slide {slideNumPadded} · Implementation Plan 4 Phase &amp; Kết quả Production ({currentTenMinSpec?.timeLabel})
                </span>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-white text-balance">
                  Lộ trình triển khai thực chiến từ Tuần 1 tới Production
                </h2>
              </div>
              <ImplementationPlanSlideVisual
                phases={topicData.implementationPlan}
                impactMetrics={guide.visualDeck.impactMetrics}
              />
            </>
          )}

          {/* SLIDE: QUANTITATIVE BEFORE/AFTER IMPACT CHART (Standard 8-Slide Mode) */}
          {currentSlideKind === 'case_study' && activeCaseStudy && (
            <>
              <div className="shrink-0">
                <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                  <span className="text-cyan-700 dark:text-cyan-400 font-semibold uppercase tracking-wider">
                    Slide {slideNumPadded} · Case Study Thực Chiến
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

          {/* SLIDE: FEYNMAN STEP 4 — COMPACT 2-COLUMN TEACH-BACK CHECK */}
          {currentSlideKind === 'teachback' && (
            <>
              <div className="shrink-0 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-semibold block mb-1">
                    Slide {slideNumPadded} · Feynman Bước 4 — Chốt Nguyên Lý &amp; Teach-Back / Q&amp;A
                    {currentTenMinSpec ? ` · ${currentTenMinSpec.timeLabel}` : ''}
                  </span>
                  <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-white text-balance">
                    Diễn đạt lại thật đơn giản để chốt kiến thức gốc
                  </h2>
                </div>

                {isTenMinDeck && (
                  <button
                    type="button"
                    onClick={() => setShowPrinciplesPopover((p) => !p)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/20 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>
                      Xem đủ {topicData.mentalModel.invariants.length} Nguyên lý
                    </span>
                  </button>
                )}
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

              {/* 15 Non-Negotiable Principles Overlay Popover */}
              {showPrinciplesPopover && (
                <div className="absolute inset-4 sm:inset-6 z-20 rounded-xl p-5 bg-slate-950/98 text-slate-100 border border-slate-700 shadow-2xl flex flex-col gap-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 shrink-0">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs font-mono uppercase tracking-wider font-bold text-emerald-400">
                        {topicData.mentalModel.topicTitle}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPrinciplesPopover(false)}
                      aria-label="Đóng bảng 15 nguyên lý"
                      className="text-slate-400 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-2.5 pr-1">
                    {topicData.mentalModel.invariants.map((inv, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg p-2.5 bg-slate-900 border border-slate-800 flex items-start gap-2 text-xs leading-relaxed"
                      >
                        <span className="font-mono font-bold text-cyan-400 tabular-nums shrink-0">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span className="text-slate-200">{inv}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Global Quick Glossary Popover (Accessible on ANY Slide for instant Q&A) */}
      {glossaryPopoverOpen && activeGlossaryTerm && (
        <div
          role="dialog"
          aria-label="Tra nhanh thuật ngữ kiến trúc"
          className={
            isTactile
              ? 'fixed top-16 right-4 sm:right-6 z-40 w-[calc(100%-2rem)] sm:w-[470px] max-h-[75vh] overflow-y-auto rounded-[14px] p-4 bg-[var(--card)] text-[var(--ink)] border-[1.5px] border-[var(--stroke)] shadow-[3px_4px_0_var(--drop)] dark:shadow-[0_24px_60px_-20px_var(--a-dialog-shadow)] flex flex-col gap-3.5'
              : 'fixed top-16 right-4 sm:right-6 z-40 w-[calc(100%-2rem)] sm:w-[460px] max-h-[75vh] overflow-y-auto rounded-2xl p-4 bg-slate-950 text-slate-100 border border-slate-700 shadow-2xl flex flex-col gap-3.5'
          }
        >
          <div
            className={`flex items-center justify-between pb-2.5 border-b ${
              isTactile ? 'border-[var(--line-strong)]' : 'border-slate-800'
            }`}
          >
            <div className="flex items-center gap-2">
              <BookOpen
                className={
                  isTactile ? 'w-4 h-4 text-[var(--green-ink)] dark:text-[var(--green-3)]' : 'w-4 h-4 text-cyan-400'
                }
              />
              <span
                className={`text-xs font-mono uppercase tracking-wider font-bold ${
                  isTactile ? 'text-[var(--ink)]' : 'text-cyan-400'
                }`}
              >
                Tra nhanh thuật ngữ (Q&amp;A)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setGlossaryPopoverOpen(false)}
              aria-label="Đóng bảng tra thuật ngữ"
              className={
                isTactile
                  ? 'tactile-ghost p-1 cursor-pointer'
                  : 'text-slate-400 hover:text-white'
              }
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 8 Hot Term Chips */}
          <div className="flex flex-wrap gap-1.5">
            {quickGlossaryTerms.map((term) => {
              const isSelected = term.id === activeGlossaryTerm.id;
              const chipLabel = term.term.split(' (')[0].split(' vs ')[0];
              return (
                <button
                  key={term.id}
                  type="button"
                  onClick={() => setActiveGlossaryId(term.id)}
                  className={
                    isTactile
                      ? `px-2.5 py-1 text-[11px] font-mono cursor-pointer ${
                          isSelected ? 'tactile-pop' : 'tactile-ghost'
                        }`
                      : `px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors border ${
                          isSelected
                            ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold'
                            : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-cyan-500/50'
                        }`
                  }
                >
                  {chipLabel}
                </button>
              );
            })}
          </div>

          {/* Term Details */}
          <div
            className={
              isTactile
                ? 'rounded-xl p-3.5 bg-[var(--paper-2)] border border-[var(--line)] space-y-2.5'
                : 'rounded-xl p-3.5 bg-slate-900 border border-slate-800 space-y-2.5'
            }
          >
            <div>
              <span
                className={
                  isTactile
                    ? 'tactile-tag tactile-tag--sand font-mono text-[10px] uppercase tracking-wider'
                    : 'text-[10px] font-mono uppercase tracking-wider text-amber-400 font-semibold'
                }
              >
                {activeGlossaryTerm.category}
              </span>
              <h4
                className={
                  isTactile
                    ? 'text-sm font-extrabold text-[var(--ink)] mt-1.5'
                    : 'text-sm font-bold font-display text-white mt-0.5'
                }
              >
                {activeGlossaryTerm.term}
              </h4>
            </div>
            <p
              className={
                isTactile
                  ? 'text-[13px] text-[var(--ink)] font-semibold leading-[1.65]'
                  : 'text-xs text-cyan-200 font-medium leading-relaxed'
              }
            >
              {activeGlossaryTerm.shortDefinition}
            </p>
            <p
              className={
                isTactile
                  ? 'text-[13px] text-[var(--ink-2)] leading-[1.68]'
                  : 'text-xs text-slate-300 leading-relaxed'
              }
            >
              {activeGlossaryTerm.deepExplanation}
            </p>
            <div
              className={
                isTactile
                  ? 'rounded-lg p-2.5 bg-[var(--red-tint)] border border-[var(--red-border)] text-xs text-[var(--ink-2)] leading-[1.65]'
                  : 'pt-2 border-t border-slate-800 text-xs text-rose-300 leading-relaxed'
              }
            >
              <strong
                className={`font-mono uppercase text-[10.5px] mr-1.5 ${
                  isTactile ? 'text-[var(--red-ink)]' : 'text-rose-400'
                }`}
              >
                Bẫy Production:
              </strong>
              {activeGlossaryTerm.commonPitfall}
            </div>
          </div>
        </div>
      )}

      {/* Quick Interactive Case Study Lab Popover (Q&A Demo during 10-Min Keynote) */}
      {caseLabPopoverOpen && activeCaseLabItem && activeCaseLabItem.visualKey && (
        <div
          role="dialog"
          aria-label={`Mô phỏng nhanh ${interactiveCaseStudies.length} Case Studies`}
          className={
            isTactile
              ? 'fixed inset-x-4 top-16 bottom-[76px] z-40 max-w-5xl mx-auto rounded-[14px] bg-[var(--card)] text-[var(--ink)] border-[1.5px] border-[var(--stroke)] shadow-[3px_4px_0_var(--drop)] dark:shadow-[0_24px_60px_-20px_var(--a-dialog-shadow)] overflow-hidden flex flex-col'
              : 'fixed inset-x-4 top-16 bottom-16 z-40 max-w-5xl mx-auto rounded-2xl bg-white dark:bg-[#0B101D] border border-slate-300 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col'
          }
        >
          <div
            className={
              isTactile
                ? 'px-4 py-3 border-b border-[var(--line-strong)] flex flex-wrap items-center justify-between gap-2 bg-[var(--paper-2)]'
                : 'px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/90 dark:bg-[#080C16]'
            }
          >
            <div className="flex items-center gap-2">
              <FlaskConical
                className={
                  isTactile
                    ? 'w-4 h-4 text-[var(--green-ink)] dark:text-[var(--green-3)] shrink-0'
                    : 'w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0'
                }
              />
              <span
                className={`text-xs font-mono font-bold tabular-nums ${
                  isTactile ? 'text-[var(--ink)]' : 'text-slate-900 dark:text-white'
                }`}
              >
                Lab Minh Họa {interactiveCaseStudies.length} Case Studies (Phục vụ Q&amp;A · Không dừng đồng hồ)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCaseLabPopoverOpen(false)}
              aria-label="Đóng Lab Case Studies"
              className={
                isTactile
                  ? 'tactile-ghost p-1.5 cursor-pointer'
                  : 'p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors'
              }
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            className={
              isTactile
                ? 'px-4 py-2.5 border-b border-[var(--line)] flex flex-wrap items-center gap-2 bg-[var(--sheet)]'
                : 'px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 bg-white dark:bg-[#0B101D]'
            }
          >
            {interactiveCaseStudies.map((cs, idx) => {
              const isSelected = idx === activeCaseLabIdx;
              const isCounter = Boolean(cs.isCounterexample);
              return (
                <button
                  key={cs.id}
                  type="button"
                  onClick={() => setActiveCaseLabIdx(idx)}
                  className={
                    isTactile
                      ? `px-3 py-1.5 text-xs whitespace-nowrap cursor-pointer ${
                          isSelected ? 'tactile-pop' : 'tactile-ghost'
                        }`
                      : `px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                          isSelected
                            ? isCounter
                              ? 'bg-amber-600 text-white border-amber-600'
                              : 'bg-cyan-600 text-white border-cyan-600'
                            : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`
                  }
                >
                  CS{idx + 1} · {isCounter ? 'Counterexample' : cs.companyOrDomain}
                </button>
              );
            })}
          </div>

          <div
            className={`flex-1 overflow-y-auto p-4 space-y-3 ${
              isTactile ? 'bg-[var(--card)]' : ''
            }`}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h4
                className={
                  isTactile ? 'text-sm font-extrabold text-[var(--ink)]' : 'text-sm font-bold text-slate-900 dark:text-white'
                }
              >
                {activeCaseLabItem.title}
              </h4>
              <span
                className={
                  isTactile
                    ? 'tactile-tag tactile-tag--sand font-mono text-[11px] tabular-nums'
                    : 'text-xs font-mono font-semibold text-amber-700 dark:text-amber-300 tabular-nums'
                }
              >
                {activeCaseLabItem.scaleMetric}
              </span>
            </div>

            {activeCaseLabItem.businessContext && (
              <p
                className={
                  isTactile
                    ? 'text-[13px] text-[var(--ink-2)] leading-[1.68]'
                    : 'text-xs text-slate-600 dark:text-slate-400 leading-relaxed'
                }
              >
                {activeCaseLabItem.businessContext}
              </p>
            )}

            <CaseStudyInteractiveLab
              key={activeCaseLabItem.id}
              visualKey={activeCaseLabItem.visualKey}
              decisionRefs={activeCaseLabItem.decisionRefs}
              compact
            />
          </div>
        </div>
      )}

      {/* Right Slide-Over Speaker Notes Drawer (Overlay — never shifts slide stage!) */}
      {showSpeakerNotes && (
        <aside
          aria-label="Ghi chú giảng viên Feynman"
          className={
            isTactile
              ? 'fixed top-14 right-0 bottom-[68px] w-80 sm:w-96 z-40 bg-[var(--card)] text-[var(--ink)] border-l-[1.5px] border-[var(--stroke)] shadow-[-3px_0_0_var(--drop)] dark:shadow-none flex flex-col'
              : 'fixed top-14 right-0 bottom-14 w-80 sm:w-96 z-40 bg-white/98 dark:bg-[#0B101D]/98 backdrop-blur-md border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col'
          }
        >
          <div
            className={`px-4 py-3 border-b flex items-center justify-between ${
              isTactile
                ? 'border-[var(--line-strong)] bg-[var(--paper-2)]'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="flex items-center gap-2">
              <MessageSquareText
                className={
                  isTactile ? 'w-4 h-4 text-[var(--amber-ink)]' : 'w-4 h-4 text-amber-600 dark:text-amber-400'
                }
              />
              <span
                className={`text-xs font-mono uppercase tracking-wider font-bold tabular-nums ${
                  isTactile ? 'text-[var(--ink)]' : 'text-slate-900 dark:text-white'
                }`}
              >
                Speaker Notes · Slide {slideNumPadded}
                {currentTenMinSpec ? ` (${currentTenMinSpec.timeLabel})` : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowSpeakerNotes(false)}
              aria-label="Đóng ghi chú giảng viên"
              className={
                isTactile
                  ? 'tactile-ghost p-1 cursor-pointer'
                  : 'p-1 rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {currentTenMinSpec ? (
              <>
                <div
                  className={
                    isTactile
                      ? 'rounded-xl p-3.5 bg-[var(--paper-2)] border border-[var(--line-strong)] space-y-2'
                      : 'rounded-xl p-3.5 bg-amber-50/80 dark:bg-amber-950/25 border border-amber-500/35 space-y-2'
                  }
                >
                  <div
                    className={`flex items-center justify-between text-[10px] font-mono uppercase tracking-wider font-bold ${
                      isTactile ? 'text-[var(--amber-ink)]' : 'text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    <span>Kịch bản nói ({currentTenMinSpec.timeLabel})</span>
                    <span className="tabular-nums">{currentTenMinSpec.durationSec}s</span>
                  </div>
                  <p
                    className={
                      isTactile
                        ? 'text-[13px] font-bold text-[var(--ink)] leading-[1.55]'
                        : 'text-xs font-semibold text-slate-900 dark:text-white leading-snug'
                    }
                  >
                    {currentTenMinSpec.goal}
                  </p>
                  <ul
                    className={`space-y-1.5 pt-1 ${
                      isTactile
                        ? 'text-[13px] text-[var(--ink-2)] leading-[1.68]'
                        : 'text-xs text-slate-700 dark:text-slate-200 leading-relaxed'
                    }`}
                  >
                    {currentTenMinSpec.scriptBullets.map((b, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span
                          className={`font-mono shrink-0 ${
                            isTactile
                              ? 'text-[var(--green-ink)] dark:text-[var(--green-3)] font-bold'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          →
                        </span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div
                  className={
                    isTactile
                      ? 'rounded-xl p-3.5 bg-[var(--red-tint)] border border-[var(--red-border)] space-y-1.5'
                      : 'rounded-xl p-3.5 bg-rose-50/70 dark:bg-rose-950/20 border border-rose-500/35 space-y-1'
                  }
                >
                  <span
                    className={`text-[10px] font-mono uppercase tracking-wider font-bold block ${
                      isTactile ? 'text-[var(--red-ink)]' : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    Bẫy Q&amp;A có thể gặp
                  </span>
                  <p
                    className={
                      isTactile
                        ? 'text-[13px] text-[var(--ink-2)] leading-[1.68]'
                        : 'text-xs text-slate-800 dark:text-slate-200 leading-relaxed'
                    }
                  >
                    {currentTenMinSpec.qaTrap}
                  </p>
                </div>
              </>
            ) : (
              <div
                className={
                  isTactile
                    ? 'rounded-xl p-3.5 bg-[var(--paper-2)] border border-[var(--line-strong)] space-y-1'
                    : 'rounded-xl p-3.5 bg-amber-50/80 dark:bg-amber-950/25 border border-amber-500/35 space-y-1'
                }
              >
                <span
                  className={`text-[10px] font-mono uppercase tracking-wider font-bold block ${
                    isTactile ? 'text-[var(--amber-ink)]' : 'text-amber-800 dark:text-amber-300'
                  }`}
                >
                  Gợi ý dẫn giảng Feynman
                </span>
                <p
                  className={
                    isTactile
                      ? 'text-[13px] text-[var(--ink-2)] leading-[1.68]'
                      : 'text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed'
                  }
                >
                  {guide.speakerCues[slideIndex]}
                </p>
              </div>
            )}

            <div
              className={
                isTactile
                  ? 'rounded-xl p-3.5 bg-[var(--paper-2)] border border-[var(--line)]'
                  : 'rounded-xl p-3.5 bg-slate-50 dark:bg-[#0F1627] border border-slate-200 dark:border-slate-800'
              }
            >
              {renderSpeakerDeepNotes()}
            </div>
          </div>

          <div
            className={`px-4 py-2.5 border-t text-[11px] font-mono flex items-center justify-between gap-2 ${
              isTactile
                ? 'border-[var(--line)] bg-[var(--paper-2)] text-[var(--muted)]'
                : 'border-slate-200 dark:border-slate-800 text-slate-500'
            }`}
          >
            {isTactile ? (
              <>
                <span className="inline-flex items-center gap-1">
                  <kbd className="tactile-kbd">←</kbd>
                  <kbd className="tactile-kbd">→</kbd>
                  <span>đổi slide</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="tactile-kbd">N</kbd>
                  <span>ghi chú</span>
                </span>
              </>
            ) : (
              <>
                <span>Phím tắt: ← / → đổi slide</span>
                <span>N: mở/đóng ghi chú</span>
              </>
            )}
          </div>
        </aside>
      )}

      {/* Bottom Filmstrip / Tactile Horizontal Step Timeline Footer */}
      {isTactile ? (
        <footer className="shrink-0 z-20 min-h-[68px] py-2 bg-[var(--paper-2)]/95 backdrop-blur-sm border-t border-[var(--line-strong)] px-3 sm:px-6 flex items-center overflow-x-clip">
          <div className="max-w-6xl w-full mx-auto flex items-center justify-between gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => setSlideIndex((prev) => Math.max(0, prev - 1))}
              disabled={slideIndex === 0}
              className="tactile-ghost px-2.5 sm:px-3.5 py-1.5 text-xs flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Trang trước</span>
            </button>

            <SlideStepTimeline
              labels={slideLabels}
              currentIndex={slideIndex}
              onSelect={setSlideIndex}
            />

            <div className="flex items-center gap-2.5 shrink-0">
              {slideIndex < totalSlides - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setSlideIndex((prev) => Math.min(totalSlides - 1, prev + 1))
                  }
                  className="tactile-pop px-2.5 sm:px-3.5 py-1.5 text-xs flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
                >
                  <span className="hidden sm:inline">Trang tiếp</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onJumpToCodeLab}
                  className="tactile-pop px-2.5 sm:px-3.5 py-1.5 text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--stroke-on)]"
                >
                  <Code2 className="w-4 h-4" />
                  <span className="hidden sm:inline">Vào Code Lab</span>
                </button>
              )}

              <div
                aria-hidden="true"
                className="hidden xl:flex items-center gap-1 pl-2.5 border-l border-[var(--line-strong)] shrink-0"
              >
                <kbd className="tactile-kbd">←</kbd>
                <kbd className="tactile-kbd">→</kbd>
                <kbd className="tactile-kbd">N</kbd>
                <kbd className="tactile-kbd">Esc</kbd>
              </div>
            </div>
          </div>
        </footer>
      ) : (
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

            {/* Dynamic 8-Slide or 10-Slide Jump Filmstrip */}
            <div className="flex items-center gap-1 overflow-x-auto py-0.5">
              {slideLabels.map((label, idx) => {
                const isActive = idx === slideIndex;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setSlideIndex(idx)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`px-2 py-1 rounded-lg text-[11px] font-mono whitespace-nowrap shrink-0 transition-colors ${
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

            {slideIndex < totalSlides - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setSlideIndex((prev) => Math.min(totalSlides - 1, prev + 1))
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
      )}
    </div>
  );
};
