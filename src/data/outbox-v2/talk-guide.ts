/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Talk variant (v2) of the Outbox topic: a 10-minute presentation built around one concrete problem
 * (order placed → inventory must reserve stock). The spoken script lives in docs/outbox-v2-talk/script.md;
 * keep both in sync.
 */

import { FeynmanGuide } from '../../types/architecture';
import { feynmanGuides } from '../feynmanSlideData';

export const outboxV2TalkGuide: FeynmanGuide = {
  topicId: 'outbox-v2',
  oneSentenceEssence:
    'Transactional Outbox ghi dữ liệu nghiệp vụ và sự kiện cần phát vào cùng 1 transaction của database; một relay riêng đọc bảng outbox và đẩy lên broker, thử lại đến khi thành công; consumer xử lý idempotent vì sự kiện có thể đến hơn một lần.',
  everydayAnalogy: {
    title: 'Bài toán: đặt hàng xong, kho phải biết để giữ hàng',
    story:
      'Khách đặt đơn #8842. Order Service lưu đơn vào database của mình, rồi gửi sự kiện OrderCreated lên message broker để Inventory Service giữ hàng. Hai service có hai database riêng nên không có transaction chung. Nếu Order Service bị kill (deploy, OOM, mất mạng) đúng sau khi lưu đơn mà chưa kịp gửi sự kiện, đơn vẫn nằm trong database nhưng kho không bao giờ biết: hàng không được giữ, có thể bán vượt tồn, và không ai phát hiện cho tới khi khách khiếu nại.',
    mappings: [
      {
        everydayConcept: 'Khách bấm "Đặt hàng", hệ thống lưu đơn #8842',
        everydayShort: 'Lưu đơn',
        systemEquivalent: 'INSERT orders trong Order DB',
        systemShort: 'Order DB',
        whyItMatches: 'Lệnh ghi thứ nhất: nằm trong transaction của Order DB.',
      },
      {
        everydayConcept: 'Báo cho kho giữ hàng cho đơn #8842',
        everydayShort: 'Báo kho',
        systemEquivalent: 'Publish OrderCreated lên broker',
        systemShort: 'Broker',
        whyItMatches: 'Lệnh ghi thứ hai: nằm ngoài transaction, không có ranh giới nguyên tử chung với lệnh thứ nhất.',
      },
      {
        everydayConcept: 'Kho trừ tồn kho cho đơn',
        everydayShort: 'Kho trừ hàng',
        systemEquivalent: 'Inventory consumer cập nhật tồn kho',
        systemShort: 'Inventory',
        whyItMatches: 'Hệ thống phía sau chỉ biết có đơn khi nhận được sự kiện.',
      },
      {
        everydayConcept: 'Mỗi đơn chỉ được trừ kho đúng 1 lần',
        everydayShort: 'Trừ 1 lần',
        systemEquivalent: 'Consumer idempotent (processed_events)',
        systemShort: 'Idempotent',
        whyItMatches: 'Sự kiện có thể đến 2 lần; tác dụng phụ chỉ được xảy ra 1 lần.',
      },
    ],
  },
  misconceptions: [
    {
      myth: '"Ghi DB trước rồi publish, publish lỗi thì retry là đủ."',
      mythShort: 'Ghi DB rồi publish, lỗi thì retry',
      productionReality:
        'Lệnh retry nằm trong bộ nhớ của process. Process bị kill ngay sau COMMIT thì không còn ai nhớ phải retry: sự kiện mất vĩnh viễn.',
      realityShort: 'Retry trong RAM chết cùng process → vẫn mất sự kiện',
      riskTag: 'SILENT DATA LOSS',
    },
    {
      myth: '"Đưa lệnh publish vào trong DB transaction là nguyên tử rồi."',
      mythShort: 'Publish trong transaction là nguyên tử',
      productionReality:
        'Broker không tham gia transaction của database. Publish thành công rồi COMMIT lỗi thì message đã đi, không thu hồi được: Phantom Event. Thêm nữa, transaction giữ connection và lock trong lúc chờ mạng, broker chậm là cạn pool.',
      realityShort: 'COMMIT lỗi sau publish → vẫn Phantom, lại còn cạn pool',
      riskTag: 'PHANTOM EVENT',
    },
    {
      myth: '"Dùng Outbox là có exactly-once."',
      mythShort: 'Outbox = exactly-once',
      productionReality:
        'Outbox cho at-least-once. Relay có thể gửi trùng (chết sau khi broker nhận, trước khi đánh dấu PUBLISHED), consumer có thể nhận trùng (chết trước khi ACK). Consumer phải idempotent.',
      realityShort: 'At-least-once → consumer bắt buộc idempotent',
      riskTag: 'DOUBLE SIDE-EFFECT',
    },
  ],
  firstPrinciples: [
    {
      number: '01',
      title: 'Chỉ ghi 1 nơi, chuyển đi sau',
      explanation: 'Dữ liệu nghiệp vụ và dòng outbox commit chung 1 transaction: cùng có hoặc cùng mất.',
    },
    {
      number: '02',
      title: 'Gọi mạng nằm ngoài transaction',
      explanation: 'Relay claim dòng outbox bằng transaction rất ngắn, commit, rồi mới publish lên broker.',
    },
    {
      number: '03',
      title: 'Chấp nhận trùng, chặn tác dụng phụ trùng',
      explanation: 'Consumer ghi event_id vào processed_events trong cùng transaction với nghiệp vụ, rồi mới ACK.',
    },
  ],
  teachBack: {
    prompt:
      'Giải thích trong 3–4 câu: Dual Write là gì? Vì sao "ghi DB rồi publish, lỗi thì retry" và "publish trong transaction" đều không cứu được? Outbox giải quyết bằng cách nào và còn phải trả giá gì?',
    sampleHint:
      'Mạch 4 ý: (1) 2 hệ thống không có ranh giới nguyên tử chung → Ghost & Phantom, (2) retry chết cùng process; broker không tham gia transaction, (3) ghi chung 1 transaction + relay ngoài transaction, (4) đổi lại: trễ hơn, thêm bảng, at-least-once.',
    rubricCheckpoints: [
      'Nêu được Dual Write lệch theo cả 2 chiều (Ghost và Phantom), không chỉ "mất dữ liệu".',
      'Giải thích được vì sao retry trong process và publish trong transaction đều thất bại.',
      'Nêu đúng cơ chế 3 bước của Outbox và lý do consumer phải idempotent.',
    ],
  },
  speakerCues: [
    'Mở sơ đồ Trước/Sau: Dual-Write gãy giữa 2 lệnh vs Outbox gộp 1 ACID TX.',
    'Bật toggle 2 chiều Dual-Write (Ghost ↔ Phantom) và 3 cách chữa gãy.',
    'Đi qua 6 giai đoạn tiến hóa GĐ 0 → GĐ 5 và bấm Mô phỏng điểm nghẽn.',
    'Sơ đồ 3 bước (Message Broker), rồi bấm Stress Test của GĐ 5.',
    '3 chế độ SVG: Idempotency, Multi-Relay SKIP LOCKED/Fencing, và Ordering.',
    '5 kịch bản phục hồi trên 1 sơ đồ: Crash, Timeout, Broker Down, Poison, Replay.',
    '4 trụ vận hành Production: Retry Backoff, 4 chỉ số Monitoring, Retention 90d, Partitioning.',
    'So sánh Polling vs CDC, cái giá phải trả, và khi nào không dùng.',
    'Đọc 3 dòng tóm tắt và câu chốt.',
    'Mở ngân hàng Q&A theo câu hỏi của khán giả.',
  ],
  visualDeck: feynmanGuides.outbox.visualDeck,
  tenMinuteDeck: {
    totalSeconds: 600,
    hookHighlight: {
      problemTitle:
        'Đơn #8842 đã lưu vào database, nhưng kho không hề biết — chỉ vì service bị kill đúng lúc giữa 2 lệnh ghi.',
      patternDefinition:
        'Transactional Outbox: ghi đơn hàng và "việc cần báo cho kho" vào cùng 1 transaction; một relay riêng chuyển sự kiện lên broker sau.',
      meaningLine:
        'Không cố ghi nguyên tử vào 2 hệ thống. Ghi 1 nơi cho chắc, chuyển đi sau, và để phía nhận chịu được trùng lặp.',
      threeAnchors: [
        {
          label: 'Không mất sự kiện',
          value: 'Ghi chung 1 transaction',
          detail: 'Đơn hàng và sự kiện cùng commit hoặc cùng rollback.',
        },
        {
          label: 'DB không treo theo broker',
          value: 'Publish ngoài transaction',
          detail: 'Broker chậm hay sập, API vẫn nhận đơn; relay gửi bù khi broker hồi lại.',
        },
        {
          label: 'Không xử lý trùng',
          value: 'Consumer idempotent',
          detail: 'Sự kiện có thể đến 2 lần, nhưng kho chỉ trừ hàng 1 lần.',
        },
      ],
    },
    quickGlossaryIds: [
      'gl_dual_write',
      'gl_at_least_once',
      'gl_skip_locked',
      'gl_fencing_token',
      'gl_consumer_inbox',
      'gl_head_of_line',
      'gl_quarantine_dlq',
      'gl_wal',
    ],
    decisionPillars: [],
    slideSpecs: [
      {
        label: '01 Bài toán',
        kind: 'problem_pattern',
        heading: 'Dual-Write vs Transactional Outbox',
        durationSec: 40,
        timeLabel: '00:40',
        goal: 'So sánh trực quan 1 màn hình: Dual-Write đứt gãy giữa 2 lệnh rời vs Outbox gộp chung 1 ACID TX.',
        scriptBullets: [
          '0:00–0:15: Chỉ sang khung TRÁI (Dual-Write) — kể nhanh đơn #8842: Order DB đã COMMIT nhưng pod bị kill trước khi publish → Kho không hề biết (Ghost Order).',
          '0:15–0:30: Chỉ vào cột Δ THAY ĐỔI ở giữa rồi khung PHẢI — thêm bảng outbox ngay trong cùng 1 ACID TX, Relay chuyển đi ngoài TX, Consumer idempotent.',
          '0:30–0:40: Lộ trình 7 mảnh ghép: bài toán → tiến hóa → cơ chế cốt lõi → độ tin cậy/song song → sự cố & phục hồi → vận hành → trade-off.',
        ],
        qaTrap:
          'Hỏi "Chuyện này hiếm lắm, có đáng không?": hiếm trên từng request, nhưng ở quy mô lớn thì chắc chắn xảy ra — mỗi lần deploy, OOM hay mất mạng là một cơ hội. Và khi xảy ra thì không ai phát hiện cho tới khi khách khiếu nại.',
      },
      {
        label: '02 Dual Write',
        kind: 'dual_write',
        heading: 'Dual-Write gãy theo cả 2 chiều',
        durationSec: 40,
        timeLabel: '00:40',
        goal: 'Cho khán giả thấy đảo thứ tự ghi DB/Broker vẫn gãy (Ghost ↔ Phantom) và 3 cách chữa quen thuộc đều thất bại.',
        scriptBullets: [
          'Chiều 1 (DB trước → Ghost): COMMIT xong rồi pod bị kill → đơn có trong DB, kho không biết.',
          'Bấm tab Chiều 2 (Broker trước → Phantom): đảo thứ tự cũng không cứu — Broker đã giao cho kho trừ hàng, DB gặp lỗi constraint ROLLBACK → đơn ma.',
          'Chỉ 3 ô dưới đáy: Retry chết cùng RAM; Publish trong TX làm cạn DB Pool & vẫn Phantom; 2PC/XA không được Kafka/NATS/RabbitMQ hỗ trợ.',
        ],
        qaTrap:
          'Hỏi "Sao không dùng 2PC?": các broker phổ biến (Kafka, RabbitMQ, NATS) không hỗ trợ XA/2PC với database. Kể cả làm được, 2PC giữ lock suốt 2 pha và buộc DB sống chết cùng broker; coordinator chết giữa chừng là các bên bị treo.',
      },
      {
        label: '03 Tiến hóa',
        kind: 'ladder',
        heading: 'Tiến hóa: từ Monolith 1 DB đến Production Outbox',
        ladderView: { stageCodes: ['GĐ 0', 'GĐ 1', 'GĐ 2', 'GĐ 3', 'GĐ 4', 'GĐ 5'], initialScenarioId: 'gd1_ghost' },
        durationSec: 120,
        timeLabel: '02:00',
        goal: 'Đi xuyên suốt 6 giai đoạn tiến hóa kiến trúc (GĐ 0 → GĐ 5) để thấy mỗi giải pháp mới sinh ra từ chính điểm nghẽn của giai đoạn trước.',
        scriptBullets: [
          'GĐ 0 (15s): Monolith 1 DB có local ACID — nếu chưa tách DB thì ĐỪNG dùng Outbox. Tách DB là mất ACID chung.',
          'GĐ 1 → GĐ 2 (40s): Bấm Mô phỏng trên GĐ 1 (Ghost / Phantom) rồi nhảy GĐ 2 (Publish trong TX → Broker lag làm cạn DB Pool).',
          'GĐ 3 → GĐ 4 (45s): Basic Outbox giải phóng API nhưng nhiều worker bị Race / Stale Overwrite; sửa Publisher xong mà quên Consumer Inbox & Quarantine thì vẫn trừ tiền 2x & tắc Poison.',
          'GĐ 5 (20s): Nhấn nút Tiếp → GĐ 5 (Production Baseline): Atomic TX + SKIP LOCKED/Fencing + Consumer Inbox + Durable Quarantine.',
        ],
        qaTrap:
          'Hỏi "Đảo thứ tự publish trước rồi mới commit có hơn không?": không, chỉ đổi Ghost thành Phantom. Thứ tự nào cũng còn một khe hở giữa 2 lệnh ghi.',
      },
      {
        label: '04 Outbox',
        kind: 'outbox_flow',
        heading: 'Transactional Outbox: ghi 1 nơi, chuyển đi sau',
        ladderView: { stageCodes: ['GĐ 5'], initialScenarioId: 'gd5_stress_all' },
        durationSec: 75,
        timeLabel: '01:15',
        goal: 'Giải thích cơ chế 3 bước cốt lõi rồi chứng minh bằng Stress Test của GĐ 5.',
        scriptBullets: [
          'Bước 1: trong cùng 1 transaction, INSERT đơn hàng + INSERT 1 dòng outbox ("cần báo kho: đơn #8842"). Commit thì cả hai cùng có, rollback thì cả hai cùng mất.',
          'Bước 2: relay đọc outbox, publish lên broker, thành công mới đánh dấu PUBLISHED. Relay chết thì dòng vẫn nằm trong DB, lần sau gửi lại.',
          'Bước 3: consumer idempotent — vì bước 2 có thể gửi trùng.',
          'Bấm "Stress Test": broker crash + replay + poison cùng lúc → không mất đơn, không trừ kép.',
        ],
        qaTrap:
          'Hỏi "Relay đọc outbox bằng cách nào?": polling (SELECT định kỳ) hoặc CDC đọc WAL (Debezium). So sánh chi tiết ở slide Trade-off.',
      },
      {
        label: '05 Độ tin cậy',
        kind: 'edge_cases',
        heading: 'Reliability & Concurrency: Chống trùng, Song song & Thứ tự',
        durationSec: 70,
        timeLabel: '01:10',
        goal: 'Chuyển qua 3 tab SVG để chốt 3 bảo chứng: Idempotency, Multi-Relay Locking/Fencing, và Per-Aggregate Ordering.',
        scriptBullets: [
          'Tab 1 (Idempotency · 25s): Giao nhận là at-least-once → Consumer ghi UNIQUE(event_id) vào processed_events cùng TX với nghiệp vụ (ON CONFLICT DO NOTHING).',
          'Tab 2 (Multi-Relay · 25s): Nhiều relay dùng FOR UPDATE SKIP LOCKED + lease 30s; claim_generation (fencing token) chặn relay cũ tỉnh dậy sau GC pause ghi đè.',
          'Tab 3 (Ordering · 20s): SKIP LOCKED tự nó phá thứ tự → chia làn theo aggregate_id (chỉ claim event cũ nhất của mỗi aggregate) + Consumer kiểm tra version liên tiếp.',
        ],
        qaTrap:
          'Hỏi "Fencing token có chặn được gửi trùng lên broker không?": không. Nó chỉ chặn relay cũ ghi đè trạng thái trong DB; gửi trùng do dedup của broker và consumer idempotent chặn.',
      },
      {
        label: '06 Sự cố',
        kind: 'failure_recovery',
        heading: 'Failure & Recovery: 5 kịch bản sự cố & tự phục hồi',
        durationSec: 75,
        timeLabel: '01:15',
        goal: 'Bấm lần lượt 5 kịch bản trên cùng 1 sơ đồ để chứng minh hệ thống tự phục hồi khi gặp Crash, Timeout, Broker Down, Poison và Replay.',
        scriptBullets: [
          '1 · Crash (15s): Relay chết giữa chừng → hết lease 30s, Standby Relay tự reclaim và publish tiếp, không mất tin.',
          '2 · Timeout (15s): Publish / ACK quá hạn → cắt theo deadline cứng, DB Pool của Order API không hề bị ảnh hưởng.',
          '3 · Broker Down (15s): Broker sập → Order API vẫn trả 200 OK, Outbox DB giữ backlog bền và tự xả khi Broker hồi.',
          '4 · Poison (15s): Payload hỏng schema → ghi bền event_quarantine TRƯỚC khi gọi msg.term(), không làm tắc hàng đợi.',
          '5 · Replay (15s): Archive Replay ngày 45 → Consumer Inbox chặn xử lý kép, 0x side-effect.',
        ],
        qaTrap:
          'Hỏi "NATS gọi msg.term() có tự đưa sang DLQ không?": không. Term() chỉ chấm dứt delivery trên JetStream; nếu không ghi bền vào bảng event_quarantine trước khi gọi Term(), dữ liệu sự kiện sẽ mất sạch.',
      },
      {
        label: '07 Vận hành',
        kind: 'operations',
        heading: 'Operations: Retry, Monitoring, Retention & Partitioning',
        durationSec: 60,
        timeLabel: '01:00',
        goal: 'Chốt 4 trụ vận hành Production để hệ thống chạy ổn định dài hạn mà không phình bảng hay mù cảnh báo.',
        scriptBullets: [
          '1 · Retry & Backoff (15s): Exponential backoff (1s → 2s → 4s → 8s) + jitter tránh retry storm; quá ngưỡng chuyển Quarantine + Alert.',
          '2 · Monitoring (15s): 4 chỉ số vàng — quan trọng nhất là Oldest PENDING Age (tuổi sự kiện chưa gửi cũ nhất), tiếp theo là Quarantine > 0, Outbox Size, Consumer Lag.',
          '3 · Retention (15s): Broker dedup chỉ 2 phút; Consumer Inbox phải giữ ≥ Archive Replay Horizon (ví dụ 90 ngày).',
          '4 · Partitioning (15s): Chia partition theo ngày/tuần → Archive → DETACH/DROP PARTITION (O(1), 0 bloat); tuyệt đối tránh DELETE hàng loạt.',
        ],
        qaTrap:
          'Hỏi "Sao không chạy cronjob DELETE WHERE status = PUBLISHED mỗi đêm?": DELETE hàng triệu dòng tạo dead tuples, làm phình bảng/index và đè autovacuum ảnh hưởng trực tiếp tới DB chính. DROP PARTITION giải phóng tức thì ở O(1).',
      },
      {
        label: '08 Trade-off',
        kind: 'talk_tradeoff',
        heading: 'Publishing Strategies: Polling vs CDC & khi nào KHÔNG dùng',
        durationSec: 60,
        timeLabel: '01:00',
        goal: 'So thẳng Polling với CDC/Debezium, nêu cái giá phải trả và 3 trường hợp không nên dùng Outbox.',
        scriptBullets: [
          'Cái giá: thêm độ trễ, thêm bảng phải dọn, thêm relay phải vận hành, chấp nhận at-least-once.',
          'Polling đơn giản, chạy với mọi DB nhưng trễ hơn và tốn query; CDC (Debezium đọc WAL) trễ thấp nhưng phải vận hành connector và có rủi ro WAL phình.',
          'Không cần Outbox khi: monolith 1 database, dữ liệu chấp nhận mất, hoặc không ai tiêu thụ sự kiện.',
        ],
        qaTrap:
          'Hỏi "WAL phình là sao?": CDC giữ một replication slot; connector chết thì Postgres phải giữ lại toàn bộ WAL chưa đọc, ổ đĩa đầy dần cho tới khi connector hồi lại hoặc slot bị xoá.',
      },
      {
        label: '09 Tóm tắt',
        kind: 'talk_summary',
        heading: 'Tóm tắt Transactional Outbox',
        durationSec: 30,
        timeLabel: '00:30',
        goal: 'Khoá lại pattern trong 3 dòng và một câu chốt dễ nhớ.',
        scriptBullets: ['Đọc 3 dòng Là gì / Được / Trả giá.', 'Dừng 1 nhịp rồi nói câu chốt.'],
        qaTrap: 'Nếu bị hỏi "chỉ nhớ 1 điều thì nhớ gì?": câu chốt trên slide.',
      },
      {
        label: '10 Hỏi đáp',
        kind: 'qa_bank',
        heading: 'Hỏi đáp',
        durationSec: 0,
        timeLabel: 'Q&A',
        goal: 'Mở câu hỏi tương ứng khi khán giả hỏi; mỗi đáp án không quá 30 giây.',
        scriptBullets: ['Câu không chắc: thừa nhận, ghi lại, hẹn trả lời sau buổi.'],
        qaTrap: 'Câu hỏi nằm ngoài phạm vi (Saga, CQRS): trả lời 1 câu rồi kéo về Outbox.',
      },
    ],
    talkContent: {
      dualWrite: {
        definition:
          'Ghi vào 2 hệ thống độc lập (database + message broker) mà không có ranh giới nguyên tử chung. Ghi tuần tự cũng dính: vấn đề không nằm ở "đồng thời".',
        failureCases: [
          {
            id: 'ghost',
            name: 'Ghost — mất sự kiện',
            steps: ['INSERT orders #8842 → COMMIT', 'Pod bị kill trước khi publish', 'Broker không có OrderCreated'],
            consequence: 'Đơn có trong DB, kho không giữ hàng → bán vượt tồn, không ai phát hiện.',
          },
          {
            id: 'phantom',
            name: 'Phantom — sự kiện ma',
            steps: ['Publish OrderCreated #8843', 'INSERT orders lỗi constraint → ROLLBACK', 'Message đã đi, không thu hồi được'],
            consequence: 'Kho trừ hàng cho một đơn không tồn tại.',
          },
        ],
        failedFixes: [
          {
            attempt: 'Ghi DB rồi publish, lỗi thì retry',
            whyItFails: 'Retry nằm trong RAM. Process chết ngay sau COMMIT thì không còn ai nhớ phải retry.',
          },
          {
            attempt: 'Đưa publish vào trong transaction',
            whyItFails:
              'Broker không tham gia transaction: COMMIT lỗi sau publish vẫn ra Phantom. Còn giữ connection khi chờ mạng → cạn pool.',
          },
          {
            attempt: 'Dùng 2PC / XA',
            whyItFails: 'Broker phổ biến không hỗ trợ XA. Kể cả có: giữ lock 2 pha, DB sống chết cùng broker.',
          },
        ],
        takeaway: 'Không thể ghi nguyên tử vào 2 hệ thống độc lập. Cách duy nhất: chỉ ghi 1 nơi, rồi chuyển đi sau.',
      },
      failureSequences: [
        {
          id: 'ghost',
          tabLabel: 'GĐ 1 · Ghost',
          title: 'GĐ 1 — Ghi DB rồi publish: crash ở giữa là mất sự kiện',
          description:
            'Sequence đặt đơn #8842: Order Service commit vào Order DB, rồi mới publish lên Broker; nếu process chết sau COMMIT thì Inventory không bao giờ nhận sự kiện.',
          lifelines: [
            { id: 'client', label: 'Khách hàng', sublabel: 'Web / App' },
            { id: 'order', label: 'Order Service', sublabel: 'nhận đơn' },
            { id: 'db', label: 'Order DB', sublabel: 'bảng orders' },
            { id: 'broker', label: 'Message Broker', sublabel: 'topic orders' },
            { id: 'inventory', label: 'Inventory', sublabel: 'giữ hàng' },
          ],
          messages: [
            {
              id: 'ghost-request',
              from: 'client',
              to: 'order',
              label: 'POST /orders #8842',
              kind: 'call',
              narration: 'Khách bấm đặt hàng. Order Service nhận đơn #8842.',
            },
            {
              id: 'ghost-commit',
              from: 'order',
              to: 'db',
              label: 'INSERT + COMMIT',
              kind: 'call',
              narration: 'GĐ 1: ghi DB trước. INSERT đơn và COMMIT trong một transaction cục bộ.',
            },
            {
              id: 'ghost-commit-ok',
              from: 'db',
              to: 'order',
              label: 'COMMIT OK',
              kind: 'return',
              narration: 'DB xác nhận: đơn #8842 đã lưu bền vững. Từ đây không rút lại được nữa.',
            },
            {
              id: 'ghost-publish',
              from: 'order',
              to: 'broker',
              label: 'publish OrderCreated',
              kind: 'async',
              narration: 'Đường bình thường: Order Service publish OrderCreated lên Broker.',
            },
            {
              id: 'ghost-deliver',
              from: 'broker',
              to: 'inventory',
              label: 'giữ hàng #8842',
              kind: 'async',
              headline: true,
              narration: 'Inventory nhận sự kiện và giữ hàng. Mọi thứ đúng — miễn là không có gì hỏng.',
            },
            {
              id: 'ghost-lost',
              from: 'order',
              to: 'broker',
              label: '✗ publish không chạy',
              kind: 'failure',
              narration:
                'Nhưng pod bị kill (deploy, OOM) ngay sau COMMIT: lệnh publish không bao giờ chạy. Retry cũng không cứu — process đã chết, không còn ai nhớ phải retry.',
            },
          ],
          fragment: {
            operator: 'ALT',
            guard: '[process còn sống]',
            elseGuard: '[pod bị kill ngay sau COMMIT]',
            fromIndex: 3,
            toIndex: 5,
            dividerAfterIndex: 4,
            lifelineIds: ['order', 'db', 'broker', 'inventory'],
          },
          outcome: 'DB có đơn #8842, kho không biết → Ghost: khách đã đặt nhưng hàng không được giữ, không ai phát hiện.',
        },
        {
          id: 'phantom',
          tabLabel: 'GĐ 2 · Phantom',
          title: 'GĐ 2 — Publish trong transaction: COMMIT lỗi là sự kiện ma',
          description:
            'Sequence đặt đơn #8843: Order Service publish lên Broker khi transaction còn mở; Inventory đã giữ hàng thì COMMIT lỗi và đơn bị rollback.',
          lifelines: [
            { id: 'client', label: 'Khách hàng', sublabel: 'Web / App' },
            { id: 'order', label: 'Order Service', sublabel: 'nhận đơn' },
            { id: 'db', label: 'Order DB', sublabel: 'bảng orders' },
            { id: 'broker', label: 'Message Broker', sublabel: 'topic orders' },
            { id: 'inventory', label: 'Inventory', sublabel: 'giữ hàng' },
          ],
          messages: [
            {
              id: 'phantom-request',
              from: 'client',
              to: 'order',
              label: 'POST /orders #8843',
              kind: 'call',
              narration: 'Khách đặt đơn #8843.',
            },
            {
              id: 'phantom-insert',
              from: 'order',
              to: 'db',
              label: 'BEGIN · INSERT',
              kind: 'call',
              narration: 'GĐ 2: mở transaction, INSERT đơn nhưng chưa COMMIT.',
            },
            {
              id: 'phantom-publish',
              from: 'order',
              to: 'broker',
              label: 'publish OrderCreated',
              kind: 'async',
              narration:
                'Publish ngay trong transaction. Connection DB bị giữ suốt lúc chờ Broker — Broker chậm là cạn connection pool.',
            },
            {
              id: 'phantom-deliver',
              from: 'broker',
              to: 'inventory',
              label: 'giữ hàng #8843',
              kind: 'async',
              narration: 'Broker không tham gia transaction của DB: sự kiện đi luôn, Inventory giữ hàng ngay.',
            },
            {
              id: 'phantom-commit',
              from: 'order',
              to: 'db',
              label: 'COMMIT',
              kind: 'call',
              headline: true,
              narration: 'Đường bình thường: COMMIT thành công, DB và kho khớp nhau.',
            },
            {
              id: 'phantom-rollback',
              from: 'db',
              to: 'order',
              label: '✗ COMMIT lỗi',
              kind: 'failure',
              narration:
                'Nhưng COMMIT có thể lỗi sau khi đã publish: deadlock, mất kết nối, vi phạm constraint. Transaction rollback — sự kiện thì đã đi, không thu hồi được.',
            },
          ],
          fragment: {
            operator: 'ALT',
            guard: '[COMMIT thành công]',
            elseGuard: '[COMMIT lỗi → ROLLBACK]',
            fromIndex: 4,
            toIndex: 5,
            dividerAfterIndex: 4,
            lifelineIds: ['order', 'db'],
          },
          outcome: 'Kho giữ hàng cho đơn #8843 không hề tồn tại → Phantom. Kèm theo: Broker chậm kéo DB treo theo.',
        },
      ],
      outboxFlow: {
        steps: [
          {
            number: '1',
            title: 'Ghi chung 1 transaction',
            detail: 'Lưu đơn hàng và thêm 1 dòng outbox "cần báo kho: đơn #8842". Cùng commit hoặc cùng rollback.',
            codeHint: 'BEGIN; INSERT INTO orders …; INSERT INTO outbox (aggregate_id, type, payload) …; COMMIT;',
          },
          {
            number: '2',
            title: 'Relay chuyển đi',
            detail: 'Tiến trình riêng đọc outbox, publish lên broker, thành công mới đánh dấu PUBLISHED. Lỗi thì thử lại.',
            codeHint: "SELECT … WHERE status = 'PENDING' FOR UPDATE SKIP LOCKED → publish → status = 'PUBLISHED'",
          },
          {
            number: '3',
            title: 'Consumer idempotent',
            detail: 'Kho ghi event_id cùng transaction với việc trừ hàng, rồi mới ACK. Nhận trùng vẫn chỉ trừ 1 lần.',
            codeHint: 'INSERT INTO processed_events (event_id) … ON CONFLICT DO NOTHING; UPDATE inventory …; COMMIT; ACK',
          },
        ],
        guarantee:
          'Đảm bảo: không mất sự kiện, không có sự kiện ma, DB không treo theo broker. Không đảm bảo: exactly-once delivery — đó là việc của bước 3.',
      },
      edgeCases: [
        {
          id: 'duplicate',
          title: 'Sự kiện bị gửi trùng',
          whatHappens:
            'Relay publish xong, broker đã lưu, nhưng relay chết trước khi đánh dấu PUBLISHED → khởi động lại gửi lần nữa. Consumer trừ kho xong nhưng chết trước khi ACK → broker gửi lại.',
          fix: 'Consumer idempotent: ghi event_id vào processed_events (unique) trong CÙNG transaction với việc trừ kho. Dedup của broker chỉ là lớp phụ vì cửa sổ dedup ngắn.',
          codeHint: 'INSERT INTO processed_events (event_id) VALUES ($1) ON CONFLICT DO NOTHING',
          demoScenarioId: 'gd4_double_charge',
        },
        {
          id: 'concurrent-relays',
          title: 'Nhiều relay bốc cùng 1 dòng',
          whatHappens:
            'Scale 3 relay, cả 3 cùng SELECT các dòng PENDING → gửi trùng gấp 3. Relay đang giữ dòng thì chết → dòng kẹt.',
          fix: 'FOR UPDATE SKIP LOCKED để mỗi dòng chỉ 1 relay claim; lease (locked_until) hết hạn thì relay khác lấy lại; fencing token chặn relay "tỉnh dậy" sau GC pause ghi đè trạng thái.',
          codeHint: "… FOR UPDATE SKIP LOCKED; UPDATE outbox SET locked_until = now() + interval '30 seconds'",
          demoScenarioId: 'gd3_race_select',
        },
        {
          id: 'ordering',
          title: 'Sai thứ tự sự kiện',
          whatHappens:
            'Đơn #8842 có Created rồi Cancelled. Relay A khoá Created, relay B bỏ qua dòng bị khoá và gửi Cancelled trước → kho nhận "Huỷ" trước "Tạo".',
          fix: 'Thứ tự phải thiết kế theo aggregate: chỉ claim sự kiện cũ nhất chưa gửi của mỗi aggregate_id, hoặc gán mỗi key cho 1 worker/partition; consumer kiểm tra version, nhảy cóc thì trả lại xử lý sau.',
          codeHint: 'ORDER BY aggregate_id, aggregate_version — consumer: version > last + 1 → NAK with delay; version <= last → skip + ACK',
        },
        {
          id: 'poison',
          title: 'Poison event làm tắc hàng đợi',
          whatHappens:
            'Một sự kiện luôn lỗi (payload sai schema). Retry vô hạn làm tắc mọi sự kiện phía sau; bỏ qua luôn thì mất dữ liệu.',
          fix: 'Phân loại lỗi: tạm thời thì retry có backoff; vĩnh viễn thì ghi bền vào bảng quarantine rồi mới bỏ qua (NATS: Term() không tự tạo DLQ). Có alert và công cụ replay.',
          codeHint: 'INSERT INTO event_quarantine …; COMMIT; msg.term()',
          demoScenarioId: 'gd4_poison',
        },
      ],
      tradeoff: {
        costs: [
          'Thêm độ trễ: sự kiện đi chậm hơn tối đa 1 chu kỳ polling (tuỳ cấu hình).',
          'Thêm bảng phải dọn: outbox phình liên tục → archive / DROP PARTITION thay vì DELETE hàng loạt.',
          'Thêm tiến trình phải vận hành: giám sát tuổi của sự kiện cũ nhất chưa gửi và số sự kiện lỗi.',
          'Chấp nhận at-least-once: mọi consumer phải idempotent.',
        ],
        comparison: [
          { dimension: 'Cách đọc outbox', polling: 'SELECT định kỳ', cdc: 'Đọc WAL / transaction log (Debezium)' },
          { dimension: 'Độ trễ', polling: 'Thêm tối đa 1 chu kỳ polling', cdc: 'Thấp, gần realtime' },
          { dimension: 'Tải lên DB', polling: 'Query định kỳ kể cả khi không có sự kiện', cdc: 'Không query, nhưng giữ replication slot' },
          { dimension: 'Vận hành', polling: 'Chỉ cần app + DB', cdc: 'Thêm Kafka Connect / connector' },
          { dimension: 'Rủi ro đặc thù', polling: 'Backlog khi relay chậm', cdc: 'WAL phình đầy ổ khi connector chết lâu' },
          { dimension: 'Hợp với', polling: 'Đa số hệ thống, đội nhỏ', cdc: 'Tải lớn, có đội platform / infra' },
        ],
        whenNotToUse: [
          'Monolith dùng chung 1 database: dùng thẳng transaction cục bộ.',
          'Dữ liệu chấp nhận mất: log, clickstream, metrics.',
          'Không ai tiêu thụ sự kiện bất đồng bộ: đừng thêm broker chỉ để "cho chuẩn".',
        ],
      },
      summary: {
        lines: [
          {
            label: 'Là gì',
            text: 'Ghi dữ liệu nghiệp vụ và ý định phát sự kiện vào cùng 1 transaction; relay riêng chuyển sự kiện lên broker, thử lại đến khi thành công; consumer idempotent vì sự kiện có thể đến hơn 1 lần.',
          },
          { label: 'Được', text: 'Không mất sự kiện, không có sự kiện ma, database không bị treo theo broker.' },
          { label: 'Trả giá', text: 'Thêm độ trễ, thêm bảng phải dọn, thêm relay phải vận hành, chấp nhận at-least-once.' },
        ],
        closingLine: 'Đừng cố ghi 2 nơi cùng lúc. Ghi 1 nơi cho chắc, rồi chuyển đi sau.',
      },
      qaBank: [
        {
          question: 'Sao không dùng 2PC (two-phase commit)?',
          answer:
            'Các broker phổ biến (Kafka, RabbitMQ, NATS) không hỗ trợ XA/2PC với database. Kể cả làm được, 2PC giữ lock suốt 2 pha và buộc DB sống chết cùng broker; coordinator chết giữa prepare và commit thì các bên bị treo. Outbox vẫn nhận đơn khi broker sập và gửi bù sau.',
        },
        {
          question: 'Outbox có đảm bảo exactly-once không?',
          answer:
            'Không, chỉ at-least-once. Trùng đến từ 2 phía: relay chết sau khi broker nhận nhưng trước khi đánh dấu PUBLISHED, và consumer chết sau khi xử lý nhưng trước khi ACK. "Exactly-once" thực tế là at-least-once + consumer idempotent.',
        },
        {
          question: 'Kafka có transaction, sao không dùng luôn?',
          answer:
            'Kafka transaction chỉ nguyên tử trong phạm vi Kafka (consume → process → produce). Nó không bao gồm database bên ngoài, nên vẫn không giải được Dual Write giữa Postgres và Kafka.',
        },
        {
          question: 'Đã có dedup ở broker (Nats-Msg-Id, Kafka idempotent producer), bỏ processed_events được không?',
          answer:
            'Không. Dedup của broker chỉ chặn trùng phía publish trong một cửa sổ ngắn. Nó không chặn được consumer xử lý xong rồi chết trước ACK, cũng không chặn khi replay sự kiện cũ.',
        },
        {
          question: 'Outbox PUBLISHED có nghĩa là kho đã xử lý xong?',
          answer:
            'Không. PUBLISHED chỉ có nghĩa broker đã xác nhận nhận được. Consumer có thể đang lag, đang retry hoặc lỗi. Muốn biết nghiệp vụ xong phải theo dõi phía consumer.',
        },
        {
          question: 'Có cách nào khác ngoài Outbox không?',
          answer:
            '"Listen to yourself": publish sự kiện trước, chính service tự consume để ghi DB. Đổi lại DB cập nhật chậm hơn (đọc ngay sau khi ghi có thể chưa thấy) và broker trở thành nguồn chân lý. Hoặc CDC đọc thẳng bảng nghiệp vụ, nhưng khi đó schema DB lộ ra thành hợp đồng sự kiện.',
        },
        {
          question: 'Fencing token để làm gì?',
          answer:
            'Relay bị GC pause lâu hơn lease, dòng bị relay khác lấy lại, rồi relay cũ tỉnh dậy ghi đè trạng thái. Mỗi lần claim tăng claim_generation; UPDATE chỉ thành công khi generation còn khớp. Nó không chặn gửi trùng lên broker.',
        },
        {
          question: 'Chọn chu kỳ polling thế nào?',
          answer:
            'Đánh đổi giữa độ trễ và tải lên DB. Có thể poll ngay lần nữa khi batch vừa đầy, ngủ lâu hơn khi rỗng, hoặc dùng LISTEN/NOTIFY của Postgres để đánh thức relay. Con số cụ thể phải đo trên tải thật.',
        },
        {
          question: 'Dọn bảng outbox thế nào?',
          answer:
            'Partition theo thời gian, archive rồi DETACH/DROP partition khi mọi dòng đã ở trạng thái cuối. Tránh DELETE hàng loạt vì gây bloat và đè autovacuum. Không drop partition còn dòng lỗi.',
        },
        {
          question: 'Payload sự kiện nên chứa gì?',
          answer:
            'Đủ để consumer xử lý mà không phải gọi ngược lại, nhưng hạn chế dữ liệu cá nhân. Có event_id, aggregate_id, version và event_version để tiến hoá schema mà không làm vỡ consumer cũ.',
        },
        {
          question: 'Cần giám sát những gì?',
          answer:
            'Tuổi của sự kiện cũ nhất chưa gửi (chỉ số quan trọng nhất), số sự kiện lỗi, kích thước bảng outbox, consumer lag và số sự kiện trong quarantine.',
        },
        {
          question: 'Outbox liên quan gì tới Saga?',
          answer:
            'Saga là quy trình nhiều bước giữa các service; mỗi bước cần phát sự kiện tin cậy. Outbox là "đường ống" đảm bảo sự kiện của từng bước không mất, Saga là "kịch bản" điều phối và bù trừ.',
        },
        {
          question: 'Scale nhiều consumer trên NATS JetStream mà vẫn giữ thứ tự theo aggregate thế nào?',
          answer:
            'JetStream không có Kafka-like key partitioning tự động. Cần chia partition theo (aggregate_type, aggregate_id) ở tầng ứng dụng hoặc subject topology bằng Consistent/Rendezvous Hashing (tránh hash(key) % worker_count vì đổi số worker sẽ lệch ánh xạ), kèm Dynamic Lease Ownership và Fencing tại state boundary. Lưu ý: Application Partition Ownership ≠ JetStream Consumer Ownership.',
        },
      ],
    },
  },
};
