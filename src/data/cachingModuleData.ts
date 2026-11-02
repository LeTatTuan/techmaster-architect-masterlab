/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FullTopicData } from '../types/architecture';

export const cachingTopicData: FullTopicData = {
  id: 'caching',
  name: 'Client Caching ↔ Tracking ↔ Tính nhất quán Cache Redis',
  tagline: 'Đọc In-Memory siêu tốc dưới 1 microsecond kết hợp cơ chế Invalidation tập trung từ Redis RESP3',
  summary: 'Khám phá cách Redis 6+ (RESP3 Client-Side Tracking) loại bỏ hoàn toàn độ trễ mạng cho hệ thống có lưu lượng đọc lớn, đồng thời bảo đảm dữ liệu luôn tươi mới mà không cần code Pub/Sub thủ công phức tạp.',

  nodes: [
    {
      id: 'client_a',
      kind: 'client',
      label: 'API Worker A',
      sublabel: 'Go / Node Instance (Client 1 - Đọc dữ liệu)',
      x: 18,
      y: 22,
      iconName: 'Server',
      status: 'idle',
      memoryData: {
        'tracking_status': 'ENABLED',
        'local_lru_cache': '(trống)',
        'last_invalidation': 'chưa có',
      },
      stats: [
        { label: 'Local Hits', value: '0' },
        { label: 'Độ trễ Cache', value: '<0.05ms' },
      ],
    },
    {
      id: 'client_b',
      kind: 'client',
      label: 'API Worker B',
      sublabel: 'Dịch vụ Cập nhật (Client 2 - Ghi dữ liệu)',
      x: 18,
      y: 75,
      iconName: 'DatabaseZap',
      status: 'idle',
      memoryData: {
        'vai_tro': 'Mutation Producer (Ghi dữ liệu)',
        'trang_thai_ghi': 'IDLE',
      },
      stats: [
        { label: 'Ghi/giây', value: '450' },
        { label: 'Client ID', value: '#4092' },
      ],
    },
    {
      id: 'redis_primary',
      kind: 'redis',
      label: 'Redis 7.2 Primary',
      sublabel: 'RESP3 Tracking Engine (Máy chủ Cache)',
      x: 52,
      y: 48,
      iconName: 'Layers',
      status: 'idle',
      memoryData: {
        'giao_thuc': 'RESP3',
        'bang_tracking': 'user:100 -> [Client #1]',
        'du_lieu_key': 'user:100 = {"name":"Alice"}',
      },
      stats: [
        { label: 'Keys đang theo dõi', value: '1' },
        { label: 'Dung lượng RAM', value: '42.8MB' },
      ],
    },
    {
      id: 'database',
      kind: 'database',
      label: 'PostgreSQL Database',
      sublabel: 'Nguồn chân lý dữ liệu (Disk Storage)',
      x: 84,
      y: 48,
      iconName: 'Database',
      status: 'idle',
      memoryData: {
        'bang_users': 'id:100, name:"Alice", balance:500',
        'isolation': 'READ COMMITTED',
      },
      stats: [
        { label: 'IOPS', value: '1,200' },
        { label: 'Độ trễ P99', value: '12ms' },
      ],
    },
  ],

  connections: [
    {
      id: 'conn_a_redis',
      from: 'client_a',
      to: 'redis_primary',
      label: 'Kênh TCP / RESP3 (Bật Client Tracking)',
      protocol: 'RESP3',
      bidirectional: true,
    },
    {
      id: 'conn_b_redis',
      from: 'client_b',
      to: 'redis_primary',
      label: 'Kênh ghi TCP / RESP3',
      protocol: 'RESP3',
      bidirectional: true,
    },
    {
      id: 'conn_redis_db',
      from: 'redis_primary',
      to: 'database',
      label: 'Đồng bộ lưu trữ Cache-Aside (SQL)',
      protocol: 'SQL',
      bidirectional: true,
    },
    {
      id: 'conn_a_db',
      from: 'client_a',
      to: 'database',
      label: 'Truy vấn dự phòng trực tiếp DB (Fallback Read)',
      protocol: 'SQL',
      bidirectional: false,
    },
  ],

  scenarios: [
    {
      id: 'resp3_invalidation_flow',
      name: 'Chu trình Invalidation trong RESP3 (RESP3 Invalidation Cycle)',
      badge: 'Mô hình cốt lõi (Core Pattern)',
      difficulty: 'Cơ bản',
      description: 'Client A đọc dữ liệu vào RAM cục bộ; Redis ghi nhận tracking slot; Client B cập nhật dữ liệu; Redis tự động gửi bản tin PUSH hủy cache (invalidation) bất đồng bộ sang Client A.',
      steps: [
        {
          stepNumber: 1,
          title: 'Bước 1: Client A bật tính năng Tracking & Gửi lệnh đọc GET',
          description: 'Client A khởi tạo kết nối với lệnh "CLIENT TRACKING on" qua giao thức RESP3, sau đó gửi "GET user:100". Do cache cục bộ đang trống (cold cache), lệnh được gửi tới Redis.',
          activeNodes: ['client_a', 'redis_primary'],
          activeConnections: ['conn_a_redis'],
          packets: [
            {
              id: 'pkt_1_read',
              from: 'client_a',
              to: 'redis_primary',
              label: 'GET user:100',
              payload: '*2\r\n$3\r\nGET\r\n$8\r\nuser:100\r\n',
              type: 'request',
              color: '#06b6d4',
            },
          ],
          nodeUpdates: {
            client_a: {
              status: 'active',
              memoryData: {
                'tracking_status': 'ENABLED (RESP3)',
                'local_lru_cache': '(MISS: Đang lấy dữ liệu từ Redis)',
              },
            },
            redis_primary: {
              status: 'processing',
            },
          },
          inspector: {
            title: 'Giao thức đọc RESP3 khi kích hoạt Tracking',
            protocol: 'RESP3 (REdis Serialization Protocol 3)',
            direction: 'Client A (Port 54122) -> Redis Primary (Port 6379)',
            rawWireFrame: `*2\r\n$3\r\nGET\r\n$8\r\nuser:100\r\n`,
            decodedView: `Lệnh: GET user:100\nTrạng thái Client Tracking: ACTIVE (REDIRECT=0, BCAST=0)\nConnection ID: #1`,
            keyArchitecturalInsight: 'Trong giao thức RESP3, cùng một kết nối TCP có thể nhận các thông điệp PUSH bất đồng bộ từ máy chủ mà không cần mở thêm kết nối Pub/Sub riêng biệt.',
            codeContract: {
              language: 'typescript',
              filename: 'client-cache-init.ts',
              code: `// Đăng ký Client-Side Caching trong Redis 6+
await redis.sendCommand(['CLIENT', 'TRACKING', 'on', 'REDIRECT', '0']);
const cached = localMemoryCache.get('user:100');
if (!cached) {
  const remote = await redis.get('user:100');
  localMemoryCache.set('user:100', remote, { ttl: 60_000 });
}`,
            },
          },
        },
        {
          stepNumber: 2,
          title: 'Bước 2: Redis lưu Tracking Slot và trả dữ liệu về Client A',
          description: 'Redis thêm kết nối (#1) của Client A vào bảng theo dõi (Radix Tree Tracking Table) cho key "user:100" và trả dữ liệu về. Client A lưu bản sao vào RAM cục bộ.',
          activeNodes: ['redis_primary', 'client_a'],
          activeConnections: ['conn_a_redis'],
          packets: [
            {
              id: 'pkt_2_res',
              from: 'redis_primary',
              to: 'client_a',
              label: 'RESP3 $25 (Dữ liệu Alice)',
              payload: '$25\r\n{"name":"Alice","bal":500}\r\n',
              type: 'response',
              color: '#10b981',
            },
          ],
          nodeUpdates: {
            redis_primary: {
              status: 'active',
              memoryData: {
                'tracking_table': 'user:100 -> [Client #1 (Worker A)]',
                'key_value': 'user:100 = {"name":"Alice","bal":500}',
              },
            },
            client_a: {
              status: 'success',
              memoryData: {
                'tracking_status': 'ĐÃ ĐƯỢC REDIS TRACKING',
                'local_lru_cache': 'user:100 = {"name":"Alice","bal":500}',
                'local_hit_latency': '0.04ms (Đọc trực tiếp từ RAM)',
              },
              stats: [
                { label: 'Local Hits', value: '1' },
                { label: 'Độ trễ Cache', value: '0.04ms' },
              ],
            },
          },
          inspector: {
            title: 'Đăng ký bảng Tracking Table & Trả giá trị',
            protocol: 'RESP3 Data Return + Internal Radix Tree Map',
            direction: 'Redis Primary -> Client A',
            rawWireFrame: `$25\r\n{"name":"Alice","bal":500}\r\n`,
            decodedView: `Dữ liệu nhận: {"name":"Alice","bal":500}\nTrạng thái nội bộ Redis:\nĐã tạo mục Tracking:\n- Key: "user:100"\n- Client ID đăng ký: [#1]`,
            keyArchitecturalInsight: 'Kể từ lúc này, mọi lượt đọc tiếp theo cho "user:100" tại Client A được phục vụ trực tiếp từ RAM cục bộ với 0 round-trip mạng, đạt tốc độ dưới 1 microsecond.',
          },
        },
        {
          stepNumber: 3,
          title: 'Bước 3: Client B ghi đè cập nhật dữ liệu key "user:100"',
          description: 'Client B thực hiện lệnh ghi SET user:100 đổi tên thành Bob. Redis cập nhật dữ liệu trong RAM và kiểm tra bảng Tracking Table.',
          activeNodes: ['client_b', 'redis_primary'],
          activeConnections: ['conn_b_redis'],
          packets: [
            {
              id: 'pkt_3_write',
              from: 'client_b',
              to: 'redis_primary',
              label: 'SET user:100 (Bob)',
              payload: '*3\r\n$3\r\nSET\r\n$8\r\nuser:100\r\n$23\r\n{"name":"Bob","bal":750}\r\n',
              type: 'request',
              color: '#f59e0b',
            },
          ],
          nodeUpdates: {
            client_b: {
              status: 'active',
              memoryData: {
                'vai_tro': 'Mutation Producer',
                'thao_tac_vua_ghi': 'SET user:100 {"name":"Bob"}',
              },
            },
            redis_primary: {
              status: 'processing',
              memoryData: {
                'key_value': 'user:100 = {"name":"Bob","bal":750} (ĐÃ CẬP NHẬT)',
                'tracking_table': 'CHỜ PHÁT INVALIDATION -> [#1]',
              },
            },
          },
          inspector: {
            title: 'Lệnh ghi dữ liệu lên Key đang được Track',
            protocol: 'Lệnh ghi RESP3 (SET Command)',
            direction: 'Client B (Port 59301) -> Redis Primary',
            rawWireFrame: `*3\r\n$3\r\nSET\r\n$8\r\nuser:100\r\n$23\r\n{"name":"Bob","bal":750}\r\n`,
            decodedView: `Lệnh: SET user:100 {"name":"Bob","bal":750}\nThực thi tại Redis: Đã ghi RAM thành công.\nCơ chế Tracking: Phát hiện "user:100" có Client #1 đang lắng nghe!`,
            keyArchitecturalInsight: 'Khi dữ liệu bị thay đổi, Redis tự động tra cứu danh sách Client ID đã từng đọc key này để chuẩn bị phát thông báo Invalidation bất đồng bộ.',
          },
        },
        {
          stepNumber: 4,
          title: 'Bước 4: Redis gửi bản tin PUSH hủy Cache (Invalidation)',
          description: 'Redis phát thông điệp PUSH qua giao thức RESP3 đến Client A báo rằng "user:100" đã hết hạn. Redis đồng thời xóa slot tracking của key này.',
          activeNodes: ['redis_primary', 'client_a'],
          activeConnections: ['conn_a_redis'],
          packets: [
            {
              id: 'pkt_4_invalidate',
              from: 'redis_primary',
              to: 'client_a',
              label: 'PUSH >2 invalidate ["user:100"]',
              payload: '>2\r\n$10\r\ninvalidate\r\n*1\r\n$8\r\nuser:100\r\n',
              type: 'invalidation',
              color: '#ef4444',
            },
          ],
          nodeUpdates: {
            redis_primary: {
              status: 'success',
              memoryData: {
                'tracking_table': '(Đã giải phóng tracking cho user:100)',
                'key_value': 'user:100 = {"name":"Bob","bal":750}',
              },
            },
            client_a: {
              status: 'invalidated',
              memoryData: {
                'tracking_status': 'ĐÃ NHẬN THÔNG BÁO INVALIDATION',
                'local_lru_cache': '(ĐÃ XÓA KEY: user:100 KHỎI RAM)',
                'last_invalidation': 'user:100 lúc 08:13:02',
              },
            },
          },
          inspector: {
            title: 'Thông điệp PUSH hủy Cache trong RESP3',
            protocol: 'RESP3 Push Frame (Tiền tố >)',
            direction: 'Redis Primary -> Client A (Async Push)',
            rawWireFrame: `>2\r\n$10\r\ninvalidate\r\n*1\r\n$8\r\nuser:100\r\n`,
            decodedView: `Loại frame: Push Message (>)\nTag: "invalidate"\nDanh sách key bị hủy: ["user:100"]\nHành động của Client: Xóa ngay lập tức khỏi bộ nhớ RAM cục bộ.`,
            keyArchitecturalInsight: 'Điểm tinh tế: Bản tin chỉ gửi TÊN KEY chứ KHÔNG gửi giá trị mới. Điều này vừa tiết kiệm băng thông mạng, vừa tránh lỗi Race Condition khi nhiều client ghi đè dữ liệu cũ lên dữ liệu mới.',
          },
        },
        {
          stepNumber: 5,
          title: 'Bước 5: Lượt đọc tiếp theo và nạp lại Cache (Cache Refresh)',
          description: 'Lượt đọc kế tiếp tại Client A phát hiện cache cục bộ bị thiếu (miss), tự động gửi GET lên Redis để lấy giá trị mới nhất (Bob) và kích hoạt lại tracking.',
          activeNodes: ['client_a', 'redis_primary'],
          activeConnections: ['conn_a_redis'],
          packets: [
            {
              id: 'pkt_5_refresh',
              from: 'client_a',
              to: 'redis_primary',
              label: 'GET user:100 (Đọc lại dữ liệu mới)',
              payload: '*2\r\n$3\r\nGET\r\n$8\r\nuser:100\r\n',
              type: 'request',
              color: '#06b6d4',
            },
          ],
          nodeUpdates: {
            client_a: {
              status: 'success',
              memoryData: {
                'tracking_status': 'TRACKING ĐÃ ĐƯỢC TÁI KÍCH HOẠT',
                'local_lru_cache': 'user:100 = {"name":"Bob","bal":750}',
              },
            },
            redis_primary: {
              status: 'active',
              memoryData: {
                'tracking_table': 'user:100 -> [Client #1]',
                'key_value': 'user:100 = {"name":"Bob","bal":750}',
              },
            },
          },
          inspector: {
            title: 'Nạp lại Cache & Tái đăng ký Tracking',
            protocol: 'RESP3 Read & Re-registration',
            direction: 'Client A <-> Redis Primary',
            rawWireFrame: `$23\r\n{"name":"Bob","bal":750}\r\n`,
            decodedView: `Trạng thái: Tính nhất quán Cache được bảo đảm tuyệt đối (Coherent)!\nRAM cục bộ: Đã cập nhật giá trị Bob ($750).\nThời gian dữ liệu cũ lọt ra ngoài (Stale window): BẰNG 0.`,
            keyArchitecturalInsight: 'Cơ chế này kết hợp hoàn hảo giữa tốc độ đọc tức thì của RAM trong tiến trình (In-Process RAM) và tính nhất quán tập trung của cụm Redis.',
          },
        },
      ],
    },
    {
      id: 'bcast_prefix_tracking',
      name: 'Chế độ Broadcast Prefix (BCAST Mode)',
      badge: 'Tối ưu hóa quy mô lớn (Scale)',
      difficulty: 'Nâng cao',
      description: 'Giải quyết nút thắt cổ chai về RAM máy chủ Redis bằng cách đăng ký theo tiền tố (Prefix, ví dụ "users:") thay vì lưu hàng triệu key riêng lẻ trong bảng tracking.',
      steps: [
        {
          stepNumber: 1,
          title: 'Bước 1: Client A bật BCAST Tracking theo tiền tố (Prefix)',
          description: 'Thực thi lệnh: "CLIENT TRACKING on BCAST PREFIX users:". Redis chỉ cần lưu đúng 1 chuỗi tiền tố, không phải lưu từng key con, tiết kiệm tối đa RAM máy chủ.',
          activeNodes: ['client_a', 'redis_primary'],
          activeConnections: ['conn_a_redis'],
          packets: [
            {
              id: 'pkt_bcast_on',
              from: 'client_a',
              to: 'redis_primary',
              label: 'CLIENT TRACKING on BCAST PREFIX users:',
              payload: '*5\r\n$6\r\nCLIENT\r\n$8\r\nTRACKING\r\n$2\r\non\r\n$5\r\nBCAST\r\n$6\r\nPREFIX\r\n$6\r\nusers:\r\n',
              type: 'request',
              color: '#8b5cf6',
            },
          ],
          nodeUpdates: {
            client_a: {
              status: 'active',
              memoryData: {
                'tracking_mode': 'BCAST (Broadcast)',
                'registered_prefixes': '["users:"]',
              },
            },
            redis_primary: {
              status: 'active',
              memoryData: {
                'bcast_prefix_table': 'Tiền tố "users:" -> [Client #1]',
                'memory_cost': 'Chi phí RAM chỉ O(số prefix) thay vì O(hàng triệu keys)!',
              },
            },
          },
          inspector: {
            title: 'Kích hoạt chế độ Broadcast (BCAST)',
            protocol: 'Lệnh BCAST trong RESP3',
            direction: 'Client A -> Redis Primary',
            rawWireFrame: `CLIENT TRACKING on BCAST PREFIX users:`,
            decodedView: `Chế độ: Broadcast (BCAST)\nTiền tố theo dõi: "users:"\nChi phí bộ nhớ Server: Hằng số O(1) cho mỗi tiền tố.`,
            keyArchitecturalInsight: 'Nếu theo dõi mặc định, khi 1.000 worker đọc 100.000 key, Redis phải duy trì 100 triệu con trỏ tracking trong RAM. Chế độ BCAST nén toàn bộ về O(prefix), bảo vệ Redis khỏi cạn kiệt bộ nhớ.',
          },
        },
        {
          stepNumber: 2,
          title: 'Bước 2: Cập nhật trên "users:999" kích hoạt Broadcast',
          description: 'Client B sửa bất kỳ key nào có tiền tố "users:*". Cây tiền tố (Prefix Trie) của Redis so khớp và gửi bản tin hủy cache tới tất cả client đã đăng ký tiền tố này.',
          activeNodes: ['client_b', 'redis_primary', 'client_a'],
          activeConnections: ['conn_b_redis', 'conn_a_redis'],
          packets: [
            {
              id: 'pkt_bcast_set',
              from: 'client_b',
              to: 'redis_primary',
              label: 'SET users:999 (Cập nhật hạng VIP)',
              payload: 'SET users:999 "vip_tier"',
              type: 'request',
              color: '#f59e0b',
            },
            {
              id: 'pkt_bcast_inval',
              from: 'redis_primary',
              to: 'client_a',
              label: 'PUSH Invalidate "users:999"',
              payload: '>2\r\n$10\r\ninvalidate\r\n*1\r\n$9\r\nusers:999\r\n',
              type: 'invalidation',
              color: '#ef4444',
            },
          ],
          nodeUpdates: {
            client_a: {
              status: 'invalidated',
              memoryData: {
                'hanh_dong': 'Đã xóa bản ghi khớp tiền tố: users:999 khỏi RAM',
              },
            },
          },
          inspector: {
            title: 'Phát sóng hủy Cache theo tiền tố (Prefix Match)',
            protocol: 'Prefix Trie Evaluation',
            direction: 'Redis -> Tất cả Client đăng ký BCAST',
            rawWireFrame: `>2\r\n$10\r\ninvalidate\r\n*1\r\n$9\r\nusers:999\r\n`,
            decodedView: `Tiền tố khớp: "users:"\nKey bị thay đổi: "users:999"\nĐích gửi broadcast: Client #1`,
            keyArchitecturalInsight: 'Đánh đổi (Trade-off): BCAST giúp Redis siêu nhẹ RAM, nhưng phía client đôi khi sẽ nhận được thông báo hủy của những key mà bản thân client đó chưa từng nạp vào RAM cục bộ.',
          },
        },
      ],
    },
    {
      id: 'race_condition_stale_write',
      name: 'Ngăn chặn ghi đè dữ liệu cũ (Stale Writeback Prevention)',
      badge: 'Tình huống bẫy thực chiến (Senior Edge-Case)',
      difficulty: 'Tình huống Senior',
      description: 'Phân tích hiện tượng Client A đang đọc dữ liệu chậm từ Database thì Client B đồng thời ghi đè giá trị mới. Làm thế nào để ngăn Client A đầu độc lại cache bằng dữ liệu cũ vừa đọc xong.',
      steps: [
        {
          stepNumber: 1,
          title: 'Bước 1: Client A bị Cache Miss, gọi DB chậm (45ms)',
          description: 'Client A truy vấn SQL từ Database (mất 45ms). Đúng lúc câu SQL đang bay trên đường truyền, Client B ghi giá trị v2 mới hơn vào Redis.',
          activeNodes: ['client_a', 'database', 'client_b', 'redis_primary'],
          activeConnections: ['conn_a_db', 'conn_b_redis'],
          packets: [
            {
              id: 'pkt_race_db',
              from: 'client_a',
              to: 'database',
              label: 'SELECT * FROM users (Độ trễ 45ms)',
              payload: 'SELECT * FROM users WHERE id = 100;',
              type: 'request',
              color: '#06b6d4',
            },
            {
              id: 'pkt_race_write',
              from: 'client_b',
              to: 'redis_primary',
              label: 'SET user:100 v2 (Dữ liệu mới hơn)',
              payload: 'SET user:100 {"version":2}',
              type: 'request',
              color: '#f59e0b',
            },
          ],
          nodeUpdates: {
            redis_primary: {
              memoryData: {
                'user:100': 'version 2 (Đã cập nhật bởi Client B)',
              },
            },
            client_a: {
              status: 'processing',
              memoryData: {
                'trang_thai_truy_van': 'Đang đọc bản chụp v1 cũ từ DB...',
              },
            },
          },
          inspector: {
            title: 'Hiện tượng Race Condition khi Đọc/Ghi song song',
            protocol: 'Xung đột phân tán (Distributed Race Hazard)',
            direction: 'Xử lý song song đồng thời',
            rawWireFrame: `Luồng 1 (Client A): DB Read (bản ghi v1 đang trên đường về)\nLuồng 2 (Client B): Redis SET (bản ghi v2 đã commit)`,
            decodedView: `Nguy cơ: Nếu Client A nhắm mắt ghi đè bản v1 cũ vào Redis, dữ liệu mới v2 của Client B sẽ bị hủy hoại vĩnh viễn!\nGiải pháp: Sử dụng CAS (Compare-And-Swap), Lua script hoặc token Invalidation của Redis tracking.`,
            keyArchitecturalInsight: 'Tuyệt đối không áp dụng mô hình Cache-Aside ngây thơ (naive) nếu không có cơ chế kiểm tra phiên bản (versioning) hoặc token tracking bảo vệ.',
          },
        },
        {
          stepNumber: 2,
          title: 'Bước 2: Token Invalidation hủy bỏ lượt ghi đè dữ liệu cũ',
          description: 'Vì Client A đã nhận được thông điệp Invalidation trong lúc câu SQL đang chạy, thư viện cache thông minh của Client A chủ động vứt bỏ bản v1 cũ thay vì ghi đè làm bẩn cache.',
          activeNodes: ['client_a', 'redis_primary'],
          activeConnections: ['conn_a_redis'],
          packets: [
            {
              id: 'pkt_guard',
              from: 'redis_primary',
              to: 'client_a',
              label: 'Bản tin Invalidation đến đúng lúc đang fetch DB',
              payload: '>2\r\n$10\r\ninvalidate\r\n*1\r\n$8\r\nuser:100\r\n',
              type: 'invalidation',
              color: '#ef4444',
            },
          ],
          nodeUpdates: {
            client_a: {
              status: 'success',
              memoryData: {
                'ket_qua_bao_ve': 'ĐÃ HỦY BẢN ĐỌC v1 CŨ! Cache được an toàn.',
              },
            },
          },
          inspector: {
            title: 'Ngăn chặn đầu độc Cache thành công (Cache Poisoning Prevented)',
            protocol: 'Quy tắc bất biến bảo vệ Client Cache (Cache Guard Invariant)',
            direction: 'Bộ lọc nội bộ trong RAM của Client A',
            rawWireFrame: `Token: Phát hiện Invalidation trùng với request đang fetch dở dang\nHành động: HỦY BỎ (DROP) việc ghi v1 vào Cache`,
            decodedView: `Kiểm tra an toàn: ĐẠT (PASS)\nDữ liệu lỗi thời bị chặn đứng hoàn toàn, không lọt vào RAM cục bộ hay Redis.`,
            keyArchitecturalInsight: 'Thư viện client cache cấp độ Senior luôn buffer các bản tin Invalidation trong lúc một câu query đang bay trên mạng, nếu key đó bị sửa trong khoảng thời gian này, kết quả query về sẽ bị hủy bỏ ngay lập tức.',
          },
        },
      ],
    },
  ],

  evolution: {
    coreProblemStatement: 'Trong hệ thống microservices quy mô lớn, việc gọi cache tập trung qua mạng (Redis) sẽ chạm trần giới hạn vật lý: độ trễ round-trip mạng (0.5–2ms), cạn kiệt socket kết nối và bão truy vấn (Cache Stampede). Tuy nhiên, nếu tự ý lưu bản sao vào RAM của từng app instance mà thiếu cơ chế phối hợp thì sẽ đối mặt với thảm họa dữ liệu cũ (stale dirty data).',
    historicalPainPoints: [
      {
        era: '2005 - 2012',
        technology: 'Chỉ dùng Cache trong bộ nhớ cục bộ (Guava / Go sync.Map)',
        criticalLimitation: 'Cực nhanh (dưới 1 microsecond), nhưng các instance hoàn toàn không biết gì về nhau. Khi Instance 2 sửa dữ liệu, Instance 1 vẫn thản nhiên trả dữ liệu cũ bẩn cho người dùng cho tới khi thời gian sống TTL ngẫu nhiên hết hạn.',
      },
      {
        era: '2012 - 2018',
        technology: 'Mô hình Cache-Aside truyền thống với cụm Redis & TTL cố định',
        criticalLimitation: 'Mọi lượt đọc đều phải đi qua 1 chặng TCP đến Redis (0.5ms - 2ms). Ở mức 200.000 req/s, băng thông mạng và CPU Redis bị quá tải nghiêm trọng. Khi một hot key hết hạn, hàng ngàn thread đồng thời ập vào làm sập Database (hiện tượng Thundering Herd).',
      },
      {
        era: '2018 - 2020',
        technology: 'Tự code cơ chế Invalidation bằng Kafka hoặc Redis Pub/Sub',
        criticalLimitation: 'Mỗi app worker phải mở thêm kết nối subscriber riêng. Tốn RAM, logic xử lý khi mất mạng/reconnect cực kỳ phức tạp; chỉ cần subscriber bị rớt mạng 50ms là dữ liệu bị lệch pha vĩnh viễn không thể tự phục hồi.',
      },
      {
        era: '2020 - Nay',
        technology: 'Redis 6+ RESP3 Client-Side Tracking & Bus Invalidation tích hợp sẵn',
        criticalLimitation: 'Được tích hợp trực tiếp vào giao thức RESP3! Redis tự theo dõi kết nối nào đã đọc key nào và chủ động gửi thông báo hủy cache ngoài luồng mà không cần tạo topic Pub/Sub hay viết thêm code tầng ứng dụng.',
      },
    ],
    whyItMattersNow: 'Cho phép mở rộng thông lượng đọc tuyến tính theo số lượng pod ứng dụng (hàng triệu lượt đọc/giây với tốc độ đọc RAM 0.02ms) trong khi vẫn bảo đảm xóa cache ngay lập tức khi có thao tác ghi.',
    comparisonMatrix: {
      dimensions: [
        'Độ trễ đọc (Read Latency)',
        'Lưu lượng mạng (Network I/O)',
        'Bảo đảm nhất quán (Consistency)',
        'Chi phí RAM máy chủ',
        'Độ phức tạp Dev',
      ],
      solutions: [
        {
          name: 'Bộ nhớ RAM cục bộ (Không đồng bộ)',
          values: ['<0.01ms (RAM)', 'Không tốn mạng', 'Eventual (Dữ liệu cũ đến khi hết TTL)', 'Tối thiểu (RAM máy client)', 'Rất thấp'],
          verdict: 'Rất nguy hiểm đối với dữ liệu tài chính, phân quyền hoặc giao dịch nghiệp vụ.',
        },
        {
          name: 'Chỉ dùng Redis tập trung',
          values: ['0.8ms - 2.5ms (TCP)', 'Cao (Mọi lượt đọc đều qua mạng)', 'Nhất quán tức thì', 'Trung bình', 'Tiêu chuẩn phổ thông'],
          verdict: 'Đáng tin cậy, nhưng tạo thành điểm nghẽn cổ chai mạng duy nhất khi vượt quá 100k RPS.',
        },
        {
          name: 'Tự code Invalidation qua Pub/Sub',
          values: ['<0.02ms (Trúng RAM)', 'Trung bình (Traffic broadcast)', 'Dễ vỡ khi reconnect', 'Cao (Thêm pool kết nối)', 'Rất cao (Nhiều mã thừa)'],
          verdict: 'Gánh nặng vận hành lớn; rất dễ mất thông điệp khi restart pod.',
        },
        {
          name: 'Redis RESP3 Client Tracking',
          isRecommended: true,
          values: ['<0.02ms (Trúng RAM)', 'Gần như bằng 0 (Chỉ gửi bản tin hủy)', 'Nhất quán ngay khi ghi', 'O(1) nếu dùng BCAST prefix', 'Tích hợp sẵn trong giao thức'],
          verdict: 'Tiêu chuẩn vàng cho hệ thống caching phân tán lưu lượng đọc cực lớn.',
        },
      ],
    },
  },

  caseStudies: [
    {
      id: 'shopify_flash_sale',
      title: 'Shopify Flash Sale: Hóa giải 1.2M lượt đọc/giây trên Metadata sản phẩm Hot',
      companyOrDomain: 'Thương mại điện tử / Black Friday',
      scaleMetric: '1.200.000 QPS trên cùng 1 ID sản phẩm',
      problem: 'Trong các đợt mở bán hàng giới hạn của người nổi tiếng, hàng triệu khách hàng cùng lúc bấm xem thông tin sản phẩm và tồn kho. Cụm Redis tập trung bị tràn bộ đệm mạng và CPU chạm ngưỡng 100%, gây ra chuỗi sập dây chuyền (cascade timeouts).',
      architecturalSolution: 'Triển khai Redis Client-Side Tracking với chế độ BCAST theo tiền tố ("product:meta:*") trên 400 pod Kubernetes. Mỗi pod lưu dữ liệu sản phẩm trong RAM với TTL an toàn 60 giây. Mọi thay đổi tồn kho chỉ cần phát 1 frame RESP3 Invalidation duy nhất tới 400 pod.',
      beforeAfterMetrics: [
        { metric: 'Băng thông Egress của cụm Redis', before: '4.8 GB/giây', after: '120 MB/giây (-97.5%)' },
        { metric: 'Độ trễ P99 trang chi tiết sản phẩm', before: '42ms', after: '0.12ms (-99.7%)' },
        { metric: 'Mức tải CPU của Redis', before: '94% (Cận kề sập)', after: '7.8% (Cực kỳ ổn định)' },
      ],
      keyLessonsLearned: [
        'Luôn sử dụng chế độ BCAST cho các hot key có số lượng subscriber lớn để tránh làm phình bộ nhớ bảng tracking của Redis.',
        'Tuyệt đối không truyền giá trị mới trong bản tin Invalidation; buộc client phải tự đọc lại khi cần để triệt tiêu lỗi Race Condition phân tán.',
      ],
    },
    {
      id: 'fintech_session_auth',
      title: 'FinTech Authorization Gateway: Thu hồi Session & JWT dưới 1 mili-giây',
      companyOrDomain: 'Ngân hàng số & Cổng thanh toán',
      scaleMetric: '85.000 lượt kiểm tra quyền/giây trên 60 microservices',
      problem: 'Mọi HTTP request gửi đến hệ thống đều phải thẩm định session, quyền hạn và cờ nghi vấn gian lận. Việc truy vấn Redis ở mỗi request ngốn mất 2.2ms, khiến toàn hệ thống không thể đáp ứng chuẩn SLA khắt khe dưới 10ms.',
      architecturalSolution: 'Tích hợp Redis Client Tracking trực tiếp vào Go API Gateway. Danh sách quyền được cache trong map Go an toàn đa luồng (`sync.Map` kết hợp `RWMutex`). Khi chuyên viên bảo mật khóa tài khoản hoặc hạ quyền, Redis lập tức đẩy frame Invalidation đến toàn bộ gateway.',
      beforeAfterMetrics: [
        { metric: 'Độ trễ P99 bước xác thực Auth', before: '3.8ms', after: '0.04ms (-98.9%)' },
        { metric: 'Độ trễ truyền bản tin khóa tài khoản', before: 'Lên tới 300s (chờ TTL cũ)', after: '1.4ms (Tức thì)' },
        { metric: 'Tải đọc vào cụm Redis', before: '85.000 ops/giây', after: '420 ops/giây (-99.5%)' },
      ],
      keyLessonsLearned: [
        'Luôn áp dụng TTL tối đa cục bộ (ví dụ 30s) như một lớp bảo vệ dự phòng nếu gói tin TCP Invalidation bị router trung gian làm rơi.',
        'Bộ đệm (buffer) các bản tin Invalidation đến trong khi đang truy vấn database để tránh hiện tượng ghi đè dữ liệu cũ vào cache.',
      ],
    },
  ],

  glossary: [
    {
      id: 'resp3_push',
      term: 'RESP3 PUSH Frame',
      category: 'Protocol',
      shortDefinition: 'Bản tin dạng wire bất đồng bộ ngoài luồng được máy chủ Redis chủ động đẩy về client, nhận diện bằng ký tự ">".',
      deepExplanation: 'Khác với RESP2 (nơi client gửi 1 lệnh thì server mới trả về đúng 1 phản hồi), RESP3 đưa vào các frame PUSH có thể đến bất cứ lúc nào trên socket mà không làm gián đoạn đường ống pipelining của các request khác.',
      commonPitfall: 'Sử dụng các thư viện Redis client cũ chỉ hỗ trợ RESP2; chúng sẽ bị văng lỗi cú pháp (syntax error) khi bất ngờ nhận được ký tự ">" ngoài dự kiến.',
      codeSnippet: `>2\r\n$10\r\ninvalidate\r\n*1\r\n$8\r\nuser:100\r\n`,
    },
    {
      id: 'client_tracking',
      term: 'CLIENT TRACKING',
      category: 'Protocol',
      shortDefinition: 'Lệnh của Redis dùng để bật hoặc tắt cơ chế theo dõi cache phía client trên kết nối hiện tại.',
      deepExplanation: 'Khi kích hoạt bằng "CLIENT TRACKING on", Redis sẽ ghi nhớ những key nào đã được đọc bởi kết nối này và cam kết sẽ gửi thông điệp Invalidation nếu bất kỳ key nào trong số đó bị thay đổi.',
      commonPitfall: 'Quên mất rằng tracking hoạt động theo từng kết nối riêng biệt. Nếu ứng dụng dùng connection pool mà không có cơ chế giữ phiên (session stickiness), lệnh đọc và bản tin invalidation có thể đi vào hai socket khác nhau.',
      codeSnippet: `CLIENT TRACKING on REDIRECT 0 BCAST PREFIX catalog:`,
    },
    {
      id: 'bcast_mode',
      term: 'BCAST (Broadcast Mode)',
      category: 'Pattern',
      shortDefinition: 'Chế độ theo dõi mở rộng quy mô, trong đó client đăng ký theo tiền tố key (Prefix) thay vì đăng ký từng key đơn lẻ.',
      deepExplanation: 'Ở chế độ mặc định, Redis phải duy trì cấu trúc Radix Tree lưu từng key. Nếu 1.000 client đọc 100.000 key, Redis phải chứa 100 triệu con trỏ tracking. Chế độ BCAST chỉ theo dõi chuỗi prefix, giảm độ phức tạp RAM từ O(keys) xuống O(prefixes).',
      commonPitfall: 'Đăng ký vào một prefix có tần suất ghi quá dày đặc, dẫn đến hiện tượng bão thông báo Invalidation làm nghẽn mạng các client.',
    },
    {
      id: 'cache_stampede',
      term: 'Cache Stampede (Thundering Herd)',
      category: 'Anti-Pattern',
      shortDefinition: 'Hiện tượng lượng lớn truy vấn đồng thời ập vào Database khi một key cache phổ biến vừa hết hạn.',
      deepExplanation: 'Khi TTL của một hot key về 0, hàng trăm request đồng thời gặp cache miss và cùng kích hoạt câu lệnh SQL nặng trong cùng một mili-giây, dẫn đến cạn kiệt Connection Pool và làm sập Database.',
      commonPitfall: 'Chỉ dựa vào Cache-Aside đơn giản mà không trang bị thuật toán làm mới sớm ngẫu nhiên (XFetch) hoặc khóa gom truy vấn duy nhất (Singleflight / Mutex locks).',
    },
    {
      id: 'stale_writeback',
      term: 'Stale Writeback Hazard',
      category: 'Anti-Pattern',
      shortDefinition: 'Lỗi tranh chấp (Race Condition) khi một kết quả đọc cũ từ Database ghi đè lên dữ liệu mới hơn vừa được cập nhật trong cache.',
      deepExplanation: 'Luồng A bị cache miss và gọi Database (chạy chậm 50ms). Luồng B thực hiện cập nhật DB và ghi ngay vào Redis. Lúc này luồng A mới chạy xong câu lệnh cũ và thản nhiên ghi đè dữ liệu cũ vào Redis, làm hỏng dữ liệu cache vĩnh viễn.',
      commonPitfall: 'Không kiểm tra token Invalidation hoặc phiên bản dữ liệu (version) trước khi lưu dữ liệu từ DB ngược lại vào cache.',
    },
  ],

  roadmap: [
    {
      levelNumber: 1,
      levelName: 'Level 1: Nền tảng - Cơ chế Cache Local & Centralized',
      targetRole: 'Junior / Mid-Level Backend Engineer',
      badge: 'Level 1',
      objectives: [
        'Phân biệt rõ ràng giữa Cache trong RAM tiến trình (Go sync.Map / Node lru-cache) và Redis từ xa.',
        'Thành thạo mô hình Cache-Aside kinh điển kết hợp TTL và cơ chế xử lý lỗi dự phòng (Fallback).',
        'Phân tích sự khác biệt về độ trễ giữa CPU L1/RAM (<100ns), RAM tiến trình (<0.1ms) và mạng TCP (1-5ms).',
      ],
      interviewChallenge: {
        question: 'Tại sao việc đặt cùng một giá trị TTL 5 phút cho 10.000 bản ghi trong cache lại có thể làm sập hệ thống production?',
        seniorAnswerKey: 'Vì toàn bộ 10.000 bản ghi sẽ hết hạn ở đúng cùng một giây, gây ra hiện tượng bão truy vấn (Thundering Herd) với hàng chục ngàn câu SQL dội thẳng vào Database làm tràn connection pool. Giải pháp: Thêm độ lệch ngẫu nhiên Jitter (+/- 20% thời gian ngẫu nhiên) vào TTL.',
      },
    },
    {
      levelNumber: 2,
      levelName: 'Level 2: Thực chiến Production - Redis 6+ RESP3 Client Tracking',
      targetRole: 'Senior Backend Engineer',
      badge: 'Level 2',
      objectives: [
        'Cấu hình kết nối RESP3 với lệnh "CLIENT TRACKING on".',
        'Xây dựng bộ lắng nghe sự kiện bất đồng bộ xử lý các frame PUSH ">" invalidation.',
        'Bảo đảm việc xóa cache cục bộ an toàn đa luồng (thread-safe) mà không làm nghẽn (deadlock) các worker đọc.',
      ],
      interviewChallenge: {
        question: 'Điều gì xảy ra nếu kết nối mạng giữa Client và Redis bị đứt rồi kết nối lại? Cơ chế Tracking hồi phục như thế nào?',
        seniorAnswerKey: 'Khi kết nối bị đứt, Redis lập tức giải phóng toàn bộ bảng tracking liên kết với Connection ID đó. Khi kết nối lại, Client BẮT BUỘC phải xóa trắng toàn bộ cache trong RAM cục bộ (Flush all), vì trong khoảng thời gian offline đã có các cập nhật mà client không nhận được thông báo, sau đó mới gửi lại lệnh "CLIENT TRACKING on".',
      },
    },
    {
      levelNumber: 3,
      levelName: 'Level 3: Chịu tải cao - BCAST Scaling & Chống bão Invalidation',
      targetRole: 'Lead / Staff Architect',
      badge: 'Level 3',
      objectives: [
        'Thiết kế cây tiền tố (Prefix hierarchy) để tránh cạn kiệt RAM Redis khi dùng chế độ BCAST.',
        'Cài đặt cơ chế dập tắt và giới hạn tốc độ (Rate limiting) cho các cơn bão Invalidation.',
        'Bảo vệ hệ thống trước lỗi Race Condition khi các thao tác đọc và ghi diễn ra song song.',
      ],
      interviewChallenge: {
        question: 'Làm thế nào để phát hiện và ngăn chặn bão Invalidation khi một tác vụ batch update sửa đổi 50.000 key cùng lúc dưới một prefix đang track?',
        seniorAnswerKey: 'Việc gửi 50.000 gói tin TCP riêng lẻ sẽ làm nghẽn đường truyền mạng. Để khắc phục, Redis có thể gửi 1 thông điệp xóa toàn bộ prefix, hoặc phía Client phải cài đặt cửa sổ trễ (Debounce window): nếu nhận liên tiếp >N thông báo invalidation trong 100ms, client sẽ chủ động xóa trắng cả namespace thay vì tốn công xử lý 50.000 lệnh xóa lẻ tẻ.',
      },
    },
    {
      levelNumber: 4,
      levelName: 'Level 4: Kiến trúc sư Principal - Đa tầng & Đa vùng (Multi-Region Coherence)',
      targetRole: 'Principal Systems Architect',
      badge: 'Level 4',
      objectives: [
        'Thiết kế kiến trúc đồng bộ cache Active-Active đa vùng trên các cụm AWS/GCP toàn cầu.',
        'Ứng dụng cơ chế Singleflight Coalescing để triệt tiêu Cache Stampede khi hệ thống khởi động nguội (Cold Start).',
        'Đánh giá và kiểm toán các mô hình nhất quán dữ liệu (Linearizability vs Eventual Consistency) cho sổ cái tài chính.',
      ],
      interviewChallenge: {
        question: 'Làm thế nào để bảo đảm tính nhất quán "Đọc chính nội dung mình vừa ghi" (Read-Your-Own-Writes) cho người dùng vừa sửa profile xong F5 lại trang ngay lập tức?',
        seniorAnswerKey: 'Khi người dùng thực hiện thao tác sửa, worker xử lý sẽ ghi vào DB và Redis, đồng thời trả về một cookie/header ngắn hạn chứa timestamp của thao tác ghi đó. Các lượt đọc tiếp theo từ chính người dùng này sẽ bỏ qua cache cục bộ (Bypass cache) cho đến khi thời gian trôi qua vượt quá độ trễ sao chép tối đa (Replication lag), ép hệ thống đọc trực tiếp từ nguồn chính xác nhất.',
      },
    },
  ],

  codeLab: [
    {
      id: 'ts_resp3_client',
      title: 'TypeScript / Node.js RESP3 Client-Side Cache Driver',
      language: 'typescript',
      filename: 'resp3-client-cache.ts',
      description: 'Mẫu driver cache LRU trong tiến trình kết nối trực tiếp với bộ lắng nghe push invalidation của Redis RESP3 sẵn sàng chạy production.',
      code: `import { createClient } from 'redis';

export class CoherentLocalCache<T> {
  private localMap = new Map<string, { value: T; expiresAt: number }>();
  private redisClient: ReturnType<typeof createClient>;
  private defaultTtlMs = 60_000;

  constructor(redisUrl: string) {
    this.redisClient = createClient({
      url: redisUrl,
      RESP: 3, // Bắt buộc dùng RESP3 để hỗ trợ thông điệp PUSH ngoài luồng
    });
  }

  async initialize(prefix: string) {
    await this.redisClient.connect();

    // Kích hoạt Broadcast Mode theo dõi theo tiền tố
    await this.redisClient.sendCommand([
      'CLIENT', 'TRACKING', 'on',
      'BCAST',
      'PREFIX', prefix,
    ]);

    // Lắng nghe các frame PUSH Invalidation bất đồng bộ
    this.redisClient.on('push', (type: string, data: any) => {
      if (type === 'invalidate') {
        const [invalidatedKeys] = data;
        if (invalidatedKeys === null) {
          // Null biểu thị lệnh FLUSHALL đã diễn ra trên Redis
          this.localMap.clear();
          console.warn('[Cache] Xóa sạch toàn bộ cache do lệnh FLUSH từ Redis');
        } else {
          for (const key of invalidatedKeys) {
            this.localMap.delete(key);
            console.log('[Cache Evicted - Đã xóa key]', key);
          }
        }
      }
    });
  }

  async get(key: string, fetchDb: () => Promise<T>): Promise<T> {
    const now = Date.now();
    const cached = this.localMap.get(key);

    // Đường đọc siêu tốc: 0.02ms đọc thẳng từ RAM!
    if (cached && cached.expiresAt > now) {
      return cached.value;
    }

    // Đường đọc chậm: Truy vấn qua mạng đến Redis & DB
    const remoteVal = await this.redisClient.get(key);
    if (remoteVal) {
      const parsed = JSON.parse(remoteVal) as T;
      this.localMap.set(key, { value: parsed, expiresAt: now + this.defaultTtlMs });
      return parsed;
    }

    // Trường hợp Cold DB Fallback
    const dbVal = await fetchDb();
    await this.redisClient.set(key, JSON.stringify(dbVal), { EX: 300 });
    this.localMap.set(key, { value: dbVal, expiresAt: now + this.defaultTtlMs });
    return dbVal;
  }
}`,
    },
    {
      id: 'go_sync_cache',
      title: 'Golang High-Concurrency In-Memory Cache with RWMutex',
      language: 'go',
      filename: 'local_cache.go',
      description: 'Struct Go tối ưu không cấp phát thừa (Zero-allocation), an toàn đọc đồng thời và tích hợp hook hủy key tức thì.',
      code: `package cache

import (
	"sync"
	"time"
)

type CacheItem struct {
	Value     interface{}
	ExpiresAt time.Time
}

type MemoryStore struct {
	mu    sync.RWMutex
	items map[string]CacheItem
}

func NewMemoryStore() *MemoryStore {
	return &MemoryStore{
		items: make(map[string]CacheItem),
	}
}

// Get thực thi ở tốc độ dưới 1 microsecond nhờ RLock
func (m *MemoryStore) Get(key string) (interface{}, bool) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	item, found := m.items[key]
	if !found || time.Now().After(item.ExpiresAt) {
		return nil, false
	}
	return item.Value, true
}

// Invalidate xử lý bản tin Invalidation từ RESP3 ngay lập tức
func (m *MemoryStore) Invalidate(keys []string) {
	m.mu.Lock()
	defer m.mu.Unlock()

	for _, k := range keys {
		delete(m.items, k)
	}
}`,
    },
  ],

  quizzes: [
    {
      id: 'quiz_caching_1',
      question: 'Tại sao cơ chế Redis RESP3 Tracking cố tình KHÔNG gửi kèm giá trị mới trong bản tin Invalidation mà chỉ gửi đúng tên key?',
      scenarioContext: 'Một lập trình viên đề xuất sửa mã nguồn Redis để gửi kèm { key: "user:100", newValue: { ... } } trong bản tin push nhằm giúp client không phải tốn công đọc lại từ Redis.',
      options: [
        {
          id: 'opt_1',
          text: 'Vì việc gửi kèm giá trị có thể gây ra lỗi Race Condition khi gói tin đến sai thứ tự mạng, khiến dữ liệu cũ ghi đè lên dữ liệu mới trong RAM của client.',
          isCorrect: true,
          explanation: 'Chính xác! Trong mạng phân tán, các gói tin có thể đến không theo thứ tự. Nếu Client B ghi "A" rồi Client C ngay lập tức ghi "B", việc truyền giá trị có thể khiến một client nhận "A" sau "B", làm sai lệch dữ liệu vĩnh viễn. Việc chỉ gửi tên key ép client phải xóa cache, triệt tiêu hoàn toàn rủi ro dữ liệu bẩn.',
        },
        {
          id: 'opt_2',
          text: 'Vì máy chủ Redis không biết được giá trị của key tại thời điểm sửa đổi.',
          isCorrect: false,
          explanation: 'Sai. Redis hoàn toàn biết giá trị vì nó vừa thực thi câu lệnh SET xong.',
        },
        {
          id: 'opt_3',
          text: 'Vì giao thức TCP không thể truyền tải dữ liệu JSON hoặc binary trong các frame push.',
          isCorrect: false,
          explanation: 'Sai. RESP3 có thể truyền bất kỳ dữ liệu chuỗi hoặc nhị phân nào trong các frame push.',
        },
      ],
    },
    {
      id: 'quiz_caching_2',
      question: 'Điểm đánh đổi (Trade-off) lớn nhất khi bật chế độ Broadcast Mode (BCAST) so với chế độ Default Tracking tiêu chuẩn là gì?',
      scenarioContext: 'Đội ngũ kỹ thuật đang cân nhắc giữa việc chạy "CLIENT TRACKING on" mặc định hay dùng "CLIENT TRACKING on BCAST PREFIX user:".',
      options: [
        {
          id: 'opt_1',
          text: 'BCAST giúp máy chủ Redis tiết kiệm tối đa RAM tracking, nhưng các client có thể nhận được thông báo hủy của những key mà bản thân chưa từng nạp vào RAM.',
          isCorrect: true,
          explanation: 'Chính xác! Ở chế độ BCAST, Redis chỉ lưu các chuỗi tiền tố trong cây Trie (bộ nhớ O(1) theo prefix). Tuy nhiên, bất kỳ thay đổi nào thuộc tiền tố đó đều được phát sóng đến tất cả subscriber, khiến client nhận cả thông báo hủy cho những key mình không hề lưu.',
        },
        {
          id: 'opt_2',
          text: 'BCAST làm mất tính năng mã hóa mạng và chỉ có thể chạy qua giao thức UDP không bảo mật.',
          isCorrect: false,
          explanation: 'Sai. BCAST chạy trên chính kết nối TCP/TLS bảo mật sẵn có của Redis.',
        },
        {
          id: 'opt_3',
          text: 'BCAST bắt buộc mọi truy vấn đọc phải chạy trực tiếp vào ổ đĩa PostgreSQL.',
          isCorrect: false,
          explanation: 'Sai. BCAST không liên quan đến cơ chế điều hướng truy vấn của PostgreSQL.',
        },
      ],
    },
    {
      id: 'quiz_caching_3',
      question: 'Nếu sự cố mạng khiến một Client mất kết nối với Redis trong 2 giây, Client đó BẮT BUỘC phải làm gì ngay khi kết nối lại thành công?',
      scenarioContext: 'Một Kubernetes pod gặp hiện tượng chập chờn mạng thoáng qua và kết nối lại thành công socket Redis.',
      options: [
        {
          id: 'opt_1',
          text: 'Phải xóa sạch (Purge/Flush) toàn bộ cache trong RAM cục bộ vì Redis đã giải phóng bảng tracking của kết nối cũ trong lúc mất mạng.',
          isCorrect: true,
          explanation: 'Chính xác! Khi client bị ngắt kết nối, Redis sẽ dọn dẹp sạch sẽ các con trỏ tracking gắn với Connection ID đó. Trong 2 giây ngắt kết nối, đã có những thao tác sửa đổi dữ liệu xảy ra mà client không nhận được thông báo. Để không phục vụ dữ liệu cũ cho người dùng, client bắt buộc phải xóa sạch cache RAM khi reconnect.',
        },
        {
          id: 'opt_2',
          text: 'Tiếp tục dùng dữ liệu cũ bình thường vì Redis sẽ tự động lưu trữ vô hạn các bản tin invalidation trên ổ cứng chờ client kết nối lại.',
          isCorrect: false,
          explanation: 'Sai! Redis KHÔNG lưu đệm các bản tin Invalidation cho những client đã ngắt kết nối.',
        },
        {
          id: 'opt_3',
          text: 'Thực thi câu lệnh SQL DROP TABLE trên Database.',
          isCorrect: false,
          explanation: 'Sai hoàn toàn! Xóa bảng database là hành động phá hoại.',
        },
      ],
    },
  ],

  mentalModel: {
    id: 'redis_tracking_mental_model',
    topicTitle: 'Client Caching ↔ Tracking ↔ Tính nhất quán Cache Redis',
    mattPocockPrinciple: 'Coi RAM Cục bộ là một Read Replica, tuyệt đối không coi là Database thứ hai',
    oneSentenceTruth: 'Redis Client-Side Tracking mang lại thông lượng đọc siêu tốc dưới 1 mili-giây của RAM trong tiến trình, kết hợp với cam kết hủy cache tự động của một cụm cache tập trung.',
    invariants: [
      'Quy tắc 1: Bản tin Invalidation CHỈ chứa TÊN KEY, không bao giờ chứa giá trị (ngăn chặn lỗi sai lệch thứ tự và làm phình băng thông).',
      'Quy tắc 2: Một client chỉ được lưu tracking đúng 1 lần cho mỗi key cho đến khi bị hủy; các lượt đọc tiếp theo không làm tăng thêm bản ghi trên server.',
      'Quy tắc 3: Bản tin Invalidation về bản chất mạng là bất đồng bộ; luôn cài đặt một mức TTL an toàn tối đa cho RAM cục bộ (ví dụ: 30s) làm chốt chặn cuối cùng.',
    ],
    typeSnippet: {
      filename: 'redis-tracking-contract.ts',
      code: `// Chuẩn Matt Pocock: Định nghĩa Hợp đồng Giao thức Chặt chẽ
export type RedisPushMessage = 
  | {
      type: 'invalidate';
      keys: readonly string[] | null; // null biểu thị lệnh FLUSHALL đã diễn ra
      timestamp: number;
    }
  | {
      type: 'pubsub';
      channel: string;
      message: string;
    };

export interface LocalCacheEntry<T> {
  readonly value: T;
  readonly cachedAt: number;
  readonly trackingArmed: boolean;
  readonly maxTtlMs: number;
}

export type CacheCoherenceState = 
  | { status: 'COHERENT'; source: 'LOCAL_RAM'; latencyMs: number }
  | { status: 'INVALIDATED'; evictedKey: string; reason: 'REDIS_RESP3_PUSH' }
  | { status: 'STALE_PREVENTED'; discardedSnapshotVersion: number };`,
    },
    seniorTradeOffs: {
      pros: [
        'Cắt giảm hơn 90% số lượt round-trip qua mạng tới Redis cho các hot key (tốc độ đọc dưới 1 microsecond).',
        'Không cần dựng thêm hệ thống khóa phân tán phức tạp (Redlock) hay tạo kênh Pub/Sub thủ công.',
        'Chế độ BCAST mở rộng quy mô tới hàng triệu key mà tốn cực ít dung lượng RAM máy chủ.',
      ],
      cons: [
        'Đòi hỏi thư viện client phải hỗ trợ giao thức RESP3 (Redis 6 trở lên).',
        'Tồn tại một khoảng thời gian microsecond cực ngắn dữ liệu bị cũ trong lúc gói tin TCP Invalidation đang bay trên mạng.',
        'Nếu hệ thống có tần suất ghi quá cao, có thể phát sinh bão Invalidation đến các worker client.',
      ],
      whenToUse: 'Hệ thống có tỷ lệ Đọc/Ghi cao vượt trội (từ 95:5 trở lên), ví dụ: thẩm định phiên đăng nhập, kiểm tra phân quyền người dùng, cấu hình feature flag và danh mục sản phẩm.',
    },
  },
};
