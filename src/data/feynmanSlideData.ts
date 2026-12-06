/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ContentTopicId, FeynmanGuide } from '../types/architecture';

export const feynmanGuides: Record<ContentTopicId, FeynmanGuide> = {
  caching: {
    topicId: 'caching',
    oneSentenceEssence:
      'Redis Client-Side Tracking (RESP3) cho phép từng App Worker giữ bản sao dữ liệu ngay trong RAM nội bộ (~100 ns) mà vẫn không sợ đọc dữ liệu cũ, vì Redis tự ghi sổ và bắn tin báo hủy (Push Invalidation) ngay khi key bị sửa.',
    everydayAnalogy: {
      title: 'Bảng giá tại quầy thu ngân & bộ đàm báo đổi giá từ kho tổng',
      story:
        'Hãy tưởng tượng một siêu thị có 50 quầy thu ngân. Nếu mỗi lần quét mã một chai nước, thu ngân phải chạy xuống kho tổng (Database) hỏi giá thì hàng chờ sẽ tắc cứng. Cách thông minh hơn là dán một tờ bảng giá ngay tại quầy (Local In-Memory Cache) để đọc trong chớp mắt. Nhưng nhỡ kho tổng vừa tăng giá thì sao? Thay vì thu ngân phải chạy đi hỏi lại mỗi 5 phút (TTL mù), quản lý kho (Redis RESP3) sẽ ghi sổ: "Quầy A và Quầy B đang dán giá chai nước X". Hễ giá chai nước X vừa thay đổi, quản lý kho bấm bộ đàm báo ngay cho đúng Quầy A và Quầy B: "Xé tờ giá X đi, lấy tờ mới!".',
      mappings: [
        {
          everydayConcept: 'Tờ bảng giá dán ngay quầy thu ngân',
          everydayShort: 'Bảng giá tại quầy',
          systemEquivalent: 'Local L1 Cache (In-Process RAM)',
          systemShort: 'Local L1 RAM (~100 ns)',
          whyItMatches: 'Đọc tức thì trong ~100 nanoseconds, không tốn một byte băng thông mạng nào.',
        },
        {
          everydayConcept: 'Cuốn sổ theo dõi quầy nào giữ mã nào',
          everydayShort: 'Sổ ghi quầy giữ mã',
          systemEquivalent: 'Redis Invalidation Table',
          systemShort: 'Tracking Table (Slots)',
          whyItMatches: 'Ánh xạ Key → danh sách Connection ID đang giữ bản sao của key đó.',
        },
        {
          everydayConcept: 'Tiếng bộ đàm báo "Xé tờ giá X ngay!"',
          everydayShort: 'Bộ đàm báo đổi giá',
          systemEquivalent: 'RESP3 Async PUSH Invalidation Frame',
          systemShort: 'RESP3 PUSH Frame',
          whyItMatches: 'Gửi đẩy một chiều bất đồng bộ ngay trên chính TCP socket đang mở, không cần mở kết nối phụ.',
        },
        {
          everydayConcept: 'Kho tổng lưu bảng giá gốc có dấu đỏ',
          everydayShort: 'Kho tổng giá gốc',
          systemEquivalent: 'PostgreSQL Primary (Source of Truth)',
          systemShort: 'PostgreSQL Primary',
          whyItMatches: 'Chỉ bị gọi tới khi Cache Miss lần đầu hoặc khi thực sự có lệnh ghi thay đổi dữ liệu.',
        },
      ],
    },
    misconceptions: [
      {
        myth: '"Chỉ cần đặt Redis làm L2 Cache và set TTL ngắn (30s–60s) là đủ nhanh và đủ chuẩn rồi."',
        mythShort: 'Redis L2 + TTL 60s là đủ cho tải lớn',
        productionReality:
          'Ở tải 200k QPS, hàng trăm nghìn lệnh GET/giây vẫn dội vào Redis gây nghẽn mạng và làm nóng một Hot Key duy nhất (Hot-Key Meltdown). Chưa kể trong suốt 60s TTL đó, người dùng vẫn nhìn thấy giá/tồn kho cũ (Stale Data).',
        realityShort: 'Hot-Key vẫn làm nghẽn Redis + Stale data suốt 60s',
        riskTag: 'HOT-KEY MELTDOWN',
      },
      {
        myth: '"Client-Side Tracking bắn Invalidation là đảm bảo nhất quán tuyệt đối 100% (Strong Consistency)."',
        mythShort: 'Client Tracking = Nhất quán tuyệt đối 100%',
        productionReality:
          'Đây là Eventual Consistency cực nhanh (thường vài mili-giây). Nếu gói PUSH bị trễ mạng hoặc socket đứt ngang, Worker vẫn có thể phục vụ dữ liệu cũ — vì vậy bắt buộc phải giữ Safety-Net TTL và xóa sạch Local Cache ngay khi reconnect.',
        realityShort: 'Vẫn là Eventual Consistency → Bắt buộc Flush L1 khi rớt mạng + Safety TTL',
        riskTag: 'STALE ON DISCONNECT',
      },
      {
        myth: '"Bật CLIENT TRACKING cho mọi key trong hệ thống càng nhiều càng tốt."',
        mythShort: 'Bật Tracking cho toàn bộ mọi key trong DB',
        productionReality:
          'Invalidation Table tốn RAM trên Redis tỉ lệ thuận với số key × số connection. Với hàng triệu key ghi liên tục (write-heavy), Tracking gây bão tin nhắn hủy (Invalidation Storm). Chỉ áp dụng cho Read-Heavy Hot Keys hoặc dùng BCAST theo prefix.',
        realityShort: 'Key ghi nhiều gây Invalidation Storm → Chỉ dùng cho Read/Write > 100:1',
        riskTag: 'INVALIDATION STORM',
      },
    ],
    firstPrinciples: [
      {
        number: '01',
        title: 'RAM nội bộ nhanh hơn mạng 10.000×',
        explanation:
          'Đọc từ RAM cùng process chỉ mất ~100 ns, trong khi 1 RTT TCP tới Redis tốn ~0.5–1.5 ms. Đưa hot-key về L1 loại bỏ tới 99% lưu lượng mạng nội bộ.',
      },
      {
        number: '02',
        title: 'Push Invalidation thay Blind Polling',
        explanation:
          'Thay vì hàng trăm Worker hỏi lặp hoặc đoán TTL, chỉ duy nhất Redis chủ động đẩy thông báo hủy khi có lệnh ghi thật sự xảy ra.',
      },
      {
        number: '03',
        title: '1 TCP Socket RESP3 cho cả Command & Push',
        explanation:
          'RESP3 tách khung `>` (Push Frame) khỏi luồng trả lời thông thường, giúp client như Go `rueidis` không cần mở 2 kết nối như RESP2.',
      },
    ],
    teachBack: {
      prompt:
        'Giải thích trong 3–4 câu: Tại sao không dùng Redis thuần + TTL 60s mà cần Local L1 + Redis RESP3 Tracking? Phải phòng rủi ro gì khi rớt kết nối TCP?',
      sampleHint:
        'Mạch 3 ý: (1) Hot-Key & network RTT ở Redis thuần, (2) Redis Invalidation Table + RESP3 PUSH xóa L1 tức thì, (3) Flush toàn bộ L1 khi reconnect + Safety-Net TTL.',
      rubricCheckpoints: [
        'Chỉ ra lợi thế đọc L1 RAM (~100 ns) để cắt nghẽn mạng và triệt tiêu Hot-Key trên Redis.',
        'Giải thích đúng cơ chế Redis lưu Invalidation Table và đẩy gói RESP3 PUSH Invalidation khi key bị sửa.',
        'Nhắc nguyên tắc Production: Flush sạch Local Cache ngay khi đứt TCP và luôn giữ Safety-Net TTL.',
      ],
    },
    speakerCues: [
      'Bắt đầu bằng hình ảnh 50 quầy thu ngân — click lần lượt 4 khối trên sơ đồ 2 tầng để khán giả thấy rõ từng phần ánh xạ mà không cần đọc chữ dài.',
      'Bấm qua 3 thế hệ trên biểu đồ tiến hóa: chỉ đúng nút đỏ (Bottleneck) dịch chuyển từ DB → Redis Hot-Key → Stale TTL.',
      'Hỏi khán giả trước khi bấm lật từng thẻ Ngộ nhận: "Nếu rớt mạng TCP giữa Worker và Redis thì L1 có tự biết không?" rồi mới lật đáp án.',
      'Chạy từng bước sơ đồ sống rồi bấm trực tiếp nút "Tiêm lỗi: TCP Drop" hoặc "Bão Hot-Key" để minh họa hệ quả ngay trước mắt người nghe.',
      'Chỉ vào mũi tên nét rỗng (Async PUSH Frame) trong Sequence và mở khung Wire để cho thấy ký tự `>` đặc trưng của RESP3.',
      'Thử bấm lần lượt 3 nút bối cảnh ở Slide 6 để thấy khi tỷ lệ Ghi cao, Redis thuần lại thắng Client Tracking!',
      'Dùng biểu đồ Before/After nhấn mạnh giảm 98% độ trễ đọc và giải phóng 72% băng thông Redis thực tế.',
      'Dành 2 phút cho người học tự viết lại câu trả lời rồi mới mở Rubric 3 ý để tự kiểm tra trước khi sang Code Lab.',
    ],
    visualDeck: {
      eraFlows: [
        {
          id: 'era_db',
          era: 'Thế hệ 1',
          title: 'Đọc thẳng PostgreSQL',
          metricBadge: 'P99 ~120 ms',
          bottleneckNodeIndex: 2,
          flowNodes: ['50 API Workers', 'Connection Pool', 'PostgreSQL Disk I/O'],
          bottleneckReason: 'Hàng chục nghìn truy vấn đọc lặp lại làm cạn CPU & Connection Pool của DB.',
        },
        {
          id: 'era_redis_l2',
          era: 'Thế hệ 2',
          title: 'Redis L2 Cache tập trung',
          metricBadge: '200k QPS Hot-Key',
          bottleneckNodeIndex: 1,
          flowNodes: ['50 API Workers', 'Redis Single Thread', 'PostgreSQL'],
          bottleneckReason: 'Một Hot-Key Flash Sale dội 200k GET/s làm bão hòa NIC & 1 nhân CPU của Redis.',
        },
        {
          id: 'era_ttl',
          era: 'Thế hệ 3',
          title: 'Local L1 + TTL mù (60s)',
          metricBadge: 'Stale 60 giây',
          bottleneckNodeIndex: 0,
          flowNodes: ['Local L1 (Dữ liệu cũ)', 'Redis L2 (Đã sửa)', 'PostgreSQL (Mới)'],
          bottleneckReason: 'Worker đọc cực nhanh nhưng hiển thị sai giá/tồn kho suốt 60s vì không ai báo hủy.',
        },
      ],
      faultPresets: [
        {
          id: 'fault_hotkey',
          label: 'Bão Hot-Key',
          shortTag: '200k QPS',
          impactSummary: 'Worker A & B bị cache miss đồng loạt — 200k QPS dội thẳng vào Redis Primary.',
          affectedNodes: {
            client_a: 'processing',
            client_b: 'processing',
            redis_primary: 'failed',
            database: 'idle',
          },
          faultPackets: [
            {
              id: 'fp_hotkey_1',
              from: 'client_a',
              to: 'redis_primary',
              label: 'GET hot:sku_99 (×100k)',
              payload: 'Hot-Key Flood',
              type: 'error',
              color: '#f43f5e',
            },
            {
              id: 'fp_hotkey_2',
              from: 'client_b',
              to: 'redis_primary',
              label: 'GET hot:sku_99 (×100k)',
              payload: 'Hot-Key Flood',
              type: 'error',
              color: '#f43f5e',
            },
          ],
        },
        {
          id: 'fault_tcp_drop',
          label: 'Đứt TCP Socket',
          shortTag: 'Stale L1',
          impactSummary: 'Gói PUSH Invalidation bị rớt trên đường về Worker A → Bắt buộc Flush sạch L1 khi reconnect!',
          affectedNodes: {
            client_a: 'invalidated',
            client_b: 'success',
            redis_primary: 'active',
            database: 'idle',
          },
          faultPackets: [
            {
              id: 'fp_drop_1',
              from: 'redis_primary',
              to: 'client_a',
              label: 'PUSH DROPPED (TCP RST)',
              payload: 'Lost invalidation frame',
              type: 'error',
              color: '#f59e0b',
            },
          ],
        },
        {
          id: 'fault_inv_storm',
          label: 'Invalidation Storm',
          shortTag: 'Write-Heavy',
          impactSummary: 'Key ghi 10k lần/giây tạo cơn bão PUSH bắn ngược liên tục vào mọi Worker.',
          affectedNodes: {
            client_a: 'invalidated',
            client_b: 'invalidated',
            redis_primary: 'failed',
            database: 'processing',
          },
          faultPackets: [
            {
              id: 'fp_storm_1',
              from: 'redis_primary',
              to: 'client_a',
              label: 'PUSH STORM ×10k/s',
              payload: 'Flood invalidate',
              type: 'invalidation',
              color: '#f43f5e',
            },
            {
              id: 'fp_storm_2',
              from: 'redis_primary',
              to: 'client_b',
              label: 'PUSH STORM ×10k/s',
              payload: 'Flood invalidate',
              type: 'invalidation',
              color: '#f43f5e',
            },
          ],
        },
      ],
      tradeoffDimensions: [
        'Tốc độ đọc',
        'Giảm tải mạng',
        'Độ tươi dữ liệu',
        'Chịu tải Ghi cao',
        'Đơn giản vận hành',
      ],
      tradeoffSolutions: [
        {
          id: 'resp3_tracking',
          name: 'L1 + Redis RESP3 Tracking',
          isPrimary: true,
          scores: [98, 95, 92, 35, 60],
          oneLineVerdict: 'Tối ưu nhất cho dữ liệu Read-Heavy & Hot-Key (tỷ lệ Đọc/Ghi > 100:1).',
        },
        {
          id: 'redis_l2',
          name: 'Redis L2 Thuần (No L1)',
          scores: [70, 45, 98, 88, 92],
          oneLineVerdict: 'An toàn & đơn giản nhất cho dữ liệu ghi thường xuyên hoặc hệ thống vừa.',
        },
        {
          id: 'local_ttl',
          name: 'Local L1 + TTL Mù',
          scores: [98, 96, 30, 80, 85],
          oneLineVerdict: 'Chỉ dùng được cho dữ liệu tĩnh chấp nhận cũ vài phút (banner, config phụ).',
        },
      ],
      contextScenarios: [
        {
          id: 'ctx_flashsale',
          label: 'Flash Sale · Đọc 99% Hot-Key',
          recommendedSolutionId: 'resp3_tracking',
          reason: 'Cắt 99% lưu lượng GET vào Redis và vẫn cập nhật giá/tồn kho trong vài ms.',
        },
        {
          id: 'ctx_write_heavy',
          label: 'Counter / Ghi liên tục 50%',
          recommendedSolutionId: 'redis_l2',
          reason: 'Tránh Invalidation Storm trên mạng; Redis L2 xử lý ghi đều và luôn tươi.',
        },
        {
          id: 'ctx_static',
          label: 'Banner tĩnh · Chấp nhận trễ 5p',
          recommendedSolutionId: 'local_ttl',
          reason: 'Không cần độ phức tạp của RESP3 Tracking khi dữ liệu không đòi hỏi tươi tức thì.',
        },
      ],
      impactMetrics: [
        {
          label: 'P99 Latency đọc Product Catalog',
          beforeLabel: '14.2 ms',
          afterLabel: '0.28 ms',
          beforePct: 95,
          afterPct: 6,
          deltaTag: '-98%',
        },
        {
          label: 'Redis Cluster CPU Utilization',
          beforeLabel: '91%',
          afterLabel: '24%',
          beforePct: 91,
          afterPct: 24,
          deltaTag: '-74%',
        },
        {
          label: 'Băng thông mạng nội bộ Redis',
          beforeLabel: '4.8 Gbps',
          afterLabel: '0.6 Gbps',
          beforePct: 92,
          afterPct: 12,
          deltaTag: '-87%',
        },
      ],
      caseFlow3Steps: {
        problemShort: '200k QPS dội 1 Hot-Key làm nghẽn mạng & CPU Redis 91%',
        solutionShort: 'Bật Go rueidis L1 Cache + Redis 7 RESP3 Tracking + Safety TTL',
        outcomeShort: 'P99 giảm 98% (0.28 ms), cắt 87% băng thông mà không stale',
      },
    },
  },

  grpc: {
    topicId: 'grpc',
    oneSentenceEssence:
      'gRPC thay thế cách gửi chữ JSON rườm rà qua nhiều kết nối HTTP/1.1 bằng dữ liệu nhị phân Protobuf siêu gọn chảy song song trên cùng một ống dẫn HTTP/2 đa kênh (Multiplexing), đồng thời kiểm soát chặt hợp đồng API từ lúc biên dịch.',
    everydayAnalogy: {
      title: 'Ống vận chuyển nhiều làn dùng mã vạch thay vì thư giấy qua cầu 1 làn',
      story:
        'Gọi API bằng REST/JSON trên HTTP/1.1 giống như gửi hàng trăm lá thư viết tay dài dòng qua một cây cầu một làn: mỗi lá thư phải ghi lại nguyên tên cột ("customer_name", "total_price"...), xe trước chưa qua xong thì xe sau đứng chờ (Head-of-Line Blocking). Ngược lại, gRPC trên HTTP/2 giống như đường ống vận chuyển nhiều làn chạy song song: mọi món hàng được ép chân không thành khối nhỏ đánh số thẻ (Protobuf Field Tag 1, 2, 3) thay vì viết chữ dài, rồi đẩy đồng thời hàng trăm gói hàng trên cùng một kết nối duy nhất, tới nơi máy quét đọc tức thì mà không cần đọc chữ.',
      mappings: [
        {
          everydayConcept: 'Thẻ mã số 1, 2, 3 thay dòng chữ tên cột',
          everydayShort: 'Kiện ép gọn có mã số',
          systemEquivalent: 'Protocol Buffers (Binary Wire)',
          systemShort: 'Protobuf Binary (Tags)',
          whyItMatches: 'Nén kích thước payload nhỏ hơn 3–10 lần so với JSON và parse nhanh gấp nhiều lần.',
        },
        {
          everydayConcept: 'Đường ống nhiều làn chạy song song',
          everydayShort: 'Ống vận chuyển đa làn',
          systemEquivalent: 'HTTP/2 Stream Multiplexing',
          systemShort: 'HTTP/2 Multiplexing',
          whyItMatches: 'Hàng trăm RPC chạy đồng thời trên 1 TCP connection qua các Stream ID khác nhau.',
        },
        {
          everydayConcept: 'Khuôn đúc tiêu chuẩn chung 2 nhà máy',
          everydayShort: 'Khuôn đúc chuẩn chung',
          systemEquivalent: 'File hợp đồng `.proto` (IDL)',
          systemShort: 'Schema `.proto` IDL',
          whyItMatches: 'Đảm bảo Client & Server (Go, Java, Rust) khớp 100% kiểu dữ liệu ngay lúc compile.',
        },
        {
          everydayConcept: 'Trạm phiên dịch ở cổng vào tòa nhà',
          everydayShort: 'Trạm dịch ở cổng vào',
          systemEquivalent: 'Envoy Edge Gateway (Transcoding)',
          systemShort: 'Envoy Edge Gateway',
          whyItMatches: 'Trình duyệt gọi HTTPS/JSON thân thiện ở ngoài, bên trong VPC chạy gRPC tốc độ cao.',
        },
      ],
    },
    misconceptions: [
      {
        myth: '"Dùng gRPC ở mọi nơi, kể cả thay luôn REST cho toàn bộ API công khai ra trình duyệt và đối tác."',
        mythShort: 'Thay toàn bộ Public REST API bằng gRPC',
        productionReality:
          'Trình duyệt không điều khiển trực tiếp HTTP/2 Trailers chuẩn của gRPC nên phải qua gRPC-Web; đối tác bên ngoài chuộng REST dễ test. Chuẩn Production: REST ở Edge (North-South) và gRPC cho nội bộ VPC (East-West).',
        realityShort: 'Edge giữ REST/JSON (North-South) · VPC nội bộ dùng gRPC (East-West)',
        riskTag: 'BROWSER FRICTION',
      },
      {
        myth: '"Chỉ cần đặt Load Balancer L4 (như AWS NLB) trước cụm gRPC Server là traffic tự chia đều."',
        mythShort: 'Dùng L4 Load Balancer (NLB) là chia đều gRPC',
        productionReality:
          'Cạm bẫy kinh điển của HTTP/2! Client giữ 1 TCP connection trường tồn và ghép mọi RPC vào đó → L4 dán chặt 100% traffic vào đúng 1 Pod! Phải dùng L7 Load Balancer (Envoy) hoặc Client-side LB.',
        realityShort: '1 TCP connection dính chặt 1 Pod → Bắt buộc dùng L7 Proxy (Envoy)',
        riskTag: 'L4 STICKY POD',
      },
      {
        myth: '"Protobuf nhanh chỉ vì gói tin nhỏ hơn JSON thôi."',
        mythShort: 'Protobuf nhanh chỉ vì nhỏ byte hơn JSON',
        productionReality:
          'Điểm ăn tiền lớn hơn trên CPU là giải mã nhị phân theo số thẻ (Varint + TLV) không quét chuỗi text, cắt mạnh áp lực Garbage Collector (GC) trên Go/JVM ở tải cao.',
        realityShort: 'Thắng lớn ở CPU Deserialize & giảm áp lực Garbage Collector (GC)',
        riskTag: 'CPU & GC SPIKE',
      },
    ],
    firstPrinciples: [
      {
        number: '01',
        title: 'Schema-First Contract (.proto là nguồn chân lý)',
        explanation:
          'Mọi lệch trường hay đổi số tag đều bị chặn sớm lúc CI/compile bằng `buf`, chấm dứt lỗi runtime JSON.',
      },
      {
        number: '02',
        title: 'HTTP/2 Framing + HPACK trên 1 kết nối TCP',
        explanation:
          'Mỗi RPC chia thành HEADERS, DATA, TRAILERS theo Stream ID chạy đan xen không nghẽn cổ chai tầng HTTP.',
      },
      {
        number: '03',
        title: 'Phân tầng North-South (REST) & East-West (gRPC)',
        explanation:
          'Envoy Gateway lo TLS, transcoding và L7 cân bằng tải từng RPC frame vào cụm microservice nội bộ.',
      },
    ],
    teachBack: {
      prompt:
        'Giải thích trong 3–4 câu: Vì sao gRPC nội bộ nhanh hơn REST/JSON, và tại sao đặt L4 Load Balancer trước cụm gRPC lại làm sập 1 pod duy nhất?',
      sampleHint:
        'Mạch 3 ý: (1) Protobuf binary gọn + nhẹ CPU/GC, (2) HTTP/2 Multiplexing giữ 1 TCP connection dài hạn, (3) L4 cân bằng theo TCP nên dính 1 pod → cần L7 Envoy.',
      rubricCheckpoints: [
        'Nêu đủ 2 động cơ tốc độ: Protobuf nhị phân (nhỏ + nhẹ CPU/GC) và HTTP/2 Multiplexing trên 1 kết nối.',
        'Giải thích đúng bẫy L4 Load Balancer: HTTP/2 dồn nhiều RPC lên 1 TCP connection trường tồn nên L4 dính 1 pod.',
        'Đề xuất đúng kiến trúc phân tầng: REST/JSON ở Edge (Envoy) và gRPC nội bộ kèm L7 Load Balancing.',
      ],
    },
    speakerCues: [
      'Click từng khối trên sơ đồ 2 tầng ELI5: nhấn mạnh "Kiện mã số" = Protobuf Field Tag và "Ống đa làn" = HTTP/2 Multiplexing.',
      'Ở Slide 2, bấm qua từng thế hệ để khán giả thấy fan-out 10 service làm JSON CPU + TCP handshake cộng dồn thế nào.',
      'Slide 3: dừng lại hỏi câu kinh điển "Đặt AWS NLB (L4) trước 10 Pod gRPC thì traffic đi vào mấy Pod?" rồi mới lật thẻ #2.',
      'Ở Slide 4, chạy luồng chuẩn rồi bấm nút "Tiêm lỗi: L4 Sticky Pod" để thấy toàn bộ lưu lượng dồn chết 1 service!',
      'Slide 5: bấm mở Wire Frame ở bước cuối để chỉ rõ HTTP/2 TRAILERS (`grpc-status: 0`) — thứ REST HTTP/1.1 không có.',
      'Slide 6: bấm thử bối cảnh "Public API cho đối tác ngoài" để thấy REST vẫn thắng gRPC ở biên ngoài.',
      'Slide 7: chỉ thẳng vào cột giảm 68% CPU serialize và P99 dưới 15 ms khi chuyển East-West sang gRPC.',
      'Chốt Slide 8 với bài tập Teach-Back về bẫy L4 Load Balancer trước khi vào Code Lab `.proto`.',
    ],
    visualDeck: {
      eraFlows: [
        {
          id: 'era_http1_rest',
          era: 'Thế hệ 1',
          title: 'HTTP/1.1 + REST/JSON Fan-out',
          metricBadge: 'HoL Blocking',
          bottleneckNodeIndex: 1,
          flowNodes: ['Client Pool', 'TCP Handshake + JSON Parse', '10 Microservices'],
          bottleneckReason: 'Mở hàng trăm kết nối TCP, lặp lại text header & parse chuỗi JSON tốn 30–40% CPU.',
        },
        {
          id: 'era_l4_grpc',
          era: 'Thế hệ 2',
          title: 'gRPC đặt sau L4 Load Balancer',
          metricBadge: '1 Pod 100% Load',
          bottleneckNodeIndex: 1,
          flowNodes: ['Envoy / Client (1 TCP)', 'L4 NLB (Sticky Conn)', 'Pod #1 Quá Tải'],
          bottleneckReason: 'HTTP/2 tái sử dụng 1 TCP connection mãi mãi nên L4 không chia tải sang Pod #2, #3.',
        },
        {
          id: 'era_edge_l7',
          era: 'Thế hệ 3',
          title: 'Envoy L7 + gRPC Mesh (Chuẩn)',
          metricBadge: 'Per-RPC Balance',
          bottleneckNodeIndex: 2,
          flowNodes: ['Public REST', 'Envoy L7 Transcoder', 'Balanced gRPC Pods (mTLS)'],
          bottleneckReason: 'Cân bằng tải theo từng HTTP/2 Stream — đánh đổi duy nhất là cần quản lý `.proto` & tooling debug.',
        },
      ],
      faultPresets: [
        {
          id: 'fault_l4_sticky',
          label: 'L4 Sticky Pod',
          shortTag: 'Skew 100%',
          impactSummary: 'L4 LB dán chặt 1 kết nối HTTP/2 vào Order Service → Pod quá tải trong khi Inventory nhàn rỗi.',
          affectedNodes: {
            external_client: 'active',
            envoy_gateway: 'invalidated',
            order_service: 'failed',
            inventory_service: 'idle',
          },
          faultPackets: [
            {
              id: 'fp_l4_1',
              from: 'envoy_gateway',
              to: 'order_service',
              label: '100% STREAMS PINNED',
              payload: 'L4 TCP Stickiness',
              type: 'error',
              color: '#f43f5e',
            },
          ],
        },
        {
          id: 'fault_deadline',
          label: 'Deadline Exceeded',
          shortTag: 'Code 4',
          impactSummary: 'Context deadline 4ms hết hạn trên Inventory → gRPC truyền hủy dây chuyền ngăn Cascade Failure.',
          affectedNodes: {
            external_client: 'processing',
            envoy_gateway: 'active',
            order_service: 'invalidated',
            inventory_service: 'failed',
          },
          faultPackets: [
            {
              id: 'fp_dl_1',
              from: 'inventory_service',
              to: 'order_service',
              label: 'RST_STREAM · DEADLINE_EXCEEDED',
              payload: 'grpc-status: 4',
              type: 'error',
              color: '#f59e0b',
            },
          ],
        },
        {
          id: 'fault_proto_break',
          label: 'Lệch Field Tag',
          shortTag: 'Corrupt',
          impactSummary: 'Đổi số tag `.proto` mà không giữ `reserved` làm giải mã nhị phân sai lệch hoàn toàn dữ liệu.',
          affectedNodes: {
            external_client: 'idle',
            envoy_gateway: 'active',
            order_service: 'failed',
            inventory_service: 'invalidated',
          },
          faultPackets: [
            {
              id: 'fp_proto_1',
              from: 'order_service',
              to: 'inventory_service',
              label: 'WIRE DECODE MISMATCH (Tag #2)',
              payload: 'Invalid wire type',
              type: 'error',
              color: '#f43f5e',
            },
          ],
        },
      ],
      tradeoffDimensions: [
        'Hiệu năng CPU',
        'Tiết kiệm băng thông',
        'Chặt chẽ Contract',
        'Hỗ trợ Browser',
        'Dễ Debug bằng mắt',
      ],
      tradeoffSolutions: [
        {
          id: 'grpc_mesh',
          name: 'gRPC + Envoy L7',
          isPrimary: true,
          scores: [96, 95, 98, 45, 50],
          oneLineVerdict: 'Vô đối cho giao tiếp nội bộ East-West tốc độ cao & streaming đa ngôn ngữ.',
        },
        {
          id: 'rest_json',
          name: 'REST / JSON (HTTP/1.1)',
          scores: [52, 42, 55, 100, 98],
          oneLineVerdict: 'Tiêu chuẩn vàng cho Public API, trình duyệt và tích hợp đối tác bên ngoài.',
        },
        {
          id: 'graphql_gw',
          name: 'GraphQL Aggregation',
          scores: [60, 72, 85, 95, 80],
          oneLineVerdict: 'Hiệu quả cho tầng BFF tổng hợp nhiều nguồn dữ liệu cho Mobile/Web UI.',
        },
      ],
      contextScenarios: [
        {
          id: 'ctx_internal_mesh',
          label: 'Microservices nội bộ · Fan-out cao',
          recommendedSolutionId: 'grpc_mesh',
          reason: 'Cắt 60%+ CPU parse payload, hỗ trợ Deadline Propagation và Streaming 2 chiều.',
        },
        {
          id: 'ctx_public_partner',
          label: 'Public API cho đối tác ngoài',
          recommendedSolutionId: 'rest_json',
          reason: 'Dễ đọc, hỗ trợ mọi trình duyệt/curl/Postman mà không cần gửi file `.proto`.',
        },
        {
          id: 'ctx_mobile_bff',
          label: 'Mobile App cần gom nhiều trường',
          recommendedSolutionId: 'graphql_gw',
          reason: 'Giảm over-fetching ở biên ngoài; phía sau BFF vẫn nên gọi dịch vụ nội bộ bằng gRPC.',
        },
      ],
      impactMetrics: [
        {
          label: 'Kích thước Payload đơn hàng',
          beforeLabel: '1.84 KB (JSON)',
          afterLabel: '240 B (Proto)',
          beforePct: 94,
          afterPct: 14,
          deltaTag: '-87%',
        },
        {
          label: 'CPU tiêu thụ cho Serialization',
          beforeLabel: '38% Core',
          afterLabel: '11% Core',
          beforePct: 86,
          afterPct: 25,
          deltaTag: '-71%',
        },
        {
          label: 'P99 Latency chuỗi 5 dịch vụ',
          beforeLabel: '64 ms',
          afterLabel: '18 ms',
          beforePct: 90,
          afterPct: 26,
          deltaTag: '-72%',
        },
      ],
      caseFlow3Steps: {
        problemShort: 'REST/JSON fan-out 5 hop tốn 38% CPU serialize & P99 64 ms',
        solutionShort: 'Chuyển East-West sang gRPC HTTP/2 + Envoy L7 Transcoding',
        outcomeShort: 'Payload giảm 87%, CPU giảm 71% và P99 hạ xuống còn 18 ms',
      },
    },
  },

  saga: {
    topicId: 'saga',
    oneSentenceEssence:
      'Khi một nghiệp vụ đi qua nhiều database độc lập và không thể khóa chung bằng 2PC, Saga chia quy trình thành chuỗi giao dịch cục bộ (Local ACID) và chuẩn bị sẵn "hành động hoàn tác nghiệp vụ" (Compensating Transaction) để tự quay lui an toàn nếu bước sau thất bại.',
    everydayAnalogy: {
      title: 'Đặt chuyến du lịch 3 hãng riêng biệt — Không có nút Ctrl+Z',
      story:
        'Khi bạn đặt vé máy bay (Hãng A), phòng khách sạn (Hãng B) và thanh toán thẻ (Ngân hàng C), không ai có thể "khóa cứng" toàn bộ máy bay và khách sạn chờ bạn quẹt thẻ xong (2-Phase Commit). Thay vào đó, bạn đặt lần lượt từng nơi: giữ chỗ máy bay → giữ phòng khách sạn → quẹt thẻ. Nếu thẻ bị từ chối, bạn không thể bấm "Ctrl+Z" để xóa quá khứ, mà phải chủ động gọi điện hủy phòng và hủy vé (Compensating Transaction) để trạng thái trở về sạch sẽ.',
      mappings: [
        {
          everydayConcept: 'Đặt giữ chỗ ở từng hãng riêng biệt',
          everydayShort: 'Đặt chỗ từng hãng',
          systemEquivalent: 'Local ACID Transaction',
          systemShort: 'Local ACID DB Commit',
          whyItMatches: 'Mỗi service tự commit vào DB riêng trong vài ms, không giữ khóa phân tán.',
        },
        {
          everydayConcept: 'Gọi điện hủy vé / hoàn tiền khi lỗi',
          everydayShort: 'Gọi hủy vé hoàn tiền',
          systemEquivalent: 'Compensating Transaction',
          systemShort: 'Compensating Action',
          whyItMatches: 'Tạo một giao dịch mới mang ngữ nghĩa đảo ngược tác động trước đó thay vì rollback DB.',
        },
        {
          everydayConcept: 'Khoảnh khắc xuất vé không hoàn hủy',
          everydayShort: 'Điểm không quay đầu',
          systemEquivalent: 'Pivot Transaction (Bước bản lề)',
          systemShort: 'Pivot Step (Payment)',
          whyItMatches: 'Trước Pivot lỗi thì Compensate ngược; từ sau Pivot bắt buộc Retry tiến tới thành công.',
        },
        {
          everydayConcept: 'Công ty lữ hành điều phối & giữ sổ',
          everydayShort: 'Đại lý giữ lịch trình',
          systemEquivalent: 'Saga Orchestrator + State Machine',
          systemShort: 'Saga Orchestrator',
          whyItMatches: 'Lưu bền trạng thái từng bước để dù crash giữa chừng vẫn biết chạy tiếp hay bù trừ.',
        },
      ],
    },
    misconceptions: [
      {
        myth: '"Saga đảm bảo đầy đủ 4 tính chất ACID giống hệt một transaction trong PostgreSQL."',
        mythShort: 'Saga có đủ 4 tính chất ACID như SQL',
        productionReality:
          'Saga KHÔNG có chữ I (Isolation)! Giữa lúc bước 1 đã commit (`PENDING`) và bước 3 chưa xong, giao dịch khác thấy được dữ liệu trung gian (Dirty Read) → Phải dùng Semantic Lock.',
        realityShort: 'Saga THIẾU chữ I (Isolation) → Bắt buộc khóa nghiệp vụ (Semantic Lock)',
        riskTag: 'MISSING ISOLATION',
      },
      {
        myth: '"Compensating Transaction chỉ cần gọi 1 lần là xong, chắc không lỗi đâu."',
        mythShort: 'Hàm bù trừ chạy 1 lần là chắc chắn xong',
        productionReality:
          'Mạng có thể rớt đúng lúc gửi lệnh hoàn tác hoặc gửi trùng 2 lần! Mọi lệnh bù trừ bắt buộc phải Lũy đẳng (Idempotent) và Retry cho tới khi thành công.',
        realityShort: 'Mọi bước bù trừ phải Idempotent + Retry vô hạn + Dead-Letter Alert',
        riskTag: 'DOUBLE REFUND',
      },
      {
        myth: '"Choreography (bắn event tự do qua Kafka) luôn tốt hơn Orchestration."',
        mythShort: 'Event Choreography luôn tốt hơn Orchestration',
        productionReality:
          'Từ 4–5 bước trở lên kèm rẽ nhánh, Choreography biến thành mạng nhện event (Cyclic Dependency) cực khó truy vết. Luồng đặt hàng/thanh toán lõi nên dùng Orchestration.',
        realityShort: '≥ 4 bước có nhánh lỗi → Orchestration dễ theo dõi & vận hành hơn nhiều',
        riskTag: 'EVENT SPAGHETTI',
      },
    ],
    firstPrinciples: [
      {
        number: '01',
        title: 'Compensable → Pivot → Retryable',
        explanation:
          'Chỉ rõ đúng 1 bước Pivot (thường là Charge Payment). Trước Pivot có hàm bù trừ; sau Pivot chỉ được Retry tới đích.',
      },
      {
        number: '02',
        title: 'Idempotency Key + Transactional Outbox',
        explanation:
          'Bảng Outbox chặn lỗi Dual-Write, còn `idempotency_key` đảm bảo retry mạng không bao giờ trừ tiền 2 lần.',
      },
      {
        number: '03',
        title: 'Đổi Isolation lấy Availability (Semantic Lock)',
        explanation:
          'Bỏ khóa toàn cầu 2PC để mở rộng ngang; chặn đọc bẩn bằng trạng thái tường minh (`PENDING`, `RESERVING`).',
      },
    ],
    teachBack: {
      prompt:
        'Giải thích trong 3–4 câu: Vì sao Microservices bỏ 2PC để dùng Saga? Saga thiếu chữ nào trong ACID và xử lý rủi ro trừ tiền 2 lần khi mạng retry ra sao?',
      sampleHint:
        'Mạch 3 ý: (1) 2PC khóa phân tán gây treo/chậm, (2) Saga thiếu Isolation → dùng Semantic Lock, (3) Phân rõ Pivot Step + Compensate + Idempotency Key.',
      rubricCheckpoints: [
        'Giải thích đúng lý do bỏ 2PC: khóa tài nguyên lâu giữa nhiều DB làm giảm throughput và dễ treo khi Coordinator lỗi.',
        'Chỉ đúng chữ bị thiếu trong ACID là Isolation (I) và nêu giải pháp Semantic Lock (`PENDING`/`RESERVING`).',
        'Nêu rõ cơ chế Compensating Transaction trước Pivot Step và dùng Idempotency Key chặn trừ tiền/cộng kho 2 lần.',
      ],
    },
    speakerCues: [
      'Click 4 khối trên sơ đồ ELI5: nhấn mạnh "Điểm không quay đầu" chính là Pivot Transaction.',
      'Slide 2: chỉ vào nút đỏ ở Thế hệ 1 (2PC Blocking Lock) và Thế hệ 2 (Choreography Event Spaghetti).',
      'Slide 3: hỏi khán giả "Saga thiếu chữ nào trong 4 chữ A-C-I-D?" trước khi lật thẻ #1!',
      'Slide 4: bấm trực tiếp nút "Tiêm lỗi: Payment 402" để thấy Orchestrator quay đầu kích hoạt bù trừ trả kho & hủy đơn!',
      'Slide 5: chỉ vào khung `ALT` (Payment OK vs Failed) và mở Wire Frame xem `idempotency_key` gắn trong payload.',
      'Slide 6: thử bấm bối cảnh "2 service đơn giản" (Choreography thắng) vs "5 bước thanh toán lõi" (Orchestration thắng).',
      'Slide 7: chỉ ra số liệu loại bỏ hoàn toàn kẹt đơn hàng (stuck orders) và giảm thời gian giữ khóa tồn kho.',
      'Chốt Slide 8: yêu cầu người học tự diễn đạt lại 3 từ khóa: Isolation, Pivot Step và Idempotency.',
    ],
    visualDeck: {
      eraFlows: [
        {
          id: 'era_2pc',
          era: 'Thế hệ 1',
          title: 'Distributed Lock / 2-Phase Commit',
          metricBadge: 'Blocking Lock',
          bottleneckNodeIndex: 1,
          flowNodes: ['Order DB Lock', '2PC Coordinator Wait', 'Payment DB Lock'],
          bottleneckReason: 'Giữ khóa chéo trên nhiều DB — Coordinator crash hoặc 1 node chậm làm treo toàn cụm.',
        },
        {
          id: 'era_choreo',
          era: 'Thế hệ 2',
          title: 'Choreography Kafka Tự Do (>5 Bước)',
          metricBadge: 'Event Spaghetti',
          bottleneckNodeIndex: 1,
          flowNodes: ['Order Event', 'Mạng Nhện Topic Chéo', 'Không Biết Đơn Kẹt Ở Đâu'],
          bottleneckReason: 'Không có điểm nhìn tập trung trạng thái đơn; sửa 1 luồng dễ tạo vòng lặp sự kiện.',
        },
        {
          id: 'era_orch',
          era: 'Thế hệ 3',
          title: 'Saga Orchestrator + Outbox (Chuẩn)',
          metricBadge: 'Full Visibility',
          bottleneckNodeIndex: 2,
          flowNodes: ['Orchestrator State', 'Local ACID + Outbox', 'Thiếu Isolation (Cần Lock)'],
          bottleneckReason: 'Không khóa DB, truy vết 100% — chỉ cần thiết kế kỹ Semantic Lock & Idempotency Key.',
        },
      ],
      faultPresets: [
        {
          id: 'fault_pay_402',
          label: 'Payment Lỗi (402)',
          shortTag: 'Compensate',
          impactSummary: 'Payment thất bại tại Pivot Step → Orchestrator kích hoạt bù trừ: nhả tồn kho & hủy đơn hàng.',
          affectedNodes: {
            saga_orchestrator: 'processing',
            order_service: 'invalidated',
            inventory_service: 'invalidated',
            payment_service: 'failed',
          },
          faultPackets: [
            {
              id: 'fp_pay_1',
              from: 'payment_service',
              to: 'saga_orchestrator',
              label: '402 PAYMENT DECLINED',
              payload: 'Insufficient funds',
              type: 'error',
              color: '#f43f5e',
            },
            {
              id: 'fp_pay_2',
              from: 'saga_orchestrator',
              to: 'inventory_service',
              label: 'COMPENSATE: RELEASE STOCK',
              payload: 'Restore reserved qty',
              type: 'compensate',
              color: '#f59e0b',
            },
          ],
        },
        {
          id: 'fault_retry_dup',
          label: 'Retry Trùng Gói',
          shortTag: 'Idempotent',
          impactSummary: 'Timeout giả khiến Orchestrator gửi Charge lần 2 → Payment kiểm tra `idempotency_key` để không trừ tiền kép!',
          affectedNodes: {
            saga_orchestrator: 'active',
            order_service: 'success',
            inventory_service: 'success',
            payment_service: 'processing',
          },
          faultPackets: [
            {
              id: 'fp_dup_1',
              from: 'saga_orchestrator',
              to: 'payment_service',
              label: 'RETRY CHARGE (Same Key)',
              payload: 'idempotency_key: saga_8821',
              type: 'request',
              color: '#f59e0b',
            },
          ],
        },
        {
          id: 'fault_orch_crash',
          label: 'Orchestrator Crash',
          shortTag: 'Recovery',
          impactSummary: 'Orchestrator sập giữa chừng → Khi khởi động lại, đọc Persistent State Log để chạy tiếp bước dang dở.',
          affectedNodes: {
            saga_orchestrator: 'failed',
            order_service: 'success',
            inventory_service: 'processing',
            payment_service: 'idle',
          },
          faultPackets: [
            {
              id: 'fp_crash_1',
              from: 'inventory_service',
              to: 'saga_orchestrator',
              label: 'ACK PENDING (WAITING RECOVERY)',
              payload: 'Replay from Saga Log',
              type: 'error',
              color: '#f43f5e',
            },
          ],
        },
      ],
      tradeoffDimensions: [
        'Khả năng mở rộng',
        'Dễ theo dõi luồng',
        'Chịu lỗi cục bộ',
        'Độ cô lập (Isolation)',
        'Đơn giản triển khai',
      ],
      tradeoffSolutions: [
        {
          id: 'saga_orch',
          name: 'Saga Orchestration',
          isPrimary: true,
          scores: [92, 96, 94, 48, 65],
          oneLineVerdict: 'Lựa chọn hàng đầu cho luồng giao dịch 4+ bước cần kiểm soát & bù trừ rõ ràng.',
        },
        {
          id: 'saga_choreo',
          name: 'Saga Choreography',
          scores: [95, 42, 90, 48, 78],
          oneLineVerdict: 'Gọn nhẹ cho 2–3 service ít nhánh lỗi, nhưng khó bảo trì khi luồng phình to.',
        },
        {
          id: 'two_pc',
          name: '2-Phase Commit (XA)',
          scores: [25, 80, 30, 100, 60],
          oneLineVerdict: 'Đảm bảo Strong ACID nhưng khóa chéo DB, không phù hợp microservice tải cao.',
        },
      ],
      contextScenarios: [
        {
          id: 'ctx_checkout',
          label: 'Checkout 5 bước (Kho + Tiền + Ship)',
          recommendedSolutionId: 'saga_orch',
          reason: 'Nhìn rõ trạng thái từng đơn, quản lý Pivot Step và kích hoạt bù trừ tập trung.',
        },
        {
          id: 'ctx_notify',
          label: '2 Service đơn giản (Tạo User → Gửi Mail)',
          recommendedSolutionId: 'saga_choreo',
          reason: 'Bắn 1 sự kiện nhẹ qua Kafka/Queue là đủ, không cần dựng Orchestrator riêng.',
        },
        {
          id: 'ctx_ledger',
          label: 'Chuyển khoản trong cùng 1 Core DB',
          recommendedSolutionId: 'two_pc',
          reason: 'Ưu tiên ACID cục bộ tuyệt đối thay vì tự thêm độ phức tạp của Saga.',
        },
      ],
      impactMetrics: [
        {
          label: 'Tỷ lệ đơn kẹt trạng thái (Stuck Orders)',
          beforeLabel: '1.8% / ngày',
          afterLabel: '0.00%',
          beforePct: 90,
          afterPct: 3,
          deltaTag: '-100%',
        },
        {
          label: 'Thời gian giữ khóa tồn kho (Lock Hold)',
          beforeLabel: '850 ms (2PC)',
          afterLabel: '14 ms (Local)',
          beforePct: 92,
          afterPct: 8,
          deltaTag: '-98%',
        },
        {
          label: 'Thông lượng đặt hàng Flash Sale',
          beforeLabel: '1.2k ord/s',
          afterLabel: '6.5k ord/s',
          beforePct: 19,
          afterPct: 96,
          deltaTag: '+5.4×',
        },
      ],
      caseFlow3Steps: {
        problemShort: '2PC giữ khóa chéo 850 ms gây nghẽn Flash Sale & kẹt 1.8% đơn lỗi',
        solutionShort: 'Saga Orchestrator + Outbox + Semantic Lock + Idempotency Key',
        outcomeShort: 'Throughput tăng 5.4×, giữ khóa còn 14 ms, triệt tiêu đơn kẹt',
      },
    },
  },

  outbox: {
    topicId: 'outbox',
    oneSentenceEssence:
      'Transactional Outbox ghi trạng thái nghiệp vụ và bản ghi sự kiện trong cùng 1 transaction PostgreSQL để diệt tận gốc Dual-Write; Polling Publisher (`SKIP LOCKED` + Lease) chuyển thư sang NATS JetStream ở ngoài DB transaction, và Consumer ghi Inbox (`processed_events`) cùng nghiệp vụ trước khi `AckExplicit`.',
    everydayAnalogy: {
      title: 'Sổ kế toán gắn liền Hộp thư đi, Bưu tá có biên lai & Sổ chấm nhận chống trùng',
      story:
        'Hãy tưởng tượng một cửa hàng thương mại điện tử: nếu thu ngân vừa ghi đơn hàng vào sổ kế toán (PostgreSQL) rồi tự chạy ra bưu điện gửi phiếu giao kho (NATS), lỡ giữa đường kẹt xe hay ngất xỉu thì sổ đã ghi đơn nhưng kho không bao giờ nhận được phiếu (Dual-Write!). Giải pháp là đặt ngay một chiếc "Hộp thư đi" (Outbox Table) trên cùng mặt bàn: thu ngân ghi đơn và bỏ phiếu vào hộp trong đúng 1 thao tác nguyên tử. Sau đó, đội bưu tá (Polling Publisher) chia nhau bốc từng phong bì có ký nhận hạn giữ (Lease + SKIP LOCKED) mang ra bưu cục (NATS JetStream) lấy biên lai (`PubAck`). Ở đầu nhận, thủ kho luôn ghi mã thư vào "Sổ chấm nhận" (Consumer Inbox) trước khi xuất hàng để dù bưu điện có giao nhầm 2 bản cũng không bao giờ xuất kho 2 lần.',
      mappings: [
        {
          everydayConcept: 'Ghi sổ kế toán + bỏ phiếu vào Hộp thư đi cùng 1 lúc',
          everydayShort: 'Sổ + Hộp thư đi',
          systemEquivalent: 'Atomic PostgreSQL Biz + Outbox Tx',
          systemShort: 'Atomic Biz + Outbox',
          whyItMatches: 'Cùng thành công hoặc cùng hủy trong 1 ACID transaction, triệt tiêu lỗi mất sự kiện (Dual-Write).',
        },
        {
          everydayConcept: 'Đội bưu tá chia nhau bốc thư có hạn giữ (Lease)',
          everydayShort: 'Bưu tá gom thư',
          systemEquivalent: 'Polling Publisher (SKIP LOCKED + Fencing)',
          systemShort: 'Publisher (SKIP LOCKED)',
          whyItMatches: 'Chạy ngoài DB transaction để không làm tắc DB, có `claim_generation` chặn nhân viên cũ ghi đè.',
        },
        {
          everydayConcept: 'Bưu cục lưu chuyển có mã thư & biên lai gửi',
          everydayShort: 'Bưu cục + Biên lai',
          systemEquivalent: 'NATS JetStream (`Nats-Msg-Id` + `PubAck`)',
          systemShort: 'JetStream + PubAck',
          whyItMatches: 'Lưu bền sự kiện phân tán, khử trùng nóng trong dedup window và gửi lại khi Consumer chưa ACK.',
        },
        {
          everydayConcept: 'Sổ chấm nhận mã thư của thủ kho chống xuất kép',
          everydayShort: 'Sổ chấm chống trùng',
          systemEquivalent: 'Consumer Inbox (`processed_events` + `AckExplicit`)',
          systemShort: 'Consumer Inbox + ACK',
          whyItMatches: 'Commit nguyên tử cùng dữ liệu đích rồi mới gửi ACK, đảm bảo xử lý trùng không gây tác dụng phụ.',
        },
      ],
    },
    misconceptions: [
      {
        myth: '"Outbox đã chuyển sang `PUBLISHED` nghĩa là hệ thống phía sau đã xử lý xong nghiệp vụ rồi."',
        mythShort: 'Outbox PUBLISHED = Nghiệp vụ đã hoàn tất',
        productionReality:
          'Sai hoàn toàn! `PUBLISHED` chỉ xác nhận NATS JetStream đã trả `PubAck`. Consumer có thể chưa nhận, đang lag, đang retry hoặc bị lỗi. Phải tách bạch 3 trạng thái: `PUBLISHED` ≠ `Consumer ACK` ≠ `Business Completion`.',
        realityShort: 'PUBLISHED chỉ là JetStream đã nhận PubAck ≠ Consumer đã xử lý xong',
        riskTag: 'STATE CONFUSION',
      },
      {
        myth: '"Đã gửi kèm header `Nats-Msg-Id` thì NATS đảm bảo exactly-once, không cần làm bảng Consumer Inbox nữa."',
        mythShort: 'Có Nats-Msg-Id rồi thì bỏ qua Consumer Inbox',
        productionReality:
          'NATS dedup chỉ hoạt động trong cửa sổ thời gian ngắn trên broker và KHÔNG bảo vệ khi Consumer commit xong DB rồi crash trước `ACK` (JetStream sẽ redeliver) hoặc khi Replay sự kiện từ Archive.',
        realityShort: 'NATS dedup chỉ là lớp phụ → Bắt buộc có Consumer Inbox commit chung DB Tx',
        riskTag: 'DOUBLE SIDE-EFFECT',
      },
      {
        myth: '"Gặp Poison Event chỉ cần gọi `msg.term()` là JetStream tự đẩy sang Dead-Letter Queue (DLQ)."',
        mythShort: 'Gọi Term() là JetStream tự đưa vào DLQ',
        productionReality:
          '`Term()` chỉ báo JetStream ngừng gửi lại message đó — KHÔNG có DLQ tự động! Ứng dụng bắt buộc phải ghi bền vào bảng/stream Quarantine (idempotent) TRƯỚC khi gọi `msg.term()`, nếu không sẽ mất trắng dữ liệu.',
        realityShort: 'Term() KHÔNG tự tạo DLQ → Phải ghi Durable Quarantine trước khi Term()',
        riskTag: 'SILENT DATA LOSS',
      },
    ],
    firstPrinciples: [
      {
        number: '01',
        title: 'Nguyên tử cục bộ, tách mạng ra ngoài DB Transaction',
        explanation:
          'Business + Outbox commit chung 1 PostgreSQL Tx; Polling Publisher claim ngắn (`SKIP LOCKED`) rồi COMMIT trước khi gọi NATS.',
      },
      {
        number: '02',
        title: 'At-Least-Once + Idempotent Consumer đa lớp',
        explanation:
          'Chấp nhận duplicate xảy ra khi crash sau PubAck hoặc trước ACK; chặn trùng bằng `Nats-Msg-Id` + Atomic Inbox (`processed_events`) + Replay-aligned Retention.',
      },
      {
        number: '03',
        title: 'Ordering, Fencing & Quarantine là thiết kế tầng ứng dụng',
        explanation:
          'JetStream không tự giữ thứ tự aggregate hay tự tạo DLQ: cần Head-of-line claim, Consumer sequence check, Fencing Token và Durable Quarantine trước `Term()`.',
      },
    ],
    teachBack: {
      prompt:
        'Giải thích trong 3–4 câu: Vì sao không gọi NATS ngay trong DB transaction? Sự khác nhau giữa `Outbox PUBLISHED` và `Consumer ACK` là gì? Và vì sao có `Nats-Msg-Id` vẫn phải giữ bảng Consumer Inbox khớp Replay Horizon?',
      sampleHint:
        'Mạch 3 ý: (1) Giữ DB Tx khi gọi mạng làm cạn pool → dùng Polling Publisher ngoài Tx, (2) PUBLISHED mới là PubAck của Broker ≠ Consumer xong việc, (3) Crash trước ACK & Replay ngoài dedup window cần Inbox giữ đủ Replay Horizon.',
      rubricCheckpoints: [
        'Giải thích được lý do tách publish khỏi DB transaction (tránh cạn PostgreSQL connection pool & row lock khi Broker chậm).',
        'Phân biệt chính xác `Outbox PUBLISHED` (broker đã trả `PubAck`) với `Consumer ACK` và `Business Completion`.',
        'Nêu đúng vai trò bổ trợ của `Nats-Msg-Id` và lý do bắt buộc có Consumer Inbox commit chung DB Tx với retention khớp Replay Horizon.',
      ],
    },
    speakerCues: [
      'Click 4 khối trên sơ đồ 2 tầng ELI5: nhấn mạnh "Hộp thư đi đặt chung bàn với Sổ kế toán" chính là linh hồn triệt tiêu Dual-Write.',
      'Ở Slide 2, bấm qua 3 thế hệ để chỉ rõ: Naive Dual-Write mất đơn, Publish trong Tx làm chết DB Pool, còn bỏ Inbox gây trừ tiền kép.',
      'Slide 3: hỏi người nghe "Gọi `msg.term()` trên NATS JetStream thì message đi đâu?" trước khi lật thẻ #3!',
      'Slide 4: chạy luồng chuẩn 4 bước rồi bấm lần lượt 3 nút Tiêm lỗi (`Crash sau PubAck`, `Crash trước ACK`, `Poison Event`) để minh họa sống trên sơ đồ 5 node.',
      'Slide 5: chỉ vào khung `OPT` (reclaim sau crash) và bấm mở Wire Frame để xem câu SQL `FOR UPDATE SKIP LOCKED` + `Nats-Msg-Id` thật.',
      'Slide 6: bấm nút Counterexample "Telemetry / Monolith 1 DB" để nhấn mạnh tư duy Senior: KHÔNG dùng Outbox ở nơi không cần thiết!',
      'Slide 7: nhấn mạnh số liệu thực tế trên 3 domain (Order, Subscription, Inventory) — đặc biệt `DROP Partition < 50ms` thay cho `DELETE` gây lag Vacuum.',
      'Slide 8: dành 2 phút cho người học tự giải thích lại 3 ý cốt lõi rồi bấm nhảy thẳng sang 3 bài Lab PostgreSQL + TypeScript.',
    ],
    visualDeck: {
      eraFlows: [
        {
          id: 'era_monolith',
          era: 'GĐ 0',
          title: 'Monolith 1 DB (Local ACID)',
          metricBadge: 'Mất ACID khi tách DB',
          bottleneckNodeIndex: 2,
          flowNodes: ['1 DB Transaction', 'Tách Inventory DB riêng', 'Xuất hiện ranh giới mạng'],
          bottleneckReason:
            'Khi tách thành nhiều DB độc lập để scale, không còn dùng chung 1 local ACID transaction được nữa.',
          nextDriverShort: 'Buộc đồng bộ qua Broker → GĐ 1 (Naive Dual-Write)',
        },
        {
          id: 'era_dual_write',
          era: 'GĐ 1',
          title: 'Naive Dual-Write (DB rồi gọi NATS)',
          metricBadge: 'Ghost & Phantom',
          bottleneckNodeIndex: 1,
          flowNodes: ['PostgreSQL COMMIT', 'Crash / Rollback giữa chừng', 'Ghost Order / Phantom'],
          bottleneckReason:
            'Crash sau DB Commit gây Ghost Order (mất đơn); đảo thứ tự Publish trước rồi DB Rollback gây Phantom Event.',
          nextDriverShort: 'Thử nhét lệnh publish vào DB TX → GĐ 2',
        },
        {
          id: 'era_tx_io',
          era: 'GĐ 2',
          title: 'Gọi NATS Trong DB Transaction',
          metricBadge: 'DB Pool 100%',
          bottleneckNodeIndex: 1,
          flowNodes: ['API Open DB Tx', 'Wait NATS I/O (Lock Held)', 'PostgreSQL Pool Cạn Sạch'],
          bottleneckReason:
            'Broker lag 500ms giữ chặt connection & row lock dây chuyền, kéo sập cả API chính với lỗi 503.',
          nextDriverShort: 'Tách Network I/O ra khỏi DB TX → GĐ 3 (Basic Outbox)',
        },
        {
          id: 'era_basic_outbox',
          era: 'GĐ 3',
          title: 'Basic Outbox (1 Worker / Naive Scale)',
          metricBadge: 'Stale Worker Race',
          bottleneckNodeIndex: 1,
          flowNodes: ['Atomic Outbox Commit', '2 Workers Race / GC Pause', 'Bắn trùng & Ghi đè State'],
          bottleneckReason:
            '1 worker bị tắc backlog; tăng nhiều worker bằng SELECT thường gây bắn trùng & Worker cũ ghi đè trạng thái.',
          nextDriverShort: 'Thêm SKIP LOCKED + Lease + Fencing → GĐ 4',
        },
        {
          id: 'era_no_inbox',
          era: 'GĐ 4',
          title: 'Safe Publisher Nhưng Quên Inbox',
          metricBadge: '2x Charge & Poison',
          bottleneckNodeIndex: 2,
          flowNodes: ['SKIP LOCKED + Fencing', 'Crash trước ACK / Poison', 'Trừ tiền 2x & Tắc hàng đợi'],
          bottleneckReason:
            'Redeliver hoặc Replay ngày 45 vượt dedup 2 phút gây xử lý kép; Poison Event làm tắc worker hoặc mất dữ liệu nếu Term() sớm.',
          nextDriverShort: 'Thêm Inbox 90d + Quarantine trước Term() → GĐ 5',
        },
        {
          id: 'era_full_19',
          era: 'GĐ 5',
          title: 'Full Outbox + JetStream (19 Decisions)',
          metricBadge: '0 Ghost · 0 Dup',
          bottleneckNodeIndex: -1,
          flowNodes: ['Atomic Outbox + Fencing', 'JetStream + Lanes', 'Inbox 90d + Quarantine'],
          bottleneckReason:
            'Hấp thụ trọn vẹn Broker Crash, Archive Replay 90 ngày và Poison Event; chỉ còn đánh đổi polling 50–250ms (nhánh mở rộng: CDC/WAL).',
          nextDriverShort: 'Baseline Production (nhánh < 20ms: CDC / Debezium WAL)',
        },
      ],
      faultPresets: [
        {
          id: 'fault_pub_crash',
          label: 'Crash sau PubAck',
          shortTag: 'Dup Publish',
          impactSummary: 'Publisher chết sau PubAck trước khi ghi PUBLISHED → Hết Lease reclaim & chặn trùng qua Nats-Msg-Id + Inbox.',
          affectedNodes: {
            business_api: 'success',
            postgres_outbox: 'invalidated',
            polling_publisher: 'failed',
            nats_jetstream: 'active',
            consumer_inbox: 'idle',
          },
          faultPackets: [
            {
              id: 'fp_ob_1',
              from: 'polling_publisher',
              to: 'nats_jetstream',
              label: 'RE-PUB Nats-Msg-Id (Dup)',
              payload: 'Lease expired reclaim',
              type: 'invalidation',
              color: '#f59e0b',
            },
          ],
        },
        {
          id: 'fault_ack_crash',
          label: 'Crash trước ACK',
          shortTag: 'Inbox Dedup',
          impactSummary: 'Consumer COMMIT xong nhưng chết trước `msg.ack()` → JetStream redeliver, `processed_events` chặn sạch side-effect kép!',
          affectedNodes: {
            business_api: 'idle',
            postgres_outbox: 'success',
            polling_publisher: 'success',
            nats_jetstream: 'processing',
            consumer_inbox: 'invalidated',
          },
          faultPackets: [
            {
              id: 'fp_ob_2',
              from: 'nats_jetstream',
              to: 'consumer_inbox',
              label: 'REDELIVER #2 → INBOX BLOCKED',
              payload: 'ON CONFLICT DO NOTHING',
              type: 'response',
              color: '#10b981',
            },
          ],
        },
        {
          id: 'fault_poison',
          label: 'Poison Event',
          shortTag: 'Quarantine',
          impactSummary: 'Lỗi `INVALID_SCHEMA` vĩnh viễn → Ghi Durable `event_quarantine` (idempotent) TRƯỚC khi gọi `msg.term()`!',
          affectedNodes: {
            business_api: 'idle',
            postgres_outbox: 'success',
            polling_publisher: 'idle',
            nats_jetstream: 'active',
            consumer_inbox: 'failed',
          },
          faultPackets: [
            {
              id: 'fp_ob_3',
              from: 'consumer_inbox',
              to: 'nats_jetstream',
              label: 'SAVE QUARANTINE → +TERM',
              payload: 'Unblock aggregate safely',
              type: 'error',
              color: '#f43f5e',
            },
          ],
        },
      ],
      tradeoffDimensions: [
        'Không mất sự kiện',
        'Đơn giản hạ tầng',
        'Kiểm soát Ordering',
        'Độ trễ cực thấp',
        'Dễ vận hành / Audit',
      ],
      tradeoffSolutions: [
        {
          id: 'polling_outbox',
          name: 'Polling Outbox + JetStream',
          isPrimary: true,
          scores: [98, 86, 95, 76, 92],
          oneLineVerdict: 'Baseline tốt nhất (Decision 01–02): an toàn, dễ vận hành, làm chủ ordering & metadata.',
        },
        {
          id: 'cdc_debezium',
          name: 'CDC / Debezium (WAL)',
          scores: [98, 42, 72, 96, 55],
          oneLineVerdict: 'Độ trễ cực thấp nhưng hạ tầng phức tạp & có rủi ro WAL replication slot bloat.',
        },
        {
          id: 'direct_publish',
          name: 'Direct Publish (No Outbox)',
          scores: [30, 98, 35, 99, 85],
          oneLineVerdict: 'Counterexample: chỉ dùng cho log/telemetry chấp nhận mất, cấm dùng cho nghiệp vụ lõi.',
        },
      ],
      contextScenarios: [
        {
          id: 'ctx_order_pay',
          label: 'Order / Payment / Inventory (Multi-DB)',
          recommendedSolutionId: 'polling_outbox',
          reason: 'Triệt tiêu Dual-Write, giữ hạ tầng gọn (PG + NATS), dễ kiểm soát Fencing, Ordering & Quarantine.',
        },
        {
          id: 'ctx_ultra_low_lat',
          label: '100k+ events/s cần < 20ms & có team CDC',
          recommendedSolutionId: 'cdc_debezium',
          reason: 'Đọc thẳng PostgreSQL WAL tránh tải polling query lặp lại ở lưu lượng siêu lớn.',
        },
        {
          id: 'ctx_counterexample',
          label: 'Counterexample: Clickstream / Log Analytics',
          recommendedSolutionId: 'direct_publish',
          reason: 'Chấp nhận mất 0.1% sự kiện thì KHÔNG nên gánh chi phí bảng Outbox + Partition Cleanup.',
        },
      ],
      impactMetrics: [
        {
          label: 'Tỷ lệ mất sự kiện đồng bộ (Ghost Orders)',
          beforeLabel: '0.42% / ngày',
          afterLabel: '0.00%',
          beforePct: 88,
          afterPct: 3,
          deltaTag: '-100%',
        },
        {
          label: 'Chiếm dụng DB Connection Pool khi Broker lag',
          beforeLabel: '98% (Timeout)',
          afterLabel: '16% (Ổn định)',
          beforePct: 98,
          afterPct: 16,
          deltaTag: '-84%',
        },
        {
          label: 'Thời gian dọn 100M dòng Outbox cũ',
          beforeLabel: '4 giờ (DELETE)',
          afterLabel: '< 50 ms (DROP)',
          beforePct: 95,
          afterPct: 4,
          deltaTag: '-99.9%',
        },
      ],
      caseFlow3Steps: {
        problemShort: 'Dual-Write mất 0.42% đơn & DELETE Outbox gây lag autovacuum 4 giờ',
        solutionShort: 'Atomic Outbox + SKIP LOCKED + JetStream + Inbox + Time Partitioning',
        outcomeShort: '0 mất đơn, 0 trừ tiền kép, DB pool 16%, dọn partition < 50 ms',
      },
    },
    tenMinuteDeck: {
      totalSeconds: 600,
      hookHighlight: {
        problemTitle: 'Lưu PostgreSQL xong rồi gọi NATS — chỉ 1 cú crash giữa chừng là mất đơn vĩnh viễn (Dual-Write)!',
        patternDefinition:
          'Transactional Outbox gộp Business State + Outbox Event trong cùng 1 PostgreSQL ACID Transaction, tách network I/O ra Polling Publisher và bảo vệ đích bằng Consumer Inbox.',
        meaningLine:
          'Đổi ảo tưởng "exactly-once qua mạng" lấy kỷ luật thực chiến: Atomic Local Commit + At-Least-Once + Idempotent Consumer.',
        threeAnchors: [
          {
            label: 'Giải quyết bài toán',
            value: '0 Dual-Write',
            detail: 'DB & Event cùng commit hoặc cùng rollback trong 1 Tx duy nhất.',
          },
          {
            label: 'Bảo vệ hạ tầng',
            value: 'Publish ngoài Tx',
            detail: 'Tắt NATS 5 phút, PostgreSQL Connection Pool vẫn < 20%.',
          },
          {
            label: 'Phòng thủ đích',
            value: 'Inbox + Quarantine',
            detail: 'Chặn trùng khi redeliver/replay, cô lập Poison Event trước Term().',
          },
        ],
      },
      quickGlossaryIds: [
        'gl_wal',
        'gl_replay_horizon',
        'gl_quarantine_dlq',
        'gl_dual_write',
        'gl_skip_locked',
        'gl_fencing_token',
        'gl_nats_msg_id',
        'gl_consumer_inbox',
      ],
      decisionPillars: [
        {
          id: 'pillar_arch',
          title: 'Nền tảng, DB & Idempotency',
          rangeLabel: 'D01 – D05',
          summary: 'PG + Outbox + Polling + JetStream + Inbox; so sánh CDC (WAL) & MongoDB; At-least-once + 4 lớp chống trùng.',
          decisionCodes: ['Decision 01', 'Decision 02', 'Decision 03', 'Decision 04', 'Decision 05'],
        },
        {
          id: 'pillar_outbox',
          title: 'Outbox, Publisher & Ordering',
          rangeLabel: 'D06 – D10',
          summary: '15 metadata; 5 nhóm lỗi độc lập; SKIP LOCKED + Lease + Fencing (không Redis lock); Ordering A+B+D.',
          decisionCodes: ['Decision 06', 'Decision 07', 'Decision 08', 'Decision 09', 'Decision 10'],
        },
        {
          id: 'pillar_schema',
          title: 'Schema, Payload & NATS Topology',
          rangeLabel: 'D11 – D13',
          summary: 'Tách event_version ≠ aggregate_version; Hybrid Event ít PII; Subject 4 cấp & Stream theo Operational Boundary.',
          decisionCodes: ['Decision 11', 'Decision 12', 'Decision 13'],
        },
        {
          id: 'pillar_consumer',
          title: 'Consumer ACK, Scale & Cleanup',
          rangeLabel: 'D14 – D19',
          summary: 'AckExplicit sau commit; Quarantine trước Term(); Consistent Hash + Lease; Inbox ≥ Replay Horizon; Partition DROP.',
          decisionCodes: ['Decision 14', 'Decision 15', 'Decision 16', 'Decision 17', 'Decision 18', 'Decision 19'],
        },
      ],
      slideSpecs: [
        {
          label: '01 Hook',
          durationSec: 45,
          timeLabel: '00:45',
          goal: 'Mở màn bằng nỗi đau Dual-Write, định nghĩa Pattern trong 1 câu và chốt 3 ý nghĩa cốt lõi.',
          scriptBullets: [
            '0:00–0:15: Đặt tình huống: API commit đơn vào PostgreSQL xong thì crash trước khi gọi NATS → mất đơn ngầm (Dual-Write).',
            '0:15–0:30: Chốt định nghĩa: Outbox gộp Business + Event vào 1 ACID Tx, đẩy phần gọi mạng ra Polling Publisher riêng.',
            '0:30–0:45: Nhấn mạnh ý nghĩa: Không ảo tưởng exactly-once; chọn At-least-once + Idempotent Consumer.',
          ],
          qaTrap: 'Nếu hỏi "Sao không dùng 2PC giữa PostgreSQL và NATS?": NATS không hỗ trợ XA/2PC và 2PC gây giữ lock chéo, giảm throughput mạnh.',
        },
        {
          label: '02 ELI5',
          durationSec: 60,
          timeLabel: '01:00',
          goal: 'Giúp cả người không chuyên hiểu ngay luồng 4 mắt xích qua ẩn dụ "Sổ + Hộp thư đi".',
          scriptBullets: [
            'Click lần lượt 4 khối trên sơ đồ 2 tầng để sáng cầu nối Đời thực ↔ Hệ thống.',
            'Nhấn mạnh điểm ăn tiền: Hộp thư đi đặt ngay trên cùng mặt bàn với Sổ kế toán = cùng 1 ACID Tx.',
            'Sổ chấm nhận của thủ kho (Inbox) giải thích ngay vì sao giao nhầm 2 bản vẫn chỉ xuất kho 1 lần.',
          ],
          qaTrap: 'Nếu hỏi "Vậy có chậm hơn gọi thẳng NATS không?": Trễ thêm 50–250 ms polling nhưng đổi lại 0 mất đơn và DB không bao giờ bị treo theo Broker.',
        },
        {
          label: '03 Tiến hóa',
          durationSec: 60,
          timeLabel: '01:00',
          goal: 'Chứng minh tại sao phải đi qua 3 thế hệ mới ra được Baseline D01–D05.',
          scriptBullets: [
            'Bấm qua 3 mốc: (1) Naive Dual-Write mất đơn → (2) Gọi NATS trong DB Tx làm đầy DB Pool 98% → (3) Bỏ Inbox gây trừ tiền kép.',
            'Chốt lý do tồn tại: Outbox giải quyết Thế hệ 1, Publish ngoài Tx giải quyết Thế hệ 2, Inbox giải quyết Thế hệ 3.',
          ],
          qaTrap: 'Nhấn mạnh Counterexample sớm: nếu chỉ làm log/clickstream chấp nhận mất 0.1% hoặc Modular Monolith 1 DB thì KHÔNG cần Outbox.',
        },
        {
          label: '04 Kiến trúc',
          durationSec: 90,
          timeLabel: '01:30',
          goal: 'Demo sống kiến trúc 5 node + bấm 3 nút Tiêm lỗi 1-click (trọng tâm kỹ thuật nhất bài).',
          scriptBullets: [
            '0:00–0:35: Chạy nhanh 4 bước luồng chuẩn (Atomic Tx → SKIP LOCKED + Lease → PubAck → Inbox + AckExplicit).',
            '0:35–1:05: Bấm "Crash sau PubAck" và "Crash trước ACK" để chứng minh Fencing Token + Nats-Msg-Id + Inbox tự cứu hệ thống.',
            '1:05–1:30: Bấm "Poison Event" để chỉ rõ trình tự bắt buộc: ghi `event_quarantine` TRƯỚC khi gọi `Term()`.',
          ],
          qaTrap: 'Nếu hỏi "Fencing Token có chặn được duplicate network publish không?": KHÔNG! Nó chỉ chặn stale worker ghi đè DB; gói trùng trên mạng do `Nats-Msg-Id` & Inbox chặn.',
        },
        {
          label: '05 Sequence',
          durationSec: 75,
          timeLabel: '01:15',
          goal: 'Cho khán giả thấy bằng chứng cấp wire-level: SQL ngắn 1.5 ms, header `Nats-Msg-Id` và `AckExplicit`.',
          scriptBullets: [
            'Chỉ vào khung `OPT` (crash recovery) trên Sequence Canvas và mở nút "Soi Wire Frame".',
            'Đọc đúng 2 dòng code quyết định: `FOR UPDATE SKIP LOCKED` (commit ngay trước network I/O) và `ON CONFLICT DO NOTHING` trước `msg.ack()`.',
            'Chuyển nhanh sang kịch bản 2 để chỉ `NakWithDelay` xử lý Sequence Gap (D10).',
          ],
          qaTrap: 'Nếu hỏi "Nhỡ 1 Aggregate Version phát sinh nhiều event thì sao?": Đó chính là câu hỏi mở của Topic 20 (cần thêm `event_ordinal` nếu cho phép >1 event/version).',
        },
        {
          label: '06 Đánh đổi',
          durationSec: 60,
          timeLabel: '01:00',
          goal: 'Làm rõ Pros/Cons, Trade-offs: Polling vs CDC (`WAL`) vs MongoDB vs Counterexample (D02–D03, D11–D13).',
          scriptBullets: [
            'So trực diện Polling Outbox vs CDC/Debezium: Polling chậm hơn chút (50–250ms) nhưng tránh vận hành Kafka Connect & rủi ro **WAL Bloat** từ Replication Slot.',
            'Bấm 3 nút Bối cảnh (đặc biệt nút Counterexample) để chứng minh tư duy kiến trúc trưởng thành: biết khi nào KHÔNG dùng.',
            'Gợi mở nhanh Decision 03: không bê nguyên locking/Tx semantics của PostgreSQL sang MongoDB Change Streams.',
          ],
          qaTrap: 'Nếu khán giả hỏi "WAL là gì và WAL bloat xảy ra thế nào?": Bấm ngay nút `Thuật ngữ` → chip `WAL` trên TopBar!',
        },
        {
          label: '07 Lưu ý',
          durationSec: 60,
          timeLabel: '01:00',
          goal: 'Khắc sâu 3 ngộ nhận chí mạng & lưu ý vận hành (D06, D15, D18, D19).',
          scriptBullets: [
            'Lật từng thẻ: (1) `PUBLISHED` chỉ là `PubAck` ≠ Consumer xong việc; (2) `Nats-Msg-Id` KHÔNG thay được Inbox; (3) `Term()` KHÔNG tự tạo DLQ.',
            'Nhấn thêm 2 lưu ý vàng: giữ Inbox ≥ **Replay Horizon** (90 ngày) và không bao giờ drop partition Outbox còn bản ghi `FAILED`.',
          ],
          qaTrap: 'Hỏi ngược khán giả: "Nếu JetStream giữ 30 ngày, Archive 90 ngày, mà Inbox chỉ giữ 30 ngày thì chuyện gì xảy ra khi Replay ngày 60?" → Duplicate side-effect!',
        },
        {
          label: '08 19 Decisions',
          durationSec: 45,
          timeLabel: '00:45',
          goal: 'Cho thấy toàn cảnh đủ 19/19 Approved Decisions gom vào 4 trụ cột + thanh tra nhanh thuật ngữ.',
          scriptBullets: [
            'Quét nhanh 4 trụ cột (`D01–D05`, `D06–D10`, `D11–D13`, `D14–D19`) — không đọc từng dòng mà chỉ khẳng định kiến trúc đã khóa đủ 19 quyết định.',
            'Chủ động bấm mẫu 1 chip thuật ngữ (`Quarantine` hoặc `Replay`) hoặc 1 chip quyết định (`D17`) để cho thấy độ sâu sẵn sàng Q&A.',
          ],
          qaTrap: 'Nếu hỏi về D16–D17: nhấn mạnh JetStream KHÔNG tự chia partition theo key như Kafka, và cấm dùng `hash(key) % worker_count`.',
        },
        {
          label: '09 Plan 4 Phase',
          durationSec: 60,
          timeLabel: '01:00',
          goal: 'Chốt lộ trình triển khai 4 Phase thực chiến (Tuần 1 → 4+) kèm số liệu Before/After.',
          scriptBullets: [
            'Đi nhanh 4 Phase: P1 Atomic Outbox → P2 Fenced Polling Publisher → P3 Consumer Inbox & Quarantine → P4 Partitioning, Archive & Replay Drill.',
            'Chốt bằng 3 con số định lượng: Ghost Orders `0.42% → 0.00%`, DB Pool khi lag `98% → 16%`, dọn 100M dòng `4 giờ DELETE → < 50 ms DROP`.',
          ],
          qaTrap: 'Nếu hỏi bước tiếp theo sau 19 quyết định là gì: chuyển sang Topics 20–32 (`NOT STARTED`), bắt đầu từ Topic 20 Outbox Schema & Indexes.',
        },
        {
          label: '10 Chốt & Q&A',
          durationSec: 45,
          timeLabel: '00:45',
          goal: 'Khóa lại 3 nguyên lý xương sống (từ 15 Non-Negotiable Principles) và mở Q&A / Code Lab.',
          scriptBullets: [
            'Chốt 1 câu để khán giả nhớ cả tuần: "Atomic ở DB cục bộ, tách mạng ra ngoài Tx, và làm Consumer lũy đẳng trước khi ACK."',
            'Mời khán giả đối chiếu Rubric 3 ý hoặc bấm nhảy thẳng vào 3 bài Code Lab TypeScript/PostgreSQL.',
          ],
          qaTrap: 'Dùng nút "Xem đủ 15 Nguyên lý" ngay trên slide nếu Q&A cần đối chiếu từng invariant trong file thiết kế.',
        },
      ],
    },
  },
};

export function getFeynmanGuideByTopic(topicId: ContentTopicId): FeynmanGuide {
  return feynmanGuides[topicId];
}
