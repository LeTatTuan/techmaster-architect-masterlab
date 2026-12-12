/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Production content for Part 5 (Transactional Outbox · vNext).
 * Strictly synced with docs/part5-outbox/content.md:
 *   - 6 single-focus Pages (Context -> Problem -> Core Solution -> Production Edge Cases -> Ops/Trade-offs -> Code)
 *   - 12 Inline Glossary Terms (click-to-open V2TermTooltip via [[term_id]])
 *   - 7 minimal-text Techtalk Slides mapped 1-1 with the narrative
 */

import { outboxNextGlossary } from './glossary';
import { VNextTopicConfig } from './types';

export const outboxNextConfig: VNextTopicConfig = {
  id: 'outbox-next',
  code: '05',
  name: 'Transactional Outbox',
  tagline:
    'Tách bạch Bối cảnh → Vấn đề Dual-Write → Giải pháp Outbox 3 bước → 4 rủi ro Production → Vận hành & Code. Bấm vào các thuật ngữ gạch chân để xem giải thích nhanh.',
  statusBadge: 'vNext',
  glossary: outboxNextGlossary,
  pages: [
    /* ====================================================================== */
    /* 01 · BỐI CẢNH (CONTEXT)                                                */
    /* ====================================================================== */
    {
      id: 'context',
      order: '01',
      title: 'Đặt hàng xong, kho phải biết để giữ hàng',
      shortTitle: 'Bối cảnh',
      icon: 'compass',
      layout: 'overview',
      eyebrow: 'BỐI CẢNH HỆ THỐNG',
      summary:
        'Khi hệ thống còn là một Monolith dùng chung 1 database, mọi thứ đơn giản vì nằm trong cùng một BEGIN ... COMMIT. Câu chuyện chỉ bắt đầu đổi khác khi ta tách dịch vụ và tách database.',
      diagramKey: 'context',
      blocks: [
        {
          id: 'ctx-monolith',
          label: '01 · KHỞI ĐIỂM MONOLITH',
          title: 'Khi còn chung 1 Database',
          description:
            'Order và Inventory là 2 bảng nằm trong cùng 1 PostgreSQL. Một local ACID transaction đảm bảo tạo đơn và trừ tồn kho cùng thành công hoặc cùng hủy.',
          tone: 'success',
        },
        {
          id: 'ctx-split',
          label: '02 · TÁCH SERVICE & TÁCH DB',
          title: 'Hai database độc lập qua mạng',
          description:
            'Đội ngũ và lưu lượng lớn dần: Order Service sở hữu Order DB, Inventory Service sở hữu Inventory DB. Kể từ đây không còn transaction cục bộ chung nữa.',
          tone: 'warn',
        },
        {
          id: 'ctx-async',
          label: '03 · GIAO TIẾP BẤT ĐỒNG BỘ',
          title: 'Lưu đơn và báo cho kho giữ hàng',
          description:
            'Khách bấm đặt đơn #8842: Order Service lưu đơn vào Order DB, rồi phát sự kiện OrderCreated lên Message Broker để Inventory Service giữ hàng. Câu hỏi đặt ra: làm sao 2 việc đó luôn khớp nhau?',
          tone: 'accent',
        },
      ],
      verdict: {
        label: 'CHỐT BỐI CẢNH',
        tone: 'accent',
        message:
          'Tách database mang lại khả năng scale độc lập — nhưng cũng lấy đi ranh giới nguyên tử (ACID) giữa 2 hệ thống.',
      },
    },

    /* ====================================================================== */
    /* 02 · VẤN ĐỀ (THE DUAL-WRITE TRAP)                                      */
    /* ====================================================================== */
    {
      id: 'problem',
      order: '02',
      title: 'Bẫy Dual-Write: đảo thứ tự nào cũng gãy',
      shortTitle: 'Vấn đề Dual-Write',
      icon: 'layers',
      layout: 'stage',
      eyebrow: 'VẤN ĐỀ CỐT LÕI',
      summary:
        '[[dual_write]] là việc ghi vào 2 hệ thống độc lập (Database và Message Broker) mà không có ranh giới nguyên tử chung. Dù ghi tuần tự, khe hở giữa 2 lệnh vẫn luôn tồn tại — sinh ra [[ghost_order]] hoặc [[phantom_event]].',
      diagramKey: 'dual-write',
      blocks: [
        {
          id: 'fix-retry',
          label: 'CÁCH CHỮA SAI 01 · RETRY',
          title: 'Retry trong RAM chết cùng process',
          description:
            'Ghi DB rồi publish, lỗi thì retry — nhưng hàng đợi retry nằm trong bộ nhớ. Pod bị kill ngay sau COMMIT thì không còn ai nhớ để retry → vẫn [[ghost_order]].',
          tone: 'danger',
        },
        {
          id: 'fix-tx',
          label: 'CÁCH CHỮA SAI 02 · PUBLISH TRONG TX',
          title: 'Cạn DB Pool & vẫn sinh Phantom',
          description:
            'Broker không tham gia DB transaction: COMMIT lỗi sau publish vẫn ra [[phantom_event]]. Đồng thời giữ DB connection chờ mạng khiến Broker chậm làm cạn sạch pool.',
          tone: 'danger',
        },
        {
          id: 'fix-2pc',
          label: 'CÁCH CHỮA SAI 03 · 2PC / XA',
          title: 'Broker phổ biến không hỗ trợ XA',
          description:
            'NATS, Kafka, RabbitMQ không hỗ trợ 2PC với database. Kể cả có, 2PC giữ khóa suốt 2 pha và buộc DB sống chết cùng Broker.',
          tone: 'warn',
        },
      ],
      verdict: {
        label: 'KẾT LUẬN VẤN ĐỀ',
        tone: 'danger',
        message:
          'Không thể ghi nguyên tử vào 2 hệ thống độc lập. Cách duy nhất: chỉ ghi 1 nơi cho chắc, rồi chuyển đi sau.',
      },
    },

    /* ====================================================================== */
    /* 03 · GIẢI PHÁP CỐT LÕI (TRANSACTIONAL OUTBOX)                          */
    /* ====================================================================== */
    {
      id: 'solution',
      order: '03',
      title: 'Ghi 1 nơi, chuyển đi sau, nhận chịu trùng',
      shortTitle: 'Giải pháp Outbox',
      icon: 'sparkles',
      layout: 'stage',
      eyebrow: 'GIẢI PHÁP CỐT LÕI',
      summary:
        'Thay vì gọi thẳng Broker trong luồng API, ta lưu luôn "ý định gửi sự kiện" vào bảng outbox_events nằm ngay cùng database với bảng nghiệp vụ. Giao nhận là [[at_least_once]], nên phía nhận cần [[idempotency]].',
      diagramKey: 'outbox-core',
      blocks: [
        {
          id: 'sol-1',
          label: 'BƯỚC 01 · 1 ACID TX',
          title: 'Ghi chung orders + outbox_events',
          description:
            'Trong cùng 1 BEGIN ... COMMIT trên Order DB: lưu đơn #8842 và chèn 1 dòng PENDING. Commit thì cả hai cùng có, rollback thì cả hai cùng mất.',
          tone: 'accent',
        },
        {
          id: 'sol-2',
          label: 'BƯỚC 02 · RELAY NGOÀI TX',
          title: 'Tiến trình riêng đẩy sang Broker',
          description:
            'Relay đọc dòng PENDING, publish lên Broker rồi đánh dấu PUBLISHED. Broker chậm hay sập thì API vẫn nhận đơn bình thường; Relay gửi bù khi Broker hồi lại.',
          tone: 'warn',
        },
        {
          id: 'sol-3',
          label: 'BƯỚC 03 · CONSUMER IDEMPOTENT',
          title: 'Chặn tác dụng phụ trùng lặp',
          description:
            'Vì bước 2 có thể gửi lại ([[at_least_once]]), Consumer bắt buộc xử lý [[idempotency]] để nhận 2 lần vẫn chỉ trừ kho đúng 1 lần.',
          tone: 'success',
        },
      ],
      verdict: {
        label: 'CAM KẾT CỦA OUTBOX',
        tone: 'success',
        message:
          'Đảm bảo: 0 [[ghost_order]] · 0 [[phantom_event]] · DB không treo theo Broker. Không đảm bảo gửi đúng 1 lần duy nhất — việc chặn trùng thuộc về Bước 3.',
      },
    },

    /* ====================================================================== */
    /* 04 · RỦI RO PRODUCTION (4 EDGE CASES)                                  */
    /* ====================================================================== */
    {
      id: 'edge-cases',
      order: '04',
      title: '4 bài toán sống còn khi đưa Outbox lên Production',
      shortTitle: 'Rủi ro Production',
      icon: 'book',
      layout: 'overview',
      eyebrow: 'THỰC CHIẾN PRODUCTION',
      summary:
        'Hiểu 3 bước cốt lõi mới là bản demo. Khi chạy nhiều worker song song, gặp GC pause hoặc dữ liệu hỏng, hệ thống sẽ gãy ở đúng 4 điểm dưới đây nếu thiếu lớp bảo vệ.',
      diagramKey: 'production-guards',
      blocks: [
        {
          id: 'edge-dup',
          label: '01 · CHỐNG XỬ LÝ TRÙNG',
          title: 'Duplicate Delivery → Consumer Inbox',
          description:
            'Relay chết trước khi đánh dấu PUBLISHED, hoặc Consumer trừ kho xong rồi chết trước khi gửi ACK sẽ khiến Broker gửi lại cùng 1 sự kiện.',
          secondaryDetail:
            'Cách chặn: dùng [[consumer_inbox]] (bảng processed_events có UNIQUE(event_id)) ghi chung 1 transaction với nghiệp vụ rồi mới ACK. Dedup ở Broker như Nats-Msg-Id chỉ kéo dài vài phút nên chỉ là lớp phụ.',
          tone: 'accent',
        },
        {
          id: 'edge-relay',
          label: '02 · SCALE NHIỀU RELAY',
          title: 'Multi-Relay Race & GC Pause',
          description:
            'Scale 3 Relay cùng SELECT PENDING sẽ bốc trùng nhau. Nếu 1 Relay bị GC pause quá hạn lease 30s, Relay khác lấy lại dòng đó — rồi Relay cũ tỉnh dậy ghi đè trạng thái.',
          secondaryDetail:
            'Cách chặn: dùng [[skip_locked]] kèm lease locked_until để tách dòng cho từng worker, kết hợp [[fencing_token]] (claim_generation) trong mệnh đề WHERE khi UPDATE.',
          tone: 'warn',
        },
        {
          id: 'edge-order',
          label: '03 · GIỮ THỨ TỰ SỰ KIỆN',
          title: 'Out-of-Order trên cùng 1 đơn hàng',
          description:
            'Đơn #8842 có OrderCreated rồi OrderCancelled. Nếu Relay A khóa Created và Relay B bỏ qua dòng đang khóa để gửi Cancelled trước, kho sẽ nhận lệnh Hủy trước khi biết có đơn.',
          secondaryDetail:
            'Cách chặn: chỉ claim sự kiện cũ nhất chưa gửi của mỗi aggregate_id (hoặc chia làn theo aggregate_id), đồng thời Consumer kiểm tra aggregate_version liên tiếp.',
          tone: 'accent',
        },
        {
          id: 'edge-poison',
          label: '04 · CHẶN TẮC HÀNG ĐỢI',
          title: 'Poison Event & Durable Quarantine',
          description:
            'Một [[poison_event]] (sai schema, payload hỏng) luôn lỗi mỗi lần xử lý. Retry mãi sẽ làm tắc các sự kiện phía sau; bỏ qua luôn thì mất dữ liệu.',
          secondaryDetail:
            'Cách chặn: tách lỗi tạm thời (retry có backoff) khỏi lỗi vĩnh viễn. Với lỗi vĩnh viễn, ghi bền vào [[quarantine]] TRƯỚC khi gọi msg.term() trên NATS JetStream.',
          tone: 'danger',
        },
      ],
      verdict: {
        label: 'NGUYÊN TẮC BẤT BIẾN',
        tone: 'warn',
        message:
          'Luôn bảo vệ đủ cả 2 đầu: Publisher ([[skip_locked]] + [[fencing_token]]) và Consumer ([[consumer_inbox]] + [[quarantine]]).',
      },
    },

    /* ====================================================================== */
    /* 05 · VẬN HÀNH & ĐÁNH ĐỔI (OPS & TRADE-OFFS)                            */
    /* ====================================================================== */
    {
      id: 'ops-tradeoffs',
      order: '05',
      title: 'Polling vs CDC, vận hành bền và khi nào không dùng',
      shortTitle: 'Vận hành & Đánh đổi',
      icon: 'columns',
      layout: 'split',
      eyebrow: 'VẬN HÀNH & ĐÁNH ĐỔI',
      summary:
        'Outbox không miễn phí: bạn đổi lấy độ tin cậy bằng độ trễ thêm 1 nhịp, thêm bảng cần dọn, thêm Relay phải giám sát và bắt buộc Consumer phải [[idempotency]].',
      comparisonTable: {
        caption: 'So sánh 2 chiến lược đọc bảng Outbox',
        columns: ['Tiêu chí', 'Polling Publisher (Mặc định)', 'CDC đọc [[wal]] (Debezium)'],
        rows: [
          ['Cách hoạt động', 'Worker chạy SELECT ... SKIP LOCKED định kỳ', 'Đọc thẳng transaction log ([[wal]]) của DB'],
          ['Độ trễ', 'Thêm tối đa 1 chu kỳ poll (50–250ms)', 'Rất thấp, gần realtime'],
          ['Vận hành', 'Đơn giản: chỉ cần App + DB sẵn có', 'Thêm Connector / Kafka Connect phải giữ'],
          ['Rủi ro đặc thù', 'Tạo tải query nhẹ; backlog khi relay chậm', 'Connector chết lâu làm [[wal]] phình đầy ổ đĩa'],
          ['Phù hợp với', 'Đa số hệ thống, đội ngũ vừa & nhỏ', 'Tải rất lớn, cần độ trễ thấp, có đội Infra'],
        ],
      },
      blocks: [
        {
          id: 'ops-not-use',
          label: 'KHI NÀO KHÔNG DÙNG OUTBOX',
          title: '3 trường hợp nên tránh để không tự làm phức tạp',
          description:
            '1) Monolith dùng chung 1 database (dùng thẳng local ACID). 2) Dữ liệu chấp nhận mất như log, clickstream, metrics. 3) Không có consumer bất đồng bộ nào tiêu thụ sự kiện.',
          tone: 'danger',
        },
        {
          id: 'ops-rules',
          label: '3 NGUYÊN TẮC VẬN HÀNH PRODUCTION',
          title: 'Giám sát, Retention & Dọn bảng O(1)',
          description:
            '1) Chỉ số cảnh báo số 1: Oldest PENDING Age + alert ngay khi Quarantine > 0. 2) Giữ [[consumer_inbox]] tối thiểu bằng cửa sổ Archive Replay (ví dụ 90 ngày). 3) Dọn bảng bằng [[drop_partition]] thay vì DELETE hàng loạt.',
          tone: 'success',
        },
      ],
      verdict: {
        label: 'LỜI KHUYÊN THỰC TẾ',
        tone: 'accent',
        message:
          'Bắt đầu bằng Polling Publisher đơn giản + [[drop_partition]] + cảnh báo Oldest PENDING Age. Chỉ chuyển sang CDC đọc [[wal]] khi thực sự cần độ trễ dưới 20ms và có đội ngũ vận hành connector.',
      },
    },

    /* ====================================================================== */
    /* 06 · CODE THỰC CHIẾN (CONTRACTS & IMPLEMENTATION)                      */
    /* ====================================================================== */
    {
      id: 'implementation',
      order: '06',
      title: '3 mảnh ghép code cốt lõi: Schema, Relay & Consumer Inbox',
      shortTitle: 'Code thực chiến',
      icon: 'code',
      layout: 'code',
      eyebrow: 'TRIỂN KHAI THỰC TẾ',
      summary:
        'Ba đoạn mã tối giản dưới đây gom đúng các bất biến quan trọng nhất từ Page 03 và Page 04 để kỹ sư đối chiếu và áp dụng trực tiếp sau buổi talk.',
      blocks: [],
      codeTabs: [
        {
          id: 'tab-sql-tx',
          label: '01 · Atomic TX',
          filename: '01_outbox_atomic.sql',
          language: 'SQL',
          highlightLines: [1, 6, 12],
          code: `BEGIN;

INSERT INTO orders (id, customer_id, status)
VALUES ($1, $2, 'CREATED');

INSERT INTO outbox_events (
  event_id, aggregate_id, aggregate_version, event_type, payload, status
) VALUES (
  $3, $1, 1, 'OrderCreated', $4::jsonb, 'PENDING'
);

COMMIT;`,
          notes: [
            {
              label: 'ATOMIC BOUNDARY',
              title: 'Cùng commit hoặc cùng rollback',
              description:
                'orders và outbox_events nằm trong đúng 1 transaction PostgreSQL — triệt tiêu hoàn toàn [[ghost_order]] và [[phantom_event]].',
            },
            {
              label: 'ORDERING METADATA',
              title: 'Lưu sẵn aggregate_id & version',
              description:
                'Dùng làm khóa giữ thứ tự theo từng đơn hàng khi scale nhiều Relay và Consumer.',
            },
          ],
        },
        {
          id: 'tab-relay',
          label: '02 · Polling Relay',
          filename: '02_polling_relay.sql',
          language: 'SQL',
          highlightLines: [7, 12, 20],
          code: `-- 1. Claim batch ngắn trong TX riêng (không gọi mạng ở đây)
WITH claimed AS (
  SELECT id FROM outbox_events
  WHERE status = 'PENDING'
     OR (status = 'PROCESSING' AND locked_until < now())
  ORDER BY created_at
  LIMIT 50
  FOR UPDATE SKIP LOCKED
)
UPDATE outbox_events o
SET status = 'PROCESSING',
    locked_until = now() + interval '30 seconds',
    claim_generation = o.claim_generation + 1
FROM claimed
WHERE o.id = claimed.id
RETURNING o.id, o.event_id, o.payload, o.claim_generation;

-- 2. Publish lên Broker ngoài TX (header Nats-Msg-Id = event_id)
-- 3. Đánh dấu PUBLISHED có kiểm tra Fencing Token
UPDATE outbox_events
SET status = 'PUBLISHED', published_at = now()
WHERE id = $1 AND claim_generation = $2;`,
          notes: [
            {
              label: 'NO I/O IN TX',
              title: 'Claim xong thì đóng DB TX ngay',
              description:
                'Gọi mạng publish hoàn toàn ngoài DB transaction nên Broker chậm không bao giờ làm cạn DB pool.',
            },
            {
              label: 'CONCURRENCY & FENCING',
              title: 'SKIP LOCKED + claim_generation',
              description:
                '[[skip_locked]] chia việc cho nhiều Relay; [[fencing_token]] chặn Relay cũ tỉnh dậy sau GC pause ghi đè trạng thái.',
            },
          ],
        },
        {
          id: 'tab-consumer',
          label: '03 · Consumer Inbox',
          filename: '03_consumer_inbox.ts',
          language: 'TypeScript',
          highlightLines: [4, 9, 17, 18],
          code: `async function handleOrderCreated(msg: JetStreamMsg, db: DbClient) {
  try {
    await db.transaction(async (tx) => {
      const inserted = await tx.query(
        \`INSERT INTO processed_events (event_id) VALUES ($1)
         ON CONFLICT (event_id) DO NOTHING RETURNING event_id\`,
        [msg.eventId]
      );
      if (inserted.rowCount === 0) return; // Đã xử lý -> bỏ qua an toàn

      await tx.query(
        \`UPDATE inventory SET reserved = reserved + $1 WHERE sku = $2\`,
        [msg.payload.qty, msg.payload.sku]
      );
    });
    await msg.ack();
  } catch (err) {
    if (isPermanentError(err)) {
      await db.saveToQuarantine(msg, err); // BẮT BUỘC ghi bền TRƯỚC term()
      await msg.term();
      return;
    }
    await msg.nakWithDelay(backoffMs(msg.attempt));
  }
}`,
          notes: [
            {
              label: 'IDEMPOTENT TX',
              title: 'Ghi Inbox chung TX với nghiệp vụ',
              description:
                '[[consumer_inbox]] đảm bảo dù nhận sự kiện trùng bao nhiêu lần, kho chỉ trừ hàng đúng 1 lần rồi mới gửi ACK.',
            },
            {
              label: 'POISON SAFETY',
              title: 'Ghi Quarantine trước msg.term()',
              description:
                'Với [[poison_event]], bắt buộc lưu vào [[quarantine]] trước khi gọi msg.term() để không làm tắc hàng đợi mà vẫn không mất dữ liệu.',
            },
          ],
        },
      ],
    },
  ],

  /* ======================================================================== */
  /* 7 SLIDES TECHTALK (1-1 VỚI MẠCH KỂ CHUYỆN)                               */
  /* ======================================================================== */
  slides: [
    {
      id: 'slide-01-context',
      kicker: 'SLIDE 01 · BỐI CẢNH',
      title: 'Đơn #8842 đã lưu — nhưng kho không hề biết',
      subtitle:
        'Order Service và Inventory Service sở hữu 2 database riêng. Không còn transaction cục bộ chung nữa.',
      layout: 'stage',
      diagramKey: 'context',
      takeaway:
        'Khi tách database để scale độc lập, ta mất ranh giới ACID chung giữa 2 dịch vụ.',
      speakerNotes: [
        'Mở đầu bằng câu chuyện đơn hàng #8842: khách đặt xong, Order lưu DB rồi báo cho Inventory giữ hàng.',
        'Nhấn mạnh bối cảnh: 2 service = 2 database riêng qua mạng. Chưa cần nhắc tới chữ "Outbox".',
      ],
      qaHint:
        'Nếu hỏi "chung 1 DB thì sao?": dùng thẳng local ACID transaction, tuyệt đối không cần Outbox.',
    },
    {
      id: 'slide-02-problem',
      kicker: 'SLIDE 02 · VẤN ĐỀ DUAL-WRITE',
      title: 'Bẫy Dual-Write: đảo thứ tự nào cũng gãy',
      subtitle:
        'Ghi DB trước → [[ghost_order]]. Publish trước → [[phantom_event]]. Cả Retry trong RAM, Publish trong TX và 2PC đều thất bại.',
      layout: 'stage',
      diagramKey: 'dual-write',
      takeaway:
        'Không thể ghi nguyên tử vào 2 hệ thống độc lập — chỉ ghi 1 nơi, rồi chuyển đi sau.',
      speakerNotes: [
        'Bấm chuyển giữa Chiều 1 (Ghost Order) và Chiều 2 (Phantom Event) trên sơ đồ.',
        'Chốt nhanh 3 cách chữa sai: Retry chết cùng RAM; Publish trong TX cạn DB pool & vẫn Phantom; 2PC không được NATS/Kafka/RabbitMQ hỗ trợ.',
      ],
      qaHint:
        'Hỏi "Sao không dùng 2PC?": broker phổ biến không hỗ trợ XA; kể cả có, 2PC giữ lock 2 pha và khóa chặt DB sống chết theo Broker.',
    },
    {
      id: 'slide-03-solution',
      kicker: 'SLIDE 03 · GIẢI PHÁP CỐT LÕI',
      title: 'Transactional Outbox: ghi 1 nơi, chuyển đi sau',
      subtitle:
        'Ghi đơn hàng + dòng outbox trong cùng 1 ACID TX; Relay đẩy đi ngoài TX; Consumer xử lý [[idempotency]].',
      layout: 'stage',
      diagramKey: 'outbox-core',
      takeaway:
        'Outbox cho [[at_least_once]] — không mất sự kiện, DB không treo theo Broker, nhưng Consumer phải chịu trùng.',
      speakerNotes: [
        'Bấm tuần tự 01 → 02 → 03 trên sơ đồ để tách bạch rõ ranh giới 1 ACID TX và phần Relay chạy ngoài TX.',
        'Nhắc rõ: Outbox KHÔNG phải exactly-once; chống xử lý trùng là việc của Bước 3.',
      ],
      qaHint:
        'Hỏi "Relay chết sau khi Broker nhận thì sao?": dòng outbox vẫn chưa PUBLISHED nên lần sau gửi lại; Consumer Inbox sẽ chặn xử lý kép.',
    },
    {
      id: 'slide-04-concurrency',
      kicker: 'SLIDE 04 · SCALE & BẢO VỆ PRODUCTION',
      title: '3 lớp bảo vệ bắt buộc khi chạy Production',
      subtitle: 'Consumer Inbox chống trùng · SKIP LOCKED + Fencing cho nhiều Relay · Durable Quarantine cho Poison Event.',
      layout: 'stage',
      diagramKey: 'production-guards',
      takeaway:
        'Luôn bảo vệ đủ cả 2 đầu: Publisher ([[skip_locked]] + [[fencing_token]]) và Consumer ([[consumer_inbox]] + [[quarantine]]).',
      speakerNotes: [
        'Cột trái chốt Consumer Inbox — tuyến phòng thủ bắt buộc cho cả redeliver lẫn replay cũ.',
        'Cột phải chốt SKIP LOCKED + claim_generation (Fencing Token).',
      ],
      qaHint:
        'Hỏi "Fencing token có chặn gửi trùng lên Broker không?": Không, nó chỉ chặn stale worker ghi đè trạng thái DB.',
    },
    {
      id: 'slide-05-order-poison',
      kicker: 'SLIDE 05 · THỨ TỰ & POISON EVENT',
      title: 'Giữ thứ tự theo Aggregate & Chặn Poison Event',
      subtitle: 'Tránh đơn bị Hủy trước khi Tạo và tránh 1 bản ghi hỏng làm tắc toàn hệ thống.',
      layout: 'split',
      leftColumn: {
        label: 'GIỮ THỨ TỰ SỰ KIỆN',
        text: '[[skip_locked]] tự nó phá thứ tự → chỉ claim sự kiện cũ nhất của mỗi aggregate_id (hoặc chia làn theo key) + Consumer kiểm tra version.',
      },
      rightColumn: {
        label: 'XỬ LÝ POISON EVENT',
        text: 'Lỗi tạm thời thì retry có backoff. [[poison_event]] vĩnh viễn phải ghi bền vào [[quarantine]] TRƯỚC khi gọi msg.term().',
      },
      speakerNotes: [
        'Lấy ví dụ OrderCreated rồi OrderCancelled của cùng đơn #8842 để minh họa mất thứ tự.',
        'Nhấn mạnh bẫy NATS JetStream: msg.term() không tự đẩy sang DLQ — quên ghi Quarantine trước là mất sự kiện.',
      ],
      qaHint:
        'Hỏi "Sao không retry mãi?": 1 poison event sẽ chiếm hết worker và chặn mọi sự kiện hợp lệ phía sau.',
    },
    {
      id: 'slide-06-ops-tradeoff',
      kicker: 'SLIDE 06 · VẬN HÀNH & ĐÁNH ĐỔI',
      title: 'Polling vs CDC & 3 lúc KHÔNG dùng Outbox',
      subtitle: 'Chọn công cụ vừa sức đội ngũ và giữ bảng outbox khỏe lâu dài.',
      layout: 'split',
      leftColumn: {
        label: 'POLLING VS CDC (ĐỌC WAL)',
        text: 'Polling đơn giản, đủ dùng cho đa số hệ thống. CDC đọc [[wal]] trễ thấp nhưng thêm connector và rủi ro WAL phình đầy đĩa. Dọn bảng bằng [[drop_partition]] & theo dõi Oldest PENDING Age.',
      },
      rightColumn: {
        label: '3 LÚC KHÔNG CẦN OUTBOX',
        text: '1) Monolith chung 1 DB. 2) Dữ liệu chấp nhận mất (log, metrics). 3) Không có consumer bất đồng bộ nào.',
      },
      speakerNotes: [
        'Khuyên đội nhỏ bắt đầu bằng Polling Publisher, dọn bảng bằng DROP PARTITION thay vì DELETE.',
        'Nhắc chỉ số vàng số 1: Oldest PENDING Age.',
      ],
      qaHint:
        'Hỏi "Sao không chạy cron DELETE mỗi đêm?": DELETE hàng triệu dòng tạo dead tuples và đè autovacuum của DB chính.',
    },
    {
      id: 'slide-07-closing',
      kicker: 'SLIDE 07 · TỔNG KẾT',
      title: 'Đừng cố ghi 2 nơi cùng lúc. Ghi 1 nơi cho chắc, rồi chuyển đi sau.',
      subtitle:
        '1 ACID Transaction để không mất · Relay ngoài TX để không treo DB · Consumer Idempotent để chịu trùng.',
      layout: 'quote',
      speakerNotes: [
        'Đọc chậm câu chốt, dừng 2 giây rồi mở phần Hỏi đáp (Q&A).',
      ],
      qaHint:
        'Nếu khán giả hỏi về Saga/CQRS: trả lời ngắn 1 câu (Outbox là đường ống truyền tin tin cậy cho từng bước của Saga) rồi quay lại trọng tâm.',
    },
  ],
};
