/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SequenceScenario } from '../types/architecture';

export const cachingSequenceScenarios: SequenceScenario[] = [
  {
    id: 'caching_handshake_coldstart',
    topicId: 'caching',
    title: '1. Handshake RESP3 & Đọc Cold Start (Client-Side Tracking)',
    badge: 'Cơ bản · Handshake',
    description: 'Quy trình khởi tạo kết nối RESP3, bật cơ chế CLIENT TRACKING, xử lý Cache Miss lần đầu và đăng ký key vào bảng tracking nội bộ của Redis.',
    architecturalGoal: 'Hiểu cơ chế Redis ghi nhận Connection ID để sẵn sàng cho các thông báo Invalidation bất đối xứng mà không cần tạo kết nối thứ hai.',
    lifelines: [
      {
        id: 'worker_a',
        label: 'API Worker A',
        sublabel: 'Reader (Go / rueidis)',
        role: 'Client ứng dụng đọc dữ liệu',
        color: 'cyan',
        iconName: 'Server',
        techStack: 'Go 1.23 + Local LRU Cache',
      },
      {
        id: 'redis_primary',
        label: 'Redis 7.2 Primary',
        sublabel: 'RESP3 Tracking Engine',
        role: 'Máy chủ Cache & Quản lý Tracking Table',
        color: 'rose',
        iconName: 'Layers',
        techStack: 'Redis in-memory RESP3',
      },
      {
        id: 'postgres_db',
        label: 'PostgreSQL 16',
        sublabel: 'Source of Truth',
        role: 'Cơ sở dữ liệu lưu trữ bền vững',
        color: 'blue',
        iconName: 'Database',
        techStack: 'Postgres Disk-backed',
      },
    ],
    fragments: [
      {
        id: 'frag_cold_miss',
        operator: 'OPT',
        guard: '[cache miss → fallback DB & warm cache]',
        fromStepIndex: 3,
        toStepIndex: 4,
        lifelineIds: ['worker_a', 'redis_primary', 'postgres_db'],
      },
    ],
    messages: [
      {
        id: 'msg_1',
        stepNumber: 1,
        from: 'worker_a',
        to: 'redis_primary',
        label: 'HELLO 3 (Nâng cấp giao thức)',
        sublabel: 'Chuyển đổi từ RESP2 sang RESP3',
        type: 'sync_call',
        latencyEstimate: '0.3ms',
        contract: {
          title: 'RESP3 HELLO Command',
          protocol: 'RESP3',
          schemaLang: 'redis',
          statusLine: '200 OK (Switched to RESP3)',
          schemaCode: `HELLO 3 [AUTH username password] [SETNAME client_worker_a]`,
          wirePayload: `*2\\r\\n$5\\r\\nHELLO\\r\\n$1\\r\\n3\\r\\n`,
          decodedJson: JSON.stringify({
            server: 'redis',
            version: '7.2.4',
            proto: 3,
            id: 4091,
            mode: 'standalone',
            role: 'master',
            modules: []
          }, null, 2),
          headers: {
            'Client-ID': '#4091',
            'Connection-Type': 'Single TCP Socket',
            'Wire-Protocol': 'RESP3 Structured'
          },
          architecturalNotes: [
            'Lệnh HELLO 3 thiết lập phiên làm việc RESP3, cho phép nhận kiểu dữ liệu phong phú (Maps, Sets, Push notifications).',
            'Connection ID #4091 được cấp phát sẽ là con trỏ để Redis quản lý trong Invalidations Tracking Table.'
          ]
        }
      },
      {
        id: 'msg_2',
        stepNumber: 2,
        from: 'worker_a',
        to: 'redis_primary',
        label: 'CLIENT TRACKING on (Kích hoạt theo dõi)',
        sublabel: 'Bật cơ chế theo dõi read-keys',
        type: 'sync_call',
        latencyEstimate: '0.2ms',
        contract: {
          title: 'RESP3 CLIENT TRACKING Command',
          protocol: 'RESP3',
          schemaLang: 'redis',
          statusLine: '+OK',
          schemaCode: `CLIENT TRACKING on [REDIRECT client-id] [PREFIX prefix] [BCAST] [OPTOUT] [NOLOOP]`,
          wirePayload: `*3\\r\\n$6\\r\\nCLIENT\\r\\n$8\\r\\nTRACKING\\r\\n$2\\r\\non\\r\\n`,
          decodedJson: JSON.stringify({
            status: 'OK',
            tracking: 'ENABLED',
            mode: 'DEFAULT_STATEFUL',
            noloop: false
          }, null, 2),
          headers: {
            'Tracking-State': 'ACTIVE',
            'Redirect-Target': 'SAME_CONNECTION'
          },
          architecturalNotes: [
            'Khi bật TRACKING on mà không dùng BCAST, Redis chỉ theo dõi các key mà client này thực sự thực hiện lệnh đọc (GET, MGET, HGETALL).',
            'Tiết kiệm đáng kể dung lượng bộ nhớ so với việc lắng nghe toàn bộ cluster.'
          ]
        }
      },
      {
        id: 'msg_3',
        stepNumber: 3,
        from: 'worker_a',
        to: 'redis_primary',
        label: 'GET user:100 (Đọc dữ liệu lần đầu)',
        sublabel: 'Kiểm tra key trên Redis cluster',
        type: 'sync_call',
        latencyEstimate: '0.4ms',
        contract: {
          title: 'RESP3 GET user:100',
          protocol: 'RESP3',
          schemaLang: 'redis',
          statusLine: '_(nil) - Cache Miss',
          schemaCode: `GET user:100`,
          wirePayload: `*2\\r\\n$3\\r\\nGET\\r\\n$8\\r\\nuser:100\\r\\n`,
          decodedJson: JSON.stringify({
            key: 'user:100',
            result: null,
            cache_status: 'MISS',
            tracking_registered: true
          }, null, 2),
          architecturalNotes: [
            'Redis trả về nil đại diện cho Cache Miss trong RESP3.',
            'Dù miss, Redis vẫn ghi nhận kết nối #4091 đang theo dõi key "user:100" vào Invalidation Table.'
          ]
        }
      },
      {
        id: 'msg_4',
        stepNumber: 4,
        from: 'worker_a',
        to: 'postgres_db',
        label: 'SELECT * FROM users WHERE id=100',
        sublabel: 'Fallback truy vấn cơ sở dữ liệu gốc',
        type: 'sync_call',
        latencyEstimate: '11.8ms',
        contract: {
          title: 'PostgreSQL Query: users lookup',
          protocol: 'PostgreSQL Wire',
          schemaLang: 'sql',
          statusLine: '1 ROW RETURNED',
          schemaCode: `SELECT id, name, balance, updated_at FROM users WHERE id = 100 LIMIT 1;`,
          wirePayload: `Q\\x00\\x00\\x00;SELECT id, name, balance FROM users WHERE id = 100;\\x00`,
          decodedJson: JSON.stringify({
            id: 100,
            name: 'Alice Nguyen',
            balance: 500,
            updated_at: '2026-11-01T12:00:00Z'
          }, null, 2),
          architecturalNotes: [
            'Độ trễ DB là 11.8ms (chênh lệch gấp 100 lần so với Redis, và gấp 10,000 lần so với Local In-Memory RAM).',
            'Worker A chuẩn bị nạp dữ liệu này vào cả Local LRU Cache và Redis Cache.'
          ]
        }
      },
      {
        id: 'msg_5',
        stepNumber: 5,
        from: 'worker_a',
        to: 'redis_primary',
        label: 'SET user:100 {"id":100,...} EX 3600',
        sublabel: 'Đồng bộ lại vào Redis Cache tập trung',
        type: 'sync_call',
        latencyEstimate: '0.4ms',
        contract: {
          title: 'RESP3 SET with TTL',
          protocol: 'RESP3',
          schemaLang: 'redis',
          statusLine: '+OK',
          schemaCode: `SET user:100 '{"id":100,"name":"Alice Nguyen","balance":500}' EX 3600`,
          wirePayload: `*5\\r\\n$3\\r\\nSET\\r\\n$8\\r\\nuser:100\\r\\n$44\\r\\n{"id":100,"name":"Alice Nguyen","balance":500}\\r\\n$2\\r\\nEX\\r\\n$4\\r\\n3600\\r\\n`,
          decodedJson: JSON.stringify({
            status: 'OK',
            key: 'user:100',
            ttl_seconds: 3600
          }, null, 2),
          architecturalNotes: [
            'Dữ liệu đã được nạp vào Redis.',
            'Tại Worker A, bản ghi được lưu thẳng vào Go sync.Map / LRU Cache. Các lượt đọc sau đó chỉ tốn < 0.001ms mà không phát sinh bất kỳ syscall hay mạng nào!'
          ]
        }
      }
    ]
  },
  {
    id: 'caching_mutation_invalidation',
    topicId: 'caching',
    title: '2. Ghi đè đồng thời & Bất đối xứng Push Invalidation (Tâm điểm)',
    badge: 'Nâng cao · Race & Invalidation',
    description: 'Khi API Worker B cập nhật dữ liệu, Redis chủ động bắn gói tin Push Invalidation về Worker A, loại bỏ Local Cache tức thì để bảo đảm tính nhất quán.',
    architecturalGoal: 'Hiểu bản chất gói tin Push không đồng bộ dạng `>2\\r\\n+invalidate` trong giao thức RESP3 và cách giải quyết stale cache.',
    lifelines: [
      {
        id: 'worker_a',
        label: 'API Worker A',
        sublabel: 'Reader (Giữ Local Cache)',
        role: 'Client có local cache key user:100',
        color: 'cyan',
        iconName: 'Server',
        techStack: 'Go sync.Map / RCU Cache',
      },
      {
        id: 'worker_b',
        label: 'API Worker B',
        sublabel: 'Writer (Mutation Producer)',
        role: 'Client thực hiện ghi/sửa dữ liệu',
        color: 'amber',
        iconName: 'DatabaseZap',
        techStack: 'Node.js / ioredis',
      },
      {
        id: 'redis_primary',
        label: 'Redis 7.2 Primary',
        sublabel: 'Tracking Hub',
        role: 'Phát hiện key bị sửa & Bắn Push Invalidation',
        color: 'rose',
        iconName: 'Layers',
        techStack: 'RESP3 Server Pub/Push Core',
      },
      {
        id: 'postgres_db',
        label: 'PostgreSQL 16',
        sublabel: 'Primary Storage',
        role: 'Lưu thay đổi giao dịch',
        color: 'blue',
        iconName: 'Database',
        techStack: 'ACID Engine',
      },
    ],
    fragments: [
      {
        id: 'frag_push_inv',
        operator: 'OPT',
        guard: '[key user:100 đang được Client #4091 theo dõi]',
        fromStepIndex: 2,
        toStepIndex: 3,
        lifelineIds: ['worker_a', 'worker_b', 'redis_primary'],
      },
    ],
    messages: [
      {
        id: 'msg_mut_1',
        stepNumber: 1,
        from: 'worker_b',
        to: 'postgres_db',
        label: 'UPDATE users SET balance=450 WHERE id=100',
        sublabel: 'Thực hiện giao dịch cập nhật số dư',
        type: 'sync_call',
        latencyEstimate: '4.2ms',
        contract: {
          title: 'DB Update Mutation',
          protocol: 'PostgreSQL Wire',
          schemaLang: 'sql',
          statusLine: 'UPDATE 1',
          schemaCode: `UPDATE users SET balance = 450, updated_at = NOW() WHERE id = 100;`,
          wirePayload: `Q\\x00\\x00\\x005UPDATE users SET balance = 450 WHERE id = 100;\\x00`,
          decodedJson: JSON.stringify({
            rows_affected: 1,
            new_balance: 450,
            status: 'COMMITTED'
          }, null, 2),
          architecturalNotes: [
            'Client B cập nhật thành công dữ liệu xuống database gốc.',
            'Lúc này Worker A vẫn đang lưu balance: 500 trong local memory nếu chưa có cơ chế vô hiệu hóa.'
          ]
        }
      },
      {
        id: 'msg_mut_2',
        stepNumber: 2,
        from: 'worker_b',
        to: 'redis_primary',
        label: 'SET user:100 {"id":100,"balance":450}',
        sublabel: 'Cập nhật bản ghi mới lên Redis',
        type: 'sync_call',
        latencyEstimate: '0.35ms',
        contract: {
          title: 'RESP3 SET Mutation',
          protocol: 'RESP3',
          schemaLang: 'redis',
          statusLine: '+OK',
          schemaCode: `SET user:100 '{"id":100,"name":"Alice Nguyen","balance":450}'`,
          wirePayload: `*3\\r\\n$3\\r\\nSET\\r\\n$8\\r\\nuser:100\\r\\n$44\\r\\n{"id":100,"name":"Alice Nguyen","balance":450}\\r\\n`,
          decodedJson: JSON.stringify({
            status: 'OK',
            key: 'user:100',
            modified_by_client_id: '#8923'
          }, null, 2),
          architecturalNotes: [
            'Lệnh SET này kích hoạt trigger kiểm tra bảng Invalidation Table tại Redis Primary.',
            'Redis tìm thấy Client #4091 (Worker A) đang lưu giữ tracking đối với key "user:100".'
          ]
        }
      },
      {
        id: 'msg_mut_3',
        stepNumber: 3,
        from: 'redis_primary',
        to: 'worker_a',
        label: '>2 invalidate ["user:100"] (RESP3 Push Frame)',
        sublabel: 'Bắn thông báo vô hiệu hóa bất đối xứng',
        type: 'async_push',
        latencyEstimate: '0.15ms',
        contract: {
          title: 'RESP3 Push Invalidation Frame',
          protocol: 'RESP3',
          schemaLang: 'redis',
          statusLine: '>2 (RESP3 Push Array)',
          schemaCode: `// RESP3 Out-of-band Push Message\n>2\\r\\n+invalidate\\r\\n*1\\r\\n$8\\r\\nuser:100\\r\\n`,
          wirePayload: `>2\\r\\n+invalidate\\r\\n*1\\r\\n$8\\r\\nuser:100\\r\\n`,
          decodedJson: JSON.stringify({
            type: 'push',
            push_kind: 'invalidate',
            invalidated_keys: ['user:100'],
            timestamp_ns: 1730504820120
          }, null, 2),
          headers: {
            'Frame-Type': 'RESP3 Push (>)',
            'Delivery': 'Out-of-band Asynchronous',
            'Connection': 'Reused Worker A socket'
          },
          architecturalNotes: [
            'ĐIỂM ĐẶC BIỆT CỦA RESP3: Ký tự đầu tiên là ">" (Push Type). Client driver nhận diện ngay đây là tin nhắn chủ động từ Redis chứ không phải response cho một command vừa gửi.',
            'Ngay khi nhận frame này, Worker A lập tức xóa key "user:100" khỏi Local LRU Cache. Tính nhất quán được tái lập trong < 0.2ms!'
          ]
        }
      },
      {
        id: 'msg_mut_4',
        stepNumber: 4,
        from: 'worker_a',
        to: 'redis_primary',
        label: 'GET user:100 (Đọc lại sau Invalidation)',
        sublabel: 'Lấy dữ liệu tươi mới',
        type: 'sync_call',
        latencyEstimate: '0.3ms',
        contract: {
          title: 'RESP3 GET (Cache Reload)',
          protocol: 'RESP3',
          schemaLang: 'redis',
          statusLine: 'Bulk string (44 bytes)',
          schemaCode: `GET user:100`,
          wirePayload: `*2\\r\\n$3\\r\\nGET\\r\\n$8\\r\\nuser:100\\r\\n`,
          decodedJson: JSON.stringify({
            id: 100,
            name: 'Alice Nguyen',
            balance: 450,
            cache_status: 'FRESH_FROM_REDIS'
          }, null, 2),
          architecturalNotes: [
            'Worker A đọc được giá trị balance mới là 450.',
            'Key lại tiếp tục được đưa vào trạng thái Tracked trên Redis cho tới lần sửa đổi tiếp theo.'
          ]
        }
      }
    ]
  },
  {
    id: 'caching_bcast_prefix',
    topicId: 'caching',
    title: '3. Broadcast Prefix Tracking (BCAST) & Tránh Bùng Nổ RAM',
    badge: 'Senior Edge-Case',
    description: 'Kỹ thuật theo dõi diện rộng với tiền tố namespace (vd: "catalog:"), giúp Redis Cluster không bị cạn kiệt RAM vì hàng triệu con trỏ tracking.',
    architecturalGoal: 'Nắm vững trade-off giữa Stateful Tracking (tốn RAM Redis) và Broadcast Prefix Tracking (tốn chút băng thông mạng nhưng cực kỳ bền vững ở quy mô lớn).',
    lifelines: [
      {
        id: 'worker_a',
        label: 'API Worker A',
        sublabel: 'Catalog Reader',
        role: 'Lắng nghe namespace sản phẩm',
        color: 'cyan',
        iconName: 'Server',
        techStack: 'Go + SingleFlight Group',
      },
      {
        id: 'redis_primary',
        label: 'Redis 7.2 Cluster',
        sublabel: 'Prefix Tracking Hub',
        role: 'Broadcast Invalidation theo tiền tố',
        color: 'rose',
        iconName: 'Layers',
        techStack: 'Prefix Trie Indexing',
      },
      {
        id: 'worker_b',
        label: 'Inventory Batch Service',
        sublabel: 'Stock Updater',
        role: 'Cập nhật giá và tồn kho sản phẩm',
        color: 'amber',
        iconName: 'Cpu',
        techStack: 'Python Asyncio Worker',
      },
    ],
    messages: [
      {
        id: 'bcast_1',
        stepNumber: 1,
        from: 'worker_a',
        to: 'redis_primary',
        label: 'CLIENT TRACKING on BCAST PREFIX catalog: (Đăng ký tiền tố)',
        sublabel: 'Lắng nghe toàn bộ key bắt đầu bằng catalog:',
        type: 'sync_call',
        latencyEstimate: '0.2ms',
        contract: {
          title: 'RESP3 Broadcast Tracking Registration',
          protocol: 'RESP3',
          schemaLang: 'redis',
          statusLine: '+OK',
          schemaCode: `CLIENT TRACKING on BCAST PREFIX catalog:`,
          wirePayload: `*5\\r\\n$6\\r\\nCLIENT\\r\\n$8\\r\\nTRACKING\\r\\n$2\\r\\non\\r\\n$5\\r\\nBCAST\\r\\n$6\\r\\nPREFIX\\r\\n$8\\r\\ncatalog:\\r\\n`,
          decodedJson: JSON.stringify({
            status: 'OK',
            mode: 'BROADCAST',
            registered_prefixes: ['catalog:']
          }, null, 2),
          architecturalNotes: [
            'Chế độ BCAST không lưu từng key riêng lẻ mà chỉ lưu prefix string vào Radix Tree của Redis.',
            'Redis chỉ tốn vài chục bytes RAM dù hệ thống có 100,000,000 sản phẩm đang được đọc!'
          ]
        }
      },
      {
        id: 'bcast_2',
        stepNumber: 2,
        from: 'worker_b',
        to: 'redis_primary',
        label: 'MSET catalog:sku_9001 ... catalog:sku_9002 ...',
        sublabel: 'Batch update hàng loạt mã SKU',
        type: 'sync_call',
        latencyEstimate: '0.8ms',
        contract: {
          title: 'RESP3 Multi SET',
          protocol: 'RESP3',
          schemaLang: 'redis',
          statusLine: '+OK',
          schemaCode: `MSET catalog:sku_9001 '{"price":99}' catalog:sku_9002 '{"price":149}'`,
          wirePayload: `*5\\r\\n$4\\r\\nMSET\\r\\n$16\\r\\ncatalog:sku_9001\\r\\n$12\\r\\n{"price":99}\\r\\n$16\\r\\ncatalog:sku_9002\\r\\n$13\\r\\n{"price":149}\\r\\n`,
          decodedJson: JSON.stringify({
            status: 'OK',
            keys_mutated: 2
          }, null, 2),
          architecturalNotes: [
            'Redis so khớp tiền tố "catalog:" trong Radix Tree và xác định Worker A là đối tượng cần nhận thông báo.'
          ]
        }
      },
      {
        id: 'bcast_3',
        stepNumber: 3,
        from: 'redis_primary',
        to: 'worker_a',
        label: '>2 invalidate ["catalog:sku_9001", "catalog:sku_9002"]',
        sublabel: 'Broadcast Invalidation Push Frame',
        type: 'async_push',
        latencyEstimate: '0.2ms',
        contract: {
          title: 'RESP3 BCAST Invalidation Push',
          protocol: 'RESP3',
          schemaLang: 'redis',
          statusLine: '>2 (Push Broadcast)',
          schemaCode: `>2\\r\\n+invalidate\\r\\n*2\\r\\n$16\\r\\ncatalog:sku_9001\\r\\n$16\\r\\ncatalog:sku_9002\\r\\n`,
          wirePayload: `>2\\r\\n+invalidate\\r\\n*2\\r\\n$16\\r\\ncatalog:sku_9001\\r\\n$16\\r\\ncatalog:sku_9002\\r\\n`,
          decodedJson: JSON.stringify({
            type: 'push',
            push_type: 'invalidate_bcast',
            prefix: 'catalog:',
            keys: ['catalog:sku_9001', 'catalog:sku_9002']
          }, null, 2),
          architecturalNotes: [
            'Worker A áp dụng thư viện Go SingleFlight khi có 5,000 goroutines đồng thời hỏi sku_9001 ngay sau khi nhận invalidation.',
            'Chỉ ĐÚNG 1 goroutine được phép gửi truy vấn xuống Redis/DB, ngăn chặn hoàn toàn Cache Stampede!'
          ]
        }
      }
    ]
  }
];

