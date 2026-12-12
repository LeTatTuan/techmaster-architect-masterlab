/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** Topics that own their own simulation content (nodes, sequence diagrams, packet boxes). */
export type ContentTopicId = 'caching' | 'grpc' | 'saga' | 'outbox';

/** Every topic shown in the sidebar. A talk/vNext variant reuses or replaces its base topic. */
export type TopicId = ContentTopicId | 'outbox-v2' | 'outbox-next';

export type SectionId = 
  | 'evolution'
  | 'primitives'
  | 'sequence_contracts'
  | 'case_studies'
  | 'glossary'
  | 'roadmap'
  | 'code_lab_quiz';

export type NodeKind = 
  | 'client' 
  | 'cache' 
  | 'redis' 
  | 'database' 
  | 'gateway' 
  | 'internal_service' 
  | 'orchestrator' 
  | 'event_bus';

export interface NodeItem {
  id: string;
  kind: NodeKind;
  label: string;
  sublabel: string;
  x: number; // percentage (0-100)
  y: number; // percentage (0-100)
  iconName: string;
  status: 'idle' | 'active' | 'processing' | 'invalidated' | 'failed' | 'success';
  memoryData?: Record<string, string | number | boolean | null>;
  stats?: { label: string; value: string }[];
}

export interface NodeConnection {
  id: string;
  from: string;
  to: string;
  label: string;
  protocol: 'RESP3' | 'HTTP/2 gRPC' | 'HTTPS/REST' | 'Kafka Event' | 'NATS JetStream' | 'SQL';
  bidirectional?: boolean;
}

export type PacketType = 
  | 'request' 
  | 'response' 
  | 'invalidation' 
  | 'stream' 
  | 'compensate' 
  | 'commit' 
  | 'error';

export interface PacketItem {
  id: string;
  from: string;
  to: string;
  label: string;
  payload: string;
  type: PacketType;
  color: string;
}

export interface InspectorData {
  title: string;
  protocol: string;
  direction: string;
  rawWireFrame: string;
  decodedView: string;
  keyArchitecturalInsight: string;
  codeContract?: {
    language: string;
    filename: string;
    code: string;
  };
}

export interface StepItem {
  stepNumber: number;
  title: string;
  description: string;
  activeNodes: string[];
  activeConnections: string[];
  packets: PacketItem[];
  nodeUpdates?: Record<string, {
    status?: NodeItem['status'];
    memoryData?: Record<string, string | number | boolean | null>;
    stats?: { label: string; value: string }[];
  }>;
  inspector: InspectorData;
}

export interface ScenarioItem {
  id: string;
  name: string;
  badge: string;
  description: string;
  difficulty: 'Foundation' | 'Advanced' | 'Senior Edge-Case' | 'Cơ bản' | 'Nâng cao' | 'Tình huống Senior';
  steps: StepItem[];
}

export interface ApprovedDecisionItem {
  code: string; // e.g. 'D01' .. 'D19'
  group: 'architecture' | 'outbox_publisher' | 'schema_nats' | 'consumer_lifecycle';
  title: string;
  choice: string;
  keyRules: string[];
  caveat?: string;
}

export interface FailureMatrixGroup {
  title: string;
  subtitle: string;
  rows: {
    failurePoint: string;
    expectedResult: string;
  }[];
}

export interface PatternEssenceSummary {
  whatIsIt: string;
  whatItSolves: string;
  whyNeeded: string;
  significance: string;
  pros: string[];
  cons: string[];
  caveats: string[];
}

export interface ImplementationPhaseItem {
  phaseNumber: number;
  title: string;
  duration: string;
  decisionsCovered: string[];
  deliverables: string[];
  exitCriteria: string[];
  keyRisk: string;
}

// 1. Lý Do & Tiến Hóa
export type EvolutionSketchIconName =
  | 'database_wal'
  | 'outbox_tray'
  | 'ghost_order'
  | 'nats_stream'
  | 'relay_worker'
  | 'fencing_shield'
  | 'lease_clock'
  | 'consumer_inbox'
  | 'warehouse_box'
  | 'credit_card'
  | 'replay_tape'
  | 'partition_scissors'
  | 'poison_flask'
  | 'quarantine_vault'
  | 'broken_wire'
  | 'traffic_jam'
  | 'parallel_lanes'
  | 'bell_alert'
  | 'check_stamp'
  | 'cross_stamp';

export interface EvolutionSimulationNode {
  id: string;
  title: string;
  subtitle: string;
  icon: EvolutionSketchIconName;
  status: 'idle' | 'active' | 'success' | 'warning' | 'error';
  badgeText: string;
}

