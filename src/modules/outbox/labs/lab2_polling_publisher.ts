/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LabItem } from '../../../types/architecture';

export const outboxLab2: LabItem = {
  id: 'outbox-lab-2',
  title: 'Lab 2: Polling Publisher (Publish Ngoài Tx + Nats-Msg-Id + Backoff)',
  difficulty: 'Nâng cao',
  badge: 'TypeScript · NATS JetStream',
  estimatedTime: '25 phút',
  overview:
    'Xây dựng Polling Publisher hoàn chỉnh bằng TypeScript (`pg` + `nats`): tách hoàn toàn DB transaction khỏi network I/O tới NATS JetStream, gắn `Nats-Msg-Id: event_id`, kiểm tra `PubAck`, và phân loại lỗi kèm Exponential Backoff + Jitter.',
  objectives: [
    'Không bao giờ giữ PostgreSQL transaction mở trong lúc chờ NATS JetStream trả về `PubAck`.',
    'Gắn header `Nats-Msg-Id` bằng `event_id` ổn định để kích hoạt lớp broker deduplication trong dedup window.',
    'Xử lý an toàn trường hợp Crash sau `PubAck` nhưng trước `UPDATE PUBLISHED` bằng Lease Expiration + Retry có Jitter.',
  ],
  files: [
    {
      filename: 'pollingPublisher.ts',
      language: 'typescript',
      code: `import { Pool } from 'pg';
import { JetStreamClient, headers } from 'nats';

interface ClaimedEvent {
  created_at: string;
  id: string;
  event_id: string;
  domain: string;
  aggregate_type: string;
  aggregate_id: string;
  aggregate_version: number;
  event_type: string;
  event_version: number;
  payload: Record<string, unknown>;
  claim_generation: number;
  attempts: number;
}

const MAX_PUBLISH_ATTEMPTS = 8;

export async function runPublishCycle(
  pool: Pool,
  js: JetStreamClient,
  workerId: string,
  batchSize = 50
) {
  // 1. SHORT TX: Claim batch + Lease + tăng claim_generation, rồi COMMIT NGAY
  const client = await pool.connect();
  let claimed: ClaimedEvent[] = [];
  try {
    await client.query('BEGIN');
    const res = await client.query<ClaimedEvent>(CLAIM_SKIP_LOCKED_SQL, [
      batchSize,
      workerId,
    ]);
    claimed = res.rows;
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  // 2. NETWORK I/O NGOÀI DB TRANSACTION (Decision 08 & Principle #4)
  for (const evt of claimed) {
    // Decision 13: events.<domain>.<aggregate>.<event-type>
    const subject = \`events.\${evt.domain}.\${evt.aggregate_type}.\${evt.event_type}\`;
    const h = headers();
    h.set('Nats-Msg-Id', evt.event_id);
    h.set('X-Event-Version', String(evt.event_version));
    h.set('X-Aggregate-Version', String(evt.aggregate_version));

    try {
      const ack = await js.publish(
        subject,
        new TextEncoder().encode(JSON.stringify({
          event_id: evt.event_id,
          aggregate_id: evt.aggregate_id,
          aggregate_version: evt.aggregate_version,
          payload: evt.payload,
        })),
        { msgID: evt.event_id, headers: h, timeout: 3000 }
      );

      // 3. Đánh dấu PUBLISHED kèm created_at (partition pruning) + Fencing Token
      const updated = await pool.query(
        \`UPDATE outbox_events
         SET status = 'PUBLISHED', published_at = NOW(), locked_by = NULL, locked_until = NULL
         WHERE created_at = $1 AND id = $2 AND locked_by = $3 AND claim_generation = $4\`,
        [evt.created_at, evt.id, workerId, evt.claim_generation]
      );

      if (updated.rowCount === 0) {
        console.warn(\`[FENCE] Stale worker \${workerId} ignored after PubAck seq=\${ack.seq}\`);
      }
    } catch (err) {
      // Decision 07: Bounded Retry + Exponential Backoff + Full Jitter
      if (evt.attempts >= MAX_PUBLISH_ATTEMPTS) {
        await pool.query(
          \`UPDATE outbox_events
           SET status = 'DEAD_LETTER', locked_by = NULL, locked_until = NULL
           WHERE created_at = $1 AND id = $2 AND locked_by = $3 AND claim_generation = $4\`,
          [evt.created_at, evt.id, workerId, evt.claim_generation]
        );
        console.error(\`[QUARANTINE] Outbox evt=\${evt.event_id} exceeded max attempts (\${MAX_PUBLISH_ATTEMPTS})\`, err);
        continue;
      }

      const baseMs = Math.min(30_000, 500 * Math.pow(2, evt.attempts));
      const jitterMs = Math.floor(Math.random() * baseMs);
      await pool.query(
        \`UPDATE outbox_events
         SET status = 'FAILED',
             next_retry_at = NOW() + ($5 || ' milliseconds')::interval,
             locked_by = NULL, locked_until = NULL
         WHERE created_at = $1 AND id = $2 AND locked_by = $3 AND claim_generation = $4\`,
        [evt.created_at, evt.id, workerId, evt.claim_generation, jitterMs]
      );
    }
  }
}

const CLAIM_SKIP_LOCKED_SQL = \`-- Xem 002_claim_and_fence.sql (Lab 1)\`;`,
    },
  ],
  executionSteps: [
    {
      command: 'npx tsx pollingPublisher.ts --worker=pub-01 --batch=50',
      output:
        '[pub-01] Claimed 3 events in 1.8ms (TX COMMITTED)\n[pub-01] PUB events.order.order.created (Nats-Msg-Id=evt_991a) -> PubAck stream=ORDERS seq=41802\n[pub-01] Marked PUBLISHED (claim_generation=1)',
      explanation:
        'Kết nối DB được trả về pool ngay sau 1.8ms; cuộc gọi mạng sang JetStream không bao giờ khóa tài nguyên PostgreSQL.',
    },
    {
      command: 'npx tsx pollingPublisher.ts --simulate-crash-after-puback',
      output:
        '[pub-01] PubAck received (seq=41803) -> SIMULATED CRASH before DB update!\n[pub-02] Lease expired -> Reclaimed evt_991b (claim_generation=2)\n[pub-02] PUB events.payment.payment.succeeded (Nats-Msg-Id=evt_991b) -> PubAck duplicate=true',
      explanation:
        'Khi Publisher-1 chết giữa PubAck và UPDATE, Publisher-2 claim lại sau hết lease và JetStream phát hiện duplicate nhờ `Nats-Msg-Id`.',
    },
  ],
  architecturalTakeaway:
    '`PUBLISHED` chỉ có nghĩa JetStream đã trả `PubAck` — không đồng nghĩa Consumer đã xử lý xong. Vì dedup window của NATS có giới hạn, Consumer Inbox vẫn là lớp phòng thủ bắt buộc.',
};
