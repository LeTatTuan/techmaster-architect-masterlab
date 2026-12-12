/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Complete 10-slide 10-minute Techtalk deck for Part 5 (Transactional Outbox).
 * Preserves 100% of the domain content, speaker notes, Q&A traps, and 13-item Q&A bank
 * from the original talk-guide, rendered through the new componentv2 + Isometric 2.5D UI.
 */

import { VNextSlideDefinition } from './types';

export const outboxNextSlides: VNextSlideDefinition[] = [
  /* 01 · BÀI TOÁN (00:40) */
  {
    id: 'slide-01-problem',
    kicker: 'SLIDE 01 · BÀI TOÁN',
    timeLabel: '00:40',
    title: 'Đơn #8842 đã lưu — nhưng kho không hề biết',
    subtitle:
      'Tách dịch vụ đồng nghĩa tách 2 database riêng. Không còn transaction cục bộ chung giữa Order DB và Inventory DB.',
    layout: 'stage',
    diagramKey: 'context',
    takeaway:
      'Transactional Outbox gộp đơn hàng và dòng outbox vào cùng 1 ACID TX, Relay chuyển đi ngoài TX, Consumer xử lý [[idempotency]].',
    speakerNotes: [
      '0:00–0:15: Kể nhanh đơn #8842 — Order Service lưu đơn vào Order DB nhưng pod bị kill trước khi báo kho → Kho không biết, có thể bán vượt tồn.',
      '0:15–0:30: Bấm chuyển Monolith (1 DB) → Tách 2 Database trên sơ đồ để thấy khoảnh khắc mất Local ACID.',
      '0:30–0:40: Giới thiệu lộ trình 10 phút: Dual-Write → Tiến hóa GĐ 0→5 → Outbox 3 bước → Độ tin cậy → Sự cố & Phục hồi → Vận hành → Trade-off.',
    ],
    qaHint:
      'Hỏi "Chuyện này hiếm lắm, có đáng không?": hiếm trên từng request, nhưng ở quy mô lớn thì chắc chắn xảy ra — mỗi lần deploy, OOM hay mất mạng là một cơ hội.',
  },

  /* 02 · DUAL WRITE (00:40) */
  {
    id: 'slide-02-dual-write',
    kicker: 'SLIDE 02 · DUAL-WRITE',
    timeLabel: '00:40',
    title: 'Dual-Write gãy theo cả 2 chiều',
    subtitle:
      '[[dual_write]] là ghi vào 2 hệ thống độc lập mà không có ranh giới nguyên tử chung — đảo thứ tự ghi vẫn gãy.',
    layout: 'stage',
    diagramKey: 'dual-write',
    bottomCards: [
      {
        label: 'CÁCH CHỮA SAI 01',
        title: 'Retry trong RAM',
        detail: 'Process chết ngay sau COMMIT thì hàng đợi retry mất theo → vẫn [[ghost_order]].',
        tone: 'danger',
      },
      {
        label: 'CÁCH CHỮA SAI 02',
        title: 'Publish trong DB TX',
        detail: 'Broker chậm làm cạn DB Pool; COMMIT lỗi sau publish vẫn sinh [[phantom_event]].',
        tone: 'danger',
      },
      {
        label: 'CÁCH CHỮA SAI 03',
        title: 'Two-Phase Commit (2PC)',
        detail: 'Kafka/NATS/RabbitMQ không hỗ trợ XA; 2PC giữ khóa 2 pha và buộc DB sống chết cùng Broker.',
        tone: 'warn',
      },
    ],
    takeaway:
      'Không thể ghi nguyên tử vào 2 hệ thống độc lập. Chỉ ghi 1 nơi cho chắc, rồi chuyển đi sau.',
    speakerNotes: [
      'Chiều 1 (DB trước → Ghost): COMMIT xong rồi pod bị kill → đơn có trong DB, kho không biết.',
      'Bấm sang Chiều 2 (Broker trước → Phantom): đảo thứ tự cũng không cứu — Broker đã giao cho kho trừ hàng, DB gặp lỗi constraint ROLLBACK → đơn ma.',
      'Chốt 3 ô cách chữa sai ở đáy: Retry chết theo RAM; Publish trong TX cạn pool & vẫn Phantom; 2PC không khả dụng với broker phổ biến.',
    ],
    qaHint:
      'Hỏi "Sao không dùng 2PC?": các broker phổ biến không hỗ trợ XA/2PC với DB; kể cả làm được, 2PC giữ lock suốt 2 pha và coordinator chết giữa chừng là các bên bị treo.',
  },

  /* 03 · TIẾN HÓA GĐ 0 -> GĐ 5 (02:00) */
  {
    id: 'slide-03-evolution',
    kicker: 'SLIDE 03 · TIẾN HÓA KIẾN TRÚC',
    timeLabel: '02:00',
    title: 'Tiến hóa: từ Monolith 1 DB đến Production Outbox',
    subtitle:
      'Mỗi kiến trúc mới sinh ra từ chính điểm nghẽn chí mạng của giai đoạn trước.',
    layout: 'stage',
    diagramKey: 'evolution',
    takeaway:
      'GĐ 0 (1 DB) đừng dùng Outbox · GĐ 1–4 lần lượt lộ điểm gãy · GĐ 5 bảo vệ đủ cả Publisher lẫn Consumer.',
    speakerNotes: [
      'GĐ 0 (15s): Monolith 1 DB có local ACID — nếu chưa tách DB thì ĐỪNG dùng Outbox.',
      'GĐ 1 → GĐ 2 (40s): Dual-Write sinh Ghost/Phantom; nhét Publish vào TX gặp broker lag 500ms sẽ làm cạn sạch DB Pool.',
      'GĐ 3 → GĐ 4 (45s): Basic Outbox giải phóng API nhưng nhiều worker bị Race/Stale Overwrite; sửa xong Publisher mà quên Consumer Inbox & Quarantine thì vẫn trừ tiền 2x & tắc Poison.',
      'GĐ 5 (20s): Production Baseline = 1 ACID TX + SKIP LOCKED/Fencing + Consumer Inbox 90d + Durable Quarantine.',
    ],
    qaHint:
      'Nếu tới mốc 3:20 mà chưa xong Slide 3, nhảy thẳng từ GĐ 2 sang GĐ 5 rồi qua Slide 4.',
  },

  /* 04 · OUTBOX 3 BƯỚC (01:15) */
  {
    id: 'slide-04-outbox-flow',
    kicker: 'SLIDE 04 · CƠ CHẾ CỐT LÕI',
    timeLabel: '01:15',
    title: 'Transactional Outbox: ghi 1 nơi, chuyển đi sau',
    subtitle:
      'Tách hoàn toàn việc ghi dữ liệu bền (1 ACID TX) khỏi việc gọi mạng qua Broker.',
    layout: 'stage',
    diagramKey: 'outbox-core',
    takeaway:
      'Đảm bảo: không mất sự kiện, không có sự kiện ma, DB không treo theo Broker. Không đảm bảo exactly-once — đó là việc của Bước 3 ([[idempotency]]).',
    speakerNotes: [
      'Bước 1: trong cùng 1 transaction, INSERT orders + INSERT outbox (PENDING). Cùng commit hoặc cùng rollback.',
      'Bước 2: Relay đọc outbox ngoài TX, publish lên Broker kèm Nats-Msg-Id, thành công mới đánh dấu PUBLISHED.',
      'Bước 3: Consumer ghi event_id vào processed_events cùng TX với nghiệp vụ, rồi mới ACK.',
    ],
    qaHint:
      'Hỏi "Relay đọc outbox bằng cách nào?": Polling (SELECT định kỳ) hoặc CDC đọc WAL (Debezium). So sánh chi tiết ở Slide 08.',
  },

  /* 05 · ĐỘ TIN CẬY & SONG SONG (01:10) */
  {
    id: 'slide-05-reliability',
    kicker: 'SLIDE 05 · ĐỘ TIN CẬY & SONG SONG',
    timeLabel: '01:10',
    title: 'Reliability & Concurrency: Chống trùng, Song song & Thứ tự',
    subtitle:
      '3 bảo chứng bắt buộc khi chạy nhiều Relay và nhiều Consumer ở tải Production.',
    layout: 'stage',
    diagramKey: 'production-guards',
    takeaway:
      '[[consumer_inbox]] chặn trùng · [[skip_locked]] + [[fencing_token]] bảo vệ Multi-Relay · Chia làn aggregate_id + Version Guard giữ thứ tự.',
    speakerNotes: [
      'Tab 1 (Idempotency · 25s): Giao nhận là at-least-once → Consumer ghi UNIQUE(event_id) vào processed_events cùng TX với nghiệp vụ.',
      'Tab 2 (Multi-Relay · 25s): Nhiều relay dùng FOR UPDATE SKIP LOCKED + lease 30s; claim_generation (fencing token) chặn relay cũ tỉnh dậy sau GC pause ghi đè.',
      'Tab 3 (Ordering · 20s): SKIP LOCKED tự nó phá thứ tự → chia làn theo aggregate_id + Consumer kiểm tra version liên tiếp.',
    ],
    qaHint:
      'Hỏi "Fencing token có chặn gửi trùng lên broker không?": không. Nó chỉ chặn relay cũ ghi đè trạng thái trong DB; gửi trùng do dedup của broker và consumer idempotent chặn.',
  },

  /* 06 · SỰ CỐ & PHỤC HỒI (01:15) */
  {
    id: 'slide-06-recovery',
    kicker: 'SLIDE 06 · SỰ CỐ & PHỤC HỒI',
    timeLabel: '01:15',
    title: 'Failure & Recovery: 5 kịch bản sự cố & tự phục hồi',
    subtitle:
      'Chứng minh hệ thống tự phục hồi sạch khi gặp Crash, Timeout, Broker Down, Poison và Replay.',
    layout: 'stage',
    diagramKey: 'failure-recovery',
    takeaway:
      'NATS JetStream gọi msg.term() KHÔNG tự đẩy sang DLQ — bắt buộc ghi bền [[quarantine]] trước khi term().',
    speakerNotes: [
      '1 · Crash (15s): Relay chết giữa chừng → hết lease 30s, Standby Relay tự reclaim và publish tiếp.',
      '2 · Timeout (15s): Publish/ACK quá hạn → cắt theo deadline cứng, DB Pool của API không ảnh hưởng.',
      '3 · Broker Down (15s): Broker sập → Order API vẫn trả 200 OK, Outbox DB giữ backlog bền.',
      '4 · Poison (15s): Payload hỏng schema → ghi bền event_quarantine TRƯỚC khi gọi msg.term().',
      '5 · Replay (15s): Archive Replay ngày 45 → Consumer Inbox (90d) chặn xử lý kép.',
    ],
    qaHint:
      'Nếu tới mốc 7:00 chưa xong Slide 6, chỉ trình diễn 2 kịch bản Crash và Poison rồi sang Slide 7.',
  },

  /* 07 · VẬN HÀNH PRODUCTION (01:00) */
  {
    id: 'slide-07-operations',
    kicker: 'SLIDE 07 · VẬN HÀNH PRODUCTION',
    timeLabel: '01:00',
    title: 'Operations: Retry, Monitoring, Retention & Partitioning',
    subtitle: '4 trụ vận hành để bảng outbox khỏe dài hạn, không phình đĩa và không mù cảnh báo.',
    layout: 'ops_grid',
    opsPillars: [
      {
        id: 'ops-retry',
        tag: '01 · RETRY & BACKOFF',
        title: 'Exponential Backoff + Jitter',
        detail:
          'Tăng thời gian chờ (1s → 2s → 4s → 8s) + jitter tránh retry storm khi Broker hồi phục; quá ngưỡng đẩy sang [[quarantine]] + Alert.',
        tone: 'warn',
      },
      {
        id: 'ops-mon',
        tag: '02 · MONITORING',
        title: 'Chỉ số vàng: Oldest PENDING Age',
        detail:
          'Số lượng dòng outbox có thể tăng lúc flash sale, nhưng tuổi dòng PENDING cũ nhất tăng vọt là dấu hiệu Relay kẹt. Luôn alert khi Quarantine > 0.',
        tone: 'accent',
      },
      {
        id: 'ops-ret',
        tag: '03 · RETENTION',
        title: 'Inbox ≥ Archive Replay Horizon',
        detail:
          'Cửa sổ dedup trên Broker chỉ ~2 phút. Nếu hệ thống cho phép Replay trong 90 ngày, bảng [[consumer_inbox]] bắt buộc giữ tối thiểu 90 ngày.',
        tone: 'success',
      },
      {
        id: 'ops-part',
        tag: '04 · PARTITIONING',
        title: 'DROP PARTITION (O(1), 0 Bloat)',
        detail:
          'Chia partition theo ngày/tuần → Archive → [[drop_partition]]. Tuyệt đối tránh cron DELETE hàng triệu dòng gây dead tuples & đè autovacuum.',
        tone: 'danger',
      },
    ],
    takeaway:
      'Giám sát Oldest PENDING Age · Giữ Inbox ≥ 90 ngày · Dọn bảng bằng DROP PARTITION thay vì DELETE.',
    speakerNotes: [
      '1 · Retry (15s): Backoff + jitter tránh bão tải; lỗi vĩnh viễn chuyển Quarantine.',
      '2 · Monitoring (15s): Nhấn mạnh Oldest PENDING Age là chỉ số quan trọng nhất.',
      '3 · Retention (15s): Broker dedup 2 phút không cứu được Replay ngày 45.',
      '4 · Partitioning (15s): DROP PARTITION giải phóng tức thì ở O(1), không bloat.',
    ],
    qaHint:
      'Hỏi "Sao không chạy cronjob DELETE WHERE status = PUBLISHED mỗi đêm?": DELETE hàng triệu dòng tạo dead tuples, làm phình index và đè autovacuum ảnh hưởng DB chính.',
  },

  /* 08 · TRADE-OFF (01:00) */
  {
    id: 'slide-08-tradeoff',
    kicker: 'SLIDE 08 · ĐÁNH ĐỔI',
    timeLabel: '01:00',
    title: 'Publishing Strategies: Polling vs CDC & khi nào KHÔNG dùng',
    subtitle: 'Chọn công cụ vừa sức đội ngũ và tránh over-engineering.',
    layout: 'tradeoff',
    tradeoff: {
      costs: [
        'Thêm độ trễ: tối đa 1 chu kỳ polling (tuỳ cấu hình).',
        'Thêm bảng phải dọn: dùng [[drop_partition]] thay vì DELETE.',
        'Thêm Relay phải vận hành và giám sát tuổi PENDING.',
        'Chấp nhận [[at_least_once]]: mọi Consumer bắt buộc [[idempotency]].',
      ],
      comparison: [
        { dimension: 'Cách đọc', polling: 'SELECT định kỳ (SKIP LOCKED)', cdc: 'Đọc [[wal]] / transaction log (Debezium)' },
        { dimension: 'Độ trễ', polling: 'Thêm tối đa 1 chu kỳ poll', cdc: 'Thấp, gần realtime' },
        { dimension: 'Tải lên DB', polling: 'Query định kỳ kể cả lúc rỗng', cdc: 'Không query, nhưng giữ replication slot' },
        { dimension: 'Vận hành', polling: 'Đơn giản: App + DB sẵn có', cdc: 'Thêm Kafka Connect / connector' },
        { dimension: 'Rủi ro', polling: 'Backlog khi relay chậm', cdc: '[[wal]] phình đầy ổ khi connector chết lâu' },
        { dimension: 'Hợp với', polling: 'Đa số hệ thống, đội nhỏ', cdc: 'Tải lớn, có đội Platform / Infra' },
      ],
      whenNotToUse: [
        'Monolith dùng chung 1 database (dùng thẳng local ACID)',
        'Dữ liệu chấp nhận mất (log, clickstream, metrics)',
        'Không ai tiêu thụ sự kiện bất đồng bộ',
      ],
    },
    speakerNotes: [
      'Cái giá: thêm độ trễ, thêm bảng phải dọn, thêm relay phải vận hành, chấp nhận at-least-once.',
      'Polling đơn giản, đủ dùng cho đa số hệ thống; CDC đọc WAL trễ thấp nhưng thêm rủi ro WAL phình ổ đĩa.',
      'Chốt 3 trường hợp KHÔNG cần Outbox ở thanh đỏ phía dưới.',
    ],
    qaHint:
      'Hỏi "WAL phình là sao?": CDC giữ replication slot; connector chết thì Postgres phải giữ toàn bộ WAL chưa đọc cho tới khi connector hồi hoặc slot bị xóa.',
  },

  /* 09 · TÓM TẮT (00:30) */
  {
    id: 'slide-09-summary',
    kicker: 'SLIDE 09 · TÓM TẮT',
    timeLabel: '00:30',
    title: 'Tóm tắt Transactional Outbox',
    subtitle: '3 dòng cốt lõi và 1 câu chốt duy nhất.',
    layout: 'summary',
    summaryLines: [
      {
        label: 'LÀ GÌ',
        text: 'Ghi dữ liệu nghiệp vụ và ý định phát sự kiện vào cùng 1 transaction; Relay riêng đẩy lên Broker và thử lại đến khi thành công; Consumer xử lý [[idempotency]] vì sự kiện có thể đến hơn 1 lần.',
        tone: 'accent',
      },
      {
        label: 'ĐƯỢC',
        text: 'Không mất sự kiện (0 [[ghost_order]]), không có sự kiện ma (0 [[phantom_event]]), database không bị treo theo Broker.',
        tone: 'success',
      },
      {
        label: 'TRẢ GIÁ',
        text: 'Thêm độ trễ, thêm bảng phải dọn ([[drop_partition]]), thêm Relay phải vận hành, và chấp nhận [[at_least_once]].',
        tone: 'warn',
      },
    ],
    takeaway: 'Đừng cố ghi 2 nơi cùng lúc. Ghi 1 nơi cho chắc, rồi chuyển đi sau.',
    speakerNotes: [
      'Đọc chậm 3 dòng Là gì / Được / Trả giá.',
      'Dừng 1 nhịp rồi đọc rõ câu chốt.',
    ],
    qaHint: 'Nếu bị hỏi "chỉ nhớ 1 điều thì nhớ gì?": câu chốt trên slide.',
  },

  /* 10 · HỎI ĐÁP (13 CÂU Q&A THỰC CHIẾN) */
  {
    id: 'slide-10-qa',
    kicker: 'SLIDE 10 · NGÂN HÀNG HỎI ĐÁP',
    timeLabel: 'Q&A',
    title: 'Hỏi đáp thực chiến (13 câu thường gặp)',
    subtitle: 'Bấm trực tiếp vào câu hỏi khán giả nêu ra để mở đáp án ngắn gọn dưới 30 giây.',
    layout: 'qa_bank',
    qaItems: [
      {
        question: 'Sao không dùng 2PC (two-phase commit)?',
        answer:
          'Các broker phổ biến (Kafka, RabbitMQ, NATS) không hỗ trợ XA/2PC với database. Kể cả làm được, 2PC giữ lock suốt 2 pha và buộc DB sống chết cùng broker; coordinator chết giữa chừng là các bên bị treo. Outbox vẫn nhận đơn khi broker sập và gửi bù sau.',
      },
      {
        question: 'Outbox có đảm bảo exactly-once không?',
        answer:
          'Không, chỉ [[at_least_once]]. Trùng đến từ 2 phía: relay chết sau khi broker nhận nhưng trước khi đánh dấu PUBLISHED, và consumer chết sau khi xử lý nhưng trước khi ACK. "Exactly-once" thực tế là at-least-once + consumer [[idempotency]].',
      },
      {
        question: 'Kafka có transaction, sao không dùng luôn?',
        answer:
          'Kafka transaction chỉ nguyên tử trong phạm vi Kafka (consume → process → produce). Nó không bao gồm database bên ngoài, nên vẫn không giải được [[dual_write]] giữa Postgres và Kafka.',
      },
      {
        question: 'Đã có dedup ở broker (Nats-Msg-Id, Kafka idempotent producer), bỏ processed_events được không?',
        answer:
          'Không. Dedup của broker chỉ chặn trùng phía publish trong một cửa sổ ngắn (~2 phút). Nó không chặn được consumer xử lý xong rồi chết trước ACK, cũng không chặn khi replay sự kiện cũ.',
      },
      {
        question: 'Outbox PUBLISHED có nghĩa là kho đã xử lý xong?',
        answer:
          'Không. PUBLISHED chỉ có nghĩa broker đã xác nhận nhận được. Consumer có thể đang lag, đang retry hoặc lỗi. Muốn biết nghiệp vụ xong phải theo dõi phía consumer.',
      },
      {
        question: 'Có cách nào khác ngoài Outbox không?',
        answer:
          '"Listen to yourself": publish sự kiện trước, chính service tự consume để ghi DB (đổi lại DB cập nhật chậm hơn và broker là nguồn chân lý). Hoặc CDC đọc thẳng bảng nghiệp vụ, nhưng schema DB bị lộ thành hợp đồng sự kiện.',
      },
      {
        question: 'Fencing token để làm gì?',
        answer:
          'Relay bị GC pause lâu hơn lease, dòng bị relay khác lấy lại, rồi relay cũ tỉnh dậy ghi đè trạng thái. Mỗi lần claim tăng claim_generation ([[fencing_token]]); UPDATE chỉ thành công khi generation còn khớp. Nó không chặn gửi trùng lên broker.',
      },
      {
        question: 'Chọn chu kỳ polling thế nào?',
        answer:
          'Đánh đổi giữa độ trễ và tải lên DB. Có thể poll ngay lần nữa khi batch vừa đầy, ngủ lâu hơn khi rỗng, hoặc dùng LISTEN/NOTIFY của Postgres để đánh thức relay. Con số cụ thể phải đo trên tải thật.',
      },
      {
        question: 'Dọn bảng outbox thế nào?',
        answer:
          'Partition theo thời gian, archive rồi [[drop_partition]] khi mọi dòng đã ở trạng thái cuối. Tránh DELETE hàng loạt vì gây bloat và đè autovacuum. Không drop partition còn dòng lỗi.',
      },
      {
        question: 'Payload sự kiện nên chứa gì?',
        answer:
          'Đủ để consumer xử lý mà không phải gọi ngược lại, nhưng hạn chế dữ liệu cá nhân. Có event_id, aggregate_id, version và event_version để tiến hóa schema mà không làm vỡ consumer cũ.',
      },
      {
        question: 'Cần giám sát những gì?',
        answer:
          'Tuổi của sự kiện cũ nhất chưa gửi (Oldest PENDING Age — chỉ số quan trọng nhất), số sự kiện lỗi, kích thước bảng outbox, consumer lag và số sự kiện trong [[quarantine]].',
      },
      {
        question: 'Outbox liên quan gì tới Saga?',
        answer:
          'Saga là quy trình nhiều bước giữa các service; mỗi bước cần phát sự kiện tin cậy. Outbox là "đường ống" đảm bảo sự kiện từng bước không mất, Saga là "kịch bản" điều phối và bù trừ.',
      },
      {
        question: 'Scale nhiều consumer trên NATS JetStream mà vẫn giữ thứ tự theo aggregate thế nào?',
        answer:
          'JetStream không có Kafka-like key partitioning tự động. Cần chia partition theo (aggregate_type, aggregate_id) bằng Consistent/Rendezvous Hashing (tránh hash(key) % worker_count), kèm Dynamic Lease Ownership và Fencing tại state boundary.',
      },
    ],
    speakerNotes: [
      'Mở câu hỏi tương ứng khi khán giả hỏi; mỗi đáp án không quá 30 giây.',
      'Câu không chắc: thừa nhận, ghi lại, hẹn trả lời sau buổi.',
    ],
    qaHint:
      'Câu hỏi nằm ngoài phạm vi (Saga, CQRS): trả lời 1 câu rồi kéo về Outbox.',
  },
];