export const grpcSequenceScenarios: SequenceScenario[] = [
  {
    id: 'grpc_transcoding_unary',
    topicId: 'grpc',
    title: '1. Edge Transcoding: REST/JSON ➔ Envoy ➔ gRPC Protobuf Unary',
    badge: 'Cơ bản · Transcoding',
    description: 'Luồng chuyển đổi giao thức tại ranh giới mạng: Client ngoài Internet gửi JSON REST qua HTTPS, Envoy API Gateway chuyển thành gRPC nhị phân HTTP/2 gọi vào nội bộ VPC.',
    architecturalGoal: 'Hiểu cơ chế 5-byte gRPC framing prefix, HTTP/2 HEADERS/DATA frame và cách Envoy grpc_json_transcoder hoạt động.',
    lifelines: [
      {
        id: 'browser_client',
        label: 'Web Client / Mobile',
        sublabel: 'Public Internet (Untrusted)',
        role: 'Client gửi REST HTTP/1.1 JSON',
        color: 'slate',
        iconName: 'Globe',
        techStack: 'Browser Fetch API / HTTPS',
      },
      {
        id: 'envoy_gateway',
        label: 'Envoy API Gateway',
        sublabel: 'Edge Ingress & Transcoder',
        role: 'TLS Termination & Protocol Transcoding',
        color: 'cyan',
        iconName: 'ShieldCheck',
        techStack: 'Envoy v1.31 + gRPC filter',
      },
      {
        id: 'order_service',
        label: 'Order Microservice',
        sublabel: 'VPC Internal (Trusted Mesh)',
        role: 'Dịch vụ xử lý đơn hàng nội bộ',
        color: 'violet',
        iconName: 'Cpu',
        techStack: 'Go 1.23 + tonic gRPC (h2c)',
      },
      {
        id: 'order_db',
        label: 'Order PostgreSQL',
        sublabel: 'Private VPC DB',
        role: 'Lưu trữ giao dịch đơn hàng',
        color: 'blue',
        iconName: 'Database',
        techStack: 'Postgres 16',
      },
    ],
    messages: [
      {
        id: 'grpc_t_1',
        stepNumber: 1,
        from: 'browser_client',
        to: 'envoy_gateway',
        label: 'POST /v1/orders (HTTP/1.1 JSON)',
        sublabel: 'Client đặt mua đơn hàng mới',
        type: 'sync_call',
        latencyEstimate: '38ms (RTT Internet)',
        contract: {
          title: 'Public REST Endpoint Contract',
          protocol: 'JSON-REST',
          schemaLang: 'json',
          statusLine: 'POST /v1/orders HTTP/1.1',
          schemaCode: `// OpenAPI 3.0 Contract\nPOST /v1/orders\nContent-Type: application/json\nAuthorization: Bearer <jwt_token>`,
          wirePayload: `POST /v1/orders HTTP/1.1\\r\\nHost: api.example.com\\r\\nContent-Type: application/json\\r\\nContent-Length: 58\\r\\n\\r\\n{"user_id":100,"item_id":"SKU-88","quantity":2,"total":198}`,
          decodedJson: JSON.stringify({
            user_id: 100,
            item_id: 'SKU-88',
            quantity: 2,
            total: 198
          }, null, 2),
          headers: {
            'Host': 'api.example.com',
            'User-Agent': 'Mozilla/5.0 (Client)',
            'Content-Type': 'application/json'
          },
          architecturalNotes: [
            'Client ngoài internet sử dụng HTTP/1.1 hoặc HTTP/2 tiêu chuẩn với JSON.',
            'Envoy tiếp nhận tại tầng Ingress, giải mã TLS và so khớp google.api.http options được nhúng trong file Protobuf.'
          ]
        }
      },
      {
        id: 'grpc_t_2',
        stepNumber: 2,
        from: 'envoy_gateway',
        to: 'order_service',
        label: 'gRPC CreateOrder (HTTP/2 Binary Protobuf)',
        sublabel: 'Gọi RPC nội bộ qua h2c stream',
        type: 'sync_call',
        latencyEstimate: '0.4ms',
        contract: {
          title: 'Protobuf v3 Service Contract & HTTP/2 Frame',
          protocol: 'gRPC Protobuf v3',
          schemaLang: 'protobuf',
          statusLine: 'HTTP/2 HEADERS + DATA (Stream ID: 15)',
          schemaCode: `syntax = "proto3";\npackage orders.v1;\n\nservice OrderService {\n  rpc CreateOrder(CreateOrderRequest) returns (CreateOrderResponse);\n}\n\nmessage CreateOrderRequest {\n  uint64 user_id = 1;\n  string item_id = 2;\n  uint32 quantity = 3;\n  double total = 4;\n}`,
          wirePayload: `// HTTP/2 Frame Breakdown:\n[HEADERS: Stream ID 15, :path: /orders.v1.OrderService/CreateOrder, content-type: application/grpc]\n[DATA: Stream ID 15, Length: 22 bytes]\n  00           -> Compressed flag (0 = uncompressed)\n  00 00 00 11  -> Message Length (17 bytes Protobuf)\n  08 64 12 06 53 4B 55 2D 38 38 18 02 21 00 00 00 00 00 C0 68 40`,
          decodedJson: JSON.stringify({
            user_id: 100,
            item_id: 'SKU-88',
            quantity: 2,
            total: 198
          }, null, 2),
          headers: {
            ':method': 'POST',
            ':scheme': 'http',
            ':path': '/orders.v1.OrderService/CreateOrder',
            ':authority': 'order-service.internal',
            'content-type': 'application/grpc',
            'te': 'trailers',
            'grpc-timeout': '1000m'
          },
          architecturalNotes: [
            'Envoy serialize JSON thành 17 bytes Protobuf nhị phân (gọn hơn 3.5 lần so với JSON 58 bytes ban đầu).',
            '5-byte Prefix (1 byte Compression + 4 bytes Big-Endian Length) là chuẩn bắt buộc của giao thức gRPC over HTTP/2.'
          ]
        }
      },
      {
        id: 'grpc_t_3',
        stepNumber: 3,
        from: 'order_service',
        to: 'order_db',
        label: 'INSERT INTO orders ... RETURNING id',
        sublabel: 'Ghi đơn hàng xuống PostgreSQL',
        type: 'sync_call',
        latencyEstimate: '3.1ms',
        contract: {
          title: 'Internal DB Insert',
          protocol: 'PostgreSQL Wire',
          schemaLang: 'sql',
          statusLine: 'INSERT 0 1',
          schemaCode: `INSERT INTO orders (user_id, item_id, quantity, total, status) VALUES (100, 'SKU-88', 2, 198, 'CONFIRMED') RETURNING id;`,
          wirePayload: `Q\\x00\\x00\\x00]INSERT INTO orders (user_id, item_id, quantity, total) VALUES (100, 'SKU-88', 2, 198) RETURNING id;\\x00`,
          decodedJson: JSON.stringify({
            order_id: 'ord_990142',
            status: 'CONFIRMED'
          }, null, 2),
          architecturalNotes: [
            'Order Service hoàn thành ghi nhận giao dịch ACID tại DB nội bộ.'
          ]
        }
      },
      {
        id: 'grpc_t_4',
        stepNumber: 4,
        from: 'order_service',
        to: 'envoy_gateway',
        label: 'gRPC Response + Trailers (grpc-status: 0 OK)',
        sublabel: 'Phản hồi nhị phân kèm HTTP/2 Trailers',
        type: 'sync_reply',
        latencyEstimate: '0.3ms',
        contract: {
          title: 'gRPC Response with HTTP/2 Trailers',
          protocol: 'gRPC Protobuf v3',
          schemaLang: 'protobuf',
          statusLine: 'HTTP/2 HEADERS + DATA + TRAILERS',
          schemaCode: `message CreateOrderResponse {\n  string order_id = 1;\n  string status = 2;\n  int64 created_at = 3;\n}`,
          wirePayload: `[HEADERS: Stream ID 15, :status: 200, content-type: application/grpc]\n[DATA: Stream ID 15, Length: 28 bytes binary protobuf]\n[HEADERS (END_STREAM): grpc-status: 0, grpc-message: OK]`,
          decodedJson: JSON.stringify({
            order_id: 'ord_990142',
            status: 'CONFIRMED',
            created_at: 1730504850
          }, null, 2),
          trailers: {
            'grpc-status': '0 (OK)',
            'grpc-message': 'OK'
          },
          architecturalNotes: [
            'gRPC truyền tải status code ở TRAILERS frame (frame cuối cùng của stream) thay vì HTTP Status ở HEADERS.',
            'Điều này cho phép service báo lỗi ngay cả khi đã stream một phần dữ liệu ra ngoài!'
          ]
        }
      },
      {
        id: 'grpc_t_5',
        stepNumber: 5,
        from: 'envoy_gateway',
        to: 'browser_client',
        label: 'HTTP/1.1 201 Created (Transcoded JSON)',
        sublabel: 'Trả về phản hồi chuẩn REST cho trình duyệt',
        type: 'sync_reply',
        latencyEstimate: '38ms (RTT Internet)',
        contract: {
          title: 'REST JSON Client Response',
          protocol: 'JSON-REST',
          schemaLang: 'json',
          statusLine: 'HTTP/1.1 201 Created',
          schemaCode: `HTTP/1.1 201 Created\nContent-Type: application/json\n\n{\n  "order_id": "ord_990142",\n  "status": "CONFIRMED",\n  "created_at": 1730504850\n}`,
          wirePayload: `HTTP/1.1 201 Created\\r\\nContent-Type: application/json\\r\\nContent-Length: 68\\r\\n\\r\\n{"order_id":"ord_990142","status":"CONFIRMED","created_at":1730504850}`,
          decodedJson: JSON.stringify({
            order_id: 'ord_990142',
            status: 'CONFIRMED',
            created_at: 1730504850
          }, null, 2),
          headers: {
            'Content-Type': 'application/json',
            'X-Envoy-Upstream-Service-Time': '4ms'
          },
          architecturalNotes: [
            'Client bên ngoài nhận được JSON chuẩn không hề hay biết phía sau Envoy là mạng lưới gRPC tốc độ cao.',
            'Tổng thời gian xử lý nội bộ chỉ 4ms, loại bỏ hoàn toàn JSON parsing overhead giữa các microservices.'
          ]
        }
      }
    ]
  },
  {
    id: 'grpc_bidi_streaming',
    topicId: 'grpc',
    title: '2. Bidirectional Streaming & HTTP/2 Multiplexing',
    badge: 'Nâng cao · Streaming & Mux',
    description: 'Hai chiều streaming thời gian thực trên cùng một kết nối TCP duy nhất: Client gửi luồng đăng ký cổ phiếu, Server đẩy về luồng biến động giá mà không bị chặn Head-of-Line.',
    architecturalGoal: 'Hiểu cách các Stream ID xen kẽ (Interleaved Streams) trên kết nối HTTP/2 giải quyết bài toán WebSockets và Polling.',
    lifelines: [
      {
        id: 'trader_client',
        label: 'Trader Terminal',
        sublabel: 'Real-time Stock Client',
        role: 'Gửi subscription stream',
        color: 'cyan',
        iconName: 'Server',
        techStack: 'Node.js @grpc/grpc-js',
      },
      {
        id: 'http2_conn',
        label: 'HTTP/2 TCP Pipe',
        sublabel: 'Multiplexing Layer',
        role: 'Kênh truyền song song nhiều stream',
        color: 'emerald',
        iconName: 'Network',
        techStack: 'Single TCP Socket with HPACK',
      },
      {
        id: 'market_service',
        label: 'Market Tick Service',
        sublabel: 'Streaming Producer',
        role: 'Bắn tick giá cổ phiếu liên tục',
        color: 'violet',
        iconName: 'Activity',
        techStack: 'Rust tonic async stream',
      },
    ],
    fragments: [
      {
        id: 'frag_bidi_loop',
        operator: 'LOOP',
        guard: '[HTTP/2 Multiplexing · Stream 1 & Stream 3 song song]',
        fromStepIndex: 1,
        toStepIndex: 3,
        lifelineIds: ['trader_client', 'http2_conn', 'market_service'],
      },
    ],
    messages: [
      {
        id: 'bidi_1',
        stepNumber: 1,
        from: 'trader_client',
        to: 'market_service',
        label: 'Stream 1: SubscribeTicker(AAPL)',
        sublabel: 'Khởi tạo bidi stream và subscribe mã AAPL',
        type: 'stream_data',
        latencyEstimate: '0.2ms',
        contract: {
          title: 'Protobuf Bidi Streaming Definition',
          protocol: 'gRPC Protobuf v3',
          schemaLang: 'protobuf',
          statusLine: 'Stream ID 1: DATA Frame',
          schemaCode: `service MarketData {\n  rpc LiveTicker(stream TickerRequest) returns (stream TickerQuote);\n}\n\nmessage TickerRequest {\n  string symbol = 1;\n  enum Action { SUBSCRIBE = 0; UNSUBSCRIBE = 1; }\n  Action action = 2;\n}`,
          wirePayload: `[HEADERS: Stream ID 1, :path: /MarketData/LiveTicker, content-type: application/grpc]\n[DATA: Stream ID 1, Flag 0x0, symbol: "AAPL", action: SUBSCRIBE]`,
          decodedJson: JSON.stringify({
            symbol: 'AAPL',
            action: 'SUBSCRIBE'
          }, null, 2),
          architecturalNotes: [
            'Client mở Stream ID 1. Server không đóng kết nối mà giữ luồng phản hồi mở vô thời hạn.'
          ]
        }
      },
      {
        id: 'bidi_2',
        stepNumber: 2,
        from: 'market_service',
        to: 'trader_client',
        label: 'Stream 1: Quote Tick #1 (AAPL = $228.45)',
        sublabel: 'Server đẩy giá cập nhật lần 1',
        type: 'stream_data',
        latencyEstimate: '0.1ms',
        contract: {
          title: 'Server-side Stream Push Tick',
          protocol: 'gRPC Protobuf v3',
          schemaLang: 'protobuf',
          statusLine: 'Stream ID 1: DATA Frame',
          schemaCode: `message TickerQuote {\n  string symbol = 1;\n  double price = 2;\n  uint64 volume = 3;\n  int64 timestamp_ns = 4;\n}`,
          wirePayload: `[DATA: Stream ID 1, Flag 0x0, Length: 24 bytes]\n  symbol: "AAPL", price: 228.45, volume: 154000`,
          decodedJson: JSON.stringify({
            symbol: 'AAPL',
            price: 228.45,
            volume: 154000,
            timestamp_ns: 1730504901000
          }, null, 2),
          architecturalNotes: [
            'Dữ liệu được nén gọn dạng Protobuf binary, giảm 70% băng thông so với WebSocket gửi JSON liên tục.'
          ]
        }
      },
      {
        id: 'bidi_3',
        stepNumber: 3,
        from: 'trader_client',
        to: 'market_service',
        label: 'Stream 3: CheckBalance (Unary Call xen kẽ)',
        sublabel: 'Một call khác chạy song song trên cùng kết nối',
        type: 'sync_call',
        latencyEstimate: '0.3ms',
        contract: {
          title: 'Multiplexed Independent Stream',
          protocol: 'gRPC Protobuf v3',
          schemaLang: 'protobuf',
          statusLine: 'Stream ID 3: HEADERS + DATA',
          schemaCode: `rpc GetBalance(AccountRequest) returns (AccountResponse);`,
          wirePayload: `[HEADERS: Stream ID 3, :path: /Account/GetBalance]\n[DATA: Stream ID 3, account_id: "acc_901"]`,
          decodedJson: JSON.stringify({
            account_id: 'acc_901'
          }, null, 2),
          architecturalNotes: [
            'SỨC MẠNH MULTIPLEXING: Stream ID 3 được truyền xen kẽ giữa các frame của Stream ID 1 mà không cần mở kết nối TCP mới.',
            'Không xảy ra hiện tượng Application-level Head-of-Line blocking.'
          ]
        }
      },
      {
        id: 'bidi_4',
        stepNumber: 4,
        from: 'market_service',
        to: 'trader_client',
        label: 'Stream 1: Quote Tick #2 (AAPL = $228.60)',
        sublabel: 'Server tiếp tục đẩy tick mới trên Stream 1',
        type: 'stream_data',
        latencyEstimate: '0.1ms',
        contract: {
          title: 'Continuous Tick Emission',
          protocol: 'gRPC Protobuf v3',
          schemaLang: 'protobuf',
          statusLine: 'Stream ID 1: DATA Frame',
          schemaCode: `// Quote tick stream continuation`,
          wirePayload: `[DATA: Stream ID 1, symbol: "AAPL", price: 228.60, volume: 168200]`,
          decodedJson: JSON.stringify({
            symbol: 'AAPL',
            price: 228.60,
            volume: 168200,
            timestamp_ns: 1730504902500
          }, null, 2),
          architecturalNotes: [
            'Cả hai tác vụ (stream cổ phiếu liên tục và query số dư tài khoản) diễn ra trơn tru trên 1 TCP connection.'
          ]
        }
      }
    ]
  },
  {
    id: 'grpc_deadline_propagation',
    topicId: 'grpc',
    title: '3. Deadline Exceeded & Lan truyền Error Trailers',
    badge: 'Senior Edge-Case',
    description: 'Khi một service hạ tầng bị nghẽn (slow database/third-party), context deadline được lan truyền qua gRPC Header `grpc-timeout`. Khi hết hạn, HTTP/2 Trailers trả về `grpc-status: 4 DEADLINE_EXCEEDED` lập tức.',
    architecturalGoal: 'Làm chủ cơ chế Fail-Fast, ngăn chặn hiện tượng Cascade Failure (sụp đổ dây chuyền) trong mạng lưới Microservices.',
    lifelines: [
      {
        id: 'api_gateway',
        label: 'API Gateway',
        sublabel: 'Ingress Point',
        role: 'Thiết lập Deadline 200ms',
        color: 'cyan',
        iconName: 'ShieldCheck',
        techStack: 'Go Gateway',
      },
      {
        id: 'order_service',
        label: 'Order Service',
        sublabel: 'Orchestrator',
        role: 'Tính toán remaining deadline',
        color: 'violet',
        iconName: 'Cpu',
        techStack: 'Go context.WithTimeout',
      },
      {
        id: 'payment_gateway',
        label: '3rd-Party Bank Partner',
        sublabel: 'Slow Upstream Dependency',
        role: 'Bị treo kết nối > 500ms',
        color: 'rose',
        iconName: 'AlertTriangle',
        techStack: 'External Banking API',
      },
    ],
    fragments: [
      {
        id: 'frag_deadline_alt',
        operator: 'ALT',
        guard: '[downstream > 150ms → hủy stream cục bộ]',
        elseGuard: '[propagate error trailer về Gateway]',
        fromStepIndex: 2,
        toStepIndex: 3,
        dividerAfterStepIndex: 2,
        lifelineIds: ['api_gateway', 'order_service', 'payment_gateway'],
      },
    ],
    messages: [
      {
        id: 'dl_1',
        stepNumber: 1,
        from: 'api_gateway',
        to: 'order_service',
        label: 'CreateOrder (grpc-timeout: 200m)',
        sublabel: 'Thiết lập ngân sách thời gian 200ms',
        type: 'sync_call',
        latencyEstimate: '0.4ms',
        contract: {
          title: 'gRPC Deadline Header Injection',
          protocol: 'gRPC Protobuf v3',
          schemaLang: 'protobuf',
          statusLine: 'Stream ID 7: HEADERS',
          schemaCode: `// Client Context with Timeout\nctx, cancel := context.WithTimeout(context.Background(), 200*time.Millisecond)\ndefer cancel()\nclient.CreateOrder(ctx, req)`,
          wirePayload: `[HEADERS: Stream ID 7]\n:path: /OrderService/CreateOrder\ncontent-type: application/grpc\ngrpc-timeout: 200m`,
          decodedJson: JSON.stringify({
            allocated_timeout_ms: 200,
            order_id: 'ord_timeout_test'
          }, null, 2),
          headers: {
            'grpc-timeout': '200m'
          },
          architecturalNotes: [
            'gRPC chuẩn hóa định dạng timeout: 200m = 200 milliseconds, 5S = 5 seconds.',
            'Order Service nhận request và tự động trích xuất deadline vào Go context.'
          ]
        }
      },
      {
        id: 'dl_2',
        stepNumber: 2,
        from: 'order_service',
        to: 'payment_gateway',
        label: 'ChargeCard (Remaining: 150m)',
        sublabel: 'Lan truyền deadline còn lại tới hạ tầng thanh toán',
        type: 'sync_call',
        latencyEstimate: '150ms (Tắc nghẽn)',
        contract: {
          title: 'Downstream Deadline Propagation',
          protocol: 'gRPC Protobuf v3',
          schemaLang: 'protobuf',
          statusLine: 'Stream ID 21: HEADERS',
          schemaCode: `// Forward Context\ngrpc-timeout: 150m (200ms ban đầu - 50ms xử lý tại Order)`,
          wirePayload: `[HEADERS: Stream ID 21]\n:path: /Payment/ChargeCard\ngrpc-timeout: 150m`,
          decodedJson: JSON.stringify({
            remaining_budget_ms: 150,
            card_token: 'tok_visa_4411'
          }, null, 2),
          architecturalNotes: [
            'Payment Gateway bị nghẽn mạng bên ngoài, xử lý kéo dài quá 150ms!',
            'Timer tại Order Service kích hoạt hết hạn (context.DeadlineExceeded).'
          ]
        }
      },
      {
        id: 'dl_3',
        stepNumber: 3,
        from: 'order_service',
        to: 'payment_gateway',
        label: 'RST_STREAM (Error: CANCEL)',
        sublabel: 'Order Service chủ động cắt đứt request treo',
        type: 'error_trailer',
        latencyEstimate: '0.1ms',
        contract: {
          title: 'HTTP/2 RST_STREAM Frame',
          protocol: 'HTTP/2 Framed',
          schemaLang: 'json',
          statusLine: 'RST_STREAM (0x8)',
          schemaCode: `// HTTP/2 Reset Stream\nFrame Type: 0x3 (RST_STREAM)\nStream ID: 21\nError Code: 0x8 (CANCEL)`,
          wirePayload: `[RST_STREAM: Stream ID 21, ErrorCode: 0x8 (CANCEL)]`,
          decodedJson: JSON.stringify({
            stream_id: 21,
            action: 'RESET_STREAM',
            error_code: 'CANCEL',
            reason: 'Local deadline timer triggered'
          }, null, 2),
          architecturalNotes: [
            'HTTP/2 cho phép gửi RST_STREAM để hủy 1 stream cụ thể mà KHÔNG làm đứt kết nối TCP dùng chung!',
            'Giải phóng ngay bộ nhớ worker goroutine tại Order Service.'
          ]
        }
      },
      {
        id: 'dl_4',
        stepNumber: 4,
        from: 'order_service',
        to: 'api_gateway',
        label: 'TRAILERS: grpc-status: 4 DEADLINE_EXCEEDED',
        sublabel: 'Trả về mã lỗi chuẩn và chi tiết',
        type: 'error_trailer',
        latencyEstimate: '0.3ms',
        contract: {
          title: 'gRPC Canonical Error Trailers',
          protocol: 'gRPC Protobuf v3',
          schemaLang: 'protobuf',
          statusLine: 'HTTP/2 TRAILERS (grpc-status: 4)',
          schemaCode: `// gRPC Status Code: 4 = DEADLINE_EXCEEDED\ngrpc-status: 4\ngrpc-message: context deadline exceeded in downstream payment gateway`,
          wirePayload: `[HEADERS: Stream ID 7, END_STREAM, END_HEADERS]\n:status: 200\ngrpc-status: 4\ngrpc-message: context deadline exceeded in downstream payment gateway`,
          decodedJson: JSON.stringify({
            grpc_code: 4,
            grpc_status: 'DEADLINE_EXCEEDED',
            message: 'context deadline exceeded in downstream payment gateway',
            upstream_dependency: 'PaymentService'
          }, null, 2),
          trailers: {
            'grpc-status': '4 (DEADLINE_EXCEEDED)',
            'grpc-message': 'context deadline exceeded in downstream payment gateway'
          },
          architecturalNotes: [
            'API Gateway nhận mã 4 và map sang HTTP 504 Gateway Timeout cho Client.',
            'Nhờ có Deadline Propagation, toàn bộ hệ thống thoát khỏi request treo trong đúng 200ms, không làm cháy Thread Pool.'
          ]
        }
      }
    ]
  }
];

