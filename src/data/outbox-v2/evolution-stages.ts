/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Talk variant (v2) of the Outbox evolution ladder, copied from outboxEvolutionStages.ts.
 * Differences from v1: no decision codes, no illustrative numbers that were never benchmarked,
 * GĐ 2 leads with "publishing inside the transaction still produces Phantom Events",
 * and GĐ 5 says "0 duplicate side-effect" instead of "0 duplicate" (delivery stays at-least-once).
 */

import { EvolutionStageItem } from '../../types/architecture';

export const outboxV2EvolutionStages: EvolutionStageItem[] = [
  /* ======================================================================== */
  /* GĐ 0 · Monolith 1 Database (Local ACID — Counterexample Baseline)         */
  /* ======================================================================== */
  {
    stageNumber: 0,
    stageCode: 'GĐ 0',
    shortTitle: 'Monolith 1 DB',
    fullTitle: 'Monolith Dùng Chung 1 PostgreSQL (Local ACID)',
    architectureSummary:
      'Mọi module (Order, Inventory, Billing) sống trong cùng một ứng dụng và ghi vào cùng 1 cụm PostgreSQL bằng một lệnh BEGIN ... COMMIT duy nhất.',
    typicalIssueTitle: 'Không thể tách Service & DB độc lập khi đội ngũ và tải phình lớn',
    typicalIssueDetail:
      'Khi công ty lớn lên, Inventory và Billing cần tách database riêng để scale độc lập và triển khai không khóa nhau. Khoảnh khắc tách thành 2 database độc lập, local ACID transaction không còn tồn tại nữa.',
    evolutionTriggerLabel: 'Tách DB → Mất Local ACID',
    nextEvolutionDriver:
      'Khi Order Service và Inventory Service sở hữu 2 database riêng biệt, ta buộc phải truyền trạng thái qua mạng (Message Broker) → sinh ra bước thử đầu tiên ở GĐ 1 (Naive Dual-Write).',
    scenarios: [
      {
        id: 'gd0_normal',
        label: 'Chạy trong 1 DB (ACID)',
        kind: 'normal',
        summary:
          'Khi mọi bảng còn nằm chung 1 PostgreSQL, local ACID đảm bảo cả orders và inventory cùng thành công hoặc cùng rollback — tuyệt đối không cần Outbox!',
        nodes: [
          {
            id: 'api',
            title: 'Modular Monolith',
            subtitle: 'Mở 1 BEGIN ... COMMIT',
            icon: 'relay_worker',
            status: 'active',
            badgeText: '1 TX DUY NHẤT',
          },
          {
            id: 'pg',
            title: 'PostgreSQL Chung',
            subtitle: 'Ghi orders + trừ inventory',
            icon: 'database_wal',
            status: 'success',
            badgeText: 'ACID ĐẦY ĐỦ',
          },
          {
            id: 'done',
            title: 'Trạng Thái Đồng Bộ',
            subtitle: 'Không cần Message Broker',
            icon: 'check_stamp',
            status: 'success',
            badgeText: '0 LỆCH DỮ LIỆU',
          },
        ],
        timeline: [
          {
            timeTag: 't1',
            label: 'BEGIN Transaction',
            detail: 'Monolith mở 1 transaction cục bộ trên PostgreSQL duy nhất.',
            severity: 'normal',
            activeNodeIds: ['api'],
          },
          {
            timeTag: 't2',
            label: 'INSERT orders + UPDATE inventory',
            detail: 'Cả 2 bảng nghiệp vụ được ghi trong cùng một ranh giới ACID.',
            severity: 'normal',
            activeNodeIds: ['pg'],
          },
          {
            timeTag: 't3',
            label: 'COMMIT thành công',
            detail: 'PostgreSQL ghi WAL bền vững — không tồn tại ranh giới mạng.',
            severity: 'success',
            activeNodeIds: ['pg', 'done'],
          },
          {
            timeTag: 't4',
            label: 'Kết luận Counterexample',
            detail: 'Nếu hệ thống của bạn vẫn chung 1 DB, ĐỪNG tự thêm Outbox cho phức tạp!',
            severity: 'success',
            activeNodeIds: ['done'],
          },
        ],
        metrics: [
          { label: 'Tính nhất quán', value: 'ACID đầy đủ', tone: 'good' },
          { label: 'Độ trễ đồng bộ', value: 'Trong 1 transaction', tone: 'good' },
          { label: 'Khả năng tách deploy', value: 'Bị khóa chung', tone: 'warn' },
          { label: 'Cần Outbox?', value: 'KHÔNG CẦN', tone: 'good' },
        ],
      },
      {
        id: 'gd0_split_fault',
        label: 'Mô phỏng: Tách DB Inventory riêng',
        kind: 'fault',
        summary:
          'Ngay khi tách Inventory sang database độc lập để mở rộng, 1 lệnh BEGIN..COMMIT không thể bao trùm cả 2 máy chủ database qua mạng — phát sinh nhu cầu đồng bộ liên dịch vụ.',
        nodes: [
          {
            id: 'order_db',
            title: 'Order DB (PG #1)',
            subtitle: 'Chỉ lưu bảng orders',
            icon: 'database_wal',
            status: 'active',
            badgeText: 'DB ĐỘC LẬP 1',
          },
          {
            id: 'net_split',
            title: 'Ranh Giới Mạng',
            subtitle: 'Không có ACID chung',
            icon: 'broken_wire',
            status: 'error',
            badgeText: 'MẤT LOCAL ACID',
          },
          {
            id: 'inv_db',
            title: 'Inventory DB (PG #2)',
            subtitle: 'Không tự biết đơn mới',
            icon: 'warehouse_box',
            status: 'warning',
            badgeText: 'DB ĐỘC LẬP 2',
          },
        ],
        timeline: [
          {
            timeTag: 't1',
            label: 'Tách dịch vụ',
            detail: 'Team Order và Team Inventory tách thành 2 microservice + 2 database riêng.',
            severity: 'normal',
            activeNodeIds: ['order_db', 'inv_db'],
          },
          {
            timeTag: 't2',
            label: 'Order DB COMMIT đơn #8842',
            detail: 'Order DB chỉ biết dữ liệu của riêng mình, không khóa được dòng bên Inventory DB.',
            severity: 'warning',
            activeNodeIds: ['order_db'],
          },
          {
            timeTag: 't3',
            label: 'Gãy ranh giới nguyên tử',
            detail: 'Không còn transaction chung giữa 2 hệ thống độc lập qua mạng không tin cậy.',
            severity: 'error',
            activeNodeIds: ['net_split'],
          },
          {
            timeTag: 't4',
            label: 'Thúc đẩy sang GĐ 1',
            detail: 'Đội kỹ sư bắt đầu dùng Message Broker (NATS) và gọi ghi DB + publish song hành.',
            severity: 'error',
            activeNodeIds: ['net_split', 'inv_db'],
          },
        ],
        metrics: [
          { label: 'Local ACID chung', value: 'KHÔNG CÒN', tone: 'bad' },
          { label: 'Ranh giới mạng', value: 'Xuất hiện', tone: 'warn' },
          { label: 'Scale độc lập', value: 'Đạt được', tone: 'good' },
          { label: 'Bước tiếp theo', value: 'GĐ 1 · Dual-Write', tone: 'neutral' },
        ],
      },
    ],
  },

  /* ======================================================================== */
  /* GĐ 1 · Naive Dual-Write (Ghost Order & Phantom Event)                    */
  /* ======================================================================== */
  {
    stageNumber: 1,
    stageCode: 'GĐ 1',
    shortTitle: 'Naive Dual-Write',
    fullTitle: 'Ghi DB Rồi Gọi Broker Trực Tiếp (Naive Dual-Write)',
    architectureSummary:
      'API thực hiện 2 thao tác độc lập: ghi đơn hàng vào PostgreSQL (`COMMIT`) rồi gọi thẳng `nats.publish("events.order.created")` (hoặc đảo ngược gọi publish trước rồi mới commit DB).',
    typicalIssueTitle: 'Ghost Order (mất sự kiện ngầm) & Phantom Event (sự kiện ma)',
    typicalIssueDetail:
      'Bất kỳ điểm crash, OOM-kill hay rớt mạng nào xen vào giữa 2 thao tác đều làm PostgreSQL và NATS lệch nhau vĩnh viễn mà không có cơ chế tự hồi phục.',
    evolutionTriggerLabel: 'Ghost & Phantom Event',
    nextEvolutionDriver:
      'Vì sợ mất đồng bộ giữa 2 bước tách rời, nhiều đội thử "chữa cháy" bằng cách nhét luôn lệnh `nats.publish()` vào bên trong DB transaction → dẫn tới thảm họa GĐ 2.',
    scenarios: [
      {
        id: 'gd1_ghost',
        label: 'Lỗi A: Crash sau DB Commit (Ghost Order)',
        kind: 'fault',
        summary:
          'PostgreSQL đã COMMIT đơn #8842 thành công, nhưng API pod bị restart/rớt mạng ngay trước lệnh `nats.publish()` → Khách thấy đặt hàng thành công, nhưng Kho mãi mãi không nhận được sự kiện!',
        nodes: [
          {
            id: 'pg',
            title: 'PostgreSQL',
            subtitle: 'COMMIT đơn #8842 xong',
            icon: 'database_wal',
            status: 'success',
            badgeText: 'ĐÃ LƯU ĐƠN',
          },
          {
            id: 'crash',
            title: 'API Pod Crash',
            subtitle: 'Chết ngay sau COMMIT',
            icon: 'broken_wire',
            status: 'error',
            badgeText: 'ĐỨT GIỮA CHỪNG',
          },
          {
            id: 'nats',
            title: 'NATS JetStream',
            subtitle: 'Không nhận được event',
            icon: 'nats_stream',
            status: 'warning',
            badgeText: '0 MESSAGE',
          },
          {
            id: 'ghost',
            title: 'Kho Hàng (Inventory)',
            subtitle: 'Đơn #8842 bốc hơi ngầm',
            icon: 'ghost_order',
            status: 'error',
            badgeText: 'GHOST ORDER',
          },
        ],
        timeline: [
          {
            timeTag: 't1',
            label: 'PostgreSQL COMMIT #8842',
            detail: 'Bảng orders đã lưu bền vững đơn #8842 vào đĩa.',
            severity: 'success',
            activeNodeIds: ['pg'],
          },
          {
            timeTag: 't2',
            label: 'Pod bị OOM-Kill / Rớt mạng',
            detail: 'Tiến trình API sập đúng 3ms trước khi kịp gọi nats.publish().',
            severity: 'error',
            activeNodeIds: ['crash'],
          },
          {
            timeTag: 't3',
            label: 'NATS không có sự kiện',
            detail: 'Không có bản ghi hàng đợi nào trên đĩa để worker khác gửi lại.',
            severity: 'warning',
            activeNodeIds: ['nats'],
          },
          {
            timeTag: 't4',
            label: 'Phát sinh Ghost Order',
            detail: 'Đơn tồn tại ở Order DB nhưng Kho & Giao vận không bao giờ biết.',
            severity: 'error',
            activeNodeIds: ['ghost'],
          },
        ],
        metrics: [
          { label: 'Order DB (#8842)', value: 'TỒN TẠI', tone: 'good' },
          { label: 'Inventory Event', value: 'MẤT VĨNH VIỄN', tone: 'bad' },
          { label: 'Phát hiện được?', value: 'Chỉ khi khách khiếu nại', tone: 'bad' },
          { label: 'Tự hồi phục?', value: 'KHÔNG THỂ', tone: 'bad' },
        ],
      },
      {
        id: 'gd1_phantom',
        label: 'Lỗi B: DB Rollback sau Publish (Phantom Event)',
        kind: 'fault',
        summary:
          'Thử đảo thứ tự: gọi `nats.publish()` TRƯỚC rồi mới `COMMIT` DB. Khi DB gặp lỗi constraint và `ROLLBACK`, sự kiện đã bắn đi không rút lại được → Kho trừ tồn kho cho đơn hàng chưa từng tồn tại!',
        nodes: [
          {
            id: 'nats',
            title: 'NATS JetStream',
            subtitle: 'Đã phát OrderCreated #8843',
            icon: 'nats_stream',
            status: 'active',
            badgeText: 'ĐÃ PHÁT ĐI',
          },
          {
            id: 'pg',
            title: 'PostgreSQL',
            subtitle: 'Lỗi constraint → ROLLBACK',
            icon: 'cross_stamp',
            status: 'error',
            badgeText: 'ROLLBACK',
          },
          {
            id: 'inv',
            title: 'Kho Hàng (Inventory)',
            subtitle: 'Trừ kho cho đơn ma #8843!',
            icon: 'ghost_order',
            status: 'error',
            badgeText: 'PHANTOM EVENT',
          },
        ],
        timeline: [
          {
            timeTag: 't1',
            label: 'Gọi nats.publish() trước',
            detail: 'Sự kiện OrderCreated #8843 lập tức được phát sang JetStream.',
            severity: 'normal',
            activeNodeIds: ['nats'],
          },
          {
            timeTag: 't2',
            label: 'PostgreSQL gặp lỗi & ROLLBACK',
            detail: 'Vi phạm unique/check constraint hoặc deadlock khiến đơn #8843 không được lưu.',
            severity: 'error',
            activeNodeIds: ['pg'],
          },
          {
            timeTag: 't3',
            label: 'Không thể thu hồi message',
            detail: 'Inventory Consumer đã nhận message và bắt đầu giữ tồn kho.',
            severity: 'error',
            activeNodeIds: ['nats', 'inv'],
          },
          {
            timeTag: 't4',
            label: 'Tồn kho bị trừ oan',
            detail: 'Phát sinh Phantom Event — dữ liệu 2 dịch vụ lệch ngược chiều.',
            severity: 'error',
            activeNodeIds: ['inv'],
          },
        ],
        metrics: [
          { label: 'Order DB (#8843)', value: 'KHÔNG TỒN TẠI', tone: 'bad' },
          { label: 'Kho đã trừ hàng?', value: 'ĐÃ TRỪ OAN', tone: 'bad' },
          { label: 'Đảo thứ tự cứu được?', value: 'KHÔNG', tone: 'bad' },
          { label: 'Loại lỗi', value: 'Phantom Event', tone: 'bad' },
        ],
      },
      {
        id: 'gd1_normal',
        label: 'Chạy lúc mạng lý tưởng',
        kind: 'normal',
        summary:
          'Khi không có crash hay rớt mạng, Dual-Write chạy nhanh và đúng — đây là cái bẫy khiến lỗi chỉ lộ ra khi lên Production chịu tải cao.',
        nodes: [
          {
            id: 'pg',
            title: 'PostgreSQL',
            subtitle: 'COMMIT #8842 OK',
            icon: 'database_wal',
            status: 'success',
            badgeText: 'COMMITTED',
          },
          {
            id: 'nats',
            title: 'NATS JetStream',
            subtitle: 'PubAck nhận trong 2ms',
            icon: 'nats_stream',
            status: 'success',
            badgeText: 'PUBLISHED',
          },
          {
            id: 'inv',
            title: 'Kho Hàng',
            subtitle: 'Trừ tồn kho thành công',
            icon: 'warehouse_box',
            status: 'success',
            badgeText: 'SYNCED',
          },
        ],
        timeline: [
          {
            timeTag: 't1',
            label: 'COMMIT PostgreSQL',
            detail: 'Ghi đơn #8842 thành công.',
            severity: 'success',
            activeNodeIds: ['pg'],
          },
          {
            timeTag: 't2',
            label: 'Gọi nats.publish()',
            detail: 'Mạng ổn định, không crash, PubAck trả về sau 2ms.',
            severity: 'success',
            activeNodeIds: ['nats'],
          },
          {
            timeTag: 't3',
            label: 'Kho nhận sự kiện',
            detail: 'Đồng bộ thành công ở môi trường dev/staging không có nhiễu.',
            severity: 'success',
            activeNodeIds: ['inv'],
          },
          {
            timeTag: 't4',
            label: 'Rủi ro tiềm ẩn',
            detail: 'Chỉ cần 1 lần deploy rolling restart hoặc broker chập chờn là mất đơn ngay.',
            severity: 'warning',
            activeNodeIds: ['pg', 'nats'],
          },
        ],
        metrics: [
          { label: 'Độ trễ', value: 'Thấp nhất', tone: 'good' },
          { label: 'An toàn khi Crash', value: 'KHÔNG AN TOÀN', tone: 'bad' },
          { label: 'Hạ tầng thêm', value: '0 bảng phụ', tone: 'good' },
          { label: 'Khuyến nghị', value: 'Chỉ dùng cho Log', tone: 'warn' },
        ],
      },
    ],
  },

  /* ======================================================================== */
  /* GĐ 2 · Publish Trong DB Transaction (Connection Pool Exhaustion)         */
  /* ======================================================================== */
  {
    stageNumber: 2,
    stageCode: 'GĐ 2',
    shortTitle: 'Publish Trong TX',
    fullTitle: 'Nhét Network Call (`nats.publish`) Vào Bên Trong DB Transaction',
    architectureSummary:
      'Mở `BEGIN`, chạy `INSERT orders`, giữ nguyên DB transaction đang mở để gọi `await nats.publish()`, chờ `PubAck` rồi mới gọi `COMMIT` (hoặc thử dùng 2PC/XA).',
    typicalIssueTitle: 'Vẫn ra Phantom Event khi COMMIT lỗi sau publish — và cạn DB Connection Pool khi Broker chậm',
    typicalIssueDetail:
      'Broker không tham gia transaction của PostgreSQL: publish thành công rồi COMMIT lỗi (vi phạm constraint, mất kết nối, deadlock) thì message đã đi và không thu hồi được → vẫn là Phantom Event, Dual-Write chưa hề được giải. Thêm nữa, mỗi DB connection bị giữ suốt thời gian chờ mạng thay vì vài mili-giây; Broker chậm là toàn bộ pool bị chiếm hết, kéo sập cả API đặt hàng.',
    evolutionTriggerLabel: 'Vẫn Phantom · Cạn pool',
    nextEvolutionDriver:
      'Bài học cốt tử: không thể ghi nguyên tử vào 2 hệ thống, và TUYỆT ĐỐI không giữ DB transaction mở khi gọi mạng! Phải ghi sự kiện xuống bảng `outbox_events` trong cùng DB TX rồi để tiến trình nền đẩy đi → ra đời GĐ 3 (Basic Transactional Outbox).',
    scenarios: [
      {
        id: 'gd2_pool_exhaust',
        label: 'Tiêm lỗi: NATS Lag 500ms + Burst 50 req',
        kind: 'fault',
        summary:
          'NATS chậm phản hồi 500ms đúng lúc giờ cao điểm → mọi DB transaction đều treo, giữ connection & row lock để chờ mạng → pool hết connection, API chính trả 503. Và kể cả khi không sập, COMMIT lỗi sau publish vẫn sinh Phantom Event.',
        nodes: [
          {
            id: 'burst',
            title: '50 API Requests',
            subtitle: 'Đổ vào cùng lúc giờ cao điểm',
            icon: 'bell_alert',
            status: 'warning',
            badgeText: 'BURST TRAFFIC',
          },
          {
            id: 'pg_pool',
            title: 'PostgreSQL Pool',
            subtitle: 'Mọi connection đều bị giữ',
            icon: 'traffic_jam',
            status: 'error',
            badgeText: 'POOL FULL',
          },
          {
            id: 'nats_lag',
            title: 'NATS Lag 500ms+',
            subtitle: 'Phản hồi PubAck chậm',
            icon: 'lease_clock',
            status: 'error',
            badgeText: 'SLOW NETWORK I/O',
          },
          {
            id: 'outage',
            title: 'API Đặt Hàng Sập',
            subtitle: 'Trả 503 Timeout toàn hệ thống',
            icon: 'cross_stamp',
            status: 'error',
            badgeText: '503 OUTAGE',
          },
        ],
        timeline: [
          {
            timeTag: 't1',
            label: 'Mở 50 DB TX đồng thời',
            detail: 'Mỗi request lấy 1 connection từ PostgreSQL Pool và khóa dòng dữ liệu.',
            severity: 'normal',
            activeNodeIds: ['burst', 'pg_pool'],
          },
          {
            timeTag: 't2',
            label: 'NATS gặp độ trễ mạng 500ms–3s',
            detail: 'Hàm await nats.publish() bị treo ngay bên trong khối BEGIN ... COMMIT.',
            severity: 'warning',
            activeNodeIds: ['nats_lag'],
          },
          {
            timeTag: 't3',
            label: 'Cạn sạch Connection Pool',
            detail: 'PostgreSQL thực tế rất rảnh CPU nhưng không còn slot connection nào cho request mới!',
            severity: 'error',
            activeNodeIds: ['pg_pool'],
          },
          {
            timeTag: 't4',
            label: 'Sập dây chuyền (Cascading Failure)',
            detail: 'Broker chậm kéo chết luôn cả API đặt hàng; nếu DB lỗi lúc COMMIT sau PubAck vẫn lệch dữ liệu.',
            severity: 'error',
            activeNodeIds: ['outage'],
          },
        ],
        metrics: [
          { label: 'DB Connection Pool', value: 'Cạn sạch', tone: 'bad' },
          { label: 'Thời gian giữ Lock', value: '= thời gian chờ Broker', tone: 'bad' },
          { label: 'API Status', value: '503 Timeout', tone: 'bad' },
          { label: 'Vẫn có thể Phantom?', value: 'CÓ (nếu COMMIT lỗi)', tone: 'bad' },
        ],
      },
      {
        id: 'gd2_normal',
        label: 'Chạy lúc NATS cực nhanh (2ms)',
        kind: 'normal',
        summary:
          'Khi NATS phản hồi dưới 2ms, việc giữ DB TX có vẻ tạm ổn — nhưng bạn đã trói chặt độ sẵn sàng (Availability) của Database vào độ ổn định của Message Broker.',
        nodes: [
          {
            id: 'api',
            title: 'Order API',
            subtitle: 'BEGIN → INSERT → Publish',
            icon: 'relay_worker',
            status: 'active',
            badgeText: 'TX ĐANG MỞ',
          },
          {
            id: 'pg',
            title: 'PostgreSQL',
            subtitle: 'Giữ connection trong lúc chờ mạng',
            icon: 'database_wal',
            status: 'warning',
            badgeText: 'POOL TẠM ỔN',
          },
          {
            id: 'nats',
            title: 'NATS JetStream',
            subtitle: 'PubAck 2ms',
            icon: 'nats_stream',
            status: 'success',
            badgeText: 'OK (TẠM ỔN)',
          },
        ],
        timeline: [
          {
            timeTag: 't1',
            label: 'Mở DB Transaction',
            detail: 'INSERT bảng orders và giữ mở connection.',
            severity: 'normal',
            activeNodeIds: ['api', 'pg'],
          },
          {
            timeTag: 't2',
            label: 'Gọi NATS trong TX',
            detail: 'NATS trả PubAck sau 2ms trong điều kiện mạng lý tưởng.',
            severity: 'normal',
            activeNodeIds: ['nats'],
          },
          {
            timeTag: 't3',
            label: 'COMMIT thành công',
            detail: 'Giải phóng DB connection.',
            severity: 'success',
            activeNodeIds: ['pg'],
          },
          {
            timeTag: 't4',
            label: 'Điểm yếu chí mạng',
            detail: 'Chỉ cần Broker bảo trì 30 giây là cả trang thương mại điện tử ngừng nhận đơn.',
            severity: 'warning',
            activeNodeIds: ['pg', 'nats'],
          },
        ],
        metrics: [
          { label: 'DB Connection Pool', value: 'Tạm ổn', tone: 'warn' },
          { label: 'Chịu được Broker Down?', value: 'KHÔNG', tone: 'bad' },
          { label: 'Độ dài DB TX', value: 'Phụ thuộc mạng', tone: 'warn' },
          { label: 'Vẫn có thể Phantom?', value: 'CÓ (nếu COMMIT lỗi)', tone: 'bad' },
        ],
      },
    ],
  },

  /* ======================================================================== */
  /* GĐ 3 · Basic Transactional Outbox (1 Worker / Naive Multi-Worker)        */
  /* ======================================================================== */
  {
    stageNumber: 3,
    stageCode: 'GĐ 3',
    shortTitle: 'Basic Outbox',
    fullTitle: 'Transactional Outbox Sơ Khai (1 Worker / Naive Multi-Worker)',
    architectureSummary:
      'Ghi `orders` + `outbox_events` trong cùng 1 ACID TX để giải phóng API khỏi Broker. Một background worker định kỳ chạy `SELECT * FROM outbox_events WHERE status = \'NEW\'` rồi đẩy sang NATS.',
    typicalIssueTitle: 'Tắc backlog khi 1 worker; Race Condition & Stale Worker khi scale nhiều worker',
    typicalIssueDetail:
      '1 worker không đẩy kịp giờ cao điểm. Khi tăng lên 2–4 worker bằng SELECT thường, các worker giành cùng 1 dòng gây duplicate storm; tệ hơn, Worker-1 bị GC Pause giữa chừng rồi tỉnh dậy ghi đè trạng thái của Worker-2!',
    evolutionTriggerLabel: 'Race & Stale Worker Overwrite',
    nextEvolutionDriver:
      'Buộc phải nâng cấp cơ chế claim của Publisher sang `FOR UPDATE SKIP LOCKED` + `Lease TTL (locked_until)` + `Fencing Token (claim_generation)` + Head-of-Line theo aggregate → sang GĐ 4.',
    scenarios: [
      {
        id: 'gd3_stale_worker',
        label: 'Lỗi A: GC Pause → Stale Worker Ghi Đè',
        kind: 'fault',
        summary:
          'Worker-1 lấy dòng #101 nhưng bị đứng hình GC Pause 45 giây. Worker-2 tưởng Worker-1 đã chết nên nhận lại #101 và xử lý. Khi Worker-1 tỉnh dậy, nó không có Fencing Token nên ghi đè trạng thái sai vào PostgreSQL!',
        nodes: [
          {
            id: 'outbox',
            title: 'Bảng outbox_events',
            subtitle: 'Dòng #101 (không có generation)',
            icon: 'outbox_tray',
            status: 'warning',
            badgeText: 'NO FENCING',
          },
          {
            id: 'w1',
            title: 'Worker-1 (Stale)',
            subtitle: 'Đứng hình GC Pause 45s rồi tỉnh',
            icon: 'lease_clock',
            status: 'error',
            badgeText: 'STALE WRITE',
          },
          {
            id: 'w2',
            title: 'Worker-2 (Active)',
            subtitle: 'Reclaim #101 & publish NATS',
            icon: 'relay_worker',
            status: 'active',
            badgeText: 'RECLAIMED',
          },
          {
            id: 'corrupt',
            title: 'Lệch Trạng Thái',
            subtitle: 'Worker-1 ghi FAILED đè PUBLISHED',
            icon: 'cross_stamp',
            status: 'error',
            badgeText: 'STATE OVERWRITE',
          },
        ],
        timeline: [
          {
            timeTag: 't1',
            label: 'Worker-1 nhận dòng #101',
            detail: 'Cập nhật status = PROCESSING nhưng không cấp claim_generation tăng dần.',
            severity: 'normal',
            activeNodeIds: ['outbox', 'w1'],
          },
          {
            timeTag: 't2',
            label: 'Worker-1 bị GC Pause 45s',
            detail: 'Mạng/CPU đứng hình quá hạn timeout, Worker-2 thấy dòng treo nên reclaim #101.',
            severity: 'warning',
            activeNodeIds: ['w1', 'w2'],
          },
          {
            timeTag: 't3',
            label: 'Worker-2 publish thành công',
            detail: 'Worker-2 nhận PubAck từ NATS và ghi status = PUBLISHED.',
            severity: 'success',
            activeNodeIds: ['w2', 'outbox'],
          },
          {
            timeTag: 't4',
            label: 'Worker-1 tỉnh dậy ghi đè!',
            detail: 'Lệnh UPDATE cũ của Worker-1 gặp timeout mạng trước đó ghi đè status = FAILED lên dòng đã PUBLISHED!',
            severity: 'error',
            activeNodeIds: ['w1', 'corrupt'],
          },
        ],
        metrics: [
          { label: 'DB Pool của API', value: 'Không phụ thuộc Broker', tone: 'good' },
          { label: 'Tranh chấp 2 Worker', value: 'XUNG ĐỘT', tone: 'bad' },
          { label: 'Fencing Guard', value: 'KHÔNG CÓ', tone: 'bad' },
          { label: 'Rủi ro', value: 'Stale Overwrite', tone: 'bad' },
        ],
      },
      {
        id: 'gd3_race_select',
        label: 'Lỗi B: 2 Worker SELECT Trùng Dòng',
        kind: 'fault',
        summary:
          'Scale từ 1 lên 2 Polling Worker dùng `SELECT ... WHERE status = \'NEW\' LIMIT 50` không có `FOR UPDATE SKIP LOCKED` → Cả 2 worker đọc y hệt 50 dòng giống nhau và bắn trùng gấp đôi lên NATS.',
        nodes: [
          {
            id: 'outbox',
            title: 'outbox_events',
            subtitle: '50 dòng status = NEW',
            icon: 'outbox_tray',
            status: 'warning',
            badgeText: 'KHÔNG KHÓA HÀNG',
          },
          {
            id: 'w1',
            title: 'Worker-1 & Worker-2',
            subtitle: 'Cùng đọc trùng batch 50 dòng',
            icon: 'traffic_jam',
            status: 'error',
            badgeText: 'RACE CONDITION',
          },
          {
            id: 'nats',
            title: 'NATS JetStream',
            subtitle: 'Nhận 100 message trùng lặp',
            icon: 'nats_stream',
            status: 'warning',
            badgeText: '2x DUPLICATE STORM',
          },
        ],
        timeline: [
          {
            timeTag: 't1',
            label: 'Tăng lên 2 Worker để xả backlog',
            detail: '1 worker không xử lý kịp lúc cao điểm nên team scale thêm pod worker thứ 2.',
            severity: 'normal',
            activeNodeIds: ['w1'],
          },
          {
            timeTag: 't2',
            label: 'Cùng chạy SELECT WHERE status=NEW',
            detail: 'Không có FOR UPDATE SKIP LOCKED nên PostgreSQL trả cùng 50 dòng cho cả 2 worker.',
            severity: 'error',
            activeNodeIds: ['outbox', 'w1'],
          },
          {
            timeTag: 't3',
            label: 'Cùng publish sang NATS',
            detail: 'Cả 2 worker cùng đẩy trùng batch gây lãng phí băng thông & tăng tải Consumer.',
            severity: 'error',
            activeNodeIds: ['nats'],
          },
          {
            timeTag: 't4',
            label: 'Cần SKIP LOCKED + Lease',
            detail: 'Dùng SELECT ... FOR UPDATE SKIP LOCKED để mỗi worker claim tập dòng hoàn toàn tách biệt.',
            severity: 'warning',
            activeNodeIds: ['outbox', 'w1'],
          },
        ],
        metrics: [
          { label: 'Bắn trùng', value: 'Cả batch', tone: 'bad' },
          { label: 'Lock Contention', value: 'Cao / Trùng lặp', tone: 'bad' },
          { label: 'Giải pháp đúng', value: 'SKIP LOCKED', tone: 'neutral' },
          { label: 'Có lease khi worker chết?', value: 'Cần thêm', tone: 'warn' },
        ],
      },
      {
        id: 'gd3_normal',
        label: 'Chạy 1 Worker ở tải thấp',
        kind: 'normal',
        summary:
          'API đặt hàng đã tách khỏi Broker thành công. Tuy nhiên 1 worker đơn lẻ là Single Point of Failure và nghẽn ngay khi tải tăng.',
        nodes: [
          {
            id: 'pg',
            title: 'Order + Outbox TX',
            subtitle: 'COMMIT nguyên tử, không gọi mạng',
            icon: 'database_wal',
            status: 'success',
            badgeText: 'ATOMIC TX',
          },
          {
            id: 'w1',
            title: '1 Polling Worker',
            subtitle: 'Đọc lần lượt từng batch',
            icon: 'relay_worker',
            status: 'active',
            badgeText: 'SINGLE WORKER',
          },
          {
            id: 'nats',
            title: 'NATS JetStream',
            subtitle: 'Nhận PubAck ổn định',
            icon: 'nats_stream',
            status: 'success',
            badgeText: 'PUBLISHED',
          },
        ],
        timeline: [
          {
            timeTag: 't1',
            label: 'API ghi orders + outbox',
            detail: 'Tách hoàn toàn Network I/O ra khỏi DB Transaction.',
            severity: 'success',
            activeNodeIds: ['pg'],
          },
          {
            timeTag: 't2',
            label: '1 Worker đọc bảng Outbox',
            detail: 'Chưa có cạnh tranh khi chỉ có 1 worker duy nhất.',
            severity: 'normal',
            activeNodeIds: ['w1'],
          },
          {
            timeTag: 't3',
            label: 'Publish sang JetStream',
            detail: 'Cập nhật status = PUBLISHED sau khi nhận PubAck.',
            severity: 'success',
            activeNodeIds: ['nats'],
          },
          {
            timeTag: 't4',
            label: 'Giới hạn mở rộng',
            detail: 'Sẽ tắc backlog ngay khi traffic tăng gấp 5 lần hoặc worker crash.',
            severity: 'warning',
            activeNodeIds: ['w1'],
          },
        ],
        metrics: [
          { label: 'DB Pool của API', value: 'An toàn', tone: 'good' },
          { label: 'Ghost Orders', value: 'Không còn', tone: 'good' },
          { label: 'Horizontal Scale', value: 'Chưa hỗ trợ', tone: 'warn' },
          { label: 'Backlog lúc Peak', value: 'Tăng dần', tone: 'warn' },
        ],
      },
    ],
  },

  /* ======================================================================== */
  /* GĐ 4 · Safe Publisher Nhưng Bỏ Quên Consumer Inbox & Poison Quarantine   */
  /* ======================================================================== */
  {
    stageNumber: 4,
    stageCode: 'GĐ 4',
    shortTitle: 'Quên Inbox & Quarantine',
    fullTitle: 'Publisher Đã An Toàn Nhưng Bỏ Quên Consumer Inbox & Quarantine',
    architectureSummary:
      'Phía Publisher đã chuẩn (`SKIP LOCKED` + Lease + Fencing Token + `Nats-Msg-Id`), nhưng team lầm tưởng "NATS dedup là đủ exactly-once" và bỏ qua bảng `processed_events` cùng quy trình cách ly Poison Event.',
    typicalIssueTitle: 'Trừ tiền / Gia hạn kép (2x) khi Crash trước ACK hoặc Replay + Tắc dây chuyền vì Poison Event',
    typicalIssueDetail:
      'JetStream giao At-Least-Once: Consumer commit DB xong rồi crash trước `msg.ack()` sẽ bị redeliver, hoặc Replay ngày thứ 45 vượt quá NATS dedup 2 phút → trừ tiền 2 lần! Ngoài ra, 1 sự kiện sai schema lặp vô hạn sẽ chặn nghẽn cả hàng đợi, còn gọi `msg.term()` mà không lưu Quarantine sẽ mất sạch dữ liệu.',
    evolutionTriggerLabel: '2x Charge & Poison Blockage',
    nextEvolutionDriver:
      'Hoàn thiện nửa sau của kiến trúc: Consumer Inbox (`processed_events`) khớp 90-day Replay Horizon + Error Classifier 5 nhóm + Durable Quarantine TRƯỚC `msg.term()` + chia làn theo aggregate + dọn bảng bằng partition → đạt GĐ 5.',
    scenarios: [
      {
        id: 'gd4_double_charge',
        label: 'Lỗi A: Crash trước ACK / Replay → Trừ Tiền 2x',
        kind: 'fault',
        summary:
          'Consumer đã cộng chu kỳ / trừ tiền vào DB thành công nhưng crash ngay trước `msg.ack()` (hoặc vận hành Replay ngày 45 vượt quá NATS Dedup 2 phút). Không có bảng `processed_events` → Khách bị trừ tiền 2 LẦN!',
        nodes: [
          {
            id: 'nats',
            title: 'NATS JetStream',
            subtitle: 'Redeliver vì chưa thấy ACK',
            icon: 'replay_tape',
            status: 'warning',
            badgeText: 'REDELIVER #2',
          },
          {
            id: 'consumer',
            title: 'Billing Consumer',
            subtitle: 'Không có bảng processed_events',
            icon: 'credit_card',
            status: 'error',
            badgeText: 'NO INBOX GUARD',
          },
          {
            id: 'db',
            title: 'Subscription DB',
            subtitle: 'Cộng dồn 2 chu kỳ / Trừ tiền kép!',
            icon: 'cross_stamp',
            status: 'error',
            badgeText: '2x SIDE-EFFECT',
          },
        ],
        timeline: [
          {
            timeTag: 't1',
            label: 'Lần 1: Consumer COMMIT DB xong',
            detail: 'Đã trừ tiền / gia hạn Invoice #991 thành công vào PostgreSQL.',
            severity: 'success',
            activeNodeIds: ['consumer', 'db'],
          },
          {
            timeTag: 't2',
            label: 'Crash ngay trước msg.ack()',
            detail: 'Pod sập trước khi gửi gói tin ACK về JetStream (hoặc Replay ngày 45 từ Archive).',
            severity: 'error',
            activeNodeIds: ['consumer'],
          },
          {
            timeTag: 't3',
            label: 'JetStream gửi lại (Redeliver)',
            detail: 'Nats-Msg-Id chỉ dedup ở chiều Publish (2 phút), không chặn Consumer redelivery!',
            severity: 'warning',
            activeNodeIds: ['nats'],
          },
          {
            timeTag: 't4',
            label: 'Xử lý trùng lặp (Double Charge)',
            detail: 'Không có UNIQUE(event_id) trong Consumer Inbox → Nghiệp vụ chạy lại lần 2!',
            severity: 'error',
            activeNodeIds: ['db'],
          },
        ],
        metrics: [
          { label: 'Số lần trừ tiền (#991)', value: '2 lần (Lỗi kép)', tone: 'bad' },
          { label: 'NATS Dedup Window', value: 'Không cứu được', tone: 'bad' },
          { label: 'Consumer Inbox', value: 'THIẾU', tone: 'bad' },
          { label: 'Cách khắc phục', value: 'Inbox cùng transaction', tone: 'neutral' },
        ],
      },
      {
        id: 'gd4_poison',
        label: 'Lỗi B: Poison Event → Tắc Dây Chuyền / Mất Dữ Liệu',
        kind: 'fault',
        summary:
          'Một sự kiện sai định dạng (`INVALID_SCHEMA`) bị retry vô hạn làm nghẽn toàn bộ consumer; nếu dev gọi vội `msg.term()` để mở đường mà không lưu Quarantine trước → Mất trắng payload vĩnh viễn!',
        nodes: [
          {
            id: 'poison',
            title: 'Poison Event',
            subtitle: 'Payload SKU-B sai schema',
            icon: 'poison_flask',
            status: 'error',
            badgeText: 'INVALID_SCHEMA',
          },
          {
            id: 'queue',
            title: 'Shared Consumer Queue',
            subtitle: 'Redeliver vô hạn chặn SKU-A & C',
            icon: 'traffic_jam',
            status: 'error',
            badgeText: 'TẮC TOÀN CỤC',
          },
          {
            id: 'term_loss',
            title: 'Gọi Term() Không Quarantine',
            subtitle: 'JetStream ngừng giao → Mất sạch!',
            icon: 'cross_stamp',
            status: 'error',
            badgeText: 'SILENT DATA LOSS',
          },
        ],
        timeline: [
          {
            timeTag: 't1',
            label: 'Xuất hiện 1 Poison Event',
            detail: 'Event của SKU-B bị hỏng trường quantity = "NaN" (lỗi vĩnh viễn).',
            severity: 'error',
            activeNodeIds: ['poison'],
          },
          {
            timeTag: 't2',
            label: 'Retry mù quáng không phân loại lỗi',
            detail: 'Consumer cứ gọi Nak() liên tục → Tắc nghẽn cả SKU-A, SKU-C và Notification.',
            severity: 'error',
            activeNodeIds: ['queue'],
          },
          {
            timeTag: 't3',
            label: 'Gọi vội msg.term() không lưu ổ đĩa',
            detail: 'Lầm tưởng JetStream tự đưa sang DLQ nhưng thực tế Term() chỉ chấm dứt delivery.',
            severity: 'error',
            activeNodeIds: ['term_loss'],
          },
          {
            timeTag: 't4',
            label: 'Mất dữ liệu & không thể điều tra',
            detail: 'Bắt buộc phải ghi bền vào event_quarantine (idempotent) TRƯỚC khi gọi msg.term().',
            severity: 'error',
            activeNodeIds: ['term_loss'],
          },
        ],
        metrics: [
          { label: 'SKU khác', value: 'Nghẽn lây', tone: 'bad' },
          { label: 'Dữ liệu sau Term()', value: 'MẤT SẠCH', tone: 'bad' },
          { label: 'Error Classifier', value: 'CHƯA CÓ', tone: 'bad' },
          { label: 'Cách khắc phục', value: 'Quarantine trước Term()', tone: 'neutral' },
        ],
      },
      {
        id: 'gd4_normal',
        label: 'Chạy bình thường phía Publisher',
        kind: 'normal',
        summary:
          'Phía Publisher đã rất vững nhờ `SKIP LOCKED` + Fencing Token + `Nats-Msg-Id`, nhưng end-to-end vẫn chưa an toàn vì phía Consumer chưa có phòng thủ.',
        nodes: [
          {
            id: 'outbox',
            title: 'Outbox + Fencing',
            subtitle: 'SKIP LOCKED · claim_gen #1',
            icon: 'fencing_shield',
            status: 'success',
            badgeText: 'PUBLISHER SAFE',
          },
          {
            id: 'nats',
            title: 'NATS JetStream',
            subtitle: 'Nats-Msg-Id · PubAck OK',
            icon: 'nats_stream',
            status: 'success',
            badgeText: 'PUBLISHED',
          },
          {
            id: 'consumer',
            title: 'Naive Consumer',
            subtitle: 'Thiếu Inbox & Quarantine',
            icon: 'warehouse_box',
            status: 'warning',
            badgeText: 'RỦI RO ẨN',
          },
        ],
        timeline: [
          {
            timeTag: 't1',
            label: 'Claim song song không tranh khóa',
            detail: '4 Publisher chạy FOR UPDATE SKIP LOCKED + Lease 30s + Fencing Token.',
            severity: 'success',
            activeNodeIds: ['outbox'],
          },
          {
            timeTag: 't2',
            label: 'Publish có Nats-Msg-Id',
            detail: 'JetStream khử trùng nóng trong 2 phút và trả PubAck.',
            severity: 'success',
            activeNodeIds: ['nats'],
          },
          {
            timeTag: 't3',
            label: 'Consumer xử lý lần đầu',
            detail: 'Khi không có crash hay poison event, hệ thống trông có vẻ chạy êm.',
            severity: 'normal',
            activeNodeIds: ['consumer'],
          },
          {
            timeTag: 't4',
            label: 'Điểm mù vận hành',
            detail: 'Outbox PUBLISHED ≠ Business Completion — cần hoàn thiện Consumer Inbox & Quarantine.',
            severity: 'warning',
            activeNodeIds: ['consumer'],
          },
        ],
        metrics: [
          { label: 'Publisher Safety', value: 'Đã có Fencing', tone: 'good' },
          { label: 'Consumer Idempotency', value: 'CHƯA CÓ', tone: 'bad' },
          { label: 'Poison Isolation', value: 'CHƯA CÓ', tone: 'bad' },
          { label: 'Trạng thái tổng thể', value: 'Chưa sẵn sàng Prod', tone: 'warn' },
        ],
      },
    ],
  },

  /* ======================================================================== */
  /* GĐ 5 · Production-Grade Outbox (Atomic + Safe Relay + Idempotent Consumer) */
  /* ======================================================================== */
  {
    stageNumber: 5,
    stageCode: 'GĐ 5',
    shortTitle: 'Outbox Đầy Đủ',
    fullTitle: 'Outbox Đầy Đủ: Ghi Nguyên Tử + Relay An Toàn + Consumer Idempotent',
    architectureSummary:
      'Business + Outbox ghi trong 1 transaction; Relay claim bằng `SKIP LOCKED` + Lease/Fencing và publish ngoài transaction; dedup ở Broker (`Nats-Msg-Id`); chia làn theo aggregate để giữ thứ tự; Consumer Inbox giữ đủ Replay Horizon; Quarantine bền trước `Term()`; dọn bảng bằng `DROP PARTITION` thay cho `DELETE`.',
    typicalIssueTitle: 'Đánh đổi còn lại: thêm độ trễ 1 chu kỳ polling & kỷ luật vận hành bảng Outbox',
    typicalIssueDetail:
      'Mọi lỗi chí mạng của GĐ 1–4 đều đã được triệt tiêu. Đánh đổi còn lại là độ trễ phát sự kiện phụ thuộc chu kỳ polling (tuỳ cấu hình), duplicate vẫn xảy ra ở tầng giao nhận (at-least-once) nên Consumer bắt buộc idempotent, và cần job Archive + `DROP PARTITION` định kỳ.',
    evolutionTriggerLabel: 'Baseline Production',
    nextEvolutionDriver:
      'Đây là kiến trúc Baseline cho đa số hệ thống Order/Payment/Inventory. Chỉ khi cần độ trễ thấp hơn chu kỳ polling ở tải rất lớn và có đội Infra chuyên sâu mới cân nhắc nâng cấp lớp relay sang CDC/Debezium đọc WAL.',
    isTargetArchitecture: true,
    optionalNextHorizon: {
      title: 'Nhánh mở rộng tương lai · CDC / Debezium (PostgreSQL WAL)',
      detail:
        'Giảm độ trễ relay và bỏ tải query polling, nhưng đánh đổi bằng hạ tầng Kafka Connect/Connector phức tạp và rủi ro WAL Replication Slot Bloat làm đầy ổ đĩa nếu connector chết lâu.',
    },
    scenarios: [
      {
        id: 'gd5_stress_all',
        label: 'Stress Test: Bắn đồng loạt Crash + Replay + Poison',
        kind: 'fault',
        summary:
          'Kích hoạt cùng lúc cả 3 cơn ác mộng Production: NATS Crash 5 phút + Archive Replay ngày 45 + Poison Event SKU-B → Không mất đơn, không trừ tiền kép, không nghẽn dây chuyền. Message trùng vẫn đến, nhưng không gây tác dụng phụ trùng.',
        nodes: [
          {
            id: 'outbox',
            title: 'Atomic Outbox + Fencing',
            subtitle: 'Giữ đơn an toàn lúc NATS down',
            icon: 'fencing_shield',
            status: 'success',
            badgeText: 'DB POOL ỔN ĐỊNH',
          },
          {
            id: 'nats',
            title: 'JetStream + Lanes',
            subtitle: 'Nats-Msg-Id · Per-Aggregate',
            icon: 'parallel_lanes',
            status: 'success',
            badgeText: 'LÀN KHÁC VẪN CHẠY',
          },
          {
            id: 'inbox',
            title: 'Consumer Inbox (90d)',
            subtitle: 'Chặn Replay ngày 45 & ACK crash',
            icon: 'consumer_inbox',
            status: 'success',
            badgeText: 'KHÔNG TRỪ KÉP',
          },
          {
            id: 'quarantine',
            title: 'Quarantine → Term()',
            subtitle: 'Cô lập SKU-B + Drop Partition',
            icon: 'quarantine_vault',
            status: 'success',
            badgeText: 'AUDIT ĐƯỢC',
          },
        ],
        timeline: [
          {
            timeTag: 't1',
            label: 'NATS Crash 5 phút',
            detail: 'API vẫn nhận đơn bình thường. Outbox giữ bền sự kiện, hết crash 4 Relay xả bằng SKIP LOCKED + Fencing.',
            severity: 'success',
            activeNodeIds: ['outbox'],
          },
          {
            timeTag: 't2',
            label: 'Archive Replay ngày thứ 45',
            detail: 'processed_events giữ đủ 90 ngày + Business Key invoice_id → ON CONFLICT DO NOTHING chặn trừ tiền kép.',
            severity: 'success',
            activeNodeIds: ['inbox'],
          },
          {
            timeTag: 't3',
            label: 'Poison Event rơi vào SKU-B',
            detail: 'Error Classifier ghi bền vào event_quarantine rồi gọi msg.term(). Các làn SKU-A & SKU-C vẫn chạy bình thường.',
            severity: 'success',
            activeNodeIds: ['nats', 'quarantine'],
          },
          {
            timeTag: 't4',
            label: 'Dọn dẹp Outbox ngày thứ 90',
            detail: 'Archive xong chạy DETACH/DROP PARTITION (thao tác metadata, không quét từng dòng), không phình WAL và không làm lag Autovacuum.',
            severity: 'success',
            activeNodeIds: ['outbox', 'quarantine'],
          },
        ],
        metrics: [
          { label: 'Ghost Order', value: 'Không mất đơn', tone: 'good' },
          { label: 'Duplicate side-effect', value: 'Không trừ tiền kép', tone: 'good' },
          { label: 'DB Pool lúc NATS Down', value: 'Không bị ảnh hưởng', tone: 'good' },
          { label: 'Dọn bảng Outbox', value: 'DROP PARTITION', tone: 'good' },
        ],
      },
      {
        id: 'gd5_normal',
        label: 'Luồng chuẩn End-to-End',
        kind: 'normal',
        summary:
          'Luồng vận hành chuẩn mực tách bạch hoàn toàn Local ACID, Lease/Fencing Relay, At-Least-Once JetStream và Idempotent Consumer.',
        nodes: [
          {
            id: 'pg',
            title: 'PG Business + Outbox',
            subtitle: '1 ACID TX',
            icon: 'database_wal',
            status: 'success',
            badgeText: 'COMMITTED',
          },
          {
            id: 'relay',
            title: '4 Polling Publishers',
            subtitle: 'SKIP LOCKED · Lease · Fencing',
            icon: 'relay_worker',
            status: 'active',
            badgeText: '+1 CHU KỲ POLL',
          },
          {
            id: 'nats',
            title: 'NATS JetStream',
            subtitle: 'Nats-Msg-Id → PubAck',
            icon: 'nats_stream',
            status: 'success',
            badgeText: 'DURABLE STREAM',
          },
          {
            id: 'consumer',
            title: 'Inbox + Business TX',
            subtitle: 'Commit DB rồi mới AckExplicit',
            icon: 'consumer_inbox',
            status: 'success',
            badgeText: 'IDEMPOTENT',
          },
        ],
        timeline: [
          {
            timeTag: 't1',
            label: 'Local Atomic Commit',
            detail: 'Ghi orders và outbox_events trong 1 PostgreSQL transaction.',
            severity: 'success',
            activeNodeIds: ['pg'],
          },
          {
            timeTag: 't2',
            label: 'Claim + Publish ngoài TX',
            detail: 'Commit lease ngắn với SKIP LOCKED + claim_generation, rồi mới gọi NATS kèm Nats-Msg-Id.',
            severity: 'success',
            activeNodeIds: ['relay', 'nats'],
          },
          {
            timeTag: 't3',
            label: 'Consumer Inbox Commit',
            detail: 'INSERT processed_events + cập nhật nghiệp vụ trong 1 TX rồi mới gọi msg.ack().',
            severity: 'success',
            activeNodeIds: ['consumer'],
          },
          {
            timeTag: 't4',
            label: 'Partition Cleanup định kỳ',
            detail: 'Chỉ detach/drop partition Outbox khi mọi dòng đã ở trạng thái terminal PUBLISHED.',
            severity: 'success',
            activeNodeIds: ['pg', 'consumer'],
          },
        ],
        metrics: [
          { label: 'Độ trễ E2E Relay', value: '+1 chu kỳ polling', tone: 'warn' },
          { label: 'Độ phức tạp hạ tầng', value: 'Thấp (PG + NATS)', tone: 'good' },
          { label: 'Duplicate delivery', value: 'Vẫn có (at-least-once)', tone: 'warn' },
          { label: 'Consumer', value: 'Bắt buộc idempotent', tone: 'neutral' },
        ],
      },
    ],
  },
];
