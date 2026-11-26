/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FullTopicData } from '../types/architecture';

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
    whyItMattersNow:
      'Transactional Outbox (PostgreSQL) kết hợp Polling Publisher (`FOR UPDATE SKIP LOCKED` + Lease/Fencing) và NATS JetStream + Consumer Inbox mang lại độ tin cậy cấp ngân hàng mà không cần dựng hạ tầng CDC/Kafka Connect phức tạp ngay từ ngày đầu — đồng thời vẫn có lộ trình rõ ràng để mở rộng bằng Partitioning & Archive.',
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
          name: 'Direct Publish (Dual-Write)',
          values: [
            'Ghi DB và gọi NATS tách rời nhau',
            'Rất thấp (không cần bảng Outbox)',
            '< 5 ms',
            'Không đảm bảo thứ tự khi retry',
            'Mất sự kiện hoặc phát sự kiện ma khi crash giữa chừng',
          ],
          verdict:
            'COUNTEREXAMPLE: Chỉ dùng cho telemetry/log/clickstream chấp nhận mất dữ liệu — tuyệt đối cấm dùng cho Order/Payment.',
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
  },

  caseStudies: [
    {
      id: 'cs_outbox_ecommerce',
      title: 'E-commerce Order Processing: Triệt Tiêu Đơn Hàng "Bốc Hơi" Khi Tách Kho & Giao Vận',
      companyOrDomain: 'E-commerce · Order Fulfillment',
      scaleMetric: '120k đơn/giờ · 0 mất sự kiện',
      problem:
        'Khi chuyển từ monolith sang dịch vụ Order, Inventory và Shipping độc lập, cách gọi thẳng Broker sau `COMMIT` làm 0.4% đơn hàng giờ cao điểm đã tạo trong DB nhưng không bao giờ bắn sự kiện tới kho (mất đơn ngầm).',
      architecturalSolution:
        'Áp dụng Decision 01–14: ghi `orders` + `outbox_events` trong 1 PostgreSQL transaction; 4 Polling Publisher chạy `FOR UPDATE SKIP LOCKED` với Lease 30s + Fencing Token publish lên NATS JetStream (`events.order.order.*`); Inventory Consumer dùng bảng `processed_events` trước `AckExplicit`.',
      beforeAfterMetrics: [
        { metric: 'Tỷ lệ đơn mất đồng bộ (Ghost Orders)', before: '0.42% / ngày', after: '0.00%' },
        { metric: 'DB Pool Saturation lúc Broker lag', before: '98% (Timeout)', after: '16% (Ổn định)' },
        { metric: 'Xử lý trùng kho khi Consumer restart', before: '18 ca / tuần', after: '0 ca (Inbox chặn)' },
      ],
      keyLessonsLearned: [
        'Tách Network I/O ra khỏi DB transaction giúp API đặt hàng vẫn sống khỏe ngay cả khi NATS JetStream bảo trì 5 phút.',
        'Outbox chuyển sang `PUBLISHED` không đồng nghĩa kho đã giữ hàng — cần theo dõi cả độ trễ Consumer Lag.',
      ],
    },
    {
      id: 'cs_outbox_payment',
      title: 'Payment & Subscription Renewal: Chống Gia Hạn Kép & Replay An Toàn 90 Ngày',
      companyOrDomain: 'Fintech · Subscription Billing',
      scaleMetric: '2.5M thuê bao · Replay Horizon 90 ngày',
      problem:
        'Dịch vụ thanh toán bắn sự kiện `events.payment.payment.succeeded` sang dịch vụ Subscription và Email Notification. Khi sự cố mạng khiến Consumer crash trước ACK và khi vận hành Replay sự kiện ngày thứ 45 từ Archive, khách hàng bị cộng dồn 2 chu kỳ gói.',
      architecturalSolution:
        'Áp dụng Decision 05 & 18 (Combined Idempotency + Hybrid Retention): gắn `Nats-Msg-Id: event_id` để khử trùng nóng trên JetStream, đồng bộ thời gian giữ bảng `processed_events` (partition theo tháng) khớp 90 ngày Replay Horizon kết hợp Business Idempotency Key (`invoice_id`).',
      beforeAfterMetrics: [
        { metric: 'Sự cố gia hạn/trừ tiền trùng lặp', before: '0.15% giao dịch', after: '0.00%' },
        { metric: 'Chi phí dọn dẹp bảng Outbox (100M dòng)', before: 'DELETE gây Vacuum lag 4h', after: 'DROP Partition < 50ms' },
        { metric: 'Thời gian phục hồi khi Replay Archive', before: 'Thủ công 6 giờ', after: 'Tự động & Idempotent 12 phút' },
      ],
      keyLessonsLearned: [
        'Không bao giờ xóa Inbox sớm hơn Replay Horizon trừ khi có Business Idempotency Key bền vững hơn.',
        'Dùng PostgreSQL Range Partitioning để detach/drop partition Outbox đã `PUBLISHED` thay vì chạy `DELETE` hàng loạt gây phình WAL & autovacuum.',
      ],
    },
    {
      id: 'cs_outbox_inventory_notif',
      title: 'Inventory Sync & Notification Delivery: Chặn Poison Event Làm Tắc Toàn Bộ Dây Chuyền',
      companyOrDomain: 'Omnichannel Retail · Inventory & Notification',
      scaleMetric: '40k events/s · Per-Aggregate Ordering',
      problem:
        'Một sự kiện tồn kho sai định dạng schema (Poison Event) bị JetStream redeliver liên tục vô hạn, làm tắc hoàn toàn nhánh cập nhật của SKU đó và làm nghẽn worker gửi thông báo cho các SKU khác.',
      architecturalSolution:
        'Áp dụng Decision 10, 15 & 16: phân hoạch xử lý theo key `(aggregate_type, aggregate_id)` để SKU khác chạy song song; phân loại lỗi ở Consumer — lỗi transient dùng `NakWithDelay`, lỗi `INVALID_SCHEMA` ghi bền vào bảng `event_quarantine` (idempotent) rồi gọi `msg.term()` kèm cảnh báo vận hành.',
      beforeAfterMetrics: [
        { metric: 'Ảnh hưởng dây chuyền khi gặp Poison Event', before: 'Tắc toàn bộ worker', after: 'Cô lập đúng 1 aggregate' },
        { metric: 'Dữ liệu mất khi gọi Term()', before: 'Mất sạch payload', after: '100% lưu Quarantine + Audit' },
        { metric: 'Lỗi sai thứ tự cập nhật tồn kho', before: '32 ca / tháng', after: '0 ca (Sequence Validation)' },
      ],
      keyLessonsLearned: [
        '`Term()` của JetStream không tự chuyển sang DLQ — bắt buộc ghi Durable Quarantine trước khi `Term()`.',
        'Không chia partition kiểu `hash(key) % worker_count` vì thay đổi số worker sẽ làm xáo trộn ánh xạ aggregate; cần consistent/rendezvous hashing + Lease ownership.',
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
  ],

  roadmap: [
    {
      levelNumber: 1,
      levelName: 'Stage 1 · Fundamentals & Architecture Baseline (30–40%)',
      targetRole: 'Backend Engineer (Mid)',
      badge: 'Decisions 01–06 · Core Mental Model',
      objectives: [
        'Hiểu tận gốc bài toán Dual-Write và lý do đặt Outbox + Business State trong cùng 1 PostgreSQL ACID transaction.',
        'Phân biệt chính xác 3 trạng thái độc lập: `Outbox PUBLISHED` (có `PubAck`) ≠ `Consumer ACK` ≠ `Business Completion`.',
        'Nắm vững cam kết `At-least-once + Idempotent Consumer` (không ảo tưởng end-to-end exactly-once) và 4 lớp chống trùng (`event_id`, `Nats-Msg-Id`, Inbox, Business Key).',
        'Nhận diện đúng khi nào KHÔNG nên dùng Outbox (Counterexamples: Telemetry chấp nhận mất, Modular Monolith chung 1 DB).',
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
      levelName: 'Stage 2 · Concurrency, Ordering & Failure Handling (60–70%)',
      targetRole: 'Senior Backend Engineer',
      badge: 'Decisions 07–15 · Production Mechanics',
      objectives: [
        'Triển khai Publisher concurrency với `FOR UPDATE SKIP LOCKED`, Lease ngắn, commit trước network I/O và `claim_generation` (Fencing Token).',
        'Thiết kế Ordering theo mô hình A+B+D: Per-aggregate serialization + PostgreSQL head-of-line claiming + Consumer sequence validation (chặn silent gap).',
        'Phân loại lỗi độc lập ở Publisher & Consumer: Exponential Backoff + Jitter, `AckExplicit`, `NakWithDelay`, và ghi Durable Quarantine idempotent TRƯỚC `Term()`.',
        'Thiết kế Hybrid Event Payload (`event_type`, `event_version` tách biệt `aggregate_version`) và NATS Subject Topology `events.<domain>.<aggregate>.<event-type>`.',
      ],
      interviewChallenge: {
        question:
          'Nếu Publisher-1 đang xử lý Outbox, bị treo GC 40 giây (quá Lease 30s) nên Publisher-2 đã reclaim và publish xong. Khi Publisher-1 tỉnh dậy gửi tiếp gói publish và chạy `UPDATE PUBLISHED`, điều gì xảy ra và hệ thống tự bảo vệ ở từng lớp ra sao?',
        seniorAnswerKey:
          'Fencing Token (`claim_generation`) chặn Publisher-1 ghi đè trạng thái Outbox trên PostgreSQL (`WHERE claim_generation = 1` trả 0 dòng). Tuy nhiên Fencing không thu hồi được gói mạng đã bắn đi: gói trùng từ Publisher-1 sẽ bị chặn ở lớp 1 bởi `Nats-Msg-Id` trên JetStream (nếu trong dedup window) và bị chặn tuyệt đối ở lớp 2 bởi `INSERT INTO processed_events ON CONFLICT DO NOTHING` tại Consumer.',
      },
    },
    {
      levelNumber: 3,
      levelName: 'Stage 3 · Scaling, Partition Ownership & Retention (85%)',
      targetRole: 'Lead / Staff Engineer',
      badge: 'Decisions 16–19 · Scale & Lifecycle',
      objectives: [
        'Thiết kế Partitioned Consumer Concurrency theo `(aggregate_type, aggregate_id)` dùng Consistent/Rendezvous Hashing (không dùng `hash % N`) + Lease-based Ownership & Fencing tại state boundary.',
        'Đồng bộ vòng đời Hybrid Inbox Retention với Supported Replay Horizon (tránh lỗ hổng duplicate khi Replay từ Archive ngày thứ 60).',
        'Triển khai Time-Based Partitioning cho bảng Outbox, kiểm tra điều kiện an toàn (0 unresolved `NEW`/`PROCESSING`/`FAILED`) trước khi Archive & `DROP PARTITION`.',
        'So sánh thấu đáo Polling Publisher vs CDC/Debezium (WAL, Replication Slots, WAL bloat risk) và PostgreSQL vs MongoDB Change Streams.',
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
      levelName: 'Stage 4 · Next Grilling Roadmap (Topics 20–32 Deep Dive · 100%)',
      targetRole: 'Principal Systems Architect',
      badge: 'Open Roadmap · Production Operations',
      objectives: [
        'Topics 20–22: Tinh chỉnh Schema/Partial Indexes trên Partitioned Table (1 vs N events/aggregate_version), Producer Tx Boundary và Publisher Runtime Tuning (Batch, Fairness, Hot Aggregate).',
        'Topics 23–26: Tinh chỉnh cấu hình JetStream Stream (`Limits`/`WorkQueue`, Replicas) & Consumer (`Pull`, `MaxAckPending`, `AckWait`), Application Partition Store & Consumer-Visible Sequence.',
        'Topics 27–32: Kiến trúc DLQ/Replay Audit Workflow, Observability SLO Metrics (Outbox oldest age, expired leases, sequence gaps), NATS Account Isolation/TLS, và Cross-System Disaster Recovery (PG + JetStream).',
      ],
      interviewChallenge: {
        question:
          'Khi bảng `outbox_events` phân vùng theo `created_at` trên PostgreSQL, tại sao không thể tạo `UNIQUE(event_id)` đơn thuần mà không kèm partition key, và bạn xử lý bài toán này ra sao ở Topic 20?',
        seniorAnswerKey:
          'PostgreSQL yêu cầu mọi `UNIQUE`/`PRIMARY KEY` trên partitioned table phải bao gồm partition key (`created_at`). Giải pháp thực chiến là dùng UUIDv7/ULID chứa timestamp hoặc đặt khóa chính `(created_at, id)`, đồng thời dựa vào Consumer Inbox / idempotency constraint ở đích kết hợp kiểm tra trùng trên partition đang hoạt động.',
      },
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
  ],

  mentalModel: {
    id: 'mm_outbox',
    topicTitle: 'Transactional Outbox + NATS JetStream Mental Model (15 Invariants)',
    mattPocockPrinciple:
      'Atomic Local Commit → Decoupled Fenced Relay → At-Least-Once Transport → Atomic Idempotent Inbox',
    oneSentenceTruth:
      'Đừng bao giờ cố đạt ảo tưởng end-to-end exactly-once qua mạng: hãy khóa nguyên tử ở PostgreSQL (Outbox), tách hoàn toàn network I/O ra ngoài DB transaction bằng Lease + Fencing, và biến Consumer thành lũy đẳng (Inbox) trước khi AckExplicit.',
    invariants: [
      '1. Business State + Outbox Event commit nguyên tử trong 1 PostgreSQL ACID Tx; Consumer Inbox + Business Update cũng commit nguyên tử.',
      '2. Không bao giờ giữ DB transaction mở khi gọi NATS, và không bao giờ gửi `AckExplicit` trước khi DB Consumer commit.',
      '3. Phân biệt 3 trạng thái: `Outbox PUBLISHED` (PubAck) ≠ `Consumer ACK` ≠ `Business Completion`.',
      '4. `Nats-Msg-Id` chỉ giảm rác trong dedup window, KHÔNG thay thế Consumer Inbox; Fencing Token bảo vệ state DB, KHÔNG thu hồi gói mạng đã gửi.',
      '5. Không âm thầm bỏ qua sequence gap; ghi Durable Quarantine (idempotent) TRƯỚC khi `Term()`; không drop partition Outbox còn unresolved và không xóa Inbox sớm hơn Replay Horizon.',
    ],
    typeSnippet: {
      filename: 'outbox-contract.ts',
      code: `export type OutboxStatus = 'NEW' | 'PROCESSING' | 'PUBLISHED' | 'FAILED';

export interface OutboxEventContract<TPayload> {
  readonly event_id: string;           // Danh tính duy nhất (Nats-Msg-Id & Inbox PK)
  readonly aggregate_type: string;     // VD: 'order' | 'payment' | 'inventory'
  readonly aggregate_id: string;       // Partition & ordering key
  readonly aggregate_version: number;  // Thứ tự trạng thái aggregate (chống gap)
  readonly event_type: string;         // Subject: events.<domain>.<agg>.<type>
  readonly event_version: number;      // Phiên bản schema (tách biệt aggregate_version!)
  readonly claim_generation: number;   // Fencing Token chống stale publisher
  readonly payload: TPayload;          // Hybrid Event: self-contained, ít PII, immutable
}`,
    },
    seniorTradeOffs: {
      pros: [
        'Triệt tiêu 100% lỗi Dual-Write và bảo vệ PostgreSQL connection pool khỏi độ trễ/sự cố của Message Broker.',
        'Hạ tầng gọn nhẹ hơn nhiều so với CDC/Debezium (không lo WAL replication slot bloat hay Kafka Connect).',
        'Kiểm soát hoàn toàn metadata, head-of-line aggregate ordering, error classification và replay audit ở tầng ứng dụng.',
      ],
      cons: [
        'Độ trễ publish phụ thuộc polling interval (thường 50–250 ms) thay vì gần realtime như WAL CDC.',
        'Phát sinh thêm truy vấn polling lên PostgreSQL và yêu cầu quản trị vòng đời Partitioning/Archive cho cả Outbox lẫn Inbox.',
        'Đòi hỏi kỷ luật kỹ thuật cao ở Consumer (Inbox, Sequence Validation, Quarantine trước `Term()`, Consistent Hashing cho partition).',
      ],
      whenToUse:
        'Dùng khi hệ thống cần đồng bộ sự kiện nghiệp vụ quan trọng giữa nhiều dịch vụ/database độc lập (E-commerce Order, Payment/Subscription, Inventory, Notification, HR/ATS) trên nền PostgreSQL + NATS JetStream mà không muốn đánh đổi bằng hạ tầng CDC nặng nề.',
    },
  },
};
