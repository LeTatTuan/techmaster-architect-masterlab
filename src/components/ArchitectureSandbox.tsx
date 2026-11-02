/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  RotateCcw,
  Zap,
  Play,
  CheckCircle2,
  AlertOctagon,
  Gauge,
  Radio,
  Flame,
} from 'lucide-react';

export const ArchitectureSandbox: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'caching' | 'grpc' | 'saga'>('caching');

  // Caching Sandbox State
  const [worker1Cache, setWorker1Cache] = useState<string | null>(null);
  const [bcastMode, setBcastMode] = useState(false);
  const [redisKeyValue, setRedisKeyValue] = useState('{"name":"Alice","bal":500}');
  const [invalidationDropSimulated, setInvalidationDropSimulated] = useState(false);
  const [cachingMetrics, setCachingMetrics] = useState({
    totalReads: 0,
    localRamHits: 0,
    redisFetches: 0,
    invalidationsReceived: 0,
  });
  const [cachingLogs, setCachingLogs] = useState<string[]>([
    'System initialized. Redis RESP3 connection established with CLIENT TRACKING on.',
  ]);

  // gRPC Sandbox State
  const [grpcMode, setGrpcMode] = useState<'rest' | 'grpc'>('grpc');
  const [grpcMetrics, setGrpcMetrics] = useState({
    totalRequests: 0,
    bytesTransferred: 0,
    activeTcpSockets: 1,
    avgLatencyMs: 1.2,
  });
  const [grpcLogs, setGrpcLogs] = useState<string[]>([
    'Envoy Proxy connected to internal VPC gRPC mesh over HTTP/2 single TCP channel.',
  ]);

  // Saga Sandbox State
  const [sagaState, setSagaState] = useState<{
    orderStatus: 'NONE' | 'PENDING' | 'CONFIRMED' | 'CANCELLED';
    inventoryLocked: boolean;
    paymentCharged: boolean;
    stepIndex: number;
    errorStep: 'none' | 'payment' | 'inventory';
  }>({
    orderStatus: 'NONE',
    inventoryLocked: false,
    paymentCharged: false,
    stepIndex: 0,
    errorStep: 'none',
  });
  const [sagaLogs, setSagaLogs] = useState<string[]>([
    'Saga Orchestrator ready. Awaiting order initiation.',
  ]);

  // Caching Sandbox Handlers
  const handleWorker1Read = () => {
    setCachingMetrics((prev) => {
      if (worker1Cache) {
        return {
          ...prev,
          totalReads: prev.totalReads + 1,
          localRamHits: prev.localRamHits + 1,
        };
      }
      return {
        ...prev,
        totalReads: prev.totalReads + 1,
        redisFetches: prev.redisFetches + 1,
      };
    });

    if (worker1Cache) {
      setCachingLogs((prev) => [
        `[0.02ms LOCAL RAM HIT] Worker 1 read from in-process LRU: ${worker1Cache}`,
        ...prev.slice(0, 8),
      ]);
    } else {
      setWorker1Cache(redisKeyValue);
      setCachingLogs((prev) => [
        `[0.85ms REDIS FETCH] Worker 1 missed local RAM. Fetched ${redisKeyValue} & registered tracking.`,
        ...prev.slice(0, 8),
      ]);
    }
  };

  const handleWorker2Mutate = () => {
    const newVal = `{"name":"Bob","bal":${Math.floor(Math.random() * 800 + 200)}}`;
    setRedisKeyValue(newVal);

    if (invalidationDropSimulated) {
      setCachingLogs((prev) => [
        `[RACE HAZARD] Worker 2 updated Redis to ${newVal}, but INVALIDATION PACKET WAS DROPPED! Worker 1 has stale data!`,
        ...prev.slice(0, 8),
      ]);
      return;
    }

    if (worker1Cache) {
      setWorker1Cache(null); // Invalidation evicts local cache
      setCachingMetrics((prev) => ({
        ...prev,
        invalidationsReceived: prev.invalidationsReceived + 1,
      }));
      setCachingLogs((prev) => [
        `[RESP3 PUSH] Redis invalidated "user:100". Worker 1 purged local cache key immediately.`,
        ...prev.slice(0, 8),
      ]);
    } else {
      setCachingLogs((prev) => [
        `[REDIS MUTATED] Key updated. Worker 1 did not have key cached, no invalidation needed.`,
        ...prev.slice(0, 8),
      ]);
    }
  };

  const handleResetCaching = () => {
    setWorker1Cache(null);
    setRedisKeyValue('{"name":"Alice","bal":500}');
    setInvalidationDropSimulated(false);
    setCachingMetrics({
      totalReads: 0,
      localRamHits: 0,
      redisFetches: 0,
      invalidationsReceived: 0,
    });
    setCachingLogs(['Caching sandbox reset to zero state.']);
  };

  // gRPC Sandbox Handlers
  const handleFireBatchCalls = (mode: 'rest' | 'grpc') => {
    setGrpcMode(mode);
    const count = 50;

    if (mode === 'rest') {
      const bytes = count * 340;
      setGrpcMetrics((prev) => ({
        totalRequests: prev.totalRequests + count,
        bytesTransferred: prev.bytesTransferred + bytes,
        activeTcpSockets: 6,
        avgLatencyMs: 14.5,
      }));
      setGrpcLogs((prev) => [
        `[REST / JSON] Fired ${count} calls. 6 TCP connections opened. Wire payload: ${(bytes / 1024).toFixed(1)} KB.`,
        ...prev.slice(0, 8),
      ]);
    } else {
      const bytes = count * 28;
      setGrpcMetrics((prev) => ({
        totalRequests: prev.totalRequests + count,
        bytesTransferred: prev.bytesTransferred + bytes,
        activeTcpSockets: 1,
        avgLatencyMs: 1.1,
      }));
      setGrpcLogs((prev) => [
        `[HTTP/2 gRPC] Fired ${count} calls. 1 persistent TCP connection multiplexed. Wire payload: ${(bytes / 1024).toFixed(2)} KB (92% smaller!).`,
        ...prev.slice(0, 8),
      ]);
    }
  };

  // Saga Sandbox Handlers
  const handleRunSaga = (errorMode: 'none' | 'payment' | 'inventory') => {
    setSagaState({
      orderStatus: 'PENDING',
      inventoryLocked: false,
      paymentCharged: false,
      stepIndex: 1,
      errorStep: errorMode,
    });

    setSagaLogs([
      `[SAGA START] Order #ORD-7701 initiated (Pending). Step 1 dispatching to Inventory...`,
    ]);

    setTimeout(() => {
      if (errorMode === 'inventory') {
        setSagaState((s) => ({
          ...s,
          stepIndex: 1,
          orderStatus: 'CANCELLED',
        }));
        setSagaLogs((prev) => [
          `[FAIL STEP 1] Inventory out of stock! Saga terminated immediately. Order CANCELLED.`,
          ...prev,
        ]);
        return;
      }

      setSagaState((s) => ({
        ...s,
        inventoryLocked: true,
        stepIndex: 2,
      }));
      setSagaLogs((prev) => [
        `[STEP 1 SUCCESS] Inventory reserved (1 unit held). Coordinator dispatching Step 2: Payment...`,
        ...prev,
      ]);

      setTimeout(() => {
        if (errorMode === 'payment') {
          setSagaState((s) => ({
            ...s,
            stepIndex: 3,
            paymentCharged: false,
          }));
          setSagaLogs((prev) => [
            `[FAIL STEP 2] Payment declined (402 Insufficient Funds)! Triggering COMPENSATING transaction on Step 1...`,
            ...prev,
          ]);

          setTimeout(() => {
            setSagaState((s) => ({
              ...s,
              inventoryLocked: false,
              orderStatus: 'CANCELLED',
              stepIndex: 4,
            }));
            setSagaLogs((prev) => [
              `[COMPENSATION C1] Inventory released hold LK-99. Stock restored to original balance. Order CANCELLED. Consistent!`,
              ...prev,
            ]);
          }, 900);
          return;
        }

        setSagaState((s) => ({
          ...s,
          paymentCharged: true,
          orderStatus: 'CONFIRMED',
          stepIndex: 3,
        }));
        setSagaLogs((prev) => [
          `[STEP 2 SUCCESS] Payment charged ($350). Order CONFIRMED! All local transactions committed.`,
          ...prev,
        ]);
      }, 900);
    }, 700);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Sandbox Sub-Navigation Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#0B0F19] p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-md transition-colors">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-cyan-50 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 rounded-lg">
            <Radio className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-display">
              Architecture Mutation Sandbox
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Inject faults, compare protocol overheads, and inspect state transitions in real time.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800/80 self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('caching')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              activeTab === 'caching'
                ? 'bg-cyan-500/15 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Redis Tracking Lab
          </button>
          <button
            onClick={() => setActiveTab('grpc')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              activeTab === 'grpc'
                ? 'bg-cyan-500/15 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            gRPC vs REST Benchmark
          </button>
          <button
            onClick={() => setActiveTab('saga')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              activeTab === 'saga'
                ? 'bg-cyan-500/15 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Saga Fault Injector
          </button>
        </div>
      </div>

      {/* TAB 1: CACHING SANDBOX */}
      {activeTab === 'caching' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Controls & Mutation Triggers */}
          <div className="bg-white dark:bg-[#0D121F] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col gap-4 shadow-sm dark:shadow-md transition-colors">
            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-200 font-mono uppercase tracking-wider flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>Mutation Triggers</span>
            </h4>

            <div className="flex flex-col gap-2.5">
              <button
                onClick={handleWorker1Read}
                className="w-full py-2.5 px-3.5 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs rounded-xl transition-all shadow-sm flex items-center justify-between"
              >
                <span>Worker 1: Read &ldquo;user:100&rdquo;</span>
                <span className="text-[10px] font-mono opacity-80">
                  {worker1Cache ? '0ms RAM HIT' : 'REDIS MISS'}
                </span>
              </button>

              <button
                onClick={handleWorker2Mutate}
                className="w-full py-2.5 px-3.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs rounded-xl transition-all shadow-sm flex items-center justify-between"
              >
                <span>Worker 2: Mutate &ldquo;user:100&rdquo;</span>
                <span className="text-[10px] font-mono opacity-80">Fires Invalidation</span>
              </button>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 flex flex-col gap-2">
                <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                  <span>Simulate Dropped Invalidation Packet</span>
                  <input
                    type="checkbox"
                    checked={invalidationDropSimulated}
                    onChange={(e) => setInvalidationDropSimulated(e.target.checked)}
                    className="rounded bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-rose-500 focus:ring-rose-500"
                  />
                </label>

                <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                  <span>Enable BCAST Prefix Tracking</span>
                  <input
                    type="checkbox"
                    checked={bcastMode}
                    onChange={(e) => setBcastMode(e.target.checked)}
                    className="rounded bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-cyan-500 focus:ring-cyan-500"
                  />
                </label>
              </div>

              <button
                onClick={handleResetCaching}
                className="mt-2 py-2 px-3 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex items-center justify-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Caching Lab</span>
              </button>
            </div>
          </div>

          {/* Live Node Memory Inspect */}
          <div className="bg-white dark:bg-[#0D121F] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col gap-4 shadow-sm dark:shadow-md transition-colors">
            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-200 font-mono uppercase tracking-wider flex items-center gap-2">
              <Gauge className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Live Node Memory State</span>
            </h4>

            {/* Worker 1 Memory */}
            <div className="bg-slate-50 dark:bg-slate-950/80 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-200">Worker 1 Local RAM Cache</span>
                <span className="text-[10px] font-mono text-cyan-700 dark:text-cyan-400 font-medium">
                  {worker1Cache ? 'HOT (CACHED)' : 'COLD (EMPTY)'}
                </span>
              </div>
              <p className="font-mono text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 p-2 rounded truncate border border-slate-200 dark:border-slate-800">
                {worker1Cache || '(null - entry evicted)'}
              </p>
            </div>

            {/* Redis Primary Memory */}
            <div className="bg-slate-50 dark:bg-slate-950/80 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-200">Redis 7.2 Primary Value</span>
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-medium">AUTHORITATIVE</span>
              </div>
              <p className="font-mono text-xs text-emerald-700 dark:text-emerald-300 bg-white dark:bg-slate-900 p-2 rounded truncate border border-slate-200 dark:border-slate-800">
                {redisKeyValue}
              </p>
              <div className="mt-2 text-[11px] font-mono text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Tracking Table:</span>
                <span className="text-cyan-700 dark:text-cyan-300">
                  {bcastMode ? 'PREFIX users: (BCAST)' : 'user:100 -> [Worker 1]'}
                </span>
              </div>
            </div>

            {/* Metric KPI Strip */}
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="bg-slate-50 dark:bg-slate-900/60 p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                <div className="text-base font-bold font-mono text-cyan-700 dark:text-cyan-400 tabular-nums">
                  {cachingMetrics.localRamHits}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Local RAM Hits (0ms)</div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-900/60 p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                <div className="text-base font-bold font-mono text-amber-600 dark:text-amber-400 tabular-nums">
                  {cachingMetrics.invalidationsReceived}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Invalidations Evicted</div>
              </div>
            </div>
          </div>

          {/* Live RESP3 Event Log */}
          <div className="bg-white dark:bg-[#0D121F] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between shadow-sm dark:shadow-md transition-colors">
            <div>
              <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-200 font-mono uppercase tracking-wider mb-3">
                RESP3 Live Wire Stream
              </h4>
              <div className="space-y-2 max-h-[220px] overflow-y-auto font-mono text-[11px]">
                {cachingLogs.map((log, i) => (
                  <div
                    key={i}
                    className="p-2 rounded bg-slate-50 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800/80 text-slate-800 dark:text-slate-300 leading-relaxed"
                  >
                    {log}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: gRPC VS REST BENCHMARK */}
      {activeTab === 'grpc' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-[#0D121F] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col gap-4 shadow-sm dark:shadow-md transition-colors">
            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-200 font-mono uppercase tracking-wider flex items-center gap-2">
              <Flame className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              <span>Load Generation</span>
            </h4>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Fire 50 parallel requests comparing legacy HTTP/1.1 REST (JSON) against internal HTTP/2 gRPC (Protobuf).
            </p>

            <button
              onClick={() => handleFireBatchCalls('rest')}
              className="w-full py-2.5 px-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-xs rounded-xl transition-all border border-slate-200 dark:border-slate-700 flex items-center justify-between"
            >
              <span>Fire 50x JSON REST Calls</span>
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">HTTP/1.1</span>
            </button>

            <button
              onClick={() => handleFireBatchCalls('grpc')}
              className="w-full py-2.5 px-3.5 bg-violet-600 hover:bg-violet-500 text-white font-semibold text-xs rounded-xl transition-all shadow-sm flex items-center justify-between"
            >
              <span>Fire 50x gRPC Protobuf Calls</span>
              <span className="text-[10px] font-mono text-violet-200">HTTP/2 Mux</span>
            </button>
          </div>

          <div className="bg-white dark:bg-[#0D121F] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col gap-4 shadow-sm dark:shadow-md transition-colors">
            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-200 font-mono uppercase tracking-wider flex items-center gap-2">
              <Gauge className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>Network Wire Benchmark</span>
            </h4>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">Payload Size:</span>
                <div className="text-lg font-bold font-mono text-cyan-700 dark:text-cyan-300 mt-1">
                  {(grpcMetrics.bytesTransferred / 1024).toFixed(1)} KB
                </div>
                <span className="text-[10px] text-slate-400 dark:text-slate-500">
                  {grpcMode === 'grpc' ? 'Compressed binary' : 'Raw JSON text'}
                </span>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">TCP Sockets:</span>
                <div className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                  {grpcMetrics.activeTcpSockets}
                </div>
                <span className="text-[10px] text-slate-400 dark:text-slate-500">
                  {grpcMetrics.activeTcpSockets === 1 ? '1 Multiplexed Socket' : 'Connection Pool'}
                </span>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950/80 p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
              <div className="flex items-center justify-between text-slate-700 dark:text-slate-300 mb-1">
                <span>Avg Internal Latency:</span>
                <span className="font-mono text-cyan-700 dark:text-cyan-300 font-bold">{grpcMetrics.avgLatencyMs} ms</span>
              </div>
              <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                <span>Serialization Engine:</span>
                <span className="font-mono text-violet-700 dark:text-violet-300">
                  {grpcMode === 'grpc' ? 'Google Protobuf v3' : 'V8 JSON.stringify'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0D121F] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between shadow-sm dark:shadow-md transition-colors">
            <div>
              <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-200 font-mono uppercase tracking-wider mb-3">
                Internal Envoy Stream Logs
              </h4>
              <div className="space-y-2 max-h-[220px] overflow-y-auto font-mono text-[11px]">
                {grpcLogs.map((log, i) => (
                  <div
                    key={i}
                    className="p-2 rounded bg-slate-50 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800/80 text-slate-800 dark:text-slate-300 leading-relaxed"
                  >
                    {log}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SAGA FAULT INJECTOR */}
      {activeTab === 'saga' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-[#0D121F] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col gap-4 shadow-sm dark:shadow-md transition-colors">
            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-200 font-mono uppercase tracking-wider flex items-center gap-2">
              <Play className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Trigger Saga Execution</span>
            </h4>

            <button
              onClick={() => handleRunSaga('none')}
              className="w-full py-2.5 px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl transition-all shadow-sm flex items-center justify-between"
            >
              <span>1. Run Clean Saga (Happy Path)</span>
              <CheckCircle2 className="w-4 h-4" />
            </button>

            <button
              onClick={() => handleRunSaga('payment')}
              className="w-full py-2.5 px-3.5 bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs rounded-xl transition-all shadow-sm flex items-center justify-between"
            >
              <span>2. Inject Payment Failure (Card Declined)</span>
              <AlertOctagon className="w-4 h-4" />
            </button>

            <button
              onClick={() => handleRunSaga('inventory')}
              className="w-full py-2.5 px-3.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs rounded-xl transition-all shadow-sm flex items-center justify-between"
            >
              <span>3. Inject Inventory Out of Stock</span>
              <AlertOctagon className="w-4 h-4" />
            </button>
          </div>

          {/* Saga Microservice States */}
          <div className="bg-white dark:bg-[#0D121F] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col gap-3 shadow-sm dark:shadow-md transition-colors">
            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-200 font-mono uppercase tracking-wider">
              Microservice Distributed States
            </h4>

            {/* Inventory Node */}
            <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold text-slate-900 dark:text-slate-200">Inventory Service</div>
                <div className="text-[10px] text-slate-500">Hold #LK-99</div>
              </div>
              <span
                className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded ${
                  sagaState.inventoryLocked
                    ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {sagaState.inventoryLocked ? 'STOCK LOCKED' : 'UNLOCKED / RESTORED'}
              </span>
            </div>

            {/* Payment Node */}
            <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold text-slate-900 dark:text-slate-200">Payment Service</div>
                <div className="text-[10px] text-slate-500">Stripe Gateway</div>
              </div>
              <span
                className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded ${
                  sagaState.paymentCharged
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : sagaState.errorStep === 'payment'
                    ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {sagaState.paymentCharged
                  ? 'CHARGED ($350)'
                  : sagaState.errorStep === 'payment'
                  ? 'DECLINED'
                  : 'NOT CHARGED'}
              </span>
            </div>

            {/* Order Node */}
            <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold text-slate-900 dark:text-slate-200">Order Service Final State</div>
                <div className="text-[10px] text-slate-500">Order #ORD-7701</div>
              </div>
              <span
                className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded ${
                  sagaState.orderStatus === 'CONFIRMED'
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : sagaState.orderStatus === 'CANCELLED'
                    ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                    : sagaState.orderStatus === 'PENDING'
                    ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {sagaState.orderStatus}
              </span>
            </div>
          </div>

          {/* Saga Orchestrator Log */}
          <div className="bg-white dark:bg-[#0D121F] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between shadow-sm dark:shadow-md transition-colors">
            <div>
              <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-200 font-mono uppercase tracking-wider mb-3">
                Saga Orchestrator Audit Log
              </h4>
              <div className="space-y-2 max-h-[220px] overflow-y-auto font-mono text-[11px]">
                {sagaLogs.map((log, i) => (
                  <div
                    key={i}
                    className="p-2 rounded bg-slate-50 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800/80 text-slate-800 dark:text-slate-300 leading-relaxed"
                  >
                    {log}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
