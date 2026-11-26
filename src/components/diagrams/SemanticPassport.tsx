/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { NodeItem, NodeConnection } from '../../types/architecture';
import {
  X,
  ArrowUpRight,
  ArrowDownLeft,
  Cpu,
  Database,
  Layers,
  ShieldCheck,
  Server,
  Globe,
  GitMerge,
  CheckCircle2,
  AlertTriangle,
  Activity,
  Clock,
} from 'lucide-react';

interface SemanticPassportProps {
  node: NodeItem;
  allNodes: NodeItem[];
  connections: NodeConnection[];
  onClose: () => void;
  onSelectNeighbor: (nodeId: string) => void;
}

export const SemanticPassport: React.FC<SemanticPassportProps> = ({
  node,
  allNodes,
  connections,
  onClose,
  onSelectNeighbor,
}) => {
  // Close on Escape key (Archify Viewer Runtime contract)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const nodeById = new Map(allNodes.map((n) => [n.id, n]));

  const upstream = connections.filter(
    (c) => c.to === node.id || (c.bidirectional && c.from === node.id)
  );
  const downstream = connections.filter(
    (c) => c.from === node.id || (c.bidirectional && c.to === node.id)
  );

  const getKindLabel = (kind: NodeItem['kind']) => {
    switch (kind) {
      case 'client':
        return 'CLIENT / WORKER';
      case 'redis':
        return 'CACHE TRACKING ENGINE';
      case 'database':
        return 'PERSISTENT STORE';
      case 'gateway':
        return 'EDGE GATEWAY';
      case 'internal_service':
        return 'INTERNAL SERVICE';
      case 'orchestrator':
        return 'SAGA COORDINATOR';
      case 'event_bus':
        return 'EVENT BUS';
      default:
        return 'COMPONENT';
    }
  };

  const renderKindIcon = (kind: NodeItem['kind']) => {
    const cls = 'w-4 h-4 text-cyan-600 dark:text-cyan-400';
    switch (kind) {
      case 'database':
        return <Database className={cls} />;
      case 'redis':
        return <Layers className={cls} />;
      case 'gateway':
        return <ShieldCheck className={cls} />;
      case 'orchestrator':
        return <GitMerge className={cls} />;
      case 'client':
        return <Globe className={cls} />;
      case 'internal_service':
        return <Cpu className={cls} />;
      default:
        return <Server className={cls} />;
    }
  };

  const renderStatus = (status: NodeItem['status']) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-cyan-700 dark:text-cyan-300">
            <Activity className="w-3.5 h-3.5" /> ACTIVE
          </span>
        );
      case 'processing':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-amber-700 dark:text-amber-300">
            <Clock className="w-3.5 h-3.5" /> PROCESSING
          </span>
        );
      case 'invalidated':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-rose-700 dark:text-rose-400">
            <AlertTriangle className="w-3.5 h-3.5" /> INVALIDATED
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-red-700 dark:text-red-400">
            <AlertTriangle className="w-3.5 h-3.5" /> FAILED
          </span>
        );
      case 'success':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" /> SYNCHRONIZED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
            STANDBY
          </span>
        );
    }
  };

  return (
    <div className="bg-white dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col h-full transition-colors">
      {/* Header */}
      <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {renderKindIcon(node.kind)}
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Semantic Passport
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
            ·
          </span>
          <span className="text-[10.5px] font-mono px-1.5 py-0.5 rounded-[2px] bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            {getKindLabel(node.kind)}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          title="Đóng Passport (Esc)"
          className="px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md flex items-center gap-1 transition-colors shrink-0"
        >
          <X className="w-3.5 h-3.5" />
          <span>Quay lại</span>
        </button>
      </div>

      {/* Body */}
      <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-4">
        {/* Identity & Live Status */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-800/80">
          <div className="min-w-0">
            <h3 className="text-base font-bold font-display text-slate-900 dark:text-white leading-snug">
              {node.label}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{node.sublabel}</p>
          </div>
          <div className="shrink-0">{renderStatus(node.status)}</div>
        </div>

        {/* Live Telemetry Stats */}
        {node.stats && node.stats.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5">
            {node.stats.map((st, idx) => (
              <div
                key={idx}
                className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80"
              >
                <div className="text-[10.5px] font-mono uppercase text-slate-500 dark:text-slate-400">
                  {st.label}
                </div>
                <div className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                  {st.value}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Live Memory / State Snapshot */}
        {node.memoryData && Object.keys(node.memoryData).length > 0 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Trạng thái bộ nhớ & cấu hình trực tiếp
            </span>
            <div className="rounded-lg bg-slate-950 border border-slate-800 divide-y divide-slate-800/80 font-mono text-[11px]">
              {Object.entries(node.memoryData).map(([k, v]) => (
                <div key={k} className="px-3 py-2 flex items-start justify-between gap-3">
                  <span className="text-cyan-400 shrink-0">{k}</span>
                  <span className="text-slate-200 text-right break-all">{String(v ?? 'null')}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Authored Reachability: Upstream & Downstream */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="flex flex-col gap-1.5">
            <span className="text-[10.5px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <ArrowDownLeft className="w-3 h-3 text-emerald-500" />
              <span>Upstream ({upstream.length})</span>
            </span>
            <div className="flex flex-col gap-1.5">
              {upstream.length === 0 ? (
                <span className="text-[11px] text-slate-400 dark:text-slate-500 italic">
                  Điểm khởi đầu luồng
                </span>
              ) : (
                upstream.map((c) => {
                  const neighborId = c.from === node.id ? c.to : c.from;
                  const neighbor = nodeById.get(neighborId);
                  if (!neighbor) return null;
                  return (
                    <button
                      key={`up-${c.id}`}
                      type="button"
                      onClick={() => onSelectNeighbor(neighbor.id)}
                      className="text-left p-2 rounded-md border border-slate-200 dark:border-slate-800 hover:border-cyan-500/50 bg-slate-50/70 dark:bg-slate-900/50 transition-colors"
                    >
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {neighbor.label}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        {c.protocol}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[10.5px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <ArrowUpRight className="w-3 h-3 text-cyan-500" />
              <span>Downstream ({downstream.length})</span>
            </span>
            <div className="flex flex-col gap-1.5">
              {downstream.length === 0 ? (
                <span className="text-[11px] text-slate-400 dark:text-slate-500 italic">
                  Điểm kết thúc lưu trữ
                </span>
              ) : (
                downstream.map((c) => {
                  const neighborId = c.to === node.id ? c.from : c.to;
                  const neighbor = nodeById.get(neighborId);
                  if (!neighbor) return null;
                  return (
                    <button
                      key={`dn-${c.id}`}
                      type="button"
                      onClick={() => onSelectNeighbor(neighbor.id)}
                      className="text-left p-2 rounded-md border border-slate-200 dark:border-slate-800 hover:border-cyan-500/50 bg-slate-50/70 dark:bg-slate-900/50 transition-colors"
                    >
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {neighbor.label}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        {c.protocol}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Footer Hint */}
      <div className="px-4 py-2 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
        Nhấn <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">Esc</span> hoặc nút Quay lại để trở về Protocol Inspector.
      </div>
    </div>
  );
};
