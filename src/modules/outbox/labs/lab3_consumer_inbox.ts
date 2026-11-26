/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LabItem } from '../../../types/architecture';

export const outboxLab3: LabItem = {
  id: 'outbox-lab-3',
  title: 'Lab 3: Consumer Inbox, AckExplicit & Durable Quarantine trước Term()',
  difficulty: 'Tình huống Senior',
  badge: 'Idempotent Consumer · DLQ',
  estimatedTime: '25 phút',
  overview:
    'Triển khai Business Consumer chuẩn Decision 05, 10, 14 & 15: gộp `INSERT processed_events ON CONFLICT DO NOTHING` với Business Update trong cùng 1 ACID transaction, kiểm tra `aggregate_version` chống gap, chỉ gọi `msg.ack()` sau khi `COMMIT`, và ghi Durable Quarantine trước khi `msg.term()`.',
  objectives: [
    'Đặt Inbox (`processed_events`) và bảng nghiệp vụ trong cùng 1 DB transaction để chống double side-effect.',
    'Không bao giờ gọi `msg.ack()` trước khi database transaction commit thành công.',
    'Phân loại lỗi chuẩn: Gap/Transient dùng `msg.nak(delayMs)`, lỗi Schema/Permanent ghi bảng Quarantine idempotent trước khi gọi `msg.term()`.',
  ],
  files: [
    {
      filename: 'idempotentConsumer.ts',
      language: 'typescript',
      code: `import { Pool } from 'pg';
import { JsMsg } from 'nats';

interface Envelope {
  event_id: string;
  aggregate_id: string;
  aggregate_version: number;
  payload: { orderId: string; amountCents: number };
}

export async function handleJetStreamMessage(pool: Pool, msg: JsMsg) {
  let envelope: Envelope;
  try {
    envelope = JSON.parse(msg.string());
    if (!envelope.event_id || !envelope.aggregate_id) {
      throw new Error('INVALID_SCHEMA');
    }
  } catch (parseErr) {
    // Permanent Schema Error -> Ghi Durable Quarantine TRƯỚC khi Term() (Decision 15)
    await writeQuarantineIdempotent(pool, msg, 'INVALID_SCHEMA', String(parseErr));
    msg.term(); // Không tự vào DLQ nếu chưa ghi quarantine trước!
    return;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Kiểm tra Consumer Sequence Gap (Decision 10D)
    const state = await client.query<{ last_version: number }>(
      \`SELECT last_version FROM consumer_order_state WHERE order_id = $1 FOR UPDATE\`,
      [envelope.aggregate_id]
    );
    const expected = (state.rows[0]?.last_version ?? 0) + 1;
    if (envelope.aggregate_version > expected) {
      await client.query('ROLLBACK');
      // Không âm thầm bỏ qua gap -> NakWithDelay chờ version trước tới
      msg.nak(2000);
      return;
    }

    // 2. Atomic Inbox Deduplication (Decision 05)
    const inbox = await client.query(
      \`INSERT INTO processed_events (event_id, processed_at)
       VALUES ($1, NOW())
       ON CONFLICT (event_id) DO NOTHING
       RETURNING event_id\`,
      [envelope.event_id]
    );

    if (inbox.rowCount === 0) {
      // Đã xử lý trước đó (ví dụ crash sau commit nhưng trước ACK)
      await client.query('COMMIT');
      msg.ack();
      return;
    }

    // 3. Apply Business Side Effect trong CÙNG transaction
    await client.query(
      \`INSERT INTO consumer_order_state (order_id, last_version, amount_cents, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (order_id) DO UPDATE
       SET last_version = EXCLUDED.last_version,
           amount_cents = EXCLUDED.amount_cents,
           updated_at   = NOW()\`,
      [envelope.aggregate_id, envelope.aggregate_version, envelope.payload.amountCents]
    );

    await client.query('COMMIT');

    // 4. CHỈ ACK SAU KHI COMMIT THÀNH CÔNG (Decision 14)
    msg.ack();
  } catch (err) {
    await client.query('ROLLBACK');
    // Transient DB error -> NakWithDelay với backoff
    msg.nak(1500);
  } finally {
    client.release();
  }
}

async function writeQuarantineIdempotent(
  pool: Pool,
  msg: JsMsg,
  errorClass: string,
  detail: string
) {
  await pool.query(
    \`INSERT INTO event_quarantine (stream_seq, subject, error_class, error_detail, raw_payload)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (subject, stream_seq) DO NOTHING\`,
    [msg.seq, msg.subject, errorClass, detail, msg.string()]
  );
}`,
    },
  ],
  executionSteps: [
    {
      command: 'npx tsx idempotentConsumer.ts --case=crash-before-ack',
      output:
        '[consumer-1] COMMIT processed_events(evt_991a) + order_state(v1) -> SIMULATED CRASH before msg.ack()!\n[jetstream] AckWait expired -> Redelivering seq=41802 (deliveryCount=2)\n[consumer-2] ON CONFLICT DO NOTHING -> Duplicate blocked -> msg.ack() sent.',
      explanation:
        'Dù process chết ngay sau DB Commit và trước ACK, lần gửi lại của JetStream bị bảng `processed_events` chặn sạch mà không tạo side-effect lần 2.',
    },
    {
      command: 'npx tsx idempotentConsumer.ts --case=poison-schema-event',
      output:
        '[consumer-1] INVALID_SCHEMA detected on seq=41810\n[consumer-1] Inserted event_quarantine (ON CONFLICT DO NOTHING)\n[consumer-1] msg.term() sent -> Unblocked consumer safely with audit trail.',
      explanation:
        'Vì `Term()` của JetStream không tự tạo DLQ, ứng dụng phải ghi bảng Quarantine bền vững và idempotent trước khi gọi `Term()`.',
    },
  ],
  architecturalTakeaway:
    'At-least-once + Idempotent Consumer thực tế và bền bỉ hơn ảo tưởng end-to-end exactly-once. Đồng bộ thời gian giữ bảng `processed_events` tối thiểu bằng Replay Horizon (Decision 18).',
};
