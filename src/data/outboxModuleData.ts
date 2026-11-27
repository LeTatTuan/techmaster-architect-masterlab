/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FullTopicData } from '../types/architecture';
import { outboxEvolutionStages } from './outboxEvolutionStages';

export const outboxTopicData: FullTopicData = {
  id: 'outbox',
  name: 'Transactional Outbox + NATS JetStream',
  tagline:
    'Triệt tiêu lỗi Dual-Write trên PostgreSQL bằng Polling Publisher (FOR UPDATE SKIP LOCKED + Lease/Fencing), At-least-once Delivery qua NATS JetStream và Idempotent Consumer Inbox.',
  summary:
    'Kiến trúc chuẩn hóa qua 19 quyết định thiết kế (Approved Decisions 01–19): ghi nguyên tử Business State + Outbox Event trong cùng 1 PostgreSQL ACID transaction, publish ngoài DB transaction bằng Polling Publisher kèm `Nats-Msg-Id`, và bảo vệ side-effect ở tầng Consumer bằng bảng `processed_events` trước khi `AckExplicit`.',

  nodes: [
    {
      id: 'business_api',
      kind: 'client',
      label: 'Business API',
      sublabel: 'Order / Payment / HR',
      x: 15,
      y: 25,
      iconName: 'Server',
      status: 'idle',
      memoryData: {
        domain: 'E-commerce · Payment',
        tx_scope: 'Biz + Outbox Atomic',
      },
      stats: [{ label: 'Pattern', value: 'Single ACID Tx' }],
    },
    {
      id: 'postgres_outbox',
      kind: 'database',
      label: 'PostgreSQL + Outbox',
      sublabel: 'Biz Tables & outbox_events',
      x: 15,
      y: 72,
      iconName: 'Database',
      status: 'idle',
      memoryData: {
        outbox_status: 'IDLE',
        claim_gen: 0,
        partition: '2026_11',
      },
      stats: [{ label: 'Locking', value: 'SKIP LOCKED' }],
    },
    {
      id: 'polling_publisher',
      kind: 'orchestrator',
      label: 'Polling Publisher',
      sublabel: 'Lease + Fencing Relay',
      x: 50,
      y: 72,
      iconName: 'Cpu',
      status: 'idle',
      memoryData: {
        worker_id: 'pub-01',
        lease_sec: 30,
        tx_open_on_io: false,
      },
      stats: [{ label: 'Strategy', value: 'Publish Outside Tx' }],
    },
    {
      id: 'nats_jetstream',
      kind: 'event_bus',
      label: 'NATS JetStream',
      sublabel: 'Streams · Nats-Msg-Id',
      x: 50,
      y: 25,
      iconName: 'Network',
      status: 'idle',
      memoryData: {
        subject: 'events.order.order.*',
        dedup_window: '2m',
        ack_policy: 'AckExplicit',
      },
      stats: [{ label: 'Delivery', value: 'At-least-once' }],
    },
    {
      id: 'consumer_inbox',
      kind: 'internal_service',
      label: 'Consumer + Inbox DB',
      sublabel: 'processed_events + Biz',
      x: 84,
      y: 48,
      iconName: 'Layers',
      status: 'idle',
      memoryData: {
        inbox_table: 'processed_events',
        last_agg_ver: 0,
        quarantine: 0,
      },
      stats: [{ label: 'Guarantee', value: 'Idempotent' }],
    },
  ],

  connections: [
    {
      id: 'conn_api_pg',
      from: 'business_api',
      to: 'postgres_outbox',
      label: '1. Atomic Biz + Outbox',
      protocol: 'SQL',
    },
    {
      id: 'conn_pg_pub',
      from: 'postgres_outbox',
      to: 'polling_publisher',
      label: '2. SKIP LOCKED Claim',
      protocol: 'SQL',
      bidirectional: true,
    },
    {
      id: 'conn_pub_nats',
      from: 'polling_publisher',
      to: 'nats_jetstream',
      label: '3. PUB + Nats-Msg-Id',
      protocol: 'NATS JetStream',
      bidirectional: true,
    },
    {
      id: 'conn_nats_con',
      from: 'nats_jetstream',
      to: 'consumer_inbox',
      label: '4. Deliver / AckExplicit',
      protocol: 'NATS JetStream',
      bidirectional: true,
    },
  ],

  scenarios: [
    {
      id: 'outbox_happy_path',
      name: '1. Chuẩn Atomic Outbox → SKIP LOCKED → Consumer Inbox',
      badge: 'Decision 01–08 & 14',
      description:
        'Luồng tiêu chuẩn không giữ DB transaction khi gọi mạng: ghi nguyên tử Business + Outbox, Polling Publisher claim bằng Lease ngắn, publish kèm `Nats-Msg-Id` và Consumer ghi Inbox + Business State trước khi `AckExplicit`.',
      difficulty: 'Cơ bản',
      steps: [
        {
          stepNumber: 1,
          title: 'Atomic Write: Business State + Outbox Event cùng 1 ACID Transaction',
          description:
            'Business API mở 1 transaction PostgreSQL duy nhất để cập nhật bảng `orders` và chèn bản ghi `outbox_events` (`status=NEW`, `aggregate_version=1`, `event_id=evt_991a`). Nếu rollback, cả hai cùng hủy — triệt tiêu hoàn toàn lỗi Dual-Write.',
          activeNodes: ['business_api', 'postgres_outbox'],
          activeConnections: ['conn_api_pg'],
          packets: [
            {
              id: 'pkt_ob_1',
              from: 'business_api',
              to: 'postgres_outbox',
              label: 'BEGIN; INSERT order + outbox; COMMIT',
              payload: 'event_id=evt_991a, v=1',
              type: 'commit',
              color: '#10b981',
            },
          ],
          nodeUpdates: {
            business_api: { status: 'success' },
            postgres_outbox: {
              status: 'active',
              memoryData: { outbox_status: 'NEW', event_id: 'evt_991a', claim_gen: 0 },
            },
          },
          inspector: {
            title: 'Atomic Producer Transaction (PostgreSQL)',
            protocol: 'SQL · ACID Transaction',
            direction: 'Business API → PostgreSQL',
            rawWireFrame:
              'BEGIN;\nINSERT INTO orders (id, status, version) VALUES (\'ord_101\', \'CREATED\', 1);\nINSERT INTO outbox_events (event_id, aggregate_type, aggregate_id, aggregate_version, event_type, status)\nVALUES (\'evt_991a\', \'order\', \'ord_101\', 1, \'created\', \'NEW\');\nCOMMIT;',
            decodedView:
              'Cả trạng thái nghiệp vụ và bản ghi Outbox cùng commit nguyên tử. Không có cuộc gọi mạng nào sang NATS nằm trong khối BEGIN..COMMIT này.',
            keyArchitecturalInsight:
              'Principle #1: Business state và Outbox event bắt buộc commit nguyên tử trong cùng database transaction.',
          },
        },
        {
          stepNumber: 2,
          title: 'Short Claim Tx: FOR UPDATE SKIP LOCKED + Lease + Fencing Token',
          description:
            'Polling Publisher mở transaction ngắn để lấy các event đầu chuỗi (`head-of-line`), chuyển `status=PROCESSING`, cấp `locked_until = NOW()+30s` và tăng `claim_generation = 1`, sau đó COMMIT ngay để trả kết nối về pool.',
          activeNodes: ['postgres_outbox', 'polling_publisher'],
          activeConnections: ['conn_pg_pub'],
          packets: [
            {
              id: 'pkt_ob_2',
              from: 'postgres_outbox',
              to: 'polling_publisher',
              label: 'CLAIMED evt_991a (gen=1, lease=30s)',
              payload: 'SKIP LOCKED · TX CLOSED',
              type: 'response',
              color: '#06b6d4',
            },
          ],
          nodeUpdates: {
            postgres_outbox: {
              status: 'processing',
              memoryData: { outbox_status: 'PROCESSING', locked_by: 'pub-01', claim_gen: 1 },
            },
            polling_publisher: {
              status: 'active',
              memoryData: { worker_id: 'pub-01', claim_gen: 1, tx_open_on_io: false },
            },
          },
          inspector: {
            title: 'Lease-Based Claiming (Commit Trước Khi Gọi Mạng)',
            protocol: 'SQL · FOR UPDATE SKIP LOCKED',
            direction: 'PostgreSQL → Polling Publisher',
            rawWireFrame:
              'UPDATE outbox_events SET status=\'PROCESSING\', locked_by=\'pub-01\',\n  locked_until=NOW()+INTERVAL \'30s\', claim_generation=claim_generation+1\nWHERE id IN (SELECT id FROM ... FOR UPDATE SKIP LOCKED LIMIT 50)\nRETURNING *; -- COMMIT NGAY!',
            decodedView:
              'Nhiều Publisher chạy song song không block lock của nhau. Connection pool PostgreSQL được giải phóng sau ~1.5 ms.',
            keyArchitecturalInsight:
              'Principle #4: Tuyệt đối không giữ PostgreSQL transaction mở trong lúc gọi mạng sang NATS JetStream.',
          },
        },
        {
          stepNumber: 3,
          title: 'Publish Ngoài DB Tx kèm Nats-Msg-Id & Nhận PubAck → PUBLISHED',
          description:
            'Publisher gửi message tới subject `events.order.order.created` kèm header `Nats-Msg-Id: evt_991a`. Sau khi JetStream xác nhận `PubAck`, Publisher cập nhật Outbox thành `PUBLISHED` với điều kiện khớp `claim_generation = 1`.',
          activeNodes: ['polling_publisher', 'nats_jetstream', 'postgres_outbox'],
          activeConnections: ['conn_pub_nats', 'conn_pg_pub'],
          packets: [
            {
              id: 'pkt_ob_3',
              from: 'polling_publisher',
              to: 'nats_jetstream',
              label: 'PUB events.order.order.created (Nats-Msg-Id)',
              payload: 'PubAck seq=41802',
              type: 'request',
              color: '#f59e0b',
            },
          ],
          nodeUpdates: {
            nats_jetstream: {
              status: 'success',
              memoryData: { stream: 'ORDERS', seq: 41802, msg_id: 'evt_991a' },
            },
            postgres_outbox: {
              status: 'success',
              memoryData: { outbox_status: 'PUBLISHED', claim_gen: 1 },
            },
            polling_publisher: { status: 'success' },
          },
          inspector: {
            title: 'JetStream Publish + Fenced PUBLISHED Update',
            protocol: 'NATS JetStream · PubAck',
            direction: 'Polling Publisher ↔ NATS JetStream',
            rawWireFrame:
              'HPUB events.order.order.created 64 142\nNATS/1.0\nNats-Msg-Id: evt_991a\nX-Aggregate-Version: 1\n\n{"event_id":"evt_991a","order_id":"ord_101"}\n--> +OK {"stream":"ORDERS","seq":41802}',
            decodedView:
              'Outbox chuyển sang `PUBLISHED` nghĩa là JetStream đã lưu bền message. Điều này KHÔNG có nghĩa Consumer đã xử lý xong!',
            keyArchitecturalInsight:
              'Principle #15: Phân biệt rạch ròi 3 trạng thái: Outbox PUBLISHED ≠ Consumer ACK ≠ Business Completion.',
          },
        },
        {
          stepNumber: 4,
          title: 'Consumer Atomic Inbox + Business Commit → Sau đó mới AckExplicit',
          description:
            'Consumer nhận message từ JetStream, mở DB transaction chèn `processed_events(evt_991a) ON CONFLICT DO NOTHING` và cập nhật bảng nghiệp vụ. Chỉ sau khi DB `COMMIT` thành công, Consumer mới gửi `AckExplicit` về JetStream.',
          activeNodes: ['nats_jetstream', 'consumer_inbox'],
          activeConnections: ['conn_nats_con'],
          packets: [
            {
              id: 'pkt_ob_4',
              from: 'nats_jetstream',
              to: 'consumer_inbox',
              label: 'Deliver seq=41802 → COMMIT → +ACK',
              payload: 'AckExplicit',
              type: 'commit',
              color: '#10b981',
            },
          ],
          nodeUpdates: {
            consumer_inbox: {
              status: 'success',
              memoryData: { inbox_saved: 'evt_991a', last_agg_ver: 1, ack_sent: true },
            },
          },
          inspector: {
            title: 'Atomic Consumer Inbox + Post-Commit ACK',
            protocol: 'SQL + NATS AckExplicit',
            direction: 'NATS JetStream ↔ Consumer + Inbox DB',
            rawWireFrame:
              'BEGIN;\nINSERT INTO processed_events(event_id, processed_at) VALUES (\'evt_991a\', NOW()) ON CONFLICT DO NOTHING;\nUPDATE inventory_allocations SET reserved = reserved + 1 WHERE order_id = \'ord_101\';\nCOMMIT;\n--> NATS: +ACK $JS.ACK.ORDERS.CON_INV.1.41802',
            decodedView:
              'Inbox và Business Update sống chết cùng 1 transaction. Không bao giờ ACK trước khi DB commit.',
            keyArchitecturalInsight:
              'Principle #2 & #3: Consumer Inbox và trạng thái nghiệp vụ phải commit nguyên tử, và chỉ gửi ACK sau khi commit thành công.',
          },
        },
      ],
    },
    {
      id: 'outbox_crash_dedup',
      name: '2. Crash sau PubAck & Crash trước ACK (Chặn Trùng Đa Lớp)',
      badge: 'Decision 04, 05 & 08',
      description:
        'Minh họa vì sao At-least-once luôn có thể tạo duplicate ở cả hai đầu, và cách `Fencing Token` + `Nats-Msg-Id` + `processed_events` phối hợp bảo vệ dữ liệu nghiệp vụ không bị xử lý kép.',
      difficulty: 'Nâng cao',
      steps: [
        {
          stepNumber: 1,
          title: 'Publisher-1 nhận PubAck rồi CRASH trước khi ghi PUBLISHED',
          description:
            'NATS JetStream đã lưu message `evt_772b` (`seq=41809`) và trả `PubAck`, nhưng Publisher-1 bị OOM/kill trước khi kịp chạy câu lệnh `UPDATE outbox_events SET status=PUBLISHED`.',
          activeNodes: ['polling_publisher', 'nats_jetstream', 'postgres_outbox'],
          activeConnections: ['conn_pub_nats'],
          packets: [
            {
              id: 'pkt_dup_1',
              from: 'polling_publisher',
              to: 'nats_jetstream',
              label: 'PUB evt_772b → PubAck OK (Worker Crash!)',
              payload: 'Outbox still PROCESSING',
              type: 'error',
              color: '#f43f5e',
            },
          ],
          nodeUpdates: {
            polling_publisher: {
              status: 'failed',
              memoryData: { worker_id: 'pub-01 (CRASHED)', claim_gen: 1 },
            },
            postgres_outbox: {
              status: 'invalidated',
              memoryData: { outbox_status: 'PROCESSING (LEASE EXPIRING)', claim_gen: 1 },
            },
            nats_jetstream: {
              status: 'active',
              memoryData: { seq: 41809, msg_id: 'evt_772b' },
            },
          },
          inspector: {
            title: 'Failure Window: Sau PubAck, Trước DB Update',
            protocol: 'NATS JetStream · Crash Point',
            direction: 'Polling Publisher ✕ PostgreSQL',
            rawWireFrame:
              '[pub-01] Received PubAck seq=41809\n[pub-01] SIGKILL before UPDATE outbox_events!\n-- Outbox row vẫn ở trạng thái PROCESSING với locked_until cũ.',
            decodedView:
              'Event đã vào JetStream nhưng Outbox chưa đánh dấu PUBLISHED. Đây là tình huống tất yếu của hệ thống phân tán.',
            keyArchitecturalInsight:
              'Principle #5 & #9: Hết hạn Lease không thu hồi được gói publish đã gửi — Duplicate Publish là hiện tượng phải thiết kế để chịu đựng.',
          },
        },
        {
          stepNumber: 2,
          title: 'Lease Hết Hạn → Publisher-2 Reclaim (gen=2) & Duplicate Publish',
          description:
            'Sau 30s hết Lease, Publisher-2 claim lại `evt_772b` với `claim_generation=2` và publish lại. Trong dedup window, NATS nhận diện trùng qua `Nats-Msg-Id: evt_772b` (trả `duplicate: true`); nếu ngoài cửa sổ, Consumer Inbox sẽ chặn tiếp.',
          activeNodes: ['postgres_outbox', 'polling_publisher', 'nats_jetstream'],
          activeConnections: ['conn_pg_pub', 'conn_pub_nats'],
          packets: [
            {
              id: 'pkt_dup_2',
              from: 'polling_publisher',
              to: 'nats_jetstream',
              label: 'RE-PUB Nats-Msg-Id: evt_772b (gen=2)',
              payload: 'PubAck duplicate=true',
              type: 'invalidation',
              color: '#f59e0b',
            },
          ],
          nodeUpdates: {
            polling_publisher: {
              status: 'success',
              memoryData: { worker_id: 'pub-02', claim_gen: 2 },
            },
            postgres_outbox: {
              status: 'success',
              memoryData: { outbox_status: 'PUBLISHED', claim_gen: 2 },
            },
            nats_jetstream: {
              status: 'success',
              memoryData: { msg_id: 'evt_772b', duplicate_detected: true },
            },
          },
          inspector: {
            title: 'Lớp Chặn Trùng 1 & 2: Fencing Token + Nats-Msg-Id',
            protocol: 'NATS JetStream · Broker Dedup',
            direction: 'Publisher-2 → NATS JetStream',
            rawWireFrame:
              'HPUB events.payment.payment.succeeded\nNats-Msg-Id: evt_772b\n--> +OK {"stream":"PAYMENTS","seq":41809,"duplicate":true}',
            decodedView:
              'NATS dedup window giúp giảm rác trên broker, còn Fencing Token (`gen=2`) chặn Publisher-1 (nếu sống lại) không thể ghi đè Outbox.',
            keyArchitecturalInsight:
              'Principle #6: NATS deduplication chỉ là lớp hỗ trợ có thời hạn, tuyệt đối KHÔNG thay thế Consumer Inbox.',
          },
        },
        {
          stepNumber: 3,
          title: 'Consumer Crash trước ACK → Redelivery bị Inbox chặn sạch',
          description:
            'Consumer commit xong DB nhưng crash trước khi gọi `msg.ack()`. JetStream gửi lại message sau `AckWait`. Lần 2, `INSERT INTO processed_events ON CONFLICT DO NOTHING` trả `0 rows` → bỏ qua business update và gửi `+ACK`.',
          activeNodes: ['nats_jetstream', 'consumer_inbox'],
          activeConnections: ['conn_nats_con'],
          packets: [
            {
              id: 'pkt_dup_3',
              from: 'nats_jetstream',
              to: 'consumer_inbox',
              label: 'REDELIVER #2 → Inbox ON CONFLICT → +ACK',
              payload: '0 side-effects',
              type: 'response',
              color: '#10b981',
            },
          ],
          nodeUpdates: {
            consumer_inbox: {
              status: 'success',
              memoryData: { inbox_hit: 'evt_772b (BLOCKED)', side_effect: 'SKIPPED', ack_sent: true },
            },
          },
          inspector: {
            title: 'Lớp Chặn Trùng Quyết Định: Consumer Inbox Table',
            protocol: 'SQL · ON CONFLICT DO NOTHING',
            direction: 'NATS JetStream ↔ Consumer Inbox DB',
            rawWireFrame:
              'INSERT INTO processed_events(event_id, processed_at)\nVALUES (\'evt_772b\', NOW()) ON CONFLICT (event_id) DO NOTHING;\n-- rowCount === 0 => SKIP UPDATE subscription_ledger!\n-- COMMIT & send +ACK',
            decodedView:
              'Dù JetStream gửi lại 2 hay 10 lần, tài khoản khách hàng chỉ bị trừ tiền / gia hạn gói đúng 1 lần duy nhất.',
            keyArchitecturalInsight:
              'Principle #13: Giữ bảng Inbox tối thiểu bằng Replay Horizon (hoặc có Business Idempotency Key bền vững hơn).',
          },
        },
      ],
    },
    {
      id: 'outbox_ordering_quarantine',
      name: '3. Ordering Sequence Gap & Poison Event Quarantine',
      badge: 'Decision 10 & 15',
      description:
        'JetStream không tự đảm bảo thứ tự ở tầng ứng dụng. Khi Consumer gặp thiếu `aggregate_version` phải `NakWithDelay`, còn lỗi schema/permanent bắt buộc ghi Durable Quarantine trước khi `Term()`.',
      difficulty: 'Tình huống Senior',
      steps: [
        {
          stepNumber: 1,
          title: 'Consumer nhận nhầm Version 3 khi mới có Version 1 (Sequence Gap)',
          description:
            'Do redelivery hoặc worker song song, Consumer nhận `aggregate_version=3` trong khi trạng thái cục bộ mới là `last_version=1` (thiếu `v2`). Consumer KHÔNG âm thầm bỏ qua gap mà trả `NakWithDelay(2000ms)` để chờ `v2`.',
          activeNodes: ['nats_jetstream', 'consumer_inbox'],
          activeConnections: ['conn_nats_con'],
          packets: [
            {
              id: 'pkt_ord_1',
              from: 'consumer_inbox',
              to: 'nats_jetstream',
              label: 'GAP (got v3, want v2) → -NAK delay=2s',
              payload: 'NakWithDelay',
              type: 'invalidation',
              color: '#f59e0b',
            },
          ],
          nodeUpdates: {
            consumer_inbox: {
              status: 'invalidated',
              memoryData: { last_agg_ver: 1, received_ver: 3, action: 'NakWithDelay(2s)' },
            },
          },
          inspector: {
            title: 'Consumer Sequence Validation (Decision 10D)',
            protocol: 'NATS JetStream · NakWithDelay',
            direction: 'Consumer → NATS JetStream',
            rawWireFrame:
              'expected_version = 2, received_version = 3\n--> ROLLBACK;\n--> -NAK {"delay": 2000000000}',
            decodedView:
              'Không bao giờ apply trạng thái out-of-order (ví dụ áp dụng event CANCELLED trước CREATED).',
            keyArchitecturalInsight:
              'Principle #8 & #11: JetStream không tự đảm bảo aggregate ordering và tuyệt đối không âm thầm bỏ qua sequence gap.',
          },
        },
        {
          stepNumber: 2,
          title: 'Poison Event (Invalid Schema) → Ghi Durable Quarantine TRƯỚC Term()',
          description:
            'Một message lỗi schema vĩnh viễn sẽ không bao giờ xử lý được dù retry 100 lần. Consumer ghi bản ghi vào bảng `event_quarantine` (idempotent bằng `ON CONFLICT DO NOTHING`) TRƯỚC, rồi mới gọi `msg.term()` để mở tắc cho aggregate.',
          activeNodes: ['nats_jetstream', 'consumer_inbox'],
          activeConnections: ['conn_nats_con'],
          packets: [
            {
              id: 'pkt_ord_2',
              from: 'consumer_inbox',
              to: 'nats_jetstream',
              label: 'SAVE QUARANTINE → +TERM (Unblock)',
              payload: 'Durable DLQ + Audit',
              type: 'error',
              color: '#f43f5e',
            },
          ],
          nodeUpdates: {
            consumer_inbox: {
              status: 'failed',
              memoryData: { quarantine: 1, error_class: 'INVALID_SCHEMA', term_sent: true },
            },
          },
          inspector: {
            title: 'Durable Quarantine Pattern Trước Khi Term()',
            protocol: 'SQL + NATS +TERM',
            direction: 'Consumer ↔ Quarantine DB & JetStream',
            rawWireFrame:
              'INSERT INTO event_quarantine(subject, stream_seq, error_class, raw_payload)\nVALUES (\'events.order.order.created\', 41810, \'INVALID_SCHEMA\', ...)\nON CONFLICT (subject, stream_seq) DO NOTHING;\n--> NATS: +TERM',
            decodedView:
              'Gọi `Term()` trần mà không ghi Quarantine trước sẽ làm mất vĩnh viễn dữ liệu sự kiện lỗi!',
            keyArchitecturalInsight:
              'Principle #12 & Decision 15: `Term()` KHÔNG tự đẩy message vào DLQ — Quarantine là thiết kế bắt buộc ở tầng ứng dụng và phải idempotent.',
          },
        },
      ],
    },
  ],

  evolution: {
    coreProblemStatement:
      'Trong kiến trúc hướng sự kiện (Event-Driven Architecture), bài toán kinh điển nhất là **Dual-Write Problem**: làm sao vừa lưu trạng thái vào PostgreSQL vừa phát sự kiện sang Message Broker (NATS JetStream) mà không bao giờ xảy ra cảnh *DB đã commit nhưng Broker mất event* hoặc *Broker đã gửi event nhưng DB bị rollback*.',
    historicalPainPoints: [
      {
        era: 'Thế hệ 1 · Naive Dual-Write',
        technology: 'Commit PostgreSQL rồi gọi `nats.publish()` trực tiếp trong API',
        criticalLimitation:
          'Nếu API crash hoặc mạng tới NATS chập chờn ngay sau `COMMIT`, sự kiện mất vĩnh viễn (ghost state). Ngược lại, nếu publish trước rồi DB rollback, các dịch vụ khác nhận sự kiện ma chưa từng tồn tại.',
      },
      {
        era: 'Thế hệ 2 · Publish Trong DB Transaction',
        technology: 'Mở `BEGIN..COMMIT` PostgreSQL rồi gọi NATS ngay bên trong',
        criticalLimitation:
          'Giữ DB connection và row lock suốt thời gian chờ network I/O (10–500ms). Chỉ cần Broker chậm vài giây là toàn bộ PostgreSQL Connection Pool cạn kiệt, kéo sập cả hệ thống API chính.',
      },
      {
        era: 'Thế hệ 3 · Ảo tưởng Exactly-Once & Bỏ Quên Inbox',
        technology: 'Tin rằng `PUBLISHED` = xử lý xong, chỉ dựa vào NATS Dedup Window',
        criticalLimitation:
          'Crash sau `PubAck` hoặc crash Consumer trước `ACK` tạo duplicate delivery; khi Replay ngoài dedup window (ví dụ ngày thứ 60), khách bị trừ tiền kép hoặc cộng kho sai.',
      },
    ],
    evolutionStages: outboxEvolutionStages,
    whyItMattersNow:
      'Transactional Outbox (PostgreSQL) kết hợp Polling Publisher (`FOR UPDATE SKIP LOCKED` + Lease/Fencing) và NATS JetStream + Consumer Inbox mang lại độ tin cậy cấp ngân hàng mà không cần dựng hạ tầng CDC/Kafka Connect phức tạp ngay từ ngày đầu — đồng thời vẫn có lộ trình rõ ràng để mở rộng bằng Partitioning & Archive.',
    patternEssence: {
      whatIsIt:
        'Pattern ghi đồng thời trạng thái nghiệp vụ (ví dụ bảng `orders`) và bản ghi sự kiện (`outbox_events`) trong cùng 1 ACID transaction PostgreSQL, rồi để tiến trình Polling Publisher tách biệt đọc và đẩy sang NATS JetStream kèm Consumer Inbox chống trùng.',
      whatItSolves:
        'Triệt tiêu hoàn toàn Dual-Write Problem — tình trạng DB đã commit nhưng mất sự kiện sang Broker (ghost state), hoặc Broker đã nhận sự kiện nhưng DB bị rollback (phantom event) khi có crash hoặc rớt mạng.',
      whyNeeded:
        'Vì 2 hệ thống phân tán (PostgreSQL + NATS JetStream) không có transaction nguyên tử dùng chung an toàn ở quy mô lớn; còn nhét lệnh gọi mạng vào bên trong DB transaction sẽ làm cạn connection pool khi Broker chậm.',
      significance:
        'Tách rời độ tin cậy dữ liệu (local ACID) khỏi đường truyền mạng (At-least-once + Idempotent Consumer), giúp API chính luôn nhanh/ổn định ngay cả khi Broker bảo trì và mọi sự kiện đều có dấu vết audit, retry, replay có kiểm soát.',
      pros: [
        'Cam kết không mất sự kiện khi đồng bộ nhiều dịch vụ/database độc lập (0 Dual-Write).',
        'Tách network I/O ra ngoài DB transaction — bảo vệ PostgreSQL connection pool khi NATS lag hoặc gián đoạn.',
        'Hạ tầng gọn (chỉ App + PG + NATS, không cần Redis lock hay Kafka Connect/CDC ngay từ ngày đầu).',
        'Làm chủ hoàn toàn metadata, head-of-line aggregate ordering, 5 nhóm phân loại lỗi và replay audit.',
      ],
      cons: [
        'Độ trễ phát sự kiện phụ thuộc polling interval (thường 50–250 ms), chậm hơn đọc WAL CDC (< 20 ms).',
        'Phát sinh thêm tải truy vấn polling và bắt buộc quản trị Partitioning/Archive cho cả bảng Outbox lẫn Inbox.',
        'Tăng độ phức tạp ở Consumer: bắt buộc có Inbox, Sequence Validation, Durable Quarantine và phân hoạch key ở tầng ứng dụng.',
      ],
      caveats: [
        'Không tuyên bố end-to-end exactly-once — luôn thiết kế cho At-least-once + Idempotent Consumer (D04, D05).',
        'Phân biệt rạch ròi 3 trạng thái: `Outbox PUBLISHED` (có `PubAck`) ≠ `Consumer ACK` ≠ `Business Completion` (D06).',
        'Tuyệt đối không giữ PostgreSQL transaction mở lúc gọi NATS và không gọi `msg.ack()` trước khi Consumer DB commit (D08, D14).',
        '`Nats-Msg-Id` chỉ khử trùng trong dedup window (không thay Inbox); `Term()` KHÔNG tự đẩy sang DLQ — phải ghi Durable Quarantine trước (D05, D15).',
        'Giữ tuổi thọ Consumer Inbox ≥ Supported Replay Horizon và KHÔNG bao giờ drop Outbox partition còn dòng `NEW`/`PROCESSING`/`FAILED` (D18, D19).',
        'Counterexample: KHÔNG dùng cho clickstream/telemetry chấp nhận mất hoặc Modular Monolith chung 1 DB PostgreSQL.',
      ],
    },
    comparisonMatrix: {
      dimensions: [
        'Cơ chế đồng bộ',
        'Độ phức tạp hạ tầng',
        'Độ trễ phát sự kiện',
        'Kiểm soát Metadata / Ordering',
        'Rủi ro vận hành cốt lõi',
      ],
      solutions: [
        {
          name: 'Polling Outbox + JetStream',
          isRecommended: true,
          values: [
            'Atomic DB Tx + SKIP LOCKED Lease',
            'Thấp (chỉ App + PostgreSQL + NATS)',
            '50–250 ms (tùy poll interval)',
            'Chủ động hoàn toàn (Head-of-line, Fencing)',
            'Cần Partition Cleanup & Inbox Retention khớp Replay',
          ],
          verdict:
            'Baseline khuyên dùng (Decision 01 & 02): cân bằng tối ưu giữa kiểm soát nghiệp vụ, độ đơn giản vận hành và khả năng mở rộng.',
        },
        {
          name: 'CDC / Debezium (WAL)',
          values: [
            'Đọc PostgreSQL Logical Decoding WAL',
            'Cao (Kafka Connect + Connector + Slots)',
            'Gần realtime (< 20 ms)',
            'Phụ thuộc pipeline CDC & schema connector',
            'Replication slot bloat làm đầy đĩa WAL nếu connector chết',
          ],
          verdict:
            'Phù hợp khi cần độ trễ cực thấp ở lưu lượng rất lớn và đội ngũ có năng lực vận hành hạ tầng CDC chuyên sâu.',
        },
        {
          name: 'MongoDB + Change Streams (Comparative)',
          values: [
            'Change Streams + Resume Token (Replica Set)',
            'Trung bình (Replica Set / Sharded Cluster)',
            'Gần realtime (< 30 ms)',
            'Phụ thuộc transaction constraints & shard semantics',
            'Khác hoàn toàn locking/Tx semantics của PostgreSQL',
          ],
          verdict:
            'Nghiên cứu đối chiếu (Decision 03): KHÔNG mặc định mọi DB có transaction và locking semantics giống PostgreSQL.',
        },
        {
          name: 'Direct Publish (Dual-Write)',
          values: [
            'Ghi DB và gọi NATS tách rời nhau',
            'Rất thấp (không cần bảng Outbox)',
            '< 5 ms',
            'Không đảm bảo thứ tự khi retry',
            'Mất sự kiện hoặc phát sự kiện ma khi crash giữa chừng',
          ],
          verdict:
            'COUNTEREXAMPLE #1: Chỉ dùng cho telemetry/log/clickstream chấp nhận mất dữ liệu — tuyệt đối cấm dùng cho Order/Payment.',
        },
        {
          name: 'Single-DB Modular Monolith',
          values: [
            'Gọi hàm nội bộ trong cùng 1 ACID Tx',
            'Tối thiểu (không cần Broker)',
            '< 1 ms',
            'ACID tuyệt đối, không cần Outbox',
            'Khó tách deploy độc lập khi team và tải tăng lớn',
          ],
          verdict:
            'COUNTEREXAMPLE #2: Nếu mọi module dùng chung 1 PostgreSQL và không cần async cross-service, đừng tự thêm Outbox cho phức tạp!',
        },
      ],
    },
    approvedDecisions: [
      {
        code: 'Decision 01',
        group: 'architecture',
        title: 'Primary Architecture Baseline',
        choice: 'PostgreSQL + Transactional Outbox + NATS JetStream + Polling Publisher + Consumer Inbox',
        keyRules: [
          'Business transaction ghi dữ liệu nghiệp vụ và Outbox Event trong cùng 1 ACID DB transaction.',
          'Consumer kiểm tra Inbox và cập nhật dữ liệu nghiệp vụ trong cùng 1 transaction rồi mới ACK.',
          'Phân biệt rạch ròi: Outbox PUBLISHED (có PubAck) ≠ Consumer ACK ≠ Business Completion.',
        ],
      },
      {
        code: 'Decision 02',
        group: 'architecture',
        title: 'Publishing Strategy (Polling vs CDC)',
        choice: 'Polling Publisher là phương án chính · CDC / Debezium ở mức overview & trade-off',
        keyRules: [
          'Polling Publisher: quản trị ở tầng ứng dụng, chủ động business metadata, hồi phục qua Outbox state & lease.',
          'CDC / Debezium cần nắm trade-off: PostgreSQL WAL, logical decoding, replication slots, connector recovery, slot retention & rủi ro WAL growth.',
        ],
      },
      {
        code: 'Decision 03',
        group: 'architecture',
        title: 'Database Scope (Hybrid Comparative)',
        choice: 'PostgreSQL: Deep Dive · MongoDB & DB khác: Comparative Study',
        keyRules: [
          'Đánh giá MongoDB trên: Replica set, Sharded cluster, Transaction constraints, Change Streams, Resume token và Transactional consistency.',
        ],
        caveat: 'Không mặc định mọi database đều có transaction và locking semantics giống PostgreSQL.',
      },
      {
        code: 'Decision 04',
        group: 'architecture',
        title: 'Delivery Guarantee',
        choice: 'At-least-once Delivery + Idempotent Consumer',
        keyRules: [
          'Một event có thể được publish hoặc deliver nhiều lần trong môi trường phân tán.',
          'Hệ thống phải đảm bảo việc xử lý trùng không tạo ra side-effect nghiệp vụ không mong muốn.',
        ],
        caveat: 'Không tuyên bố end-to-end exactly-once.',
      },
      {
        code: 'Decision 05',
        group: 'architecture',
        title: 'Combined Idempotency Strategy (4 Lớp)',
        choice: 'event_id + Nats-Msg-Id + Consumer Inbox (Unique) + Business Idempotency Key',
        keyRules: [
          '4 lớp: (1) Stable unique event_id, (2) NATS Nats-Msg-Id trong dedup window, (3) processed_events ON CONFLICT DO NOTHING, (4) Business-level idempotency key.',
          'Inbox record và business data update bắt buộc nằm trong cùng database transaction trước khi ACK.',
        ],
        caveat: 'NATS deduplication chỉ là lớp bổ sung, tuyệt đối không thay thế Consumer Inbox.',
      },
      {
        code: 'Decision 06',
        group: 'outbox_publisher',
        title: 'Outbox Lifecycle & 15 Metadata Fields',
        choice: 'NEW → PROCESSING → PUBLISHED (hoặc FAILED / RETRY)',
        keyRules: [
          'Đủ 15 trường: id, event_id, aggregate_type, aggregate_id, aggregate_version, event_type, event_version, payload, status, attempts, next_retry_at, locked_by, locked_until, created_at, published_at.',
          'PUBLISHED chỉ xác nhận Broker đã trả PubAck; Consumer completion & Cleanup là các lifecycle độc lập.',
        ],
      },
      {
        code: 'Decision 07',
        group: 'outbox_publisher',
        title: 'Retry, 5-Class Error Matrix & DLQ',
        choice: 'Publisher retry & Consumer retry độc lập · Exponential Backoff + Jitter + Bounded Retry',
        keyRules: [
          '5 loại lỗi: Transient system (Retry), Permanent system (Quarantine/alert), Business-specific (Business-defined), Invalid schema (Quarantine), Unknown (Bounded retry → Quarantine).',
          'Controlled replay / recovery kèm audit trail.',
        ],
        caveat: 'JetStream MaxDeliver / redelivery KHÔNG đồng nghĩa đã có DLQ workflow — DLQ/Quarantine là thiết kế tầng ứng dụng.',
      },
      {
        code: 'Decision 08',
        group: 'outbox_publisher',
        title: 'Publisher Claiming & Concurrency',
        choice: 'PostgreSQL FOR UPDATE SKIP LOCKED + Lease + Fencing Token (Không cần Redis lock)',
        keyRules: [
          'Mở short transaction để claim + cấp lease, COMMIT ngay trước khi gọi NATS (publish ngoài DB transaction).',
          'Dùng claim_generation (Fencing Token) để từ chối state update từ stale publisher.',
        ],
        caveat: 'Hết Lease không ngăn được publisher cũ gửi network call và Fencing không thu hồi được gói đã bắn đi → duplicate publish vẫn có thể xảy ra.',
      },
      {
        code: 'Decision 09',
        group: 'outbox_publisher',
        title: 'Initial Ordering Baseline',
        choice: 'Approved through Decision 10 — Không giao toàn bộ ordering cho JetStream',
        keyRules: [
          'Phối hợp 3 lớp: Per-aggregate serialization + PostgreSQL head-of-line claiming + Consumer sequence validation.',
        ],
      },
      {
        code: 'Decision 10',
        group: 'outbox_publisher',
        title: 'Event Ordering Strategy (A + B + D)',
        choice: 'Per-Aggregate Serialization + Head-of-Line Claiming + Consumer Sequence Validation',
        keyRules: [
          'Aggregate khác nhau chạy song song; cùng aggregate chỉ claim & apply theo thứ tự (không âm thầm bỏ qua gap).',
          'Poison event chỉ được skip khi có quyết định nghiệp vụ rõ ràng, có audit và có recovery plan.',
          'Nếu 1 aggregate_version phát sinh nhiều event cần thêm ordinal; Consumer subscribe tập con event cần consumer-visible sequence để tránh false gap.',
        ],
        caveat: 'UNIQUE(aggregate_type, aggregate_id, aggregate_version) chỉ đúng khi mỗi aggregate_version có đúng 1 event.',
      },
      {
        code: 'Decision 11',
        group: 'schema_nats',
        title: 'Event Schema & Versioning (C – Hybrid)',
        choice: 'event_type + event_version + Backward-Compatible Evolution → Schema Registry ở quy mô lớn',
        keyRules: [
          'Ưu tiên tiến hóa schema tương thích ngược; bổ sung Schema Registry khi quy mô & governance đủ lớn.',
          'Tách bạch 3 khái niệm: event_id (danh tính event), aggregate_version (phiên bản state), event_version (phiên bản schema).',
        ],
      },
      {
        code: 'Decision 12',
        group: 'schema_nats',
        title: 'Event Payload Strategy (C – Hybrid Event)',
        choice: 'Cân bằng giữa Event Notification và Event-Carried State Transfer (ECST)',
        keyRules: [
          'Self-contained đủ để Consumer xử lý mà không cần synchronous callback về Producer.',
          'Immutable, replayable, chỉ chứa dữ liệu nghiệp vụ cần thiết, hạn chế PII.',
        ],
        caveat: 'Không sao chép toàn bộ database record / aggregate một cách máy móc nếu không cần thiết.',
      },
      {
        code: 'Decision 13',
        group: 'schema_nats',
        title: 'NATS Stream & Subject Topology (C – Hybrid)',
        choice: 'Subject: events.<domain>.<aggregate>.<event-type> · Stream theo Operational Boundary',
        keyRules: [
          'Không ép 1 stream/domain: dùng chung Stream nếu tương đồng Retention, Throughput, Security, Lifecycle, Ownership; tách khi cần vận hành độc lập.',
          'Mỗi Stream phải định nghĩa đủ 9 thuộc tính: Owner, Subject filters, Retention, Storage, Replicas, Max msg size, Consumer permissions, Monitoring, Recovery.',
        ],
      },
      {
        code: 'Decision 14',
        group: 'consumer_lifecycle',
        title: 'Consumer Delivery & ACK',
        choice: 'AckExplicit — Chỉ ACK sau khi DB Transaction (Inbox + Business) COMMIT thành công',
        keyRules: [
          'Luồng chuẩn: Receive → Check Inbox → Begin Tx → Apply Business → Commit Tx → ACK.',
          'Nếu crash sau Commit nhưng trước ACK: JetStream redeliver và Inbox ngăn xử lý trùng.',
        ],
      },
      {
        code: 'Decision 15',
        group: 'consumer_lifecycle',
        title: 'Consumer Retry Strategy (B)',
        choice: 'Application Error Classification + JetStream Delivery Control (Nak / NakWithDelay / Term / MaxDeliver)',
        keyRules: [
          'Ứng dụng quyết định Retry, Delayed retry, Quarantine, Alert, Replay; JetStream quản lý delivery & ACK tracking.',
          'Ghi bền vào Quarantine một cách idempotent TRƯỚC khi gọi Term().',
        ],
        caveat: 'Term() KHÔNG tự đưa message vào DLQ; crash giữa Quarantine write và Term có thể tạo duplicate quarantine nên Quarantine phải idempotent.',
      },
      {
        code: 'Decision 16',
        group: 'consumer_lifecycle',
        title: 'Consumer Concurrency & Ordering (C)',
        choice: 'Partitioned / Key-based Concurrency theo key (aggregate_type, aggregate_id)',
        keyRules: [
          'Aggregate khác nhau chạy song song; cùng aggregate chạy tuần tự với stable partition mapping (Consistent / Rendezvous Hashing).',
          'Không dùng máy móc hash(key) % worker_count vì đổi số worker sẽ làm xáo trộn ánh xạ partition.',
        ],
        caveat: 'JetStream không có sẵn Kafka-like key partitioning; cần thiết kế ở application layer hoặc topology và lưu ý Hot Aggregate bottleneck.',
      },
      {
        code: 'Decision 17',
        group: 'consumer_lifecycle',
        title: 'Consumer Scaling & Partition Ownership (C)',
        choice: 'Dynamic Assignment + Lease-Based Ownership + Fencing Token tại State Boundary',
        keyRules: [
          'Dynamic partition assignment, Lease expiration, reclaim partition sau crash và reject stale owner writes bằng Fencing generation.',
          'Phân biệt rạch ròi: (1) Application Partition Ownership ≠ (2) JetStream Consumer Ownership.',
        ],
        caveat: 'Fencing phải kiểm tra tại resource/state boundary (không chỉ trong RAM) và Lease không thể thu hồi external side-effect đã gửi ra ngoài.',
      },
      {
        code: 'Decision 18',
        group: 'consumer_lifecycle',
        title: 'Consumer Inbox Storage & Retention (C)',
        choice: 'Hybrid Retention: Active Inbox + Archive/Partition + Business Idempotency Keys',
        keyRules: [
          'Inbox retention bắt buộc đồng bộ với Supported Replay Horizon (trừ khi có durable business idempotency layer lâu hơn).',
          'Ví dụ lỗi kinh điển: JetStream 30d + Archive Replay 90d nhưng Inbox chỉ giữ 30d → Replay ngày 60 gây duplicate!',
        ],
        caveat: 'ACK không phải tiêu chí duy nhất để xóa Inbox.',
      },
      {
        code: 'Decision 19',
        group: 'consumer_lifecycle',
        title: 'Outbox Cleanup Strategy (C)',
        choice: 'Time-Based Partitioning + Retention + Verified Archive (ưu tiên DROP thay vì massive DELETE)',
        keyRules: [
          'Partition Outbox theo thời gian để archive/drop gọn nhẹ, tránh massive DELETE gây bloat & vacuum lag.',
          'Bắt buộc xác thực integrity cho Archive và thiết kế sẵn quy trình Restore/Replay.',
        ],
        caveat: 'Tuyệt đối KHÔNG drop partition còn bản ghi unresolved (NEW, PROCESSING, FAILED); lưu ý giới hạn UNIQUE constraint trên PostgreSQL partitioned table.',
      },
    ],
    failureMatrices: [
      {
        title: '4.4 Publisher Failure Scenarios',
        subtitle: '5 điểm lỗi phía Polling Publisher',
        rows: [
          {
            failurePoint: 'Before claim commit',
            expectedResult: 'Transaction rollback → Event vẫn giữ nguyên trạng thái đủ điều kiện claim.',
          },
          {
            failurePoint: 'After claim commit, before publish',
            expectedResult: 'Lease (`locked_until`) hết hạn → Publisher khác reclaim an toàn với `claim_generation` mới.',
          },
          {
            failurePoint: 'Publish timeout',
            expectedResult: 'Trạng thái broker chưa xác định (outcome unknown) → Retry an toàn kèm cùng `Nats-Msg-Id`.',
          },
          {
            failurePoint: 'PubAck received, before PUBLISHED update',
            expectedResult: 'Có thể xảy ra Duplicate Publish sau khi hết Lease → chặn bởi `Nats-Msg-Id` & Consumer Inbox.',
          },
          {
            failurePoint: 'PUBLISHED update committed',
            expectedResult: 'Publisher coi như hoàn tất phát hành (lưu ý: chưa đồng nghĩa Consumer đã xong nghiệp vụ).',
          },
        ],
      },
      {
        title: '4.5 Consumer Failure Scenarios',
        subtitle: '5 điểm lỗi phía Business Consumer',
        rows: [
          {
            failurePoint: 'Before DB transaction',
            expectedResult: 'Chưa ACK → JetStream tự động redeliver sau `AckWait`.',
          },
          {
            failurePoint: 'During DB transaction',
            expectedResult: 'PostgreSQL rollback sạch cả Inbox lẫn Business Update → JetStream redeliver.',
          },
          {
            failurePoint: 'After DB commit, before ACK',
            expectedResult: 'JetStream redeliver → `processed_events ON CONFLICT DO NOTHING` chặn trùng side-effect.',
          },
          {
            failurePoint: 'After ACK',
            expectedResult: 'Hoàn tất luồng bình thường (`Consumer ACK` & `Business Completion` đều xong).',
          },
          {
            failurePoint: 'Quarantine write before Term()',
            expectedResult: 'Crash giữa chừng có thể tạo Duplicate Quarantine → bắt buộc thiết kế Quarantine write idempotent.',
          },
        ],
      },
    ],
  },

  caseStudies: [
    {
      id: 'cs_outbox_ecommerce',
      title: 'Flash Sale 11.11: Khách Đã Trả 12.9tr Nhưng Kho Không Có Đơn (Ghost Orders)',
      companyOrDomain: 'E-commerce · Flash Sale Checkout',
      scaleMetric: '120k đơn/giờ · 0 mất sự kiện',
      businessContext:
        'Trong khung giờ vàng Flash Sale 11.11, nền tảng TMĐT chốt trung bình 120.000 đơn/giờ với giá trị trung bình 12.900.000đ cho nhóm hàng điện tử. Khách hàng nhận màn hình "Đặt hàng thành công" ngay lập tức, nhưng hệ thống Kho và Đối tác giao vận vận hành trên 2 database độc lập.',
      businessStakes:
        '0.42% Ghost Order = ~500 khách/ngày bị treo đơn không giao, thất thoát ~6.4 tỷ GMV/tháng & bão đánh giá 1 sao.',
      visualKey: 'outbox_ecommerce_ghost',
      decisionRefs: ['D01', 'D04', 'D05', 'D06', 'D09', 'D14'],
      problem:
        'Khi chuyển từ monolith sang dịch vụ Order, Inventory và Shipping độc lập, cách gọi thẳng Broker sau `COMMIT` làm 0.42% đơn hàng giờ cao điểm đã tạo trong DB nhưng không bao giờ bắn sự kiện tới kho (mất đơn ngầm).',
      architecturalSolution:
        'Áp dụng Decision 01–14: ghi `orders` + `outbox_events` trong 1 PostgreSQL transaction; 4 Polling Publisher chạy `FOR UPDATE SKIP LOCKED` với Lease 30s + Fencing Token publish lên NATS JetStream (`events.order.order.*`); Inventory Consumer dùng bảng `processed_events` trước `AckExplicit`.',
      beforeAfterMetrics: [
        { metric: 'Đơn mất đồng bộ (Ghost Orders)', before: '0.42% (~500 đơn/ngày)', after: '0.00% (0 đơn mất)' },
        { metric: 'DB Pool Saturation lúc Broker lag', before: '98% (Timeout 503)', after: '16% (API vẫn mượt)' },
        { metric: 'Xử lý trùng kho khi Consumer restart', before: '18 ca / tuần', after: '0 ca (Inbox chặn)' },
      ],
      keyLessonsLearned: [
        'Tách Network I/O ra khỏi DB transaction giúp API đặt hàng vẫn nhận tiền & tạo đơn bình thường ngay cả khi NATS JetStream bảo trì 5 phút.',
        'Outbox chuyển sang `PUBLISHED` không đồng nghĩa kho đã giữ hàng — cần theo dõi cả độ trễ Consumer Lag trên dashboard vận hành.',
      ],
    },
    {
      id: 'cs_outbox_payment',
      title: 'Ví Điện Tử & Gia Hạn VIP: Chống Trừ Kép 2 × 199k Khi Replay Sự Cố Ngày 45',
      companyOrDomain: 'Fintech · Subscription Billing',
      scaleMetric: '2.5M thuê bao · Replay Horizon 90 ngày',
      businessContext:
        'Nền tảng nội dung số quản lý 2.5 triệu thuê bao tự động gia hạn gói VIP 199.000đ/tháng qua Ví điện tử. Dịch vụ Payment bắn sự kiện sang Subscription và gửi SMS biên lai. Sau sự cố đối soát sổ cái, đội vận hành cần Replay lại dữ liệu sự kiện ngày thứ 45 từ Archive.',
      businessStakes:
        'Trừ tiền hoặc cộng gói 2 lần gây bão ticket khiếu nại CSKH, phí phạt Chargeback từ cổng thanh toán & lệch sổ cái kế toán.',
      visualKey: 'outbox_payment_replay',
      decisionRefs: ['D05', 'D09', 'D18'],
      problem:
        'Dịch vụ thanh toán bắn sự kiện `events.payment.payment.succeeded` sang dịch vụ Subscription và Email/SMS Notification. Khi Consumer crash trước ACK và khi vận hành Replay sự kiện ngày thứ 45 từ Archive (đã quá TTL Inbox 30 ngày & NATS dedup 2 phút), khách hàng bị trừ kép / cộng dồn 2 chu kỳ gói.',
      architecturalSolution:
        'Áp dụng Decision 05 & 18 (Combined Idempotency + Hybrid Retention): gắn `Nats-Msg-Id: event_id` để khử trùng nóng trên JetStream, đồng bộ thời gian giữ bảng `processed_events` (partition theo tháng) khớp 90 ngày Replay Horizon kết hợp Business Idempotency Key (`invoice_id`).',
      beforeAfterMetrics: [
        { metric: 'Sự cố trừ tiền / gia hạn trùng lặp', before: '0.15% (~3.7k khách)', after: '0.00% (Chặn 100%)' },
        { metric: 'Chi phí dọn dẹp Outbox (100M dòng)', before: 'DELETE gây Vacuum lag 4h', after: 'DROP Partition < 50ms' },
        { metric: 'Thời gian phục hồi khi Replay Archive', before: 'Đối soát thủ công 6 giờ', after: 'Tự động Idempotent 12 phút' },
      ],
      keyLessonsLearned: [
        'Không bao giờ xóa Inbox sớm hơn Replay Horizon trừ khi có Business Idempotency Key (`invoice_id`) bền vững hơn.',
        'Dùng PostgreSQL Range Partitioning để detach/drop partition Outbox đã `PUBLISHED` thay vì chạy `DELETE` hàng loạt gây phình WAL & autovacuum.',
      ],
    },
    {
      id: 'cs_outbox_inventory_notif',
      title: 'Live Commerce Đa Kênh: 1 Sản Phẩm Lỗi Schema Làm Đóng Băng 10.000 Đơn Livestream',
      companyOrDomain: 'Omnichannel Retail · Live Commerce',
      scaleMetric: '40k events/s · Per-Aggregate Ordering',
      businessContext:
        'Trong phiên Mega Livestream có hàng trăm gian hàng phát sóng cùng lúc (Áo Khoác, Giày Sneaker, Ba Lô...), mọi thao tác chốt đơn phải cập nhật tồn kho đa kênh và bắn Push Notification xác nhận cho người mua trong vòng 2 giây.',
      businessStakes:
        '1 SKU lỗi định dạng từ gian hàng làm tắc hàng đợi chung khiến 10.000 khách mua sản phẩm khác không nhận được xác nhận & bỏ giỏ hàng.',
      visualKey: 'outbox_inventory_quarantine',
      decisionRefs: ['D10', 'D15', 'D16', 'D17'],
      problem:
        'Một sự kiện tồn kho sai định dạng schema (Poison Event ở SKU Giày Sneaker) bị JetStream redeliver liên tục vô hạn, làm tắc hoàn toàn worker cập nhật tồn kho và làm đóng băng luôn Push Notification của các gian hàng bình thường khác.',
      architecturalSolution:
        'Áp dụng Decision 10, 15 & 16: phân hoạch xử lý theo key `(aggregate_type, aggregate_id)` để SKU khác chạy song song; phân loại lỗi ở Consumer — lỗi transient dùng `NakWithDelay`, lỗi `INVALID_SCHEMA` ghi bền vào bảng `event_quarantine` (idempotent) rồi gọi `msg.term()` kèm cảnh báo vận hành.',
      beforeAfterMetrics: [
        { metric: 'Ảnh hưởng dây chuyền khi gặp Poison Event', before: 'Đóng băng 100% gian hàng', after: 'Cô lập đúng 1 SKU lỗi' },
        { metric: 'Dữ liệu đơn lỗi khi gọi Term()', before: 'Mất sạch payload', after: '100% lưu Quarantine + Audit' },
        { metric: 'Lỗi sai thứ tự cập nhật tồn kho', before: '32 ca / tháng', after: '0 ca (Sequence Check)' },
      ],
      keyLessonsLearned: [
        '`Term()` của JetStream không tự chuyển sang DLQ — bắt buộc ghi Durable Quarantine trước khi `Term()`.',
        'Không chia partition kiểu `hash(key) % worker_count` vì thay đổi số worker sẽ làm xáo trộn ánh xạ aggregate; cần consistent/rendezvous hashing + Lease ownership.',
      ],
    },
    {
      id: 'cs_outbox_counterexample_livestream',
      title: 'Counterexample Business: Đếm Lượt Xem & Thả Tim Livestream — Khi KHÔNG Nên Dùng Outbox',
      companyOrDomain: 'Counterexample · Live Analytics',
      scaleMetric: '500k clicks/phút · Chấp nhận mất < 0.1%',
      isCounterexample: true,
      businessContext:
        'Mỗi phiên Livestream bán hàng nhận 500.000 lượt thả tim và lượt xem/phút để hiển thị bộ đếm tương tác trực tiếp. Nếu mất 50–100 lượt tim khi mạng chập chờn, người dùng hoàn toàn không nhận ra và không phát sinh bất kỳ thiệt hại tài chính nào.',
      businessStakes:
        'Lạm dụng Transactional Outbox cho telemetry làm phình WAL PostgreSQL 150 GB/ngày, đội chi phí hạ tầng DB lên 3.2× hoàn toàn vô ích.',
      visualKey: 'outbox_counterexample_analytics',
      decisionRefs: ['Counterexample', 'D01', 'D18'],
      problem:
        'Đội ngũ áp dụng máy móc Transactional Outbox cho mọi event trong công ty, ghi từng cú click thả tim vào bảng `outbox_events` trên PostgreSQL chính → IOPS chạm trần, WAL phình cực nhanh, Polling Publisher tiêu tốn CPU và tranh chấp tài nguyên với bảng `orders` quan trọng.',
      architecturalSolution:
        'Áp dụng tư duy Senior Architect (Counterexample Rule): tách hoàn toàn dữ liệu **High-Volume Loss-Tolerant Telemetry** khỏi Transactional Outbox; bắn trực tiếp dạng Fire-and-Forget / Batch Ingestion sang NATS Core hoặc Analytics Stream (ClickHouse/Kafka) với chi phí thấp hơn 70%.',
      beforeAfterMetrics: [
        { metric: 'Chi phí PostgreSQL IOPS & WAL/tháng', before: '$4,800 (Phình 150GB/ngày)', after: '$1,450 (-70% chi phí DB)' },
        { metric: 'Độ trễ hiển thị tim trên Livestream', before: '280 ms (Chờ Polling)', after: '12 ms (Direct Stream)' },
        { metric: 'Ảnh hưởng tới bảng Orders lõi', before: 'Tranh chấp Disk I/O', after: 'Tách biệt hoàn toàn 0%' },
      ],
      keyLessonsLearned: [
        'Transactional Outbox chỉ dành cho dữ liệu nghiệp vụ **không được phép mất đồng bộ** (Order, Payment, Ledger, Inventory) — tuyệt đối không dùng cho Clickstream/Metrics.',
        'Một Senior Architect giỏi biết **khi nào KHÔNG dùng pattern** cũng quan trọng ngang với việc biết cách triển khai nó.',
      ],
    },
  ],

  glossary: [
    {
      id: 'gl_dual_write',
      term: 'Dual-Write Problem',
      category: 'Anti-Pattern',
      shortDefinition: 'Ghi đồng thời vào 2 hệ thống độc lập (PostgreSQL + Broker) không có giao dịch nguyên tử chung.',
      deepExplanation:
        'Nếu một trong hai lệnh thất bại hoặc process crash ở giữa, dữ liệu giữa Database và Downstream Services bị lệch vĩnh viễn mà không có cơ chế tự hồi phục.',
      commonPitfall: 'Cố gói lệnh gọi mạng sang Broker vào bên trong DB transaction để chữa Dual-Write — cách này làm cạn DB connection pool khi Broker chậm.',
    },
    {
      id: 'gl_skip_locked',
      term: 'FOR UPDATE SKIP LOCKED',
      category: 'Pattern',
      shortDefinition: 'Cơ chế khóa hàng PostgreSQL cho phép nhiều Polling Publisher claim các event khác nhau song song không chờ khóa.',
      deepExplanation:
        'Khi Publisher A đang khóa một batch Outbox để chuyển sang `PROCESSING`, Publisher B sẽ bỏ qua các dòng đang bị khóa đó và lấy ngay các dòng khả dụng tiếp theo, loại bỏ hiện tượng lock contention.',
      commonPitfall: 'Giữ transaction `FOR UPDATE SKIP LOCKED` mở suốt lúc gọi NATS thay vì commit lease ngắn rồi publish ở ngoài transaction.',
    },
    {
      id: 'gl_fencing_token',
      term: 'Lease & Fencing Token (claim_generation)',
      category: 'Pattern',
      shortDefinition: 'Cấp quyền tạm thời có hạn (`locked_until`) kèm số thế hệ tăng dần để chặn worker cũ (stale) ghi đè trạng thái.',
      deepExplanation:
        'Nếu Publisher-1 bị dừng GC lâu quá hạn Lease và Publisher-2 đã reclaim với `claim_generation = 2`, câu lệnh `UPDATE ... WHERE claim_generation = 1` của Publisher-1 sẽ bị PostgreSQL từ chối (`0 rows`).',
      commonPitfall: 'Tưởng rằng Fencing Token ngăn được mạng gửi trùng gói tin tới NATS — thực tế nó chỉ chặn ghi đè state tại resource boundary, còn duplicate network call phải chặn ở Broker/Inbox.',
    },
    {
      id: 'gl_nats_msg_id',
      term: 'Nats-Msg-Id & PubAck',
      category: 'Protocol',
      shortDefinition: 'Header định danh duy nhất gửi kèm khi publish lên JetStream để kích hoạt dedup trong cửa sổ cấu hình và nhận xác nhận lưu bền `PubAck`.',
      deepExplanation:
        'JetStream lưu vết `Nats-Msg-Id` trong deduplication window (mặc định 2 phút) và trả `PubAck` có cờ `duplicate: true` nếu nhận trùng, giúp giảm rác khi Publisher retry sau crash.',
      commonPitfall: 'Nhầm lẫn rằng NATS dedup window đảm bảo end-to-end exactly-once và bỏ qua bảng Consumer Inbox.',
    },
    {
      id: 'gl_consumer_inbox',
      term: 'Consumer Inbox (processed_events)',
      category: 'Data Structure',
      shortDefinition: 'Bảng lưu `event_id` đã xử lý có Unique Constraint, commit chung 1 ACID transaction với Business Update của Consumer.',
      deepExplanation:
        'Bằng lệnh `INSERT INTO processed_events ... ON CONFLICT DO NOTHING`, Consumer phát hiện ngay sự kiện gửi lại (redelivery hoặc replay) và bỏ qua side-effect nghiệp vụ trước khi gửi `AckExplicit`.',
      commonPitfall: 'Xóa dữ liệu Inbox sớm hơn Replay Horizon (ví dụ giữ Inbox 30 ngày nhưng Replay từ Archive ngày thứ 60) gây xử lý trùng.',
    },
    {
      id: 'gl_ack_term_quarantine',
      term: 'AckExplicit · NakWithDelay · Term() + Quarantine',
      category: 'Protocol',
      shortDefinition: 'Bộ tín hiệu điều khiển phân phối của JetStream phối hợp với phân loại lỗi ở tầng ứng dụng.',
      deepExplanation:
        '`AckExplicit` chỉ gửi sau khi DB commit; `NakWithDelay` lùi lịch retry cho lỗi tạm thời hoặc sequence gap; còn `Term()` dừng vĩnh viễn việc redeliver — bắt buộc phải ghi bền vào bảng Quarantine trước khi gọi `Term()`.',
      commonPitfall: 'Gọi `msg.term()` mà tưởng JetStream tự động chuyển message sang Dead-Letter Queue (DLQ).',
    },
    {
      id: 'gl_head_of_line',
      term: 'Per-Aggregate Head-of-Line Ordering',
      category: 'Pattern',
      shortDefinition: 'Chỉ claim và áp dụng sự kiện đứng đầu chuỗi theo `aggregate_version` của mỗi aggregate để giữ đúng thứ tự nhân quả.',
      deepExplanation:
        'Các aggregate khác nhau chạy song song hoàn toàn, nhưng trong cùng 1 aggregate, event v2 không được xử lý trước v1; Consumer kiểm tra sequence gap và không âm thầm bỏ qua lỗ hổng phiên bản.',
      commonPitfall: 'Dùng chung `aggregate_version` cho Consumer chỉ subscribe 1 tập con event type dẫn tới false gap (cần cân nhắc consumer-visible sequence).',
    },
    {
      id: 'gl_partition_cleanup',
      term: 'Outbox Time Partitioning & Safe Drop',
      category: 'Data Structure',
      shortDefinition: 'Phân vùng bảng Outbox theo thời gian để Archive và `DROP PARTITION` gọn nhẹ thay vì `DELETE` hàng triệu dòng.',
      deepExplanation:
        'Tránh phình bảng (table bloat) và bão autovacuum trên PostgreSQL. Chỉ được phép detach/drop một partition sau khi xác nhận không còn bản ghi `NEW`, `PROCESSING`, `FAILED` chưa hoàn tất và Archive đã qua bước kiểm tra toàn vẹn.',
      commonPitfall: 'Drop partition theo lịch mù quáng khi vẫn còn bản ghi lỗi `FAILED` đang chờ vận hành xử lý.',
    },
    {
      id: 'gl_mongodb_change_streams',
      term: 'MongoDB Change Streams & Resume Token (Decision 03)',
      category: 'Protocol',
      shortDefinition: 'Cơ chế theo dõi luồng thay đổi dữ liệu trên MongoDB Replica Set / Sharded Cluster dùng đối chiếu với PostgreSQL Outbox.',
      deepExplanation:
        'Trong phạm vi Hybrid Database Scope, MongoDB sử dụng multi-document transaction (có ràng buộc trên Replica Set / Sharded Cluster) kết hợp Change Streams và Resume Token thay vì khóa hàng `FOR UPDATE SKIP LOCKED` như PostgreSQL.',
      commonPitfall: 'Mặc định bê nguyên thiết kế transaction và locking semantics của PostgreSQL áp sang MongoDB hoặc NoSQL khác.',
    },
    {
      id: 'gl_hybrid_payload',
      term: 'Hybrid Event Payload (Decision 11 & 12)',
      category: 'Pattern',
      shortDefinition: 'Cân bằng giữa Event Notification và Event-Carried State Transfer: đủ self-contained, immutable, ít PII và có `event_version` riêng.',
      deepExplanation:
        'Consumer không phải gọi synchronous callback ngược về Producer để lấy trường cốt lõi, nhưng cũng không sao chép toàn bộ bản ghi DB vào event. Tiến hóa tương thích ngược bằng `event_type` + `event_version` trước khi cần Schema Registry ở quy mô lớn.',
      commonPitfall: 'Đánh đồng `event_version` (phiên bản schema) với `aggregate_version` (thứ tự trạng thái) hoặc nhồi toàn bộ PII vào payload không thể sửa đổi.',
    },
    {
      id: 'gl_partition_ownership',
      term: 'Application Partition Ownership vs JetStream Consumer Ownership',
      category: 'Pattern',
      shortDefinition: 'Hai lớp quyền sở hữu khác biệt khi scale Consumer theo key `(aggregate_type, aggregate_id)` (Decision 16 & 17).',
      deepExplanation:
        'JetStream không tự cung cấp Kafka-like key partitioning. Khi scale ngang bằng Consistent/Rendezvous Hashing kết hợp Dynamic Lease Ownership, phải kiểm tra Fencing generation ngay tại resource/state boundary (không chỉ trong RAM Consumer).',
      commonPitfall: 'Dùng `hash(key) % worker_count` làm đảo ánh xạ partition khi thêm/bớt node, hoặc tưởng tạo JetStream Consumer là tự động có application partition assignment.',
    },
    {
      id: 'gl_error_classification',
      term: '5-Class Error Matrix (Decision 07)',
      category: 'Pattern',
      shortDefinition: 'Phân tách 5 nhóm lỗi để quyết định Retry, Business Handling hay Quarantine độc lập giữa Publisher và Consumer.',
      deepExplanation:
        'Gồm: (1) Transient system error → Retry với Exponential Backoff + Jitter, (2) Permanent system error → Quarantine/Alert, (3) Business-specific error → xử lý theo luật nghiệp vụ, (4) Invalid schema → Quarantine ngay, (5) Unknown error → Bounded retry rồi Quarantine.',
      commonPitfall: 'Cho rằng cấu hình `MaxDeliver` trên JetStream là đã hoàn thiện quy trình DLQ và Replay có kiểm soát.',
    },
    {
      id: 'gl_wal',
      term: 'WAL (Write-Ahead Log · Logical Decoding · Replication Slot)',
      category: 'Data Structure',
      shortDefinition: 'Nhật ký ghi tuần tự xuống đĩa trước khi sửa data page của PostgreSQL — nền tảng cho độ bền ACID và cơ chế CDC/Debezium.',
      deepExplanation:
        'Mọi thay đổi trên PostgreSQL đều được ghi vào WAL trước để phục hồi sau crash. Các hệ thống CDC (như Debezium) gắn một Logical Replication Slot để đọc dòng thay đổi từ WAL gần realtime (< 20 ms) thay vì chạy câu lệnh polling định kỳ (Decision 02).',
      commonPitfall: 'WAL Bloat: nếu Debezium connector chết hoặc tụt quá xa mà không giám sát Replication Slot retention, PostgreSQL không thể xóa các file WAL cũ và có thể làm đầy 100% ổ đĩa máy chủ Primary!',
    },
    {
      id: 'gl_replay_horizon',
      term: 'Replay & Replay Horizon (Controlled Replay / Archive Restore)',
      category: 'Pattern',
      shortDefinition: 'Quy trình phát lại các sự kiện lịch sử từ JetStream hoặc Archive để sửa lỗi, phục hồi sau sự cố hoặc nạp dữ liệu cho dịch vụ mới.',
      deepExplanation:
        'Replay Horizon là khoảng thời gian tối đa hệ thống cho phép phát lại sự kiện quá khứ (ví dụ: JetStream giữ 30 ngày, Archive lạnh giữ 90 ngày → Replay Horizon = 90 ngày). Theo Decision 18 & Principle #13, tuổi thọ bảng Consumer Inbox (hoặc Business Idempotency Key) bắt buộc phải ≥ Replay Horizon.',
      commonPitfall: 'Giữ Inbox chỉ 30 ngày nhưng vận hành chạy Replay sự kiện ngày thứ 60 từ Archive → `processed_events` không còn bản ghi cũ nên Consumer xử lý trùng (trừ tiền/gia hạn 2 lần)!',
    },
    {
      id: 'gl_quarantine_dlq',
      term: 'Quarantine vs DLQ (Durable Idempotent Quarantine)',
      category: 'Pattern',
      shortDefinition: 'Kho cách ly bền vững do tầng ứng dụng thiết kế để lưu trữ sự kiện lỗi vĩnh viễn / Poison Event kèm metadata lỗi và lịch sử retry trước khi `Term()`.',
      deepExplanation:
        'Khác với niềm tin phổ biến, `MaxDeliver` và `msg.term()` của NATS JetStream chỉ dừng gửi lại message chứ KHÔNG tự tạo Dead-Letter Queue (Decision 07 & 15). Ứng dụng phải ghi bản ghi vào bảng/stream `event_quarantine` (idempotent bằng `ON CONFLICT DO NOTHING`) TRƯỚC khi gọi `Term()`, đồng thời hỗ trợ operator audit & re-drive có phân quyền.',
      commonPitfall: 'Gọi `msg.term()` trước khi ghi Quarantine (mất vĩnh viễn dữ liệu) hoặc quên làm Quarantine write idempotent khi process crash giữa hai bước.',
    },
    {
      id: 'gl_at_least_once',
      term: 'At-Least-Once Delivery vs Exactly-Once Myth & State Separation',
      category: 'Protocol',
      shortDefinition: 'Cam kết sự kiện được giao ít nhất 1 lần (chấp nhận trùng lặp) kết hợp Idempotent Consumer — không ảo tưởng end-to-end exactly-once (Decision 04).',
      deepExplanation:
        'Vì mọi cuộc gọi mạng đều có cửa sổ không xác định (crash sau PubAck, crash trước ACK, timeout), duplicate là tất yếu. Phải tách bạch 3 mốc trạng thái độc lập: `Outbox PUBLISHED` (Broker đã trả `PubAck`) ≠ `Consumer ACK` (Consumer đã báo nhận) ≠ `Business Completion` (Nghiệp vụ đích đã commit).',
      commonPitfall: 'Đánh đồng `Outbox PUBLISHED` với việc nghiệp vụ phía sau đã hoàn tất, hoặc tin rằng bật `Nats-Msg-Id` là đạt end-to-end exactly-once.',
    },
  ],

  roadmap: [
    {
      levelNumber: 1,
      levelName: 'Stage 1 · Fundamentals & Architecture Design (30–40%)',
      targetRole: 'Backend Engineer (Mid)',
      badge: 'Decisions 01–08 · Không bắt buộc code ngay',
      objectives: [
        'Hiểu sâu tại sao cần Transactional Outbox, cơ chế nguyên tử cục bộ, Pros/Cons, Trade-offs và so sánh Polling Publisher vs CDC/Debezium (WAL, logical decoding, replication slots, WAL growth) cùng MongoDB Change Streams (Decision 01–03).',
        'Phân biệt chính xác 3 trạng thái độc lập: `Outbox PUBLISHED` (có `PubAck`) ≠ `Consumer ACK` ≠ `Business Completion`, cam kết `At-least-once + Idempotent Consumer` và 4 lớp chống trùng (Decision 04–06).',
        'Nắm chắc 5 nhóm phân loại lỗi độc lập giữa Publisher & Consumer, `FOR UPDATE SKIP LOCKED` + Lease + Fencing Token (không cần Redis lock ở baseline) và không giữ DB Tx khi gọi NATS (Decision 07–08).',
        'Nhận diện rạch ròi Counterexamples: khi nào KHÔNG nên dùng Outbox (Telemetry chấp nhận mất, Modular Monolith chung 1 DB).',
      ],
      interviewChallenge: {
        question:
          'Tại sao không gọi `nats.publish()` ngay bên trong `BEGIN..COMMIT` của PostgreSQL cho đỡ phải viết Polling Publisher? Và nếu đã bật `Nats-Msg-Id` thì có cần bảng Consumer Inbox nữa không?',
        seniorAnswerKey:
          'Gọi mạng trong DB transaction sẽ giữ connection & row lock suốt thời gian chờ Broker — khi NATS chậm sẽ làm cạn connection pool và sập API chính. `Nats-Msg-Id` chỉ khử trùng trong cửa sổ thời gian ngắn trên broker; khi Consumer crash trước ACK hoặc Replay dữ liệu cũ hơn dedup window, chỉ bảng Consumer Inbox commit chung transaction nghiệp vụ mới bảo vệ được side-effect.',
      },
    },
    {
      levelNumber: 2,
      levelName: 'Stage 2 · Project-Based Architecture Application (60–70%)',
      targetRole: 'Senior Backend Engineer',
      badge: 'Decisions 09–17 · Thiết kế luồng & Failure Handling',
      objectives: [
        'Thiết kế Ordering theo mô hình A+B+D: Per-aggregate serialization + PostgreSQL head-of-line claiming + Consumer sequence validation (không bỏ qua gap, hiểu false gap khi subscribe subset event & caveat khi 1 version có nhiều event) (Decision 09–10).',
        'Thiết kế Hybrid Schema Evolution (`event_type`, `event_version` tách biệt `aggregate_version`, Schema Registry khi mở rộng), Hybrid Event Payload (tự đủ, immutable, ít PII) và NATS Subject/Stream Topology theo Operational Boundary (Decision 11–13).',
        'Thiết kế Consumer `AckExplicit` sau commit, `NakWithDelay`, Durable Quarantine idempotent TRƯỚC `Term()`, cùng Partitioned Consumer Concurrency `(aggregate_type, aggregate_id)` dùng Consistent/Rendezvous Hashing & Dynamic Lease Ownership (Decision 14–17).',
        'Phân biệt chính xác Application Partition Ownership ≠ JetStream Consumer Ownership và kiểm tra Fencing tại resource/state boundary (không chỉ trong memory).',
      ],
      interviewChallenge: {
        question:
          'Nếu Publisher-1 bị treo GC 40 giây (quá Lease 30s) nên Publisher-2 đã reclaim và publish xong. Khi Publisher-1 tỉnh dậy gửi tiếp gói publish và chạy `UPDATE PUBLISHED`, hệ thống tự bảo vệ ở từng lớp như thế nào?',
        seniorAnswerKey:
          'Fencing Token (`claim_generation`) chặn Publisher-1 ghi đè trạng thái Outbox trên PostgreSQL (`WHERE claim_generation = 1` trả 0 dòng). Tuy nhiên Fencing không thu hồi được gói mạng đã bắn đi: gói trùng từ Publisher-1 sẽ bị chặn ở lớp 1 bởi `Nats-Msg-Id` trên JetStream (trong dedup window) và bị chặn tuyệt đối ở lớp 2 bởi `INSERT INTO processed_events ON CONFLICT DO NOTHING` tại Consumer.',
      },
    },
    {
      levelNumber: 3,
      levelName: 'Stage 3 · Cross-Project Engineering Experience (100%)',
      targetRole: 'Lead / Staff Engineer',
      badge: 'Decisions 18–19 · Đa Domain, Retention & Pitfalls',
      objectives: [
        'Đồng bộ Hybrid Inbox Retention với Supported Replay Horizon (tránh bẫy JetStream 30d + Archive 90d nhưng Inbox chỉ giữ 30d) và hiểu rằng ACK không phải tiêu chí duy nhất để xóa Inbox (Decision 18).',
        'Thiết kế Time-Based Partitioning cho Outbox, kiểm tra 0 bản ghi unresolved (`NEW`/`PROCESSING`/`FAILED`), xác thực tính toàn vẹn Archive và dùng `DROP PARTITION` thay massive `DELETE` (Decision 19).',
        'Tổng kết mẫu tái sử dụng xuyên suốt 6 domain (E-commerce Order, Payment/Subscription, Notification/Email, Inventory, HR/ATS workflow, Cross-system Data Sync) kèm ma trận quyết định khi nào nên / không nên dùng.',
        'Đánh giá đầy đủ 5 điểm lỗi Publisher (Section 4.4) và 5 điểm lỗi Consumer (Section 4.5) để xây dựng production runbook không lỗ hổng.',
      ],
      interviewChallenge: {
        question:
          'JetStream giữ message 30 ngày, hệ thống có Archive để Replay tối đa 90 ngày, nhưng bảng Consumer Inbox chỉ giữ 30 ngày rồi dọn. Rủi ro chết người nào sẽ xảy ra?',
        seniorAnswerKey:
          'Khi vận hành cần Replay lại sự kiện từ ngày thứ 60 trong Archive, `event_id` đó đã bị xóa khỏi bảng `processed_events` (chỉ giữ 30 ngày). Consumer tưởng là event mới và áp dụng side-effect lần thứ 2! Phải giữ Active/Partitioned Inbox khớp 90 ngày Replay Horizon hoặc bảo vệ bằng Business Idempotency Key lưu vĩnh viễn.',
      },
    },
    {
      levelNumber: 4,
      levelName: 'Remaining Grilling Roadmap · Topics 20–32 (NOT STARTED)',
      targetRole: 'Principal Systems Architect',
      badge: 'Chưa chốt · Không tự động xem là APPROVED',
      objectives: [
        'Topic 20 (Khuyến nghị tiếp theo) – Outbox Schema & Indexes: 1 hay nhiều event trên mỗi Aggregate Version? Cần `event_ordinal`? Chọn UUIDv7/ULID/BIGINT & xử lý giới hạn UNIQUE trên PostgreSQL partitioned table.',
        'Topics 21–26 – Deep Tuning: Producer Tx Boundary (21), Publisher Runtime Config (22), JetStream Stream `Limits`/`WorkQueue`/`Interest` (23), Consumer Pull/Push & `MaxAckPending` (24), Partition Store & Rebalance (25), Consumer-Visible Sequence & Reconciliation (26).',
        'Topics 27–32 – Production Ops: DLQ/Quarantine Audit & Re-drive (27), Partition Detach/Drop & Archive Integrity (28), Observability & SLO Alerts (29), NATS Account Isolation/TLS/PII (30), Cross-System PG + JetStream DR (31), Architecture Boundaries vs Event Sourcing/Job Queue (32).',
      ],
      interviewChallenge: {
        question:
          'Câu hỏi Grilling mở đầu Topic 20: Với bảng Outbox, hệ thống có đảm bảo mỗi Aggregate Version chỉ phát sinh đúng 1 event, hay một business transaction có thể phát sinh nhiều event cho cùng 1 Aggregate Version? (A: Chỉ 1 · B: Nhiều event · C: Tùy domain, hỗ trợ cả hai)',
        seniorAnswerKey:
          'Đây là câu hỏi thiết kế đang mở (NOT STARTED — không tự chọn trước khi đội ngũ xác nhận). Nếu chọn A có thể dùng `UNIQUE(aggregate_type, aggregate_id, aggregate_version)` (kèm partition key); nếu chọn B hoặc C bắt buộc bổ sung `event_ordinal` / `aggregate_event_sequence` để tránh vi phạm khóa duy nhất và giữ đúng thứ tự phát sinh trong cùng transaction.',
      },
    },
  ],

  implementationPlan: [
    {
      phaseNumber: 1,
      title: 'Foundation & Atomic Producer Write',
      duration: 'Phase 1 · Tuần 1',
      decisionsCovered: ['D01', 'D03', 'D06', 'D11', 'D12'],
      deliverables: [
        'Tạo bảng `outbox_events` (đủ 15 trường metadata chuẩn D06 + `claim_generation`) kèm partial index cho trạng thái chưa `PUBLISHED`.',
        'Refactor API nghiệp vụ (Order / Payment / Inventory) để cập nhật bảng nghiệp vụ và chèn Outbox trong đúng 1 PostgreSQL ACID transaction.',
        'Chuẩn hóa Hybrid Event Payload (self-contained, immutable, ít PII) và tách bạch 3 định danh `event_id`, `aggregate_version`, `event_version`.',
      ],
      exitCriteria: [
        'Test kill API giữa chừng chứng minh 0 Dual-Write (DB rollback kéo theo Outbox rollback 100%).',
        'Không có bất kỳ lệnh gọi mạng nào tới Broker nằm trong khối `BEGIN..COMMIT`.',
      ],
      keyRisk: 'Nhầm lẫn `aggregate_version` với `event_version` hoặc nhồi toàn bộ cột bảng DB/PII vào payload bất biến.',
    },
    {
      phaseNumber: 2,
      title: 'Decoupled Polling Publisher & JetStream Topology',
      duration: 'Phase 2 · Tuần 2',
      decisionsCovered: ['D02', 'D07', 'D08', 'D13'],
      deliverables: [
        'Dựng NATS JetStream theo Operational Boundary với quy ước subject `events.<domain>.<aggregate>.<event-type>` và định nghĩa đủ 9 thuộc tính Stream.',
        'Triển khai Polling Publisher dùng `FOR UPDATE SKIP LOCKED`, Lease ngắn (`locked_until`), COMMIT trước khi gọi NATS (publish ngoài DB Tx) và không cần Redis lock.',
        'Gắn `Nats-Msg-Id: event_id`, cập nhật `PUBLISHED` kèm kiểm tra Fencing Token (`claim_generation`), và cấu hình Exponential Backoff + Jitter cho retry phía Publisher.',
      ],
      exitCriteria: [
        'Tắt NATS JetStream 5 phút nhưng PostgreSQL Connection Pool của API chính vẫn ổn định `< 20%`.',
        'Diễn tập stale worker hết Lease bị PostgreSQL từ chối ghi đè (`UPDATE 0` nhờ `claim_generation`).',
      ],
      keyRisk: 'Mở transaction `FOR UPDATE SKIP LOCKED` xuyên suốt thời gian chờ `js.publish()` làm kẹt DB pool khi Broker chậm.',
    },
    {
      phaseNumber: 3,
      title: 'Idempotent Consumer, Ordering & Durable Quarantine',
      duration: 'Phase 3 · Tuần 3',
      decisionsCovered: ['D04', 'D05', 'D09', 'D10', 'D14', 'D15'],
      deliverables: [
        'Tạo bảng `processed_events` (`UNIQUE event_id`) commit nguyên tử cùng bảng nghiệp vụ đích trước khi gửi `AckExplicit`.',
        'Cài đặt Head-of-line claiming & Consumer sequence validation: phát hiện thiếu `aggregate_version` trả `NakWithDelay`, không âm thầm bỏ qua gap.',
        'Triển khai bộ phân loại 5 nhóm lỗi (D07) và bảng `event_quarantine` (idempotent) ghi bền TRƯỚC khi gọi `msg.term()` cho Poison Event.',
      ],
      exitCriteria: [
        'Mô phỏng Consumer crash sau DB Commit nhưng trước `msg.ack()` → redelivery bị Inbox chặn 100%, 0 side-effect kép.',
        'Bắn Poison Event (`INVALID_SCHEMA`) → lưu đầy đủ vào `event_quarantine`, gọi `Term()` mở tắc mà không mất dữ liệu.',
      ],
      keyRisk: 'Gọi `msg.term()` mà không ghi Durable Quarantine trước (mất trắng dữ liệu lỗi) hoặc ACK trước khi DB commit.',
    },
    {
      phaseNumber: 4,
      title: 'Scale Partitioning, Retention, Archive & Replay Drill',
      duration: 'Phase 4 · Tuần 4+',
      decisionsCovered: ['D16', 'D17', 'D18', 'D19'],
      deliverables: [
        'Scale Consumer theo key `(aggregate_type, aggregate_id)` bằng Consistent/Rendezvous Hashing + Dynamic Lease Ownership (kiểm tra Fencing tại state boundary).',
        'Thiết lập Time-Based Partitioning cho Outbox & Inbox, đồng bộ Inbox Retention ≥ Supported Replay Horizon (kèm Business Idempotency Key).',
        'Xây dựng quy trình Archive có kiểm tra toàn vẹn (integrity check), kiểm tra 0 dòng unresolved trước `DROP PARTITION`, và mở rộng grilling Topics 20–32.',
      ],
      exitCriteria: [
        'Diễn tập Replay sự kiện cũ (ví dụ ngày thứ 60 từ Archive) tạo 0 bản ghi trùng lặp ở Consumer.',
        'Dọn 1 partition Outbox hoàn tất bằng `DROP PARTITION` trong `< 50 ms`, không gây autovacuum lag.',
      ],
      keyRisk: 'Dùng `hash(key) % worker_count` khi scale worker, giữ Inbox ngắn hơn Replay Horizon, hoặc drop partition còn dòng `FAILED`.',
    },
  ],

  codeLab: [
    {
      id: 'cl_outbox_sql',
      title: 'Atomic Outbox Write & SKIP LOCKED Claim',
      language: 'sql',
      filename: 'outbox_claim.sql',
      description: 'Claim head-of-line theo từng aggregate và tăng Fencing Token trong short transaction.',
      code: `WITH head_of_line AS (
  SELECT DISTINCT ON (aggregate_type, aggregate_id) created_at, id
  FROM outbox_events
  WHERE status IN ('NEW', 'FAILED') AND next_retry_at <= NOW()
  ORDER BY aggregate_type, aggregate_id, aggregate_version ASC
)
UPDATE outbox_events o
SET status = 'PROCESSING',
    locked_by = $1,
    locked_until = NOW() + INTERVAL '30 seconds',
    claim_generation = o.claim_generation + 1
FROM (
  SELECT o2.created_at, o2.id
  FROM outbox_events o2
  JOIN head_of_line h ON o2.created_at = h.created_at AND o2.id = h.id
  WHERE o2.locked_until IS NULL OR o2.locked_until < NOW()
  LIMIT 50 FOR UPDATE OF o2 SKIP LOCKED
) picked
WHERE o.created_at = picked.created_at AND o.id = picked.id
RETURNING o.*;`,
    },
    {
      id: 'cl_outbox_inbox',
      title: 'Idempotent Consumer Inbox + Post-Commit AckExplicit',
      language: 'typescript',
      filename: 'consumer_inbox.ts',
      description: 'Commit nguyên tử `processed_events` + Business State rồi mới gửi `msg.ack()`.',
      code: `await client.query('BEGIN');
const inserted = await client.query(
  \`INSERT INTO processed_events (event_id, processed_at)
   VALUES ($1, NOW()) ON CONFLICT (event_id) DO NOTHING RETURNING event_id\`,
  [evt.event_id]
);
if (inserted.rowCount === 1) {
  await applyBusinessMutation(client, evt);
}
await client.query('COMMIT');
msg.ack(); // Chỉ ACK sau khi DB COMMIT thành công!`,
    },
  ],

  quizzes: [
    {
      id: 'q_outbox_1',
      question:
        'Vì sao Polling Publisher bắt buộc phải COMMIT transaction Claim trên PostgreSQL TRƯỚC khi gọi `js.publish()` sang NATS JetStream?',
      scenarioContext: 'Decision 08 & Principle #4 — Publisher Concurrency Control',
      options: [
        {
          id: 'a',
          text: 'Vì NATS JetStream từ chối kết nối nếu PostgreSQL đang mở transaction.',
          isCorrect: false,
          explanation: 'NATS không hề biết trạng thái transaction của PostgreSQL.',
        },
        {
          id: 'b',
          text: 'Để không giữ DB connection và row lock suốt thời gian chờ network I/O, tránh làm cạn connection pool khi Broker chậm hoặc rớt mạng.',
          isCorrect: true,
          explanation:
            'Chính xác! Transaction Claim chỉ mất ~1–2 ms; tách network I/O ra ngoài bảo vệ hoàn toàn sức khỏe của PostgreSQL Primary.',
        },
        {
          id: 'c',
          text: 'Để đảm bảo end-to-end exactly-once mà không cần Consumer Inbox.',
          isCorrect: false,
          explanation:
            'Tách publish ra ngoài thậm chí vẫn có cửa sổ crash sau PubAck tạo duplicate publish — đó là lý do cần At-least-once + Idempotent Consumer.',
        },
      ],
    },
    {
      id: 'q_outbox_2',
      question:
        'Bản ghi Outbox vừa được cập nhật sang trạng thái `PUBLISHED`. Kết luận nào sau đây là CHÍNH XÁC nhất?',
      scenarioContext: 'Section 2.3 & Decision 06 — Phân biệt trạng thái',
      options: [
        {
          id: 'a',
          text: 'Consumer đã xử lý xong nghiệp vụ và cập nhật database đích thành công.',
          isCorrect: false,
          explanation: 'Sai! `PUBLISHED` chỉ nói về phía Broker, hoàn toàn chưa phản ánh trạng thái Consumer.',
        },
        {
          id: 'b',
          text: 'NATS JetStream đã xác nhận lưu bền message bằng `PubAck`; Consumer có thể vẫn chưa nhận hoặc đang xử lý.',
          isCorrect: true,
          explanation:
            'Chính xác! Phải tách bạch 3 trạng thái: `Outbox PUBLISHED` ≠ `Consumer ACK` ≠ `Business Completion`.',
        },
        {
          id: 'c',
          text: 'Có thể xóa ngay bảng Consumer Inbox của sự kiện này.',
          isCorrect: false,
          explanation: 'Sai! Inbox retention phải bám theo Replay Horizon (Decision 18), không bám theo trạng thái Outbox hay ACK.',
        },
      ],
    },
    {
      id: 'q_outbox_3',
      question:
        'Khi Consumer gặp một Poison Event bị lỗi `INVALID_SCHEMA` vĩnh viễn trên NATS JetStream, trình tự xử lý an toàn nhất là gì?',
      scenarioContext: 'Decision 15 — Error Classification, Quarantine & Term()',
      options: [
        {
          id: 'a',
          text: 'Gọi ngay `msg.term()` để JetStream tự động chuyển message sang Dead-Letter Queue mặc định.',
          isCorrect: false,
          explanation:
            'Bẫy kinh điển! `Term()` của JetStream KHÔNG tự động đẩy message vào DLQ — gọi trần sẽ làm mất vĩnh viễn sự kiện lỗi.',
        },
        {
          id: 'b',
          text: 'Ghi bản ghi vào bảng/stream Quarantine một cách durable & idempotent TRƯỚC, sau đó mới gọi `msg.term()` và bắn cảnh báo.',
          isCorrect: true,
          explanation:
            'Chính xác! Nếu crash giữa lúc ghi Quarantine và gọi `Term()`, tính idempotent của Quarantine đảm bảo không tạo bản ghi rác trùng lặp.',
        },
        {
          id: 'c',
          text: 'Gọi `msg.ack()` để bỏ qua âm thầm cho khỏi tắc hàng đợi.',
          isCorrect: false,
          explanation: 'Bỏ qua âm thầm vi phạm Principle #11 & #12 và làm mất dấu sự cố nghiệp vụ.',
        },
      ],
    },
    {
      id: 'q_outbox_4',
      question:
        'Tại sao trong Decision 18, việc đặt Inbox Retention = 30 ngày trong khi hệ thống hỗ trợ Replay Archive 90 ngày là một lỗ hổng nghiêm trọng?',
      scenarioContext: 'Decision 18 & Principle #13 — Hybrid Inbox Retention',
      options: [
        {
          id: 'a',
          text: 'Vì PostgreSQL sẽ từ chối chạy câu lệnh `ON CONFLICT` sau 30 ngày.',
          isCorrect: false,
          explanation: 'PostgreSQL không có giới hạn thời gian như vậy.',
        },
        {
          id: 'b',
          text: 'Vì nếu Replay sự kiện từ ngày thứ 60, `event_id` không còn trong Inbox nên Consumer sẽ xử lý trùng side-effect nghiệp vụ (nếu thiếu Business Idempotency Key bền vững hơn).',
          isCorrect: true,
          explanation:
            'Chính xác! Tuổi thọ của lớp khử trùng phải lớn hơn hoặc bằng Supported Replay Horizon.',
        },
        {
          id: 'c',
          text: 'Vì NATS JetStream bắt buộc Retention phải bằng đúng 90 ngày.',
          isCorrect: false,
          explanation: 'JetStream có thể giữ ngắn hơn (30 ngày) nếu Archive ngoài lo phần 90 ngày — điều bắt buộc là lớp khử trùng ở đích phải phủ hết 90 ngày đó.',
        },
      ],
    },
    {
      id: 'q_outbox_5',
      question:
        'Trong trường hợp nào sau đây KHÔNG NÊN áp dụng Transactional Outbox + NATS JetStream (Counterexample)?',
      scenarioContext: 'Section 1.3 & Decision 32 — Architecture Boundaries',
      options: [
        {
          id: 'a',
          text: 'Hệ thống E-commerce cần đồng bộ tạo Đơn hàng sang dịch vụ Tồn kho và Giao vận chạy trên DB riêng.',
          isCorrect: false,
          explanation: 'Đây chính là use-case kinh điển cần Transactional Outbox.',
        },
        {
          id: 'b',
          text: 'Ghi nhận lượt xem trang (page-view analytics) chấp nhận mất 0.1% log, hoặc Modular Monolith mọi nghiệp vụ nằm gọn trong cùng 1 PostgreSQL DB.',
          isCorrect: true,
          explanation:
            'Chính xác! Không bao giờ tự rước thêm độ phức tạp Outbox/Broker khi bài toán chấp nhận mất dữ liệu nhẹ hoặc có thể giải quyết ngay trong 1 ACID transaction cục bộ.',
        },
        {
          id: 'c',
          text: 'Dịch vụ Thanh toán cần báo cho dịch vụ Subscription gia hạn gói thuê bao một cách tin cậy.',
          isCorrect: false,
          explanation: 'Thanh toán & Subscription đòi hỏi không mất sự kiện và chống gia hạn trùng — rất phù hợp với Outbox + Inbox.',
        },
      ],
    },
    {
      id: 'q_outbox_6',
      question:
        'Khi mở rộng Consumer theo key `(aggregate_type, aggregate_id)` trên NATS JetStream (Decision 16 & 17), thiết kế nào sau đây là ĐÚNG?',
      scenarioContext: 'Decision 16 & 17 — Partitioned Concurrency & Dynamic Lease Ownership',
      options: [
        {
          id: 'a',
          text: 'Dùng `hash(key) % worker_count` và giao toàn bộ partition assignment cho JetStream Consumer tự chia như Kafka.',
          isCorrect: false,
          explanation:
            'Sai ở cả 2 điểm: JetStream KHÔNG có sẵn Kafka-like key partitioning, và `hash(key) % worker_count` làm đảo ánh xạ aggregate mỗi khi scale worker.',
        },
        {
          id: 'b',
          text: 'Dùng Consistent/Rendezvous Hashing + Dynamic Lease Ownership, tách bạch Application Partition Ownership với JetStream Consumer Ownership, và kiểm tra Fencing Token ngay tại resource/state boundary.',
          isCorrect: true,
          explanation:
            'Chính xác! Fencing bắt buộc phải được xác thực tại nơi mutate state (không chỉ trong RAM Consumer), đồng thời vẫn giữ Inbox + Sequence Validation.',
        },
        {
          id: 'c',
          text: 'Chỉ cần kiểm tra Lease trong RAM của Consumer là đủ chặn mọi stale owner write.',
          isCorrect: false,
          explanation:
            'Sai! Theo Principle #9 & #10, hết Lease trong RAM không dừng được in-flight operation — Fencing bắt buộc phải kiểm tra tại state boundary.',
        },
      ],
    },
    {
      id: 'q_outbox_7',
      question:
        'Theo Decision 12 (Hybrid Event Payload) & Decision 11 (Hybrid Schema), đặc điểm nào mô tả ĐÚNG một sự kiện Outbox chuẩn mực?',
      scenarioContext: 'Decision 11 & 12 — Schema Versioning & Hybrid Payload',
      options: [
        {
          id: 'a',
          text: 'Chỉ gửi duy nhất `order_id` để ép mọi Consumer gọi HTTP callback ngược về Producer lấy dữ liệu.',
          isCorrect: false,
          explanation:
            'Gọi synchronous callback ngược về Producer tạo coupling chặt và dễ sập dây chuyền khi Producer quá tải hoặc khi Replay lịch sử.',
        },
        {
          id: 'b',
          text: 'Sao chép toàn bộ mọi cột của bảng database (kể cả toàn bộ PII) vào payload và dùng `aggregate_version` thay cho `event_version`.',
          isCorrect: false,
          explanation:
            'Sai! Không copy máy móc toàn bộ DB record/PII và tuyệt đối không đánh đồng `aggregate_version` với `event_version` (phiên bản schema).',
        },
        {
          id: 'c',
          text: 'Self-contained ở mức đủ để Consumer xử lý không cần sync callback, immutable, replayable, hạn chế PII, và tách riêng `event_id`, `aggregate_version`, `event_version`.',
          isCorrect: true,
          explanation:
            'Chính xác! Đây là chuẩn Hybrid Event (cân bằng giữa Event Notification và Event-Carried State Transfer) kết hợp tiến hóa schema tương thích ngược.',
        },
      ],
    },
  ],

  mentalModel: {
    id: 'mm_outbox',
    topicTitle: 'Transactional Outbox + NATS JetStream — 15 Non-Negotiable Design Principles',
    mattPocockPrinciple:
      'Atomic Local Commit → Decoupled Fenced Relay → At-Least-Once Transport → Atomic Idempotent Inbox',
    oneSentenceTruth:
      'Đừng bao giờ tuyên bố end-to-end exactly-once: hãy khóa nguyên tử ở PostgreSQL (Outbox), tách hoàn toàn network I/O ra ngoài DB transaction bằng Lease + Fencing, và bảo vệ đích bằng Consumer Inbox khớp Replay Horizon trước khi AckExplicit.',
    invariants: [
      'Business state và Outbox event bắt buộc phải commit nguyên tử trong cùng 1 database transaction.',
      'Consumer Inbox (`processed_events`) và trạng thái nghiệp vụ đích phải commit nguyên tử trong cùng 1 transaction.',
      'Tuyệt đối không gửi ACK (`AckExplicit`) trước khi Consumer business transaction commit thành công.',
      'Tuyệt đối không giữ PostgreSQL transaction mở trong lúc gọi mạng publish sang NATS JetStream.',
      'At-least-once delivery đồng nghĩa duplicate delivery là hiện tượng tất yếu phải thiết kế để chịu đựng.',
      'NATS deduplication (`Nats-Msg-Id`) chỉ là lớp bổ sung theo cửa sổ thời gian — không thay thế Consumer idempotency.',
      'Publisher retry và Consumer retry là hai cơ chế độc lập hoàn toàn.',
      'NATS JetStream không tự động đảm bảo application-level aggregate ordering.',
      'Lease expiration không thể ngăn một stale process đang chạy dở hoàn tất một in-flight operation.',
      'Fencing token / claim generation phải được kiểm tra tại chính nơi state bị thay đổi (resource/state boundary), không chỉ trong bộ nhớ.',
      'Tuyệt đối không âm thầm bỏ qua aggregate sequence gaps.',
      'Xử lý Poison Event bắt buộc phải có chính sách recovery, audit và ghi Durable Quarantine rõ ràng trước khi `Term()`.',
      'Không được xóa Consumer Inbox trước Supported Replay Horizon trừ khi tồn tại cơ chế Business Idempotency bền vững hơn.',
      'Tuyệt đối không drop Outbox partition khi vẫn còn bản ghi unresolved (`NEW`, `PROCESSING`, `FAILED`).',
      'Phân biệt rạch ròi 3 trạng thái độc lập: `Outbox PUBLISHED` (có `PubAck`) ≠ `Consumer ACK` ≠ `Business Completion`.',
    ],
    typeSnippet: {
      filename: 'outbox-contract.ts',
      code: `export type OutboxStatus = 'NEW' | 'PROCESSING' | 'PUBLISHED' | 'FAILED';

// Đủ 15 trường Metadata (Decision 06) + Fencing Token (Decision 08)
export interface OutboxEventRecord<TPayload> {
  readonly id: bigint;                  // Internal record identifier
  readonly event_id: string;            // Stable unique identity (Nats-Msg-Id & Inbox PK)
  readonly aggregate_type: string;      // VD: 'order' | 'payment' | 'inventory' | 'hr'
  readonly aggregate_id: string;        // Partition & ordering key
  readonly aggregate_version: number;   // Version của aggregate state (tách biệt event_version!)
  readonly event_type: string;          // Subject: events.<domain>.<aggregate>.<event-type>
  readonly event_version: number;       // Version của event schema (Decision 11)
  readonly payload: TPayload;           // Hybrid Event: self-contained, immutable, ít PII (Decision 12)
  readonly status: OutboxStatus;        // NEW | PROCESSING | PUBLISHED | FAILED
  readonly attempts: number;            // Publish attempts (Decision 07)
  readonly next_retry_at: string;       // Exponential backoff + jitter schedule
  readonly locked_by: string | null;    // Publisher identity
  readonly locked_until: string | null; // Lease expiration
  readonly claim_generation: bigint;    // Fencing Token chống stale publisher (Decision 08)
  readonly created_at: string;          // Partition key (Decision 19)
  readonly published_at: string | null; // PubAck timestamp (≠ Consumer ACK!)
}`,
    },
    seniorTradeOffs: {
      pros: [
        'Triệt tiêu 100% lỗi Dual-Write và bảo vệ PostgreSQL connection pool khỏi độ trễ/sự cố của Message Broker.',
        'Hạ tầng gọn nhẹ hơn nhiều so với CDC/Debezium (không lo WAL replication slot bloat hay Kafka Connect) và không cần Redis lock ở baseline.',
        'Kiểm soát hoàn toàn metadata, head-of-line aggregate ordering, 5 nhóm phân loại lỗi, Quarantine và replay audit ở tầng ứng dụng.',
      ],
      cons: [
        'Độ trễ publish phụ thuộc polling interval (thường 50–250 ms) thay vì gần realtime như WAL CDC.',
        'Phát sinh thêm truy vấn polling lên PostgreSQL và yêu cầu quản trị vòng đời Partitioning/Archive cho cả Outbox lẫn Inbox.',
        'JetStream không có sẵn Kafka-like key partitioning hay auto-DLQ trên `Term()`: đòi hỏi kỷ luật cao ở tầng Consumer (Inbox, Sequence Validation, Durable Quarantine, Consistent/Rendezvous Hashing).',
      ],
      whenToUse:
        'Dùng khi hệ thống cần đồng bộ sự kiện nghiệp vụ quan trọng giữa nhiều dịch vụ/database độc lập (E-commerce Order, Payment/Subscription, Notification/Email, Inventory, HR/ATS, Cross-system Data Sync) trên nền PostgreSQL + NATS JetStream — và TRÁNH dùng cho clickstream/telemetry chấp nhận mất hoặc Modular Monolith chung 1 DB.',
    },
  },
};