export interface EvolutionSimulationTimelineStep {
  timeTag: string;
  label: string;
  detail: string;
  severity: 'normal' | 'warning' | 'error' | 'success';
  activeNodeIds: string[];
}

export interface EvolutionSimulationScenario {
  id: string;
  label: string;
  kind: 'normal' | 'fault';
  summary: string;
  nodes: EvolutionSimulationNode[];
  timeline: EvolutionSimulationTimelineStep[];
  metrics: {
    label: string;
    value: string;
    tone: 'neutral' | 'good' | 'warn' | 'bad';
  }[];
}

export interface EvolutionStageItem {
  stageNumber: number;
  stageCode: string;
  shortTitle: string;
  fullTitle: string;
  architectureSummary: string;
  typicalIssueTitle: string;
  typicalIssueDetail: string;
  evolutionTriggerLabel: string;
  nextEvolutionDriver: string;
  decisionRefs?: string[];
  isTargetArchitecture?: boolean;
  optionalNextHorizon?: {
    title: string;
    detail: string;
  };
  scenarios: EvolutionSimulationScenario[];
}

export interface EvolutionData {
  coreProblemStatement: string;
  historicalPainPoints: {
    era: string;
    technology: string;
    criticalLimitation: string;
  }[];
  evolutionStages?: EvolutionStageItem[];
  whyItMattersNow: string;
  patternEssence?: PatternEssenceSummary;
  comparisonMatrix: {
    dimensions: string[];
    solutions: {
      name: string;
      isRecommended?: boolean;
      values: string[];
      verdict: string;
    }[];
  };
  approvedDecisions?: ApprovedDecisionItem[];
  failureMatrices?: FailureMatrixGroup[];
}

// 4. Case Studies
export type CaseStudyVisualKey =
  | 'outbox_ecommerce_ghost'
  | 'outbox_payment_replay'
  | 'outbox_inventory_quarantine'
  | 'outbox_counterexample_analytics';

export interface CaseStudyItem {
  id: string;
  title: string;
  companyOrDomain: string;
  scaleMetric: string;
  businessContext?: string;
  businessStakes?: string;
  isCounterexample?: boolean;
  visualKey?: CaseStudyVisualKey;
  decisionRefs?: string[];
  problem: string;
  architecturalSolution: string;
  beforeAfterMetrics: {
    metric: string;
    before: string;
    after: string;
  }[];
  keyLessonsLearned: string[];
}

// 5. Từ Điển Keywords
export interface KeywordItem {
  id: string;
  term: string;
  category: 'Protocol' | 'Pattern' | 'Data Structure' | 'Anti-Pattern';
  shortDefinition: string;
  deepExplanation: string;
  commonPitfall: string;
  codeSnippet?: string;
}

// 6. Lộ Trình Kiến Trúc
export interface RoadmapLevel {
  levelNumber: number;
  levelName: string;
  targetRole: string;
  badge: string;
  objectives: string[];
  interviewChallenge: {
    question: string;
    seniorAnswerKey: string;
  };
}

// 7. Dedicated Lab Specification
export interface LabFile {
  filename: string;
  language: string;
  code: string;
  annotations?: {
    line: number;
    note: string;
  }[];
}

export interface LabExecutionStep {
  command: string;
  output: string;
  explanation: string;
}

export interface LabItem {
  id: string;
  title: string;
  difficulty: 'Foundation' | 'Advanced' | 'Senior Edge-Case' | 'Cơ bản' | 'Nâng cao' | 'Tình huống Senior';
  badge: string;
  estimatedTime: string;
  overview: string;
  objectives: string[];
  files: LabFile[];
  executionSteps: LabExecutionStep[];
  architecturalTakeaway: string;
}

export interface CodeLabSample {
  id: string;
  title: string;
  language: string;
  filename: string;
  code: string;
  description: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  scenarioContext: string;
  options: {
    id: string;
    text: string;
    isCorrect: boolean;
    explanation: string;
  }[];
}

export interface MentalModelCard {
  id: string;
  topicTitle: string;
  mattPocockPrinciple: string;
  oneSentenceTruth: string;
  invariants: string[];
  typeSnippet: {
    filename: string;
    code: string;
  };
  seniorTradeOffs: {
    pros: string[];
    cons: string[];
    whenToUse: string;
  };
}

// 8. Sequence & Contracts Specification
export interface SequenceLifeline {
  id: string;
  label: string;
  sublabel: string;
  role: string;
  color: 'cyan' | 'blue' | 'emerald' | 'amber' | 'violet' | 'rose' | 'slate';
  iconName: string;
  techStack: string;
}

