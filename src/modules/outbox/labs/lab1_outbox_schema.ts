/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LabItem } from '../../../types/architecture';

export const outboxLab1: LabItem = {
  id: 'outbox-lab-1',
  title: 'Lab 1: PostgreSQL Outbox Schema, SKIP LOCKED & Fencing Token',
  difficulty: 'Cơ bản',
  badge: 'PostgreSQL · Concurrency Control',
  estimatedTime: '20 phút',
  overview:
    'Thiết kế bảng `outbox_events` chuẩn Decision 06 & 08 với Lease-based claiming (`locked_by`, `locked_until`, `claim_generation`), truy vấn `FOR UPDATE SKIP LOCKED` chống tranh chấp giữa nhiều Publisher và chống ghi đè trạng thái từ stale worker.',
  objectives: [
    'Đảm bảo Business State và Outbox Event commit nguyên tử trong cùng 1 ACID transaction.',
    'Viết câu SQL claim ngắn gọn dùng `FOR UPDATE SKIP LOCKED` kèm tăng `claim_generation` (Fencing Token).',
    'Phân biệt rõ 3 định danh: `event_id` (danh tính event), `aggregate_version` (thứ tự trạng thái), và `event_version` (phiên bản schema).',
  ],
  files: [
    {
      filename: '001_outbox_schema.sql',
      language: 'sql',
      code: `-- Decision 06, 08, 11 & 19: Transactional Outbox partitioned by time
CREATE TABLE outbox_events (
  id                BIGSERIAL,
  event_id          UUID        NOT NULL,
  aggregate_type    TEXT        NOT NULL,
  aggregate_id      TEXT        NOT NULL,
  aggregate_version BIGINT      NOT NULL,
  event_type        TEXT        NOT NULL,
  event_version     INT         NOT NULL DEFAULT 1,
  payload           JSONB       NOT NULL,
  status            TEXT        NOT NULL DEFAULT 'NEW', -- NEW | PROCESSING | PUBLISHED | FAILED
  attempts          INT         NOT NULL DEFAULT 0,
  next_retry_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  locked_by         TEXT,
  locked_until      TIMESTAMPTZ,
  claim_generation  BIGINT      NOT NULL DEFAULT 0,     -- Fencing Token
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at      TIMESTAMPTZ,
  PRIMARY KEY (created_at, id)
) PARTITION BY RANGE (created_at);

-- Partial index tối ưu cho Polling Publisher (chỉ quét hàng chưa PUBLISHED)
CREATE INDEX idx_outbox_claimable
  ON outbox_events (next_retry_at, aggregate_type, aggregate_id, aggregate_version)
  WHERE status IN ('NEW', 'PROCESSING', 'FAILED');`,
    },
    {
      filename: '002_claim_and_fence.sql',
      language: 'sql',
      code: `-- Decision 08 & 10: Short Transaction Claim (COMMIT trước khi gọi NATS!)
WITH head_of_line AS (
  SELECT DISTINCT ON (aggregate_type, aggregate_id)
         created_at, id
  FROM outbox_events
  WHERE status IN ('NEW', 'FAILED')
    AND next_retry_at <= NOW()
  ORDER BY aggregate_type, aggregate_id, aggregate_version ASC
),
eligible AS (
  SELECT o.created_at, o.id
  FROM outbox_events o
  JOIN head_of_line h ON o.created_at = h.created_at AND o.id = h.id
  WHERE (o.locked_until IS NULL OR o.locked_until < NOW())
  ORDER BY o.created_at ASC
  LIMIT $1
  FOR UPDATE OF o SKIP LOCKED
)
UPDATE outbox_events o
SET status           = 'PROCESSING',
    locked_by        = $2,
    locked_until     = NOW() + INTERVAL '30 seconds',
    claim_generation = o.claim_generation + 1,
    attempts         = o.attempts + 1
FROM eligible e
WHERE o.created_at = e.created_at AND o.id = e.id
RETURNING o.created_at, o.id, o.event_id, o.aggregate_type, o.aggregate_id,
          o.aggregate_version, o.event_type, o.event_version, o.payload,
          o.claim_generation, o.attempts;

-- Bước sau PubAck: Kèm created_at (partition key) để PostgreSQL partition pruning
-- và kiểm tra Fencing Token (claim_generation) khi đánh dấu PUBLISHED
UPDATE outbox_events
SET status       = 'PUBLISHED',
    published_at = NOW(),
    locked_by    = NULL,
    locked_until = NULL
WHERE created_at = $1
  AND id = $2
  AND locked_by = $3
  AND claim_generation = $4; -- Reject stale publisher đã hết lease!`,
    },
  ],
  executionSteps: [
    {
      command: 'psql -f 001_outbox_schema.sql',
      output: 'CREATE TABLE\nCREATE INDEX\n-- Partition outbox_events_2026_11 attached.',
      explanation: 'Tạo bảng Outbox phân vùng theo thời gian cùng Partial Index chỉ đánh dấu các bản ghi đang chờ xử lý.',
    },
    {
      command: 'psql -c "EXPLAIN (ANALYZE) -- Publisher-A & Publisher-B claim song song"',
      output:
        'Publisher-A claimed 2 rows: [ord_101 v1 gen=1, sub_509 v1 gen=1] (1.4 ms)\nPublisher-B claimed 1 row : [inv_882 v1 gen=1] (1.2 ms)\nZero lock wait · SKIP LOCKED bypassed rows held by Publisher-A.',
      explanation:
        'Hai Publisher chạy song song không block nhau; mỗi aggregate chỉ claim sự kiện đứng đầu chuỗi (head-of-line).',
    },
    {
      command: 'psql -c "-- Stale Publisher-A (gen=1) thử update sau khi Publisher-B đã reclaim (gen=2)"',
      output: 'UPDATE 0\n-- Fencing Token mismatch (expected gen=2, got gen=1). Stale write rejected!',
      explanation:
        'Fencing Token chặn Publisher cũ ghi đè trạng thái Outbox sau khi Lease đã hết hạn và thuộc về worker mới.',
    },
  ],
  architecturalTakeaway:
    'Giữ Transaction Claim thật ngắn và COMMIT ngay trước khi gọi NATS. Fencing Token bảo vệ state trên PostgreSQL khỏi stale publisher, còn Duplicate Publish trên mạng được chặn tiếp ở tầng Broker & Consumer Inbox.',
};
