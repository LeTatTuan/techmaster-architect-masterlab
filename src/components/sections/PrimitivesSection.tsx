/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  NodeItem,
  NodeConnection,
  ScenarioItem,
  ContentTopicId,
  PacketItem,
} from '../../types/architecture';
import { PacketFlowCanvas } from '../PacketFlowCanvas';
import { TimelineController } from '../TimelineController';
import { ProtocolInspector } from '../ProtocolInspector';
import { SemanticPassport } from '../diagrams/SemanticPassport';
import type { RightGuideRailProps } from '../RightGuideRail';
import {
  Layers,
  FlaskConical,
  Play,
  RotateCcw,
  Zap,
  AlertTriangle,
  Radio,
  Flame,
  CheckCircle2,
  Activity,
} from 'lucide-react';

interface PrimitivesSectionProps {
  topicId: ContentTopicId;
  nodes: NodeItem[];
  baseNodes: NodeItem[];
  connections: NodeConnection[];
  scenarios: ScenarioItem[];
  selectedScenarioIndex: number;
  onSelectScenario: (index: number) => void;
  currentStepIndex: number;
  isPlaying: boolean;
  speed: number;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  onTogglePlay: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onSelectStep: (idx: number) => void;
  onChangeSpeed: (s: number) => void;
  isDark: boolean;
  onRightRailChange?: (config: RightGuideRailProps | null) => void;
}