export interface SequenceMessageContract {
  title: string;
  protocol: 'RESP3' | 'gRPC Protobuf v3' | 'HTTP/2 Framed' | 'JSON-REST' | 'Kafka Event' | 'NATS JetStream' | 'PostgreSQL Wire';
  schemaCode: string;
  schemaLang: 'protobuf' | 'redis' | 'json' | 'typescript' | 'sql';
  wirePayload: string;
  decodedJson: string;
  headers?: Record<string, string>;
  trailers?: Record<string, string>;
  statusLine?: string;
  architecturalNotes: string[];
}

export interface SequenceMessage {
  id: string;
  stepNumber: number;
  from: string;
  to: string;
  label: string;
  sublabel?: string;
  type: 'sync_call' | 'sync_reply' | 'async_push' | 'stream_data' | 'error_trailer' | 'internal_compute';
  latencyEstimate?: string;
  contract: SequenceMessageContract;
}

export interface SequenceFragment {
  id: string;
  operator: 'ALT' | 'OPT' | 'LOOP';
  guard: string;
  elseGuard?: string;
  fromStepIndex: number; // 0-based inclusive
  toStepIndex: number;   // 0-based inclusive
  dividerAfterStepIndex?: number; // for ALT regions
  lifelineIds: string[];
}

export interface SequenceScenario {
  id: string;
  topicId: ContentTopicId;
  title: string;
  badge: string;
  description: string;
  architecturalGoal: string;
  lifelines: SequenceLifeline[];
  messages: SequenceMessage[];
  fragments?: SequenceFragment[];
}

// Full Topic Bundle
export interface FullTopicData {
  id: TopicId;
  name: string;
  tagline: string;
  summary: string;
  nodes: NodeItem[];
  connections: NodeConnection[];
  scenarios: ScenarioItem[];
  evolution: EvolutionData;
  caseStudies: CaseStudyItem[];
  glossary: KeywordItem[];
  roadmap: RoadmapLevel[];
  implementationPlan?: ImplementationPhaseItem[];
  labs?: LabItem[];
  codeLab: CodeLabSample[];
  quizzes: QuizQuestion[];
  mentalModel: MentalModelCard;
  sequenceScenarios?: SequenceScenario[];
}

// 9. Feynman Method & Visual-First Slide Deck Teaching Guide
export interface FeynmanAnalogyMapping {
  everydayConcept: string;
  everydayShort: string;
  systemEquivalent: string;
  systemShort: string;
  whyItMatches: string;
}

export interface FeynmanMisconception {
  myth: string;
  mythShort: string;
  productionReality: string;
  realityShort: string;
  riskTag: string;
}

export interface FeynmanPrinciple {
  number: string;
  title: string;
  explanation: string;
}

export interface SlideEraFlowItem {
  id: string;
  era: string;
  title: string;
  metricBadge: string;
  bottleneckNodeIndex: number; // 0-based index into flowNodes (-1 if target healthy stage)
  flowNodes: string[];
  bottleneckReason: string;
  nextDriverShort?: string;
}

export interface SlideFaultPreset {
  id: string;
  label: string;
  shortTag: string;
  impactSummary: string;
  affectedNodes: Record<string, NodeItem['status']>;
  faultPackets: PacketItem[];
}

export interface SlideTradeoffSolution {
  id: string;
  name: string;
  isPrimary?: boolean;
  /** 5 scores (0-100) corresponding to tradeoffDimensions */
  scores: number[];
  oneLineVerdict: string;
}

export interface SlideContextScenario {
  id: string;
  label: string;
  recommendedSolutionId: string;
  reason: string;
}

export interface SlideImpactMetric {
  label: string;
  beforeLabel: string;
  afterLabel: string;
  /** Visual percentage width 0-100 for horizontal comparison bars */
  beforePct: number;
  afterPct: number;
  deltaTag: string;
}

export interface SlideVisualDeckData {
  /** Slide 2: 3-era interactive bottleneck flow */
  eraFlows: SlideEraFlowItem[];
  /** Slide 4: 1-click Live Fault Injection presets */
  faultPresets: SlideFaultPreset[];
  /** Slide 6: 5-dimension visual comparison + 3 context recommenders */
  tradeoffDimensions: string[];
  tradeoffSolutions: SlideTradeoffSolution[];
  contextScenarios: SlideContextScenario[];
  /** Slide 7: Quantitative Before/After bars + 3-block flow */
  impactMetrics: SlideImpactMetric[];
  caseFlow3Steps: {
    problemShort: string;
    solutionShort: string;
    outcomeShort: string;
  };
}

