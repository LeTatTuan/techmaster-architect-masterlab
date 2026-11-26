/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Koboyo-inspired Hand-Drawn / Whiteboard Sketch SVG Icon Kit for System Design.
 * Organic rounded strokes using currentColor for native Light & Dark Mode support.
 */

import React from 'react';

export interface SketchIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
}

const baseProps = (size: number, className?: string): React.SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: '0 0 32 32',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.85,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  className,
  'aria-hidden': true,
});

/** PostgreSQL Database cylinder + append-only WAL scroll ticker */
export const SketchDatabaseWal: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M5.5 8.5c0-2.1 4.6-3.7 10.5-3.6 5.9.1 10.4 1.6 10.4 3.7 0 2-4.6 3.5-10.5 3.5-5.8 0-10.4-1.5-10.4-3.6Z" />
    <path d="M5.6 8.8c-.2 4.7-.1 9.5.1 14.1.1 2.1 4.6 3.6 10.3 3.6 5.8 0 10.3-1.5 10.4-3.7.1-4.6.1-9.3 0-14" />
    <path d="M5.9 15.6c2.6 1.8 7.5 2.4 10.1 2.4 2.7 0 7.7-.6 10.2-2.5" />
    <path d="M10.5 21.8c1.6.4 3.4.5 5.4.5 1.8 0 3.7-.2 5.2-.6" strokeDasharray="2.5 2.5" />
  </svg>
);

/** Durable Outbox table tray holding a committed event envelope */
export const SketchOutboxTray: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M4.8 18.2 7.2 25.5c.4 1.1 1.4 1.8 2.6 1.8h12.4c1.2 0 2.2-.7 2.6-1.8l2.4-7.3" />
    <path d="M4.8 18.2h6.1l1.6 2.8h7l1.6-2.8h6.1" />
    <path d="M9.6 6.2h12.8c.8 0 1.4.6 1.4 1.4v7.2c0 .8-.6 1.4-1.4 1.4H9.6c-.8 0-1.4-.6-1.4-1.4V7.6c0-.8.6-1.4 1.4-1.4Z" />
    <path d="M8.8 7.6 16 12.2l7.1-4.5" />
  </svg>
);

/** Expressive Koboyo-style Ghost Order (vanished/lost order after Dual-Write crash) */
export const SketchGhostOrder: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M7.5 26.2c-.3-5.2-.4-10.3-.1-13.2.4-4.7 4-8.2 8.7-8.2 4.6 0 8.2 3.5 8.5 8.1.2 3.1.1 8.1-.1 13.3-1.4-1.4-2.7-2.2-3.9-.6-1.2 1.5-2.6 1.5-3.9-.2-1.2-1.4-2.4-1.3-3.6.3-1.3 1.5-2.8 1.5-5.6.5Z" />
    <path d="M12.5 13.2c0-.5.2-1 .3-1.1" strokeWidth="2.4" />
    <path d="M19.3 13.2c0-.5.2-1 .3-1.1" strokeWidth="2.4" />
    <path d="M13.3 18.6c1.5-1.2 3.9-1.2 5.4.1" />
    <path d="M24.2 7.4c1.3-.9 2.3-1.1 3.1-.5" strokeDasharray="1.8 2" />
  </svg>
);

/** NATS JetStream high-throughput stream pipe with lightning impulse */
export const SketchNatsStream: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M4.2 10.2c4.4-.5 18.9-.6 23.6-.1" />
    <path d="M4.2 21.8c4.8.5 19.1.5 23.6 0" />
    <path d="M16.9 6.6 11.7 16.4h4.7l-1.5 9 6-10.4h-4.7l.7-8.4Z" />
    <path d="M5.5 15.9h3.2" />
    <path d="M23.5 15.9h3.1" />
  </svg>
);

/** Polling Relay Worker (SKIP LOCKED courier arrow + hand-drawn loop) */
export const SketchRelayWorker: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M6.4 13.2c1.2-4.6 5.5-7.7 10.3-7.4 4.1.2 7.4 2.7 8.8 6.2" />
    <path d="M22.2 11.4l3.5.9 1.1-3.4" />
    <path d="M25.6 18.8c-1.2 4.6-5.5 7.7-10.3 7.4-4.1-.2-7.4-2.7-8.8-6.2" />
    <path d="M9.8 20.6l-3.5-.9-1.1 3.4" />
    <path d="M13.2 16c0-1.6 1.3-2.9 2.9-2.8 1.6 0 2.8 1.3 2.7 2.9-.1 1.6-1.3 2.8-2.9 2.7-1.6 0-2.7-1.3-2.7-2.8Z" />
  </svg>
);

