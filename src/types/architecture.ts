/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type TopicId = 'caching' | 'grpc' | 'saga';

export type SectionId = 
  | 'evolution'
  | 'primitives'
  | 'sequence_contracts'
  | 'sandbox'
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
  protocol: 'RESP3' | 'HTTP/2 gRPC' | 'HTTPS/REST' | 'Kafka Event' | 'SQL';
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

// 1. Lý Do & Tiến Hóa
export interface EvolutionData {
  coreProblemStatement: string;
  historicalPainPoints: {
    era: string;
    technology: string;
    criticalLimitation: string;
  }[];
  whyItMattersNow: string;
  comparisonMatrix: {
    dimensions: string[];
    solutions: {
      name: string;
      isRecommended?: boolean;
      values: string[];
      verdict: string;
    }[];
  };
}

// 4. Case Studies
export interface CaseStudyItem {
  id: string;
  title: string;
  companyOrDomain: string;
  scaleMetric: string;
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
  protocol: 'RESP3' | 'gRPC Protobuf v3' | 'HTTP/2 Framed' | 'JSON-REST' | 'Kafka Event' | 'PostgreSQL Wire';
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

export interface SequenceScenario {
  id: string;
  topicId: TopicId;
  title: string;
  badge: string;
  description: string;
  architecturalGoal: string;
  lifelines: SequenceLifeline[];
  messages: SequenceMessage[];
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
  labs?: LabItem[];
  codeLab: CodeLabSample[];
  quizzes: QuizQuestion[];
  mentalModel: MentalModelCard;
  sequenceScenarios?: SequenceScenario[];
}