export type SlideKind =
  | 'hook'
  | 'problem_pattern'
  | 'eli5'
  | 'evolution'
  | 'myths'
  | 'architecture'
  | 'sequence'
  | 'tradeoff'
  | 'case_study'
  | 'decisions'
  | 'plan'
  | 'teachback'
  | 'dual_write'
  | 'ladder'
  | 'outbox_flow'
  | 'edge_cases'
  | 'failure_recovery'
  | 'operations'
  | 'talk_tradeoff'
  | 'talk_summary'
  | 'qa_bank';

export interface SlideLadderView {
  /** Stage codes of the evolution ladder shown on this slide, e.g. ['GĐ 1', 'GĐ 2']. */
  stageCodes: string[];
  initialScenarioId?: string;
}

export interface TenMinuteSlideSpec {
  label: string;
  durationSec: number;
  timeLabel: string;
  goal: string;
  scriptBullets: string[];
  qaTrap: string;
  /** When every spec declares a kind, the deck uses these instead of the shared 10-slide order. */
  kind?: SlideKind;
  heading?: string;
  ladderView?: SlideLadderView;
}

export interface TalkFailureCase {
  id: string;
  name: string;
  steps: string[];
  consequence: string;
}

export interface TalkFailedFix {
  attempt: string;
  whyItFails: string;
}

export interface TalkSequenceLifeline {
  id: string;
  label: string;
  sublabel: string;
}

/** call/return/async follow diagram-design sequence grammar; failure marks the step where Dual Write breaks. */
export type TalkSequenceMessageKind = 'call' | 'return' | 'async' | 'failure';

export interface TalkSequenceMessage {
  id: string;
  from: string;
  to: string;
  label: string;
  kind: TalkSequenceMessageKind;
  /** What the presenter says while this step is highlighted. */
  narration: string;
  /** The single happy-path message drawn in the accent color. */
  headline?: boolean;
}

export interface TalkSequenceFragment {
  operator: 'ALT' | 'OPT';
  guard: string;
  elseGuard?: string;
  fromIndex: number;
  toIndex: number;
  dividerAfterIndex?: number;
  lifelineIds: string[];
}

export interface TalkSequenceDiagram {
  id: string;
  tabLabel: string;
  title: string;
  /** One-sentence accessible description of what the diagram shows. */
  description: string;
  lifelines: TalkSequenceLifeline[];
  messages: TalkSequenceMessage[];
  fragment?: TalkSequenceFragment;
  outcome: string;
}

export interface TalkFlowStep {
  number: string;
  title: string;
  detail: string;
  codeHint: string;
}

export interface TalkEdgeCase {
  id: string;
  title: string;
  whatHappens: string;
  fix: string;
  codeHint: string;
  /** Ladder scenario id to replay this edge case on the slide, when one exists. */
  demoScenarioId?: string;
}

export interface TalkTradeoffRow {
  dimension: string;
  polling: string;
  cdc: string;
}

export interface TalkQaItem {
  question: string;
  answer: string;
}

export interface TalkDeckContent {
  dualWrite: {
    definition: string;
    failureCases: TalkFailureCase[];
    failedFixes: TalkFailedFix[];
    takeaway: string;
  };
  /** Step-through sequence diagrams of the Dual Write failures, shown before the live simulator. */
  failureSequences: TalkSequenceDiagram[];
  outboxFlow: {
    steps: TalkFlowStep[];
    guarantee: string;
  };
  edgeCases: TalkEdgeCase[];
  tradeoff: {
    costs: string[];
    comparison: TalkTradeoffRow[];
    whenNotToUse: string[];
  };
  summary: {
    lines: { label: string; text: string }[];
    closingLine: string;
  };
  qaBank: TalkQaItem[];
}

export interface DecisionPillarItem {
  id: string;
  title: string;
  rangeLabel: string;
  summary: string;
  decisionCodes: string[];
}

export interface TenMinuteSlideConfig {
  totalSeconds: number;
  slideSpecs: TenMinuteSlideSpec[];
  quickGlossaryIds: string[];
  decisionPillars: DecisionPillarItem[];
  talkContent?: TalkDeckContent;
  hookHighlight: {
    problemTitle: string;
    patternDefinition: string;
    meaningLine: string;
    threeAnchors: { label: string; value: string; detail: string }[];
  };
}

export interface FeynmanGuide {
  topicId: TopicId;
  oneSentenceEssence: string;
  everydayAnalogy: {
    title: string;
    story: string;
    mappings: FeynmanAnalogyMapping[];
  };
  misconceptions: FeynmanMisconception[];
  firstPrinciples: FeynmanPrinciple[];
  teachBack: {
    prompt: string;
    sampleHint: string;
    rubricCheckpoints: string[];
  };
  speakerCues: string[];
  visualDeck: SlideVisualDeckData;
  tenMinuteDeck?: TenMinuteSlideConfig;
}