/** Fencing Token Shield (monotonic generation guard) */
export const SketchFencingShield: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M16 4.5c3.5 2.2 7.2 3.1 10.3 3.4-.3 7.9-2.9 14.5-10.3 19.4C8.7 22.5 6 15.9 5.7 7.9c3.1-.3 6.8-1.2 10.3-3.4Z" />
    <path d="M12.2 15.6l2.7 2.8 5.2-6.1" />
  </svg>
);

/** Lease TTL Stopwatch Clock */
export const SketchLeaseClock: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M13 4.8h6" />
    <path d="M16 4.8v2.8" />
    <path d="M23.5 9.2l1.8-1.8" />
    <path d="M16.1 8.1c5.5.1 9.8 4.4 9.7 9.8-.1 5.4-4.4 9.7-9.8 9.6-5.4-.1-9.7-4.5-9.6-9.8.1-5.4 4.5-9.7 9.7-9.6Z" />
    <path d="M16 12.6v5.2l3.8 2.1" />
  </svg>
);

/** Consumer Inbox Table (processed_events UNIQUE deduplication) */
export const SketchConsumerInbox: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M6.2 7.2h19.6c1 0 1.7.8 1.6 1.8l-.2 14.2c0 1-.8 1.8-1.8 1.8H6.6c-1 0-1.8-.8-1.8-1.8l.1-14.2c0-1 .7-1.8 1.3-1.8Z" />
    <path d="M5.2 17.5h6.1l1.7 2.6h6l1.7-2.6h6.1" />
    <path d="M12.3 12.6l2.5 2.4 5-5.1" />
  </svg>
);

/** Inventory Warehouse Crate */
export const SketchWarehouseBox: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M16 4.8 26.2 9.9v11.9L16 27.1 5.8 21.8V9.9L16 4.8Z" />
    <path d="M6.1 10.2 16 15.4l9.9-5.2" />
    <path d="M16 15.4v11.5" />
    <path d="M11 7.4l9.9 5.1" strokeDasharray="2 2.2" />
  </svg>
);

/** Payment / Subscription Credit Card */
export const SketchCreditCard: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M4.8 9.2c0-1.4 1.1-2.5 2.5-2.5h17.4c1.4 0 2.5 1.1 2.5 2.5v13.4c0 1.4-1.1 2.6-2.5 2.6H7.3c-1.4 0-2.5-1.1-2.5-2.6V9.2Z" />
    <path d="M5.2 12.5h21.6" />
    <path d="M8.8 18.8h5.6" />
    <path d="M19.8 18.8h3.4" />
  </svg>
);

/** Replay Horizon Tape / Time-Rewind Loop */
export const SketchReplayTape: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M7.6 11.4C9.5 7.5 13.7 5.2 18.2 5.9c5.2.8 8.8 5.6 8 10.9-.8 5.2-5.7 8.8-10.9 8-3.6-.6-6.5-3.1-7.6-6.4" />
    <path d="M6.9 6.6l.4 5.1 5-.9" />
    <path d="M16.2 11.8v4.8l3.5 2" />
  </svg>
);

/** Partition Drop Scissors (DETACH / DROP PARTITION < 50ms) */
export const SketchPartitionScissors: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <circle cx="9.2" cy="9.5" r="3.2" />
    <circle cx="9.2" cy="22.5" r="3.2" />
    <path d="M11.9 11.4 25.4 21.8" />
    <path d="M11.9 20.6 25.4 10.2" />
    <path d="M22.5 5.2v21.6" strokeDasharray="2.2 2.8" />
  </svg>
);

/** Poison Event Flask (non-retryable INVALID_SCHEMA message) */
export const SketchPoisonFlask: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M12.2 5.2h7.6" />
    <path d="M13.5 5.4v5.7L7.1 22.8c-.8 1.5.2 3.4 2 3.4h13.8c1.8 0 2.8-1.9 2-3.4l-6.4-11.7V5.4" />
    <path d="M9.7 19.6c2.5-1.1 4.1 1.2 6.5.2 2.2-.9 3.7.5 6.1-.2" />
    <path d="M14.1 15.2l3.8 3.6" />
    <path d="M17.9 15.2l-3.8 3.6" />
  </svg>
);

/** Durable Quarantine Vault / Isolation Cage */
export const SketchQuarantineVault: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M5.6 6.4h20.8c.9 0 1.6.7 1.6 1.6v16c0 .9-.7 1.6-1.6 1.6H5.6c-.9 0-1.6-.7-1.6-1.6V8c0-.9.7-1.6 1.6-1.6Z" />
    <path d="M10.5 6.8v18.4" />
    <path d="M16 6.8v18.4" />
    <path d="M21.5 6.8v18.4" />
    <path d="M4.5 13h23" />
    <path d="M4.5 19h23" />
  </svg>
);

