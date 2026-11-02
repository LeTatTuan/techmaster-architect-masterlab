/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { NodeItem, NodeConnection, PacketItem } from '../types/architecture';
import {
  Server,
  DatabaseZap,
  Layers,
  Database,
  Globe,
  ShieldCheck,
  Cpu,
  Workflow,
  GitMerge,
  ShoppingBag,
  Boxes,
  CreditCard,
  Zap,
} from 'lucide-react';

interface PacketFlowCanvasProps {
  nodes: NodeItem[];
  connections: NodeConnection[];
  activePackets: PacketItem[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
}

export const PacketFlowCanvas: React.FC<PacketFlowCanvasProps> = ({
  nodes,
  connections,
  activePackets,
  selectedNodeId,
  onSelectNode,
}) => {
  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Server':
        return <Server className="w-4 h-4" />;
      case 'DatabaseZap':
        return <DatabaseZap className="w-4 h-4" />;
      case 'Layers':
        return <Layers className="w-4 h-4" />;
      case 'Database':
        return <Database className="w-4 h-4" />;
      case 'Globe':
        return <Globe className="w-4 h-4" />;
      case 'ShieldCheck':
        return <ShieldCheck className="w-4 h-4" />;
      case 'Cpu':
        return <Cpu className="w-4 h-4" />;
      case 'Workflow':
        return <Workflow className="w-4 h-4" />;
      case 'GitMerge':
        return <GitMerge className="w-4 h-4" />;
      case 'ShoppingBag':
        return <ShoppingBag className="w-4 h-4" />;
      case 'Boxes':
        return <Boxes className="w-4 h-4" />;
      case 'CreditCard':
        return <CreditCard className="w-4 h-4" />;
      default:
        return <Zap className="w-4 h-4" />;
    }
  };

  const getNodeColor = (status: NodeItem['status']) => {
    switch (status) {
      case 'active':
        return 'border-cyan-500 shadow-cyan-500/20 bg-white dark:bg-slate-900/90';
      case 'processing':
        return 'border-amber-500 shadow-amber-500/20 bg-amber-50/60 dark:bg-amber-950/20';
      case 'invalidated':
        return 'border-rose-500 shadow-rose-500/20 bg-rose-50/60 dark:bg-rose-950/20 animate-pulse';
      case 'failed':
        return 'border-red-500 shadow-red-500/30 bg-red-50/60 dark:bg-red-950/30';
      case 'success':
        return 'border-emerald-500 shadow-emerald-500/20 bg-emerald-50/60 dark:bg-emerald-950/20';
      case 'idle':
      default:
        return 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-700';
    }
  };

  const getStatusBadge = (status: NodeItem['status']) => {
    switch (status) {
      case 'active':
        return <span className="text-[10px] text-cyan-600 dark:text-cyan-400 font-mono font-medium">ACTIVE</span>;
      case 'processing':
        return <span className="text-[10px] text-amber-600 dark:text-amber-400 font-mono font-medium">PROCESSING</span>;
      case 'invalidated':
        return <span className="text-[10px] text-rose-600 dark:text-rose-400 font-mono font-medium">INVALIDATED</span>;
      case 'failed':
        return <span className="text-[10px] text-red-600 dark:text-red-400 font-mono font-medium">FAILED</span>;
      case 'success':
        return <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono font-medium">SYNCHRONIZED</span>;
      case 'idle':
      default:
        return <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">STANDBY</span>;
    }
  };

  const getNodeMap = () => {
    const map = new Map<string, NodeItem>();
    nodes.forEach((n) => map.set(n.id, n));
    return map;
  };

  const nodeMap = getNodeMap();

  return (
    <div className="relative w-full h-[460px] sm:h-[500px] bg-slate-50/90 dark:bg-[#0A0E18] rounded-2xl border border-slate-200 dark:border-slate-800/80 overflow-hidden bg-grid-pattern shadow-sm dark:shadow-inner transition-colors">
      {/* Topology Header Label */}
      <div className="absolute top-3 left-4 z-20 flex items-center gap-2 pointer-events-none">
        <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
          Architecture Topology Stage
        </span>
        <span className="text-slate-400 dark:text-slate-600">·</span>
        <span className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">
          {nodes.length} Microservices / Nodes Active
        </span>
      </div>

      {/* Interactive Canvas Grid SVG */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
        <defs>
          <linearGradient id="cyanLine" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.8" />
          </linearGradient>
          <linearGradient id="amberLine" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0.8" />
          </linearGradient>
        </defs>

        {/* Draw Connection Links */}
        {connections.map((conn) => {
          const fromNode = nodeMap.get(conn.from);
          const toNode = nodeMap.get(conn.to);
          if (!fromNode || !toNode) return null;

          return (
            <g key={conn.id}>
              {/* Background trace line */}
              <line
                x1={`${fromNode.x}%`}
                y1={`${fromNode.y}%`}
                x2={`${toNode.x}%`}
                y2={`${toNode.y}%`}
                stroke="currentColor"
                className="text-slate-300 dark:text-slate-800"
                strokeWidth="2.5"
                strokeDasharray="4 4"
              />
            </g>
          );
        })}

        {/* Draw Active Packets Moving */}
        {activePackets.map((pkt) => {
          const fromNode = nodeMap.get(pkt.from);
          const toNode = nodeMap.get(pkt.to);
          if (!fromNode || !toNode) return null;

          const midX = (fromNode.x + toNode.x) / 2;
          const midY = (fromNode.y + toNode.y) / 2;

          return (
            <g key={pkt.id} className="transition-all duration-300">
              <line
                x1={`${fromNode.x}%`}
                y1={`${fromNode.y}%`}
                x2={`${toNode.x}%`}
                y2={`${toNode.y}%`}
                stroke={pkt.color}
                strokeWidth="2.5"
                strokeOpacity="0.9"
              />

              <circle
                cx={`${midX}%`}
                cy={`${midY}%`}
                r="6"
                fill={pkt.color}
                className="animate-ping opacity-75"
              />
              <circle
                cx={`${midX}%`}
                cy={`${midY}%`}
                r="4.5"
                fill={pkt.color}
              />
            </g>
          );
        })}
      </svg>

      {/* Floating Packet Label Chips in Canvas */}
      {activePackets.map((pkt) => {
        const fromNode = nodeMap.get(pkt.from);
        const toNode = nodeMap.get(pkt.to);
        if (!fromNode || !toNode) return null;

        const posX = (fromNode.x + toNode.x) / 2;
        const posY = (fromNode.y + toNode.y) / 2 - 4.5;

        return (
          <div
            key={`chip-${pkt.id}`}
            style={{ left: `${posX}%`, top: `${posY}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none"
          >
            <div
              style={{ borderColor: pkt.color }}
              className="bg-white/95 dark:bg-slate-950/95 border px-2.5 py-1 rounded-md shadow-xl text-[11px] font-mono text-slate-800 dark:text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
            >
              <span
                style={{ backgroundColor: pkt.color }}
                className="w-1.5 h-1.5 rounded-full inline-block"
              />
              <span>{pkt.label}</span>
            </div>
          </div>
        );
      })}

      {/* Interactive Microservice Nodes */}
      {nodes.map((node) => {
        const isSelected = selectedNodeId === node.id;
        const colorClass = getNodeColor(node.status);

        return (
          <div
            key={node.id}
            onClick={() => onSelectNode(node.id)}
            style={{ left: `${node.x}%`, top: `${node.y}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 w-48 sm:w-56 cursor-pointer rounded-xl border p-3 shadow-md dark:shadow-lg transition-all duration-200 z-10 ${colorClass} ${
              isSelected ? 'ring-2 ring-cyan-500 ring-offset-2 ring-offset-slate-100 dark:ring-offset-slate-950 scale-105' : ''
            }`}
          >
            {/* Header: Icon, Label, and Status */}
            <div className="flex items-start justify-between gap-2 pb-1.5 border-b border-slate-100 dark:border-slate-800/60">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-cyan-600 dark:text-cyan-400 shrink-0">
                  {getIcon(node.iconName)}
                </div>
                <div>
                  <h5 className="text-xs font-semibold text-slate-900 dark:text-slate-100 font-display leading-tight truncate">
                    {node.label}
                  </h5>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-sans truncate">
                    {node.sublabel}
                  </p>
                </div>
              </div>
            </div>

            {/* Status Line */}
            <div className="flex items-center justify-between pt-1.5">
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">STATE</span>
              {getStatusBadge(node.status)}
            </div>

            {/* In-Memory Snapshot data */}
            {node.memoryData && (
              <div className="mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800/40 font-mono text-[10px] flex flex-col gap-0.5 bg-slate-50 dark:bg-slate-950/60 p-1.5 rounded">
                {Object.entries(node.memoryData).slice(0, 2).map(([key, val]) => (
                  <div key={key} className="flex items-baseline justify-between gap-1 text-slate-700 dark:text-slate-300">
                    <span className="text-slate-400 dark:text-slate-500 truncate">{key}:</span>
                    <span className="text-cyan-700 dark:text-cyan-300 truncate max-w-[120px] font-medium">
                      {String(val)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