export const sagaSequenceScenarios: SequenceScenario[] = [
  {
    id: 'saga_orchestrated_compensation',
    topicId: 'saga',
    title: '1. Orchestrated Saga & Giao dịch bù trừ (Compensating Flow)',
    badge: 'Nâng cao · Eventual Consistency',
    description: 'Khi bước trừ tồn kho thất bại, Saga Orchestrator tự động gửi lệnh bù trừ (Compensating Transaction) hoàn tiền cho khách hàng để đảm bảo tính nhất quán cuối cùng.',
    architecturalGoal: 'Hiểu cơ chế điều phối có trạng thái (State Machine) và chuỗi hoàn tác trong kiến trúc Saga phân tán.',
    lifelines: [
      {
        id: 'saga_orch',
        label: 'Saga Orchestrator',
        sublabel: 'Workflow Engine',
        role: 'Quản lý State Machine & Rollback',
        color: 'emerald',
        iconName: 'GitFork',
        techStack: 'Temporal / Go State Machine',
      },
      {
        id: 'payment_svc',
        label: 'Payment Service',
        sublabel: 'Account Ledger',
        role: 'Trừ tiền & Hoàn tiền',
        color: 'cyan',
        iconName: 'CreditCard',
        techStack: 'Postgres Ledger',
      },
      {
        id: 'inventory_svc',
        label: 'Inventory Service',
        sublabel: 'Warehouse Stock',
        role: 'Kiểm tra & Giữ hàng trong kho',
        color: 'rose',
        iconName: 'Boxes',
        techStack: 'Redis + Postgres',
      },
    ],
    fragments: [
      {
        id: 'frag_saga_alt',
        operator: 'ALT',
        guard: '[409 Out of Stock → kích hoạt bù trừ]',
        elseGuard: '[compensating transaction: RefundFunds]',
        fromStepIndex: 1,
        toStepIndex: 2,
        dividerAfterStepIndex: 1,
        lifelineIds: ['saga_orch', 'payment_svc', 'inventory_svc'],
      },
    ],
    messages: [
      {
        id: 'saga_1',
        stepNumber: 1,
        from: 'saga_orch',
        to: 'payment_svc',
        label: '1. DeductFunds($150)',
        sublabel: 'Trừ tiền tài khoản người dùng',
        type: 'sync_call',
        latencyEstimate: '8ms',
        contract: {
          title: 'Saga Step 1: Payment Command',
          protocol: 'JSON-REST',
          schemaLang: 'json',
          statusLine: '200 OK (Payment Authorized)',
          schemaCode: `POST /payments/deduct\n{\n  "saga_id": "saga_99182",\n  "user_id": 100,\n  "amount": 150\n}`,
          wirePayload: `{"saga_id":"saga_99182","user_id":100,"amount":150,"status":"CHARGED"}`,
          decodedJson: JSON.stringify({
            saga_id: 'saga_99182',
            charge_id: 'ch_44910',
            status: 'SUCCESS'
          }, null, 2),
          architecturalNotes: [
            'Bước 1 hoàn tất thành công. Orchestrator lưu checkpoint vào persistent log.'
          ]
        }
      },
      {
        id: 'saga_2',
        stepNumber: 2,
        from: 'saga_orch',
        to: 'inventory_svc',
        label: '2. ReserveStock(SKU-99, qty=1)',
        sublabel: 'Yêu cầu giữ hàng trong kho',
        type: 'sync_call',
        latencyEstimate: '6ms',
        contract: {
          title: 'Saga Step 2: Inventory Reservation',
          protocol: 'JSON-REST',
          schemaLang: 'json',
          statusLine: '409 Conflict (Out of Stock)',
          schemaCode: `POST /inventory/reserve\n{\n  "saga_id": "saga_99182",\n  "item_id": "SKU-99",\n  "qty": 1\n}`,
          wirePayload: `{"saga_id":"saga_99182","error":"OUT_OF_STOCK","available":0}`,
          decodedJson: JSON.stringify({
            saga_id: 'saga_99182',
            error: 'OUT_OF_STOCK',
            reason: 'Item depleted during checkout flash-sale'
          }, null, 2),
          architecturalNotes: [
            'Bước 2 thất bại! Vì đây là môi trường phân tán không có 2-Phase Commit phân tán khóa toàn bộ DB, Orchestrator phải thực thi Giao Dịch Bù Trừ (Compensating Transaction).'
          ]
        }
      },
      {
        id: 'saga_3',
        stepNumber: 3,
        from: 'saga_orch',
        to: 'payment_svc',
        label: '3. RefundFunds(ch_44910) [Compensate]',
        sublabel: 'Hoàn lại 150$ cho khách hàng',
        type: 'sync_call',
        latencyEstimate: '10ms',
        contract: {
          title: 'Compensating Transaction: Payment Refund',
          protocol: 'JSON-REST',
          schemaLang: 'json',
          statusLine: '200 OK (Refunded)',
          schemaCode: `POST /payments/refund\n{\n  "saga_id": "saga_99182",\n  "charge_id": "ch_44910",\n  "reason": "INVENTORY_OUT_OF_STOCK"\n}`,
          wirePayload: `{"saga_id":"saga_99182","refund_id":"ref_8820","status":"REFUNDED"}`,
          decodedJson: JSON.stringify({
            saga_id: 'saga_99182',
            refund_id: 'ref_8820',
            amount_refunded: 150,
            status: 'COMPENSATED'
          }, null, 2),
          architecturalNotes: [
            'Giao dịch bù trừ phải được thiết kế Idempotent (có thể chạy lại an toàn nếu có sự cố mạng).',
            'Saga hoàn tất ở trạng thái Failed gracefully, không gây lệch số dư tài khoản của khách hàng.'
          ]
        }
      }
    ]
  }
];