export const PrimitivesSection: React.FC<PrimitivesSectionProps> = ({
  topicId,
  nodes,
  baseNodes,
  connections,
  scenarios,
  selectedScenarioIndex,
  onSelectScenario,
  currentStepIndex,
  isPlaying,
  speed,
  selectedNodeId,
  onSelectNode,
  onTogglePlay,
  onPrevStep,
  onNextStep,
  onSelectStep,
  onChangeSpeed,
  isDark,
  onRightRailChange,
}) => {
  const [workspaceMode, setWorkspaceMode] = useState<'guided' | 'sandbox'>('guided');

  // --- Live Sandbox States synced to active topicId ---
  // 1. Caching Sandbox
  const [worker1Cache, setWorker1Cache] = useState<string | null>(null);
  const [bcastMode, setBcastMode] = useState(false);
  const [redisKeyValue, setRedisKeyValue] = useState('{"name":"Alice","bal":500}');
  const [dropInvalidation, setDropInvalidation] = useState(false);
  const [cachingMetrics, setCachingMetrics] = useState({
    totalReads: 0,
    localRamHits: 0,
    redisFetches: 0,
    invalidations: 0,
  });
  const [cachingLogs, setCachingLogs] = useState<string[]>([
    'Khởi tạo kết nối RESP3 · CLIENT TRACKING on sẵn sàng.',
  ]);

  // 2. gRPC Sandbox
  const [grpcProtocolMode, setGrpcProtocolMode] = useState<'rest' | 'grpc' | 'timeout'>('grpc');
  const [grpcMetrics, setGrpcMetrics] = useState({
    totalRequests: 0,
    bytesTransferred: 0,
    activeTcpSockets: 1,
    avgLatencyMs: 1.2,
  });
  const [grpcLogs, setGrpcLogs] = useState<string[]>([
    'Envoy Gateway đã kết nối sẵn tới VPC gRPC Mesh trên 1 socket HTTP/2.',
  ]);

  // 3. Saga Sandbox
  const [sagaFault, setSagaFault] = useState<'none' | 'inventory' | 'payment'>('none');
  const [sagaState, setSagaState] = useState<{
    orderStatus: 'NONE' | 'PENDING' | 'CONFIRMED' | 'CANCELLED';
    inventoryStatus: 'IDLE' | 'LOCKED' | 'RELEASED' | 'FAILED';
    paymentStatus: 'IDLE' | 'CHARGED' | 'REFUNDED' | 'FAILED';
  }>({
    orderStatus: 'NONE',
    inventoryStatus: 'IDLE',
    paymentStatus: 'IDLE',
  });
  const [sagaLogs, setSagaLogs] = useState<string[]>([
    'Saga Orchestrator sẵn sàng. Chọn kịch bản lỗi (nếu muốn) rồi kích hoạt đơn hàng.',
  ]);

  // 4. Outbox & JetStream Sandbox
  const [outboxFaults, setOutboxFaults] = useState({
    crashAfterPubAck: false,
    crashBeforeAck: false,
    poisonEvent: false,
  });
  const [outboxMetrics, setOutboxMetrics] = useState({
    pending: 0,
    published: 0,
    dedupBlocked: 0,
    quarantined: 0,
  });
  const [outboxSeq, setOutboxSeq] = useState(0);
  const [outboxLogs, setOutboxLogs] = useState<string[]>([
    'Transactional Outbox + NATS JetStream sẵn sàng. Chạy lần lượt 3 bước hoặc bật tiêm lỗi để kiểm chứng.',
  ]);

  // Transient live packets animated on the shared topology canvas
  const [sandboxPackets, setSandboxPackets] = useState<PacketItem[]>([]);
  const [sandboxNodeStatuses, setSandboxNodeStatuses] = useState<
    Record<string, NodeItem['status']>
  >({});

  // Reset transient sandbox visuals on topic switch
  useEffect(() => {
    setSandboxPackets([]);
    setSandboxNodeStatuses({});
  }, [topicId]);

  const currentScenario = scenarios[selectedScenarioIndex] || scenarios[0];
  const totalSteps = currentScenario.steps.length;
  const currentStep = currentScenario.steps[currentStepIndex] || currentScenario.steps[0];

  // --- Caching Sandbox Handlers ---
  const handleCachingRead = () => {
    const isHit = worker1Cache !== null;
    const isStale = isHit && worker1Cache !== redisKeyValue;

    setCachingMetrics((prev) => ({
      ...prev,
      totalReads: prev.totalReads + 1,
      localRamHits: isHit ? prev.localRamHits + 1 : prev.localRamHits,
      redisFetches: !isHit ? prev.redisFetches + 1 : prev.redisFetches,
    }));

    if (isHit) {
      setSandboxPackets([]);
      setSandboxNodeStatuses({
        client_a: isStale ? 'failed' : 'success',
        redis_primary: 'idle',
        client_b: 'idle',
        database: 'idle',
      });
      setCachingLogs((prev) => [
        isStale
          ? `[STALE RAM HIT 0.02ms] Worker A đọc nhầm dữ liệu cũ ${worker1Cache} (Redis đang là ${redisKeyValue})!`
          : `[LOCAL RAM HIT 0.02ms] Worker A đọc trực tiếp từ LRU RAM: ${worker1Cache}`,
        ...prev.slice(0, 7),
      ]);
    } else {
      setWorker1Cache(redisKeyValue);
      setSandboxPackets([
        {
          id: `sb-read-${Date.now()}`,
          from: 'client_a',
          to: 'redis_primary',
          label: bcastMode ? 'GET user:100 (BCAST)' : 'GET user:100 + TRACK',
          payload: 'GET user:100',
          type: 'request',
          color: '#06b6d4',
        },
        {
          id: `sb-res-${Date.now()}`,
          from: 'redis_primary',
          to: 'client_a',
          label: 'RESP3 Bulk + Tracked',
          payload: redisKeyValue,
          type: 'response',
          color: '#10b981',
        },
      ]);
      setSandboxNodeStatuses({
        client_a: 'active',
        redis_primary: 'active',
        client_b: 'idle',
        database: 'idle',
      });
      setCachingLogs((prev) => [
        `[REDIS FETCH 0.85ms] Local miss → Worker A nạp ${redisKeyValue} & đăng ký ${
          bcastMode ? 'BCAST prefix user:*' : 'key tracking'
        }.`,
        ...prev.slice(0, 7),
      ]);
    }
  };

  const handleCachingMutate = () => {
    const nextBal = Math.floor(Math.random() * 700 + 250);
    const newVal = `{"name":"Alice","bal":${nextBal}}`;
    setRedisKeyValue(newVal);

    if (dropInvalidation) {
      setSandboxPackets([
        {
          id: `sb-mut-${Date.now()}`,
          from: 'client_b',
          to: 'redis_primary',
          label: `SET user:100 bal:${nextBal}`,
          payload: newVal,
          type: 'request',
          color: '#06b6d4',
        },
        {
          id: `sb-drop-${Date.now()}`,
          from: 'redis_primary',
          to: 'client_a',
          label: 'PUSH DROPPED (STALE!)',
          payload: 'DROP',
          type: 'error',
          color: '#f43f5e',
        },
      ]);
      setSandboxNodeStatuses({
        client_b: 'active',
        redis_primary: 'processing',
        client_a: worker1Cache ? 'failed' : 'idle',
        database: 'success',
      });
      setCachingLogs((prev) => [
        `[RACE HAZARD] Worker B ghi bal=${nextBal}, gói PUSH Invalidation bị rớt! Worker A đang giữ dữ liệu cũ.`,
        ...prev.slice(0, 7),
      ]);
      return;
    }

    if (worker1Cache) {
      setWorker1Cache(null);
      setCachingMetrics((prev) => ({ ...prev, invalidations: prev.invalidations + 1 }));
      setSandboxPackets([
        {
          id: `sb-mut-${Date.now()}`,
          from: 'client_b',
          to: 'redis_primary',
          label: `SET user:100 bal:${nextBal}`,
          payload: newVal,
          type: 'request',
          color: '#06b6d4',
        },
        {
          id: `sb-inv-${Date.now()}`,
          from: 'redis_primary',
          to: 'client_a',
          label: '>2 invalidate user:100',
          payload: '>2\\r\\n+invalidate',
          type: 'invalidation',
          color: '#f59e0b',
        },
      ]);
      setSandboxNodeStatuses({
        client_b: 'active',
        redis_primary: 'processing',
        client_a: 'invalidated',
        database: 'success',
      });
      setCachingLogs((prev) => [
        `[RESP3 PUSH 0.15ms] Redis bắn >2 invalidate ["user:100"]. Worker A xóa ngay Local Cache.`,
        ...prev.slice(0, 7),
      ]);
    } else {
      setSandboxPackets([
        {
          id: `sb-mut-${Date.now()}`,
          from: 'client_b',
          to: 'redis_primary',
          label: `SET user:100 bal:${nextBal}`,
          payload: newVal,
          type: 'request',
          color: '#06b6d4',
        },
        {
          id: `sb-db-${Date.now()}`,
          from: 'redis_primary',
          to: 'database',
          label: 'Sync Persist',
          payload: newVal,
          type: 'commit',
          color: '#10b981',
        },
      ]);
      setSandboxNodeStatuses({
        client_b: 'active',
        redis_primary: 'success',
        client_a: 'idle',
        database: 'success',
      });
      setCachingLogs((prev) => [
        `[MUTATED] Worker B ghi bal=${nextBal}. Worker A chưa cache key này nên không cần bắn invalidation.`,
        ...prev.slice(0, 7),
      ]);
    }
  };

  const handleResetCaching = () => {
    setWorker1Cache(null);
    setRedisKeyValue('{"name":"Alice","bal":500}');
    setDropInvalidation(false);
    setBcastMode(false);
    setCachingMetrics({ totalReads: 0, localRamHits: 0, redisFetches: 0, invalidations: 0 });
    setSandboxPackets([]);
    setSandboxNodeStatuses({});
    setCachingLogs(['Đã đặt lại Sandbox Caching về trạng thái ban đầu.']);
  };

  // --- gRPC Sandbox Handlers ---
  const handleFireGrpcBatch = (mode: 'rest' | 'grpc' | 'timeout') => {
    setGrpcProtocolMode(mode);
    const count = 50;

    if (mode === 'rest') {
      const bytes = count * 340;
      setGrpcMetrics((prev) => ({
        totalRequests: prev.totalRequests + count,
        bytesTransferred: prev.bytesTransferred + bytes,
        activeTcpSockets: 6,
        avgLatencyMs: 14.5,
      }));
      setSandboxPackets([
        {
          id: `sb-rest-1-${Date.now()}`,
          from: 'external_client',
          to: 'envoy_gateway',
          label: '50× JSON (17.0 KB)',
          payload: 'REST JSON',
          type: 'request',
          color: '#06b6d4',
        },
        {
          id: `sb-rest-2-${Date.now()}`,
          from: 'envoy_gateway',
          to: 'order_service',
          label: '6 TCP Conns (HOL Risk)',
          payload: 'HTTP/1.1',
          type: 'compensate',
          color: '#f59e0b',
        },
      ]);
      setSandboxNodeStatuses({
        external_client: 'active',
        envoy_gateway: 'processing',
        order_service: 'processing',
        inventory_service: 'idle',
      });
      setGrpcLogs((prev) => [
        `[REST/JSON] Bắn ${count} calls · mở 6 TCP sockets · Wire payload ${(bytes / 1024).toFixed(1)} KB · Avg 14.5ms.`,
        ...prev.slice(0, 7),
      ]);
    } else if (mode === 'grpc') {
      const bytes = count * 28;
      setGrpcMetrics((prev) => ({
        totalRequests: prev.totalRequests + count,
        bytesTransferred: prev.bytesTransferred + bytes,
        activeTcpSockets: 1,
        avgLatencyMs: 1.2,
      }));
      setSandboxPackets([
        {
          id: `sb-grpc-1-${Date.now()}`,
          from: 'external_client',
          to: 'envoy_gateway',
          label: 'HTTPS → Transcode',
          payload: 'gRPC-Web',
          type: 'request',
          color: '#06b6d4',
        },
        {
          id: `sb-grpc-2-${Date.now()}`,
          from: 'envoy_gateway',
          to: 'order_service',
          label: '50 Streams · 1.4 KB h2c',
          payload: 'Protobuf v3',
          type: 'stream',
          color: '#8b5cf6',
        },
        {
          id: `sb-grpc-3-${Date.now()}`,
          from: 'order_service',
          to: 'inventory_service',
          label: 'Bidi Stream Mux',
          payload: 'Protobuf v3',
          type: 'response',
          color: '#10b981',
        },
      ]);
      setSandboxNodeStatuses({
        external_client: 'active',
        envoy_gateway: 'success',
        order_service: 'success',
        inventory_service: 'success',
      });
      setGrpcLogs((prev) => [
        `[gRPC HTTP/2] Bắn ${count} RPC trên 1 TCP socket · Wire chỉ ${(bytes / 1024).toFixed(2)} KB (-91%) · Avg 1.2ms.`,
        ...prev.slice(0, 7),
      ]);
    } else {
      setGrpcMetrics((prev) => ({
        ...prev,
        totalRequests: prev.totalRequests + 1,
        avgLatencyMs: 200.0,
      }));
      setSandboxPackets([
        {
          id: `sb-dl-1-${Date.now()}`,
          from: 'envoy_gateway',
          to: 'order_service',
          label: 'grpc-timeout: 200m',
          payload: 'HEADERS',
          type: 'request',
          color: '#06b6d4',
        },
        {
          id: `sb-dl-2-${Date.now()}`,
          from: 'order_service',
          to: 'envoy_gateway',
          label: 'TRAILERS: status=4 TIMEOUT',
          payload: 'DEADLINE_EXCEEDED',
          type: 'error',
          color: '#f43f5e',
        },
      ]);
      setSandboxNodeStatuses({
        external_client: 'idle',
        envoy_gateway: 'invalidated',
        order_service: 'failed',
        inventory_service: 'idle',
      });
      setGrpcLogs((prev) => [
        `[DEADLINE EXCEEDED] Quá 200ms → gửi RST_STREAM + Trailers grpc-status: 4, bảo vệ kết nối TCP dùng chung.`,
        ...prev.slice(0, 7),
      ]);
    }
  };

  const handleResetGrpc = () => {
    setGrpcProtocolMode('grpc');
    setGrpcMetrics({ totalRequests: 0, bytesTransferred: 0, activeTcpSockets: 1, avgLatencyMs: 1.2 });
    setSandboxPackets([]);
    setSandboxNodeStatuses({});
    setGrpcLogs(['Đã đặt lại Sandbox gRPC về trạng thái chuẩn.']);
  };

  // --- Saga Sandbox Handlers ---
  const handleRunSaga = () => {
    if (sagaFault === 'none') {
      setSagaState({
        orderStatus: 'CONFIRMED',
        inventoryStatus: 'LOCKED',
        paymentStatus: 'CHARGED',
      });
      setSandboxPackets([
        {
          id: `sb-saga-1-${Date.now()}`,
          from: 'order_service',
          to: 'saga_orchestrator',
          label: 'StartOrderSaga',
          payload: 'ORD-9012',
          type: 'request',
          color: '#06b6d4',
        },
        {
          id: `sb-saga-2-${Date.now()}`,
          from: 'saga_orchestrator',
          to: 'inventory_service',
          label: 'ReserveStock OK',
          payload: 'LOCKED',
          type: 'commit',
          color: '#10b981',
        },
        {
          id: `sb-saga-3-${Date.now()}`,
          from: 'saga_orchestrator',
          to: 'payment_service',
          label: 'ChargeCard OK',
          payload: 'CHARGED',
          type: 'commit',
          color: '#10b981',
        },
      ]);
      setSandboxNodeStatuses({
        order_service: 'success',
        saga_orchestrator: 'success',
        inventory_service: 'success',
        payment_service: 'success',
      });
      setSagaLogs((prev) => [
        `[SAGA COMMITTED] ReserveStock OK → ChargeCard OK → Đơn ORD-9012 CONFIRMED.`,
        ...prev.slice(0, 7),
      ]);
    } else if (sagaFault === 'payment') {
      setSagaState({
        orderStatus: 'CANCELLED',
        inventoryStatus: 'RELEASED',
        paymentStatus: 'FAILED',
      });
      setSandboxPackets([
        {
          id: `sb-sagaf-1-${Date.now()}`,
          from: 'payment_service',
          to: 'saga_orchestrator',
          label: '402 Card Declined',
          payload: 'ERR',
          type: 'error',
          color: '#f43f5e',
        },
        {
          id: `sb-sagaf-2-${Date.now()}`,
          from: 'saga_orchestrator',
          to: 'inventory_service',
          label: 'COMPENSATE: ReleaseStock',
          payload: 'ROLLBACK',
          type: 'compensate',
          color: '#f59e0b',
        },
        {
          id: `sb-sagaf-3-${Date.now()}`,
          from: 'saga_orchestrator',
          to: 'order_service',
          label: 'COMPENSATE: CancelOrder',
          payload: 'CANCELLED',
          type: 'compensate',
          color: '#f59e0b',
        },
      ]);
      setSandboxNodeStatuses({
        payment_service: 'failed',
        saga_orchestrator: 'processing',
        inventory_service: 'invalidated',
        order_service: 'invalidated',
      });
      setSagaLogs((prev) => [
        `[ROLLBACK TRIGGERED] Payment 402 → Orchestrator tự động ReleaseStock & CancelOrder (Eventual Consistency).`,
        ...prev.slice(0, 7),
      ]);
    } else {
      setSagaState({
        orderStatus: 'CANCELLED',
        inventoryStatus: 'FAILED',
        paymentStatus: 'IDLE',
      });
      setSandboxPackets([
        {
          id: `sb-sagai-1-${Date.now()}`,
          from: 'inventory_service',
          to: 'saga_orchestrator',
          label: '409 Out of Stock',
          payload: 'OUT_OF_STOCK',
          type: 'error',
          color: '#f43f5e',
        },
        {
          id: `sb-sagai-2-${Date.now()}`,
          from: 'saga_orchestrator',
          to: 'order_service',
          label: 'COMPENSATE: CancelOrder',
          payload: 'CANCELLED',
          type: 'compensate',
          color: '#f59e0b',
        },
      ]);
      setSandboxNodeStatuses({
        inventory_service: 'failed',
        saga_orchestrator: 'processing',
        order_service: 'invalidated',
        payment_service: 'idle',
      });
      setSagaLogs((prev) => [
        `[FAST ABORT] Inventory hết hàng trước Pivot Step → hủy đơn ngay, chưa cần gọi Payment.`,
        ...prev.slice(0, 7),
      ]);
    }
  };

  const handleResetSaga = () => {
    setSagaFault('none');
    setSagaState({ orderStatus: 'NONE', inventoryStatus: 'IDLE', paymentStatus: 'IDLE' });
    setSandboxPackets([]);
    setSandboxNodeStatuses({});
    setSagaLogs(['Đã đặt lại Saga Orchestrator về trạng thái INIT.']);
  };

  // --- Outbox & JetStream Sandbox Handlers ---
  const handleOutboxAtomicWrite = () => {
    const nextSeq = outboxSeq + 1;
    const evtId = `evt-${1000 + nextSeq}`;
    setOutboxSeq(nextSeq);
    setOutboxMetrics((prev) => ({ ...prev, pending: prev.pending + 1 }));
    setSandboxPackets([
      {
        id: `sb-ob-write-${Date.now()}`,
        from: 'business_api',
        to: 'postgres_outbox',
        label: `TX: orders + outbox (${evtId})`,
        payload: 'COMMIT',
        type: 'commit',
        color: '#10b981',
      },
    ]);
    setSandboxNodeStatuses({
      business_api: 'success',
      postgres_outbox: 'processing',
      polling_publisher: 'idle',
      nats_jetstream: 'idle',
      consumer_inbox: 'idle',
    });
    setOutboxLogs((prev) => [
      `[ATOMIC TX] BEGIN → INSERT orders + INSERT outbox_events(${evtId}, NEW) → COMMIT thành công (1 Tx duy nhất).`,
      ...prev.slice(0, 7),
    ]);
  };

  const handleOutboxPollPublish = () => {
    if (outboxMetrics.pending <= 0) {
      setSandboxPackets([]);
      setSandboxNodeStatuses({
        postgres_outbox: 'idle',
        polling_publisher: 'idle',
      });
      setOutboxLogs((prev) => [
        '[POLL EMPTY] Bảng outbox_events chưa có dòng NEW. Bấm "1. Atomic Biz + Outbox" trước.',
        ...prev.slice(0, 7),
      ]);
      return;
    }

    const evtId = `evt-${1000 + outboxSeq}`;

    if (outboxFaults.crashAfterPubAck) {
      setOutboxMetrics((prev) => ({
        ...prev,
        pending: Math.max(0, prev.pending - 1),
        published: prev.published + 1,
        dedupBlocked: prev.dedupBlocked + 1,
      }));
      setSandboxPackets([
        {
          id: `sb-ob-c1-${Date.now()}`,
          from: 'postgres_outbox',
          to: 'polling_publisher',
          label: 'RECLAIM SKIP LOCKED (gen+1)',
          payload: evtId,
          type: 'request',
          color: '#f59e0b',
        },
        {
          id: `sb-ob-c2-${Date.now()}`,
          from: 'polling_publisher',
          to: 'nats_jetstream',
          label: `REPUBLISH Nats-Msg-Id: ${evtId}`,
          payload: 'DEDUP',
          type: 'compensate',
          color: '#f59e0b',
        },
        {
          id: `sb-ob-c3-${Date.now()}`,
          from: 'nats_jetstream',
          to: 'polling_publisher',
          label: 'PubAck {duplicate: true}',
          payload: 'DEDUP_OK',
          type: 'commit',
          color: '#10b981',
        },
      ]);
      setSandboxNodeStatuses({
        business_api: 'idle',
        postgres_outbox: 'success',
        polling_publisher: 'invalidated',
        nats_jetstream: 'success',
        consumer_inbox: 'idle',
      });
      setOutboxLogs((prev) => [
        `[CRASH SAU PUBACK → RECOVERED] Relay A crash trước khi ghi PUBLISHED → Lease hết hạn, Relay B reclaim với Fencing Token & gửi lại Nats-Msg-Id=${evtId} → JetStream chặn trùng (duplicate: true).`,
        ...prev.slice(0, 7),
      ]);
      return;
    }

    setOutboxMetrics((prev) => ({
      ...prev,
      pending: Math.max(0, prev.pending - 1),
      published: prev.published + 1,
    }));
    setSandboxPackets([
      {
        id: `sb-ob-p1-${Date.now()}`,
        from: 'postgres_outbox',
        to: 'polling_publisher',
        label: 'FOR UPDATE SKIP LOCKED',
        payload: evtId,
        type: 'request',
        color: '#06b6d4',
      },
      {
        id: `sb-ob-p2-${Date.now()}`,
        from: 'polling_publisher',
        to: 'nats_jetstream',
        label: `PUBLISH Nats-Msg-Id: ${evtId}`,
        payload: 'OUTSIDE_TX',
        type: 'response',
        color: '#f59e0b',
      },
      {
        id: `sb-ob-p3-${Date.now()}`,
        from: 'nats_jetstream',
        to: 'polling_publisher',
        label: 'PubAck OK → UPDATE PUBLISHED',
        payload: 'ACK',
        type: 'commit',
        color: '#10b981',
      },
    ]);
    setSandboxNodeStatuses({
      business_api: 'idle',
      postgres_outbox: 'success',
      polling_publisher: 'success',
      nats_jetstream: 'success',
      consumer_inbox: 'idle',
    });
    setOutboxLogs((prev) => [
      `[PUBACK OK] Claim bằng FOR UPDATE SKIP LOCKED → Publish ${evtId} ngoài DB Tx → nhận PubAck từ JetStream → UPDATE PUBLISHED.`,
      ...prev.slice(0, 7),
    ]);
  };

  const handleOutboxConsumerInbox = () => {
    if (outboxMetrics.published <= 0) {
      setSandboxPackets([]);
      setSandboxNodeStatuses({ consumer_inbox: 'idle' });
      setOutboxLogs((prev) => [
        '[CONSUMER IDLE] JetStream chưa có sự kiện đã PubAck. Chạy Bước 1 → Bước 2 trước.',
        ...prev.slice(0, 7),
      ]);
      return;
    }

    const evtId = `evt-${1000 + Math.max(1, outboxSeq)}`;

    if (outboxFaults.poisonEvent) {
      setOutboxMetrics((prev) => ({ ...prev, quarantined: prev.quarantined + 1 }));
      setSandboxPackets([
        {
          id: `sb-ob-q1-${Date.now()}`,
          from: 'nats_jetstream',
          to: 'consumer_inbox',
          label: `DELIVER Poison (${evtId})`,
          payload: 'BAD_SCHEMA',
          type: 'error',
          color: '#f43f5e',
        },
        {
          id: `sb-ob-q2-${Date.now()}`,
          from: 'consumer_inbox',
          to: 'nats_jetstream',
          label: 'COMMIT event_quarantine → +TERM',
          payload: 'TERM',
          type: 'error',
          color: '#f43f5e',
        },
      ]);
      setSandboxNodeStatuses({
        nats_jetstream: 'processing',
        consumer_inbox: 'failed',
      });
      setOutboxLogs((prev) => [
        `[POISON EVENT → QUARANTINED] Lỗi schema vĩnh viễn (${evtId}) → lưu bền vững vào event_quarantine TRƯỚC khi gửi +TERM để không tắc stream và không mất audit.`,
        ...prev.slice(0, 7),
      ]);
      return;
    }

    if (outboxFaults.crashBeforeAck) {
      setOutboxMetrics((prev) => ({ ...prev, dedupBlocked: prev.dedupBlocked + 1 }));
      setSandboxPackets([
        {
          id: `sb-ob-d1-${Date.now()}`,
          from: 'nats_jetstream',
          to: 'consumer_inbox',
          label: `REDELIVER ${evtId} (AckWait)`,
          payload: 'RETRY_2',
          type: 'compensate',
          color: '#f59e0b',
        },
        {
          id: `sb-ob-d2-${Date.now()}`,
          from: 'consumer_inbox',
          to: 'nats_jetstream',
          label: 'ON CONFLICT DO NOTHING → +ACK',
          payload: 'DEDUP_SAFE',
          type: 'commit',
          color: '#10b981',
        },
      ]);
      setSandboxNodeStatuses({
        nats_jetstream: 'success',
        consumer_inbox: 'invalidated',
      });
      setOutboxLogs((prev) => [
        `[CRASH TRƯỚC ACK → INBOX DEDUP] Consumer commit DB xong nhưng crash trước ACK → JetStream giao lại ${evtId} → processed_events chặn trùng, bỏ qua side-effect → gửi +ACK.`,
        ...prev.slice(0, 7),
      ]);
      return;
    }

    setSandboxPackets([
      {
        id: `sb-ob-ok1-${Date.now()}`,
        from: 'nats_jetstream',
        to: 'consumer_inbox',
        label: `PULL FETCH ${evtId} (AckExplicit)`,
        payload: 'DELIVER',
        type: 'request',
        color: '#06b6d4',
      },
      {
        id: `sb-ob-ok2-${Date.now()}`,
        from: 'consumer_inbox',
        to: 'nats_jetstream',
        label: 'COMMIT Inbox+Biz → +ACK',
        payload: 'ACK_OK',
        type: 'commit',
        color: '#10b981',
      },
    ]);
    setSandboxNodeStatuses({
      nats_jetstream: 'success',
      consumer_inbox: 'success',
    });
    setOutboxLogs((prev) => [
      `[INBOX + ACK OK] INSERT processed_events(${evtId}) + Business Tx thành công → gửi AckExplicit về JetStream.`,
      ...prev.slice(0, 7),
    ]);
  };

  const handleResetOutbox = () => {
    setOutboxFaults({ crashAfterPubAck: false, crashBeforeAck: false, poisonEvent: false });
    setOutboxMetrics({ pending: 0, published: 0, dedupBlocked: 0, quarantined: 0 });
    setOutboxSeq(0);
    setSandboxPackets([]);
    setSandboxNodeStatuses({});
    setOutboxLogs(['Đã đặt lại Sandbox Transactional Outbox + NATS JetStream về trạng thái sạch.']);
  };

  // Compute live topology nodes for Live Sandbox mode
  const sandboxNodes = useMemo<NodeItem[]>(() => {
    return baseNodes.map((n) => {
      const status = sandboxNodeStatuses[n.id] ?? 'idle';
      if (topicId === 'caching') {
        if (n.id === 'client_a') {
          return {
            ...n,
            status,
            memoryData: {
              tracking: bcastMode ? 'BCAST user:*' : 'STATEFUL ON',
              local_lru: worker1Cache ?? '(trống)',
            },
            stats: [
              { label: 'Local Hits', value: String(cachingMetrics.localRamHits) },
              { label: 'Invalidations', value: String(cachingMetrics.invalidations) },
            ],
          };
        }
        if (n.id === 'redis_primary') {
          return {
            ...n,
            status,
            memoryData: {
              'user:100': redisKeyValue,
              drop_fault: dropInvalidation ? 'ACTIVE' : 'OFF',
            },
          };
        }
      }

      if (topicId === 'grpc') {
        if (n.id === 'envoy_gateway') {
          return {
            ...n,
            status,
            memoryData: {
              mode: grpcProtocolMode.toUpperCase(),
              tcp_sockets: String(grpcMetrics.activeTcpSockets),
            },
          };
        }
        if (n.id === 'order_service') {
          return {
            ...n,
            status,
            memoryData: {
              rpc_total: String(grpcMetrics.totalRequests),
              avg_latency: `${grpcMetrics.avgLatencyMs}ms`,
            },
          };
        }
      }

      if (topicId === 'saga') {
        if (n.id === 'order_service') {
          return { ...n, status, memoryData: { order_status: sagaState.orderStatus } };
        }
        if (n.id === 'inventory_service') {
          return { ...n, status, memoryData: { stock_lock: sagaState.inventoryStatus } };
        }
        if (n.id === 'payment_service') {
          return { ...n, status, memoryData: { ledger: sagaState.paymentStatus } };
        }
        if (n.id === 'saga_orchestrator') {
          return {
            ...n,
            status,
            memoryData: {
              fault_mode: sagaFault.toUpperCase(),
              outcome: sagaState.orderStatus,
            },
          };
        }
      }

      if (topicId === 'outbox') {
        if (n.id === 'postgres_outbox') {
          return {
            ...n,
            status,
            memoryData: {
              pending_rows: String(outboxMetrics.pending),
              claim_mode: 'SKIP LOCKED',
            },
          };
        }
        if (n.id === 'polling_publisher') {
          return {
            ...n,
            status,
            memoryData: {
              crash_fault: outboxFaults.crashAfterPubAck ? 'ON' : 'OFF',
              published_ok: String(outboxMetrics.published),
            },
          };
        }
        if (n.id === 'nats_jetstream') {
          return {
            ...n,
            status,
            memoryData: {
              stream_events: String(outboxMetrics.published),
              dedup_blocked: String(outboxMetrics.dedupBlocked),
            },
          };
        }
        if (n.id === 'consumer_inbox') {
          return {
            ...n,
            status,
            memoryData: {
              inbox_dedup: String(outboxMetrics.dedupBlocked),
              quarantined: String(outboxMetrics.quarantined),
            },
          };
        }
      }

      return { ...n, status };
    });
  }, [
    baseNodes,
    sandboxNodeStatuses,
    topicId,
    bcastMode,
    worker1Cache,
    cachingMetrics,
    redisKeyValue,
    dropInvalidation,
    grpcProtocolMode,
    grpcMetrics,
    sagaState,
    sagaFault,
    outboxMetrics,
    outboxFaults,
  ]);

  const displayedNodes = workspaceMode === 'guided' ? nodes : sandboxNodes;
  const displayedPackets = workspaceMode === 'guided' ? currentStep.packets : sandboxPackets;
  const selectedNodeObj = selectedNodeId
    ? displayedNodes.find((n) => n.id === selectedNodeId) || null
    : null;

  const liftGuidedRightRail = workspaceMode === 'guided' && Boolean(onRightRailChange);

  useEffect(() => {
    if (!onRightRailChange) return;
    if (workspaceMode !== 'guided') {
      onRightRailChange(null);
      return;
    }

    onRightRailChange({
      stepLabel: `BƯỚC ${currentStepIndex + 1} / ${totalSteps}`,
      chapterLabel: currentScenario.badge || 'GUIDED',
      chapterTone: currentStep.packets.some((p) => p.type === 'error') ? 'red' : 'blue',
      title: currentStep.title,
      body: (
        <div className="space-y-3">
          <p>{currentStep.description}</p>
          {selectedNodeObj ? (
            <SemanticPassport
              node={selectedNodeObj}
              allNodes={displayedNodes}
              connections={connections}
              onClose={() => onSelectNode(null)}
              onSelectNeighbor={(neighborId) => onSelectNode(neighborId)}
            />
          ) : (
            <ProtocolInspector data={currentStep.inspector} />
          )}
        </div>
      ),
      callout: {
        kind: 'insight',
        title: 'KEY ARCHITECTURAL INSIGHT',
        text: currentStep.inspector.keyArchitecturalInsight,
      },
      objectives: currentScenario.steps.map((st, idx) => ({
        id: `prim-${currentScenario.id}-${st.stepNumber}`,
        label: `${st.stepNumber}. ${st.title}`,
        completed: idx <= currentStepIndex,
      })),
      canPrev: currentStepIndex > 0,
      canNext: currentStepIndex < totalSteps - 1,
      prevLabel: 'Trước',
      nextLabel:
        currentStepIndex < totalSteps - 1
          ? `Tiếp: Bước ${currentStepIndex + 2}`
          : 'Hoàn tất kịch bản',
      onPrev: onPrevStep,
      onNext: onNextStep,
      showKeyboardHints: true,
    });
  }, [
    onRightRailChange,
    workspaceMode,
    currentStepIndex,
    totalSteps,
    currentScenario,
    currentStep,
    selectedNodeObj,
    displayedNodes,
    connections,
    onSelectNode,
    onPrevStep,
    onNextStep,
  ]);

  useEffect(() => {
    if (!onRightRailChange) return;
    return () => onRightRailChange(null);
  }, [onRightRailChange]);

  return (
    <div className="flex flex-col gap-4">
      {/* Unified Mode & Scenario Bar */}
      <div className="flex flex-col gap-2.5 tactile-card bg-[var(--paper-2)] p-3 transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Mode Switcher: Guided Stepper vs Live Sandbox */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setWorkspaceMode('guided');
                onSelectNode(null);
              }}
              className={`px-3 py-1.5 text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                workspaceMode === 'guided' ? 'tactile-pop' : 'tactile-ghost'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Kịch bản từng bước</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setWorkspaceMode('sandbox');
                onSelectNode(null);
              }}
              className={`px-3 py-1.5 text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                workspaceMode === 'sandbox' ? 'tactile-pop' : 'tactile-ghost'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Live Sandbox &amp; Tiêm lỗi</span>
            </button>
          </div>

          {workspaceMode === 'sandbox' && (
            <button
              type="button"
              onClick={
                topicId === 'caching'
                  ? handleResetCaching
                  : topicId === 'grpc'
                  ? handleResetGrpc
                  : topicId === 'outbox'
                  ? handleResetOutbox
                  : handleResetSaga
              }
              className="tactile-ghost px-2.5 py-1 text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại Sandbox</span>
            </button>
          )}
        </div>

        {/* Context-Aware Scenario Row (wraps cleanly on all viewports without clipping) */}
        {workspaceMode === 'guided' && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--line)] min-w-0">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--muted)] font-bold mr-1 shrink-0">
              Kịch bản:
            </span>
            {scenarios.map((sc, idx) => {
              const isActive = selectedScenarioIndex === idx;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onSelectScenario(idx)}
                  className={`max-w-full px-2.5 py-1 text-xs text-left truncate cursor-pointer ${
                    isActive ? 'tactile-pop' : 'tactile-ghost'
                  }`}
                  title={sc.name}
                >
                  {sc.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Interactive Workbench (Full-width when Guided Right Rail is lifted to AppShell) */}
      <div
        className={
          liftGuidedRightRail
            ? 'flex flex-col gap-3'
            : 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch'
        }
      >
        {/* Left / Main Stage Column */}
        <div className={liftGuidedRightRail ? 'flex flex-col gap-3' : 'lg:col-span-7 flex flex-col gap-3'}>
          <PacketFlowCanvas
            topicId={topicId}
            nodes={displayedNodes}
            connections={connections}
            activePackets={displayedPackets}
            selectedNodeId={selectedNodeId}
            onSelectNode={(id) => onSelectNode(id === selectedNodeId ? null : id)}
            isDark={isDark}
            modeLabel={workspaceMode === 'guided' ? 'Guided Isometric 2.5D' : 'Live Fault Sandbox'}
            exportSlug={`topology-${topicId}-${workspaceMode}`}
          />

          {workspaceMode === 'guided' && (
            <TimelineController
              currentStepIndex={currentStepIndex}
              totalSteps={totalSteps}
              isPlaying={isPlaying}
              speed={speed}
              onTogglePlay={onTogglePlay}
              onPrevStep={onPrevStep}
              onNextStep={onNextStep}
              onSelectStep={onSelectStep}
              onChangeSpeed={onChangeSpeed}
              stepTitle={currentStep.title}
              stepDescription={currentStep.description}
            />
          )}
        </div>

        {/* Inline Right Column only for Sandbox mode (or when AppShell Right Rail is absent) */}
        {!liftGuidedRightRail && (
        <div className="lg:col-span-5 flex flex-col min-h-[520px]">
          {selectedNodeObj ? (
            <SemanticPassport
              node={selectedNodeObj}
              allNodes={displayedNodes}
              connections={connections}
              onClose={() => onSelectNode(null)}
              onSelectNeighbor={(neighborId) => onSelectNode(neighborId)}
            />
          ) : workspaceMode === 'guided' ? (
            <ProtocolInspector data={currentStep.inspector} />
          ) : (
            /* Live Sandbox Control Deck synced to currentTopic */
            <div className="bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col h-full transition-colors">
              {/* Deck Header */}
              <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h4 className="text-xs font-semibold font-display text-slate-900 dark:text-slate-100">
                    {topicId === 'caching'
                      ? 'Live Caching & Invalidation Sandbox'
                      : topicId === 'grpc'
                      ? 'Live REST vs gRPC Multiplexing Lab'
                      : topicId === 'outbox'
                      ? 'Live Outbox Relay & JetStream Sandbox'
                      : 'Live Saga Orchestrator & Fault Injection'}
                  </h4>
                </div>
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 uppercase">
                  {topicId}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-4 overflow-y-auto">
                {/* CACHING SANDBOX CONTROLS */}
                {topicId === 'caching' && (
                  <div className="flex flex-col gap-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={handleCachingRead}
                        className="px-3.5 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Worker A: Đọc user:100</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleCachingMutate}
                        className="px-3.5 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>Worker B: Ghi đè Redis</span>
                      </button>
                    </div>

                    {/* Fault & Mode Toggles */}
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => setBcastMode((v) => !v)}
                        className={`w-full px-3 py-2 rounded-lg border text-xs flex items-center justify-between transition-colors ${
                          bcastMode
                            ? 'bg-cyan-50 dark:bg-cyan-950/30 border-cyan-500/40 text-cyan-800 dark:text-cyan-200'
                            : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="flex items-center gap-2 font-medium">
                          <Radio className="w-3.5 h-3.5" />
                          <span>Chế độ BCAST Prefix (user:*)</span>
                        </span>
                        <span className="font-mono text-[11px] font-bold">
                          {bcastMode ? 'ON' : 'OFF'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDropInvalidation((v) => !v)}
                        className={`w-full px-3 py-2 rounded-lg border text-xs flex items-center justify-between transition-colors ${
                          dropInvalidation
                            ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-500/40 text-rose-800 dark:text-rose-200'
                            : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="flex items-center gap-2 font-medium">
                          <Flame className="w-3.5 h-3.5" />
                          <span>Tiêm lỗi: Rớt gói Push Invalidation</span>
                        </span>
                        <span className="font-mono text-[11px] font-bold">
                          {dropInvalidation ? 'FAULT ON' : 'OFF'}
                        </span>
                      </button>
                    </div>

                    {/* KPI Metrics */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10.5px] font-mono uppercase text-slate-500">Local RAM Hits</div>
                        <div className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                          {cachingMetrics.localRamHits}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10.5px] font-mono uppercase text-slate-500">Redis Fetches</div>
                        <div className="text-lg font-bold font-mono tabular-nums text-cyan-600 dark:text-cyan-400">
                          {cachingMetrics.redisFetches}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10.5px] font-mono uppercase text-slate-500">Invalidations</div>
                        <div className="text-lg font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
                          {cachingMetrics.invalidations}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10.5px] font-mono uppercase text-slate-500">Total Reads</div>
                        <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          {cachingMetrics.totalReads}
                        </div>
                      </div>
                    </div>

                    {/* Event Stream */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10.5px] font-mono uppercase tracking-wider text-slate-500">
                        Nhật ký thực thi thời gian thực
                      </span>
                      <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 font-mono text-[11px] text-slate-300 space-y-1.5 max-h-[155px] overflow-y-auto">
                        {cachingLogs.map((log, i) => (
                          <div
                            key={i}
                            className={
                              log.includes('HAZARD') || log.includes('STALE')
                                ? 'text-rose-400'
                                : log.includes('PUSH')
                                ? 'text-amber-300'
                                : log.includes('LOCAL RAM')
                                ? 'text-emerald-400'
                                : 'text-slate-300'
                            }
                          >
                            {log}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* GRPC SANDBOX CONTROLS */}
                {topicId === 'grpc' && (
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => handleFireGrpcBatch('grpc')}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>Bắn 50 RPC qua gRPC HTTP/2 (1 TCP Mux)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleFireGrpcBatch('rest')}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>So sánh: Bắn 50 Call REST/JSON (HTTP/1.1)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleFireGrpcBatch('timeout')}
                        className="w-full px-3.5 py-2 rounded-lg border border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100/80 dark:hover:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Tiêm lỗi: Deadline Exceeded (200ms)</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10.5px] font-mono uppercase text-slate-500">Tổng Requests</div>
                        <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          {grpcMetrics.totalRequests}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10.5px] font-mono uppercase text-slate-500">Wire Payload</div>
                        <div className="text-lg font-bold font-mono tabular-nums text-cyan-600 dark:text-cyan-400">
                          {(grpcMetrics.bytesTransferred / 1024).toFixed(2)} KB
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10.5px] font-mono uppercase text-slate-500">TCP Sockets</div>
                        <div className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                          {grpcMetrics.activeTcpSockets}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10.5px] font-mono uppercase text-slate-500">Độ trễ TB</div>
                        <div className="text-lg font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
                          {grpcMetrics.avgLatencyMs}ms
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10.5px] font-mono uppercase tracking-wider text-slate-500">
                        Nhật ký truyền tải Wire
                      </span>
                      <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 font-mono text-[11px] text-slate-300 space-y-1.5 max-h-[155px] overflow-y-auto">
                        {grpcLogs.map((log, i) => (
                          <div
                            key={i}
                            className={
                              log.includes('DEADLINE')
                                ? 'text-rose-400'
                                : log.includes('gRPC')
                                ? 'text-emerald-400'
                                : 'text-amber-300'
                            }
                          >
                            {log}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* SAGA SANDBOX CONTROLS */}
                {topicId === 'saga' && (
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                        Chọn kịch bản tiêm lỗi (Fault Injection)
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { id: 'none', label: 'Happy Path' },
                          { id: 'inventory', label: 'Lỗi Kho' },
                          { id: 'payment', label: 'Lỗi Thẻ 402' },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSagaFault(opt.id as 'none' | 'inventory' | 'payment')}
                            className={`px-2 py-2 text-xs font-medium rounded-lg border transition-colors ${
                              sagaFault === opt.id
                                ? opt.id === 'none'
                                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500/50 text-emerald-700 dark:text-emerald-300 font-semibold'
                                  : 'bg-rose-50 dark:bg-rose-950/30 border-rose-500/50 text-rose-700 dark:text-rose-300 font-semibold'
                                : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleRunSaga}
                      className="w-full px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Kích hoạt Order Saga Workflow</span>
                    </button>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10px] font-mono uppercase text-slate-500">Order</div>
                        <div className="text-xs font-bold font-mono text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-1">
                          {sagaState.orderStatus === 'CONFIRMED' && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          )}
                          <span>{sagaState.orderStatus}</span>
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10px] font-mono uppercase text-slate-500">Inventory</div>
                        <div className="text-xs font-bold font-mono text-slate-900 dark:text-slate-100 mt-1">
                          {sagaState.inventoryStatus}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10px] font-mono uppercase text-slate-500">Payment</div>
                        <div className="text-xs font-bold font-mono text-slate-900 dark:text-slate-100 mt-1">
                          {sagaState.paymentStatus}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10.5px] font-mono uppercase tracking-wider text-slate-500">
                        Nhật ký State Machine
                      </span>
                      <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 font-mono text-[11px] text-slate-300 space-y-1.5 max-h-[165px] overflow-y-auto">
                        {sagaLogs.map((log, i) => (
                          <div
                            key={i}
                            className={
                              log.includes('ROLLBACK') || log.includes('ABORT')
                                ? 'text-amber-300'
                                : log.includes('COMMITTED')
                                ? 'text-emerald-400'
                                : 'text-slate-300'
                            }
                          >
                            {log}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* OUTBOX & JETSTREAM SANDBOX CONTROLS */}
                {topicId === 'outbox' && (
                  <div className="flex flex-col gap-3.5">
                    {/* 3 Lifecycle Action Buttons */}
                    <div className="flex flex-col gap-2">
                      <span className="text-[10.5px] font-mono uppercase tracking-wider text-slate-500">
                        Vòng đời sự kiện (chạy tuần tự 1 → 2 → 3)
                      </span>
                      <button
                        type="button"
                        onClick={handleOutboxAtomicWrite}
                        className="w-full px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center justify-between gap-2 transition-colors"
                      >
                        <span className="flex items-center gap-2">
                          <Play className="w-3.5 h-3.5" />
                          <span>1. Atomic Biz + Outbox</span>
                        </span>
                        <span className="font-mono text-[10px] opacity-85">1 DB Tx</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleOutboxPollPublish}
                        className="w-full px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center justify-between gap-2 transition-colors"
                      >
                        <span className="flex items-center gap-2">
                          <Zap className="w-3.5 h-3.5" />
                          <span>2. Poll &amp; Publish (SKIP LOCKED)</span>
                        </span>
                        <span className="font-mono text-[10px] opacity-85">PubAck</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleOutboxConsumerInbox}
                        className="w-full px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-between gap-2 transition-colors"
                      >
                        <span className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>3. Consumer Inbox &amp; ACK</span>
                        </span>
                        <span className="font-mono text-[10px] opacity-85">AckExplicit</span>
                      </button>
                    </div>

                    {/* 3 Fault Injection Toggles */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10.5px] font-mono uppercase tracking-wider text-slate-500">
                        Công tắc tiêm lỗi (Fault Injection)
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setOutboxFaults((prev) => ({
                              ...prev,
                              crashAfterPubAck: !prev.crashAfterPubAck,
                            }))
                          }
                          className={`px-2 py-2 rounded-lg border text-[11px] font-medium transition-colors text-left flex items-center gap-1.5 ${
                            outboxFaults.crashAfterPubAck
                              ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-500/60 text-amber-800 dark:text-amber-200 font-semibold'
                              : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <Flame className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">Crash sau PubAck</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setOutboxFaults((prev) => ({
                              ...prev,
                              crashBeforeAck: !prev.crashBeforeAck,
                              poisonEvent: !prev.crashBeforeAck ? false : prev.poisonEvent,
                            }))
                          }
                          className={`px-2 py-2 rounded-lg border text-[11px] font-medium transition-colors text-left flex items-center gap-1.5 ${
                            outboxFaults.crashBeforeAck
                              ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-500/60 text-amber-800 dark:text-amber-200 font-semibold'
                              : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">Crash trước ACK</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setOutboxFaults((prev) => ({
                              ...prev,
                              poisonEvent: !prev.poisonEvent,
                              crashBeforeAck: !prev.poisonEvent ? false : prev.crashBeforeAck,
                            }))
                          }
                          className={`px-2 py-2 rounded-lg border text-[11px] font-medium transition-colors text-left flex items-center gap-1.5 ${
                            outboxFaults.poisonEvent
                              ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-500/60 text-rose-800 dark:text-rose-200 font-semibold'
                              : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <Radio className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">Poison Event</span>
                        </button>
                      </div>
                    </div>

                    {/* 4 Tabular-Nums Metrics */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10px] font-mono uppercase text-slate-500">Outbox Pending</div>
                        <div className="text-lg font-bold font-mono tabular-nums text-cyan-600 dark:text-cyan-400">
                          {outboxMetrics.pending}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10px] font-mono uppercase text-slate-500">Published (PubAck)</div>
                        <div className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                          {outboxMetrics.published}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10px] font-mono uppercase text-slate-500">Inbox Dedup Blocked</div>
                        <div className="text-lg font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
                          {outboxMetrics.dedupBlocked}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10px] font-mono uppercase text-slate-500">Quarantined</div>
                        <div className="text-lg font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400">
                          {outboxMetrics.quarantined}
                        </div>
                      </div>
                    </div>

                    {/* Live Log Stream */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10.5px] font-mono uppercase tracking-wider text-slate-500">
                        Nhật ký Outbox &amp; JetStream
                      </span>
                      <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 font-mono text-[11px] text-slate-300 space-y-1.5 max-h-[140px] overflow-y-auto">
                        {outboxLogs.map((log, i) => (
                          <div
                            key={i}
                            className={
                              log.includes('QUARANTINED')
                                ? 'text-rose-400'
                                : log.includes('RECOVERED') || log.includes('INBOX DEDUP')
                                ? 'text-amber-300'
                                : log.includes('OK') || log.includes('ATOMIC TX')
                                ? 'text-emerald-400'
                                : 'text-slate-300'
                            }
                          >
                            {log}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        )}
      </div>
    </div>
  );
};