/** Broken Wire / Broker Crash with hand-drawn sparks */
export const SketchBrokenWire: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M4.5 16.2h6.8l2.2-2.6" />
    <path d="M27.5 16.2h-6.8l-2.2 2.6" />
    <path d="M15.8 6.8l-.6 4.4" />
    <path d="M20.2 8.7l-2.3 3.2" />
    <path d="M11.6 22.8l2.2-3.1" />
    <path d="M16.5 25.1l.4-4.2" />
  </svg>
);

/** Clogged Queue / Head-of-Line Traffic Jam Barrier */
export const SketchTrafficJam: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M5.2 9.4h21.6v7.4H5.2V9.4Z" />
    <path d="M9.2 9.4l-2.8 7.4" />
    <path d="M15.5 9.4l-2.8 7.4" />
    <path d="M21.8 9.4l-2.8 7.4" />
    <path d="M8.8 16.8v8.4" />
    <path d="M23.2 16.8v8.4" />
    <path d="M6.4 25.2h4.8" />
    <path d="M20.8 25.2h4.8" />
  </svg>
);

/** Parallel Aggregate Lanes (Per-Aggregate Partitioning) */
export const SketchParallelLanes: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M4.8 8.5h20.8" />
    <path d="M22.2 5.6l3.6 2.9-3.6 2.9" />
    <path d="M4.8 16h20.8" />
    <path d="M22.2 13.1l3.6 2.9-3.6 2.9" />
    <path d="M4.8 23.5h20.8" />
    <path d="M22.2 20.6l3.6 2.9-3.6 2.9" />
  </svg>
);

/** Notification Bell */
export const SketchBellAlert: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M16 5.2c-4.5.1-7.5 3.4-7.5 8.1 0 3.7-1.1 5.8-2.6 7.3h20.2c-1.5-1.5-2.6-3.6-2.6-7.3 0-4.7-3-8-7.5-8.1Z" />
    <path d="M13.2 23.6c.6 1.7 2 2.6 2.8 2.6.9 0 2.2-.9 2.8-2.6" />
    <path d="M24.2 7.2c1.4 1.1 2.2 2.5 2.5 4.2" />
  </svg>
);

/** Hand-drawn Check Stamp */
export const SketchCheckStamp: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M16.2 4.9c6.3.1 11.1 4.9 10.9 11.2-.2 6.2-5 11-11.2 10.9-6.2-.1-11-5-10.9-11.2.1-6.2 5-10.9 11.2-10.9Z" />
    <path d="M11 16.4l3.4 3.4 6.8-7.5" />
  </svg>
);

/** Hand-drawn Cross Stamp */
export const SketchCrossStamp: React.FC<SketchIconProps> = ({ size = 28, className, ...rest }) => (
  <svg {...baseProps(size, className)} {...rest}>
    <path d="M16.2 4.9c6.3.1 11.1 4.9 10.9 11.2-.2 6.2-5 11-11.2 10.9-6.2-.1-11-5-10.9-11.2.1-6.2 5-10.9 11.2-10.9Z" />
    <path d="M11.6 11.6l8.8 8.8" />
    <path d="M20.4 11.6l-8.8 8.8" />
  </svg>
);

export type SketchIconName =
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

const SKETCH_ICON_MAP: Record<SketchIconName, React.FC<SketchIconProps>> = {
  database_wal: SketchDatabaseWal,
  outbox_tray: SketchOutboxTray,
  ghost_order: SketchGhostOrder,
  nats_stream: SketchNatsStream,
  relay_worker: SketchRelayWorker,
  fencing_shield: SketchFencingShield,
  lease_clock: SketchLeaseClock,
  consumer_inbox: SketchConsumerInbox,
  warehouse_box: SketchWarehouseBox,
  credit_card: SketchCreditCard,
  replay_tape: SketchReplayTape,
  partition_scissors: SketchPartitionScissors,
  poison_flask: SketchPoisonFlask,
  quarantine_vault: SketchQuarantineVault,
  broken_wire: SketchBrokenWire,
  traffic_jam: SketchTrafficJam,
  parallel_lanes: SketchParallelLanes,
  bell_alert: SketchBellAlert,
  check_stamp: SketchCheckStamp,
  cross_stamp: SketchCrossStamp,
};

export const SketchIcon: React.FC<SketchIconProps & { name: SketchIconName }> = ({
  name,
  ...props
}) => {
  const IconComp = SKETCH_ICON_MAP[name];
  return <IconComp {...props} />;
};