export const outboxSequenceScenarios: SequenceScenario[] = [
  {
    id: 'outbox_e2e_crash_recovery',
    topicId: 'outbox',
    title: '1. Atomic Outbox → SKIP LOCKED → JetStream → Consumer Inbox (kèm OPT Recovery)',
    badge: 'Decision 01–08 & 14',
    description:
      'Luồng đầy đủ từ Producer ACID commit, Polling Publisher claim ngắn và publish ngoài DB transaction kèm `Nats-Msg-Id`, cho đến Consumer ghi `processed_events` trước khi `AckExplicit`.',
    architecturalGoal:
      'Tách biệt rạch ròi 3 trạng thái: Outbox PUBLISHED (PubAck) ≠ Consumer ACK ≠ Business Completion, và đảm bảo không giữ DB transaction mở khi gọi mạng.',
    lifelines: [
      {
        id: 'api_pg',
        label: 'Producer & PG',
        sublabel: 'Biz + outbox_events',
        role: 'Commit nguyên tử trạng thái nghiệp vụ & Outbox',
        color: 'cyan',
        iconName: 'Database',
        techStack: 'PostgreSQL 16 ACID',
      },
      {
        id: 'publisher',
        label: 'Polling Publisher',
        sublabel: 'SKIP LOCKED + Lease',
        role: 'Claim ngắn, publish ngoài Tx & Fencing Token',
        color: 'amber',
        iconName: 'Cpu',
        techStack: 'Node.js / pg + nats.js',
      },
      {
        id: 'jetstream',
        label: 'NATS JetStream',
        sublabel: 'Stream ORDERS',
        role: 'Lưu bền sự kiện, dedup Nats-Msg-Id & Redelivery',
        color: 'violet',
        iconName: 'Network',
        techStack: 'NATS JetStream Raft',
      },
      {
        id: 'consumer',
        label: 'Consumer + Inbox',
        sublabel: 'processed_events DB',
        role: 'Idempotent Business Update & AckExplicit',
        color: 'emerald',
        iconName: 'Layers',
        techStack: 'Consumer + PostgreSQL',
      },
    ],
    fragments: [
      {
        id: 'frag_opt_reclaim',
        operator: 'OPT',
        guard: '[Publisher crash sau PubAck trước UPDATE → Reclaim & Dedup]',
        fromStepIndex: 3,
        toStepIndex: 3,
        lifelineIds: ['api_pg', 'publisher', 'jetstream'],
      },
    ],
    messages: [
      {
        id: 'ob_seq_1',
        stepNumber: 1,
        from: 'api_pg',
        to: 'api_pg',
        label: '1. BEGIN; INSERT order + outbox_events(NEW); COMMIT',
        sublabel: 'Atomic Producer Tx (0 network call)',
        type: 'internal_compute',
        latencyEstimate: '1.2ms',
        contract: {
          title: 'Atomic Business + Outbox Write (Decision 01 & 06)',
          protocol: 'PostgreSQL Wire',
          schemaLang: 'sql',
          statusLine: 'COMMIT (2 rows inserted atomically)',
          schemaCode: `BEGIN;\nINSERT INTO orders (id, status, version) VALUES ('ord_101', 'CREATED', 1);\nINSERT INTO outbox_events (event_id, aggregate_type, aggregate_id, aggregate_version, event_type, event_version, status)\nVALUES ('evt_991a', 'order', 'ord_101', 1, 'created', 1, 'NEW');\nCOMMIT;`,
          wirePayload: `Q\x00\x00\x00... BEGIN; INSERT orders; INSERT outbox_events; COMMIT;`,
          decodedJson: JSON.stringify(
            {
              event_id: 'evt_991a',
              aggregate_type: 'order',
              aggregate_id: 'ord_101',
              aggregate_version: 1,
              event_version: 1,
              status: 'NEW',
            },
            null,
            2
          ),
          architecturalNotes: [
            'Triệt tiêu Dual-Write: nếu rollback, cả bản ghi nghiệp vụ và Outbox đều không tồn tại.',
            'Phân biệt 3 định danh: `event_id` (identity), `aggregate_version` (thứ tự state), `event_version` (schema version).',
          ],
        },
      },
      {
        id: 'ob_seq_2',
        stepNumber: 2,
        from: 'publisher',
        to: 'api_pg',
        label: '2. Claim Head-of-Line (SKIP LOCKED · Lease 30s · gen=1)',
        sublabel: 'Short Tx — COMMIT trước khi gọi NATS',
        type: 'sync_call',
        latencyEstimate: '1.5ms',
        contract: {
          title: 'Lease-Based Claiming + Fencing Token (Decision 08)',
          protocol: 'PostgreSQL Wire',
          schemaLang: 'sql',
          statusLine: 'UPDATE 1 RETURNING * (TX COMMITTED)',
          schemaCode: `UPDATE outbox_events\nSET status = 'PROCESSING', locked_by = 'pub-01',\n    locked_until = NOW() + INTERVAL '30s',\n    claim_generation = claim_generation + 1\nWHERE id IN (SELECT id FROM ... FOR UPDATE SKIP LOCKED LIMIT 50)\nRETURNING *; -- COMMIT NGAY!`,
          wirePayload: `SKIP LOCKED CLAIM -> evt_991a (locked_by=pub-01, claim_generation=1)`,
          decodedJson: JSON.stringify(
            {
              claimed_event_id: 'evt_991a',
              locked_by: 'pub-01',
              lease_ttl_sec: 30,
              claim_generation: 1,
              db_tx_open_during_publish: false,
            },
            null,
            2
          ),
          architecturalNotes: [
            'Transaction claim phải commit ngay để trả connection về PostgreSQL pool trước khi gọi NATS.',
            '`claim_generation` đóng vai trò Fencing Token chặn stale publisher ghi đè trạng thái sau này.',
          ],
        },
      },
      {
        id: 'ob_seq_3',
        stepNumber: 3,
        from: 'publisher',
        to: 'jetstream',
        label: '3. HPUB events.order.order.created [Nats-Msg-Id: evt_991a]',
        sublabel: 'Publish ngoài DB Tx → nhận PubAck',
        type: 'sync_call',
        latencyEstimate: '2.1ms',
        contract: {
          title: 'NATS JetStream Publish + PubAck (Decision 05 & 13)',
          protocol: 'NATS JetStream',
          schemaLang: 'json',
          statusLine: '+OK PubAck (stream=ORDERS, seq=41802)',
          headers: {
            'Nats-Msg-Id': 'evt_991a',
            'X-Event-Version': '1',
            'X-Aggregate-Version': '1',
          },
          schemaCode: `Subject: events.<domain>.<aggregate>.<event-type>\n-> events.order.order.created`,
          wirePayload: `HPUB events.order.order.created 74 162\r\nNATS/1.0\r\nNats-Msg-Id: evt_991a\r\nX-Aggregate-Version: 1\r\n\r\n{"event_id":"evt_991a","order_id":"ord_101","total_cents":15000}\r\n--> {"stream":"ORDERS","seq":41802,"duplicate":false}`,
          decodedJson: JSON.stringify(
            {
              stream: 'ORDERS',
              subject: 'events.order.order.created',
              seq: 41802,
              nats_msg_id: 'evt_991a',
              duplicate: false,
            },
            null,
            2
          ),
          architecturalNotes: [
            'Payload theo chuẩn Hybrid Event (Decision 12): tự đủ dữ liệu cốt lõi, immutable, hạn chế PII.',
            '`PubAck` xác nhận JetStream đã lưu bền — chưa đồng nghĩa Consumer đã xử lý xong.',
          ],
        },
      },
      {
        id: 'ob_seq_4',
        stepNumber: 4,
        from: 'publisher',
        to: 'api_pg',
        label: '4. UPDATE status=PUBLISHED WHERE claim_generation=1',
        sublabel: 'Nếu crash trước bước này → Reclaim & Nats-Msg-Id dedup',
        type: 'sync_call',
        latencyEstimate: '0.9ms',
        contract: {
          title: 'Fenced PUBLISHED Update & Crash Recovery (Decision 08)',
          protocol: 'PostgreSQL Wire',
          schemaLang: 'sql',
          statusLine: 'UPDATE 1 (Fencing Token matched)',
          schemaCode: `UPDATE outbox_events\nSET status = 'PUBLISHED', published_at = NOW(), locked_by = NULL, locked_until = NULL\nWHERE id = $1 AND locked_by = 'pub-01' AND claim_generation = 1;`,
          wirePayload: `UPDATE outbox_events SET status='PUBLISHED' WHERE claim_generation=1 -> 1 row`,
          decodedJson: JSON.stringify(
            {
              outbox_status: 'PUBLISHED',
              fencing_gen_checked: 1,
              if_crashed_before_update: 'Lease expires -> Publisher-2 reclaims (gen=2) -> duplicate publish safe via Nats-Msg-Id + Inbox',
            },
            null,
            2
          ),
          architecturalNotes: [
            'Nếu Publisher-1 bị stall quá Lease và Publisher-2 đã nâng `claim_generation=2`, lệnh UPDATE của Publisher-1 trả `0 rows`.',
            'Outbox `PUBLISHED` chỉ hoàn tất vòng đời phát tin; dọn dẹp dữ liệu sẽ chạy bằng Time Partition Drop riêng (Decision 19).',
          ],
        },
      },
      {
        id: 'ob_seq_5',
        stepNumber: 5,
        from: 'jetstream',
        to: 'consumer',
        label: '5. Deliver seq=41802 → Atomic Inbox + Biz Commit',
        sublabel: 'INSERT processed_events ON CONFLICT DO NOTHING',
        type: 'async_push',
        latencyEstimate: '3.4ms',
        contract: {
          title: 'Atomic Consumer Inbox + Business Mutation (Decision 05 & 14)',
          protocol: 'PostgreSQL Wire',
          schemaLang: 'sql',
          statusLine: 'COMMIT (Inbox + Business updated atomically)',
          schemaCode: `BEGIN;\nINSERT INTO processed_events(event_id, processed_at)\nVALUES ('evt_991a', NOW()) ON CONFLICT (event_id) DO NOTHING;\n-- Nếu rowCount = 1 mới chạy nghiệp vụ:\nUPDATE inventory_allocations SET reserved = reserved + 1 WHERE order_id = 'ord_101';\nCOMMIT;`,
          wirePayload: `HMSG events.order.order.created 1 $JS.ACK.ORDERS.CON_INV.1.41802 74 162 ...`,
          decodedJson: JSON.stringify(
            {
              inbox_inserted: true,
              event_id: 'evt_991a',
              business_committed: true,
              ack_sent_before_commit: false,
            },
            null,
            2
          ),
          architecturalNotes: [
            'Nếu Consumer crash sau `COMMIT` nhưng trước `ACK`, JetStream sẽ redeliver và bảng `processed_events` chặn tuyệt đối side-effect lần 2.',
            'Inbox retention phải khớp tối thiểu với Supported Replay Horizon (Decision 18).',
          ],
        },
      },
      {
        id: 'ob_seq_6',
        stepNumber: 6,
        from: 'consumer',
        to: 'jetstream',
        label: '6. +ACK ($JS.ACK.ORDERS.CON_INV.1.41802)',
        sublabel: 'AckExplicit CHỈ gửi sau khi DB COMMIT',
        type: 'sync_reply',
        latencyEstimate: '0.6ms',
        contract: {
          title: 'Post-Commit AckExplicit (Decision 14)',
          protocol: 'NATS JetStream',
          schemaLang: 'json',
          statusLine: '+ACK Confirmed',
          schemaCode: `msg.ack(); // Explicit ACK only after PostgreSQL COMMIT succeeds`,
          wirePayload: `PUB $JS.ACK.ORDERS.CON_INV.1.41802.1732641000.0 4\r\n+ACK\r\n`,
          decodedJson: JSON.stringify(
            {
              ack_type: 'AckExplicit',
              stream_seq: 41802,
              business_completion: true,
            },
            null,
            2
          ),
          architecturalNotes: [
            'Hoàn tất đủ 3 mốc: Outbox PUBLISHED → Business DB Commit → Consumer ACK.',
          ],
        },
      },
    ],
  },
  {
    id: 'outbox_ordering_quarantine_seq',
    topicId: 'outbox',
    title: '2. Sequence Gap Detection (NakWithDelay) & Durable Quarantine trước Term()',
    badge: 'Decision 10 & 15 · Senior',
    description:
      'Phân loại lỗi ở tầng Consumer: phát hiện thiếu `aggregate_version` phải `NakWithDelay` không bỏ qua ngầm; gặp Poison Event (lỗi schema/permanent) bắt buộc ghi Durable Quarantine trước khi `Term()`.',
    architecturalGoal:
      'Hiểu rõ JetStream không tự đảm bảo aggregate ordering và `Term()` không tự đưa message vào DLQ.',
    lifelines: [
      {
        id: 'jetstream',
        label: 'NATS JetStream',
        sublabel: 'AckExplicit Delivery',
        role: 'Quản lý redelivery, AckWait & Term',
        color: 'violet',
        iconName: 'Network',
        techStack: 'NATS JetStream',
      },
      {
        id: 'consumer',
        label: 'Partitioned Consumer',
        sublabel: 'Key: (agg_type, agg_id)',
        role: 'Kiểm tra sequence & phân loại lỗi ứng dụng',
        color: 'cyan',
        iconName: 'Server',
        techStack: 'Consumer Worker',
      },
      {
        id: 'quarantine_db',
        label: 'Quarantine & State DB',
        sublabel: 'event_quarantine',
        role: 'Lưu bền Poison Event & Audit Replay',
        color: 'rose',
        iconName: 'Database',
        techStack: 'PostgreSQL',
      },
    ],
    fragments: [
      {
        id: 'frag_alt_errors',
        operator: 'ALT',
        guard: '[Sequence Gap: received v3 > expected v2]',
        elseGuard: '[Permanent / Invalid Schema → Poison Event]',
        fromStepIndex: 1,
        toStepIndex: 4,
        dividerAfterStepIndex: 1,
        lifelineIds: ['jetstream', 'consumer', 'quarantine_db'],
      },
    ],
    messages: [
      {
        id: 'ob_err_1',
        stepNumber: 1,
        from: 'jetstream',
        to: 'consumer',
        label: '1. Deliver event (agg=ord_101, version=3)',
        sublabel: 'Redelivery có thể đến lệch thứ tự',
        type: 'async_push',
        latencyEstimate: '1.1ms',
        contract: {
          title: 'Out-of-Order Message Arrival',
          protocol: 'NATS JetStream',
          schemaLang: 'json',
          statusLine: 'DELIVERED (seq=41812)',
          schemaCode: `{"event_id":"evt_993c","aggregate_id":"ord_101","aggregate_version":3}`,
          wirePayload: `HMSG events.order.order.shipped ... {"aggregate_version":3}`,
          decodedJson: JSON.stringify(
            { aggregate_id: 'ord_101', received_version: 3, local_last_version: 1 },
            null,
            2
          ),
          architecturalNotes: [
            'JetStream không tự đảm bảo application-level ordering khi có concurrent publisher hoặc redelivery.',
          ],
        },
      },
      {
        id: 'ob_err_2',
        stepNumber: 2,
        from: 'consumer',
        to: 'jetstream',
        label: '2. -NAK {"delay": 2000ms} (Chờ v2, không bỏ qua gap)',
        sublabel: 'NakWithDelay · Decision 10D',
        type: 'sync_reply',
        latencyEstimate: '0.7ms',
        contract: {
          title: 'Sequence Gap Handling via NakWithDelay',
          protocol: 'NATS JetStream',
          schemaLang: 'json',
          statusLine: '-NAK with 2s backoff delay',
          schemaCode: `if (envelope.aggregate_version > expectedVersion) {\n  msg.nak(2000); // Chờ version bị thiếu, không apply out-of-order\n}`,
          wirePayload: `PUB $JS.ACK.ORDERS.CON_INV.1.41812 28\r\n-NAK {"delay":2000000000}\r\n`,
          decodedJson: JSON.stringify(
            { action: 'NakWithDelay', delay_ms: 2000, reason: 'SEQUENCE_GAP_EXPECTED_V2' },
            null,
            2
          ),
          architecturalNotes: [
            'Principle #11: Không bao giờ âm thầm bỏ qua sequence gap hoặc áp dụng trạng thái ngược thứ tự.',
          ],
        },
      },
      {
        id: 'ob_err_3',
        stepNumber: 3,
        from: 'jetstream',
        to: 'consumer',
        label: '3. Deliver Poison Event (INVALID_SCHEMA · seq=41815)',
        sublabel: 'Lỗi vĩnh viễn — retry 100 lần vẫn fail',
        type: 'error_trailer',
        latencyEstimate: '1.0ms',
        contract: {
          title: 'Permanent / Schema Error Classification',
          protocol: 'NATS JetStream',
          schemaLang: 'json',
          statusLine: 'INVALID_SCHEMA detected',
          schemaCode: `{"event_id": null, "payload": "corrupted_json_missing_aggregate_id"}`,
          wirePayload: `HMSG events.order.order.created ... {"event_id":null,"broken":true}`,
          decodedJson: JSON.stringify(
            { error_class: 'INVALID_SCHEMA', retryable: false, stream_seq: 41815 },
            null,
            2
          ),
          architecturalNotes: [
            'Decision 07 & 15: Lỗi Permanent / Invalid Schema không được retry vô hạn vì sẽ block đầu chuỗi của aggregate.',
          ],
        },
      },
      {
        id: 'ob_err_4',
        stepNumber: 4,
        from: 'consumer',
        to: 'quarantine_db',
        label: '4. INSERT event_quarantine ON CONFLICT DO NOTHING',
        sublabel: 'Durable & Idempotent Quarantine TRƯỚC Term()',
        type: 'sync_call',
        latencyEstimate: '1.8ms',
        contract: {
          title: 'Durable Idempotent Quarantine Write (Decision 15)',
          protocol: 'PostgreSQL Wire',
          schemaLang: 'sql',
          statusLine: 'INSERT 1 (Quarantined with Audit Metadata)',
          schemaCode: `INSERT INTO event_quarantine(subject, stream_seq, error_class, raw_payload)\nVALUES ('events.order.order.created', 41815, 'INVALID_SCHEMA', $1)\nON CONFLICT (subject, stream_seq) DO NOTHING;`,
          wirePayload: `INSERT INTO event_quarantine (seq=41815, error_class='INVALID_SCHEMA')`,
          decodedJson: JSON.stringify(
            { stream_seq: 41815, quarantined: true, idempotent_key: 'subject+stream_seq' },
            null,
            2
          ),
          architecturalNotes: [
            'Nếu Consumer crash sau khi ghi Quarantine nhưng trước `Term()`, lần redeliver sau gặp `ON CONFLICT DO NOTHING` nên không tạo bản ghi quarantine trùng.',
          ],
        },
      },
      {
        id: 'ob_err_5',
        stepNumber: 5,
        from: 'consumer',
        to: 'jetstream',
        label: '5. +TERM (Dừng redelivery sau khi đã lưu Quarantine)',
        sublabel: 'Unblock Consumer & bắn Alert vận hành',
        type: 'error_trailer',
        latencyEstimate: '0.6ms',
        contract: {
          title: 'JetStream Terminate After Durable Quarantine',
          protocol: 'NATS JetStream',
          schemaLang: 'json',
          statusLine: '+TERM Confirmed (Operator Alert Sent)',
          schemaCode: `msg.term(); // Chỉ gọi SAU KHI Quarantine đã commit bền vững!`,
          wirePayload: `PUB $JS.ACK.ORDERS.CON_INV.1.41815 5\r\n+TERM\r\n`,
          decodedJson: JSON.stringify(
            { action: 'TERM', dlq_persisted_before_term: true, replayable_after_fix: true },
            null,
            2
          ),
          architecturalNotes: [
            '`Term()` không tự đẩy sang DLQ; nhờ bước 4 đã lưu Quarantine bền vững nên kỹ sư có thể kiểm tra lỗi, sửa schema và Replay có kiểm soát.',
          ],
        },
      },
    ],
  },
];

export function getSequenceScenariosByTopic(topicId: string): SequenceScenario[] {
  switch (topicId) {
    case 'caching':
      return cachingSequenceScenarios;
    case 'grpc':
      return grpcSequenceScenarios;
    case 'saga':
      return sagaSequenceScenarios;
    case 'outbox':
      return outboxSequenceScenarios;
    default:
      return cachingSequenceScenarios;
  }
}
