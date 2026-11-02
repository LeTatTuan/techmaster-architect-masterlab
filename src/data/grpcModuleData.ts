/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FullTopicData } from '../types/architecture';

export const grpcTopicData: FullTopicData = {
  id: 'grpc',
  name: 'Kiến trúc gRPC: Mạng Nội bộ (VPC) vs. Mạng Công cộng Ngoài Internet',
  tagline: 'Phân luồng nhị phân Protobuf & HTTP/2 cho Microservices nội bộ kết hợp Edge Gateway Ingress',
  summary: 'Làm chủ ranh giới kiến trúc giữa các client ngoài internet công cộng (REST/JSON & gRPC-Web) và mạng lưới microservices nội bộ tốc độ cao tận dụng HTTP/2 Binary Framing và Protocol Buffers.',

  nodes: [
    {
      id: 'external_client',
      kind: 'client',
      label: 'Client Web / Mobile Bên Ngoài',
      sublabel: 'Internet công cộng (Trình duyệt / React Native)',
      x: 16,
      y: 48,
      iconName: 'Globe',
      status: 'idle',
      memoryData: {
        'vung_mang': 'Public Internet (Chưa tin cậy)',
        'giao_thuc': 'HTTPS / JSON / gRPC-Web',
        'chuan_ma_hoa': 'TLS_AES_128_GCM_SHA256',
      },
      stats: [
        { label: 'RTT tới Edge', value: '38ms' },
        { label: 'TCP Conns Client', value: '1' },
      ],
    },
    {
      id: 'envoy_gateway',
      kind: 'gateway',
      label: 'API Gateway / Envoy Proxy',
      sublabel: 'Cổng Ingress biên & Chuyển đổi giao thức',
      x: 48,
      y: 48,
      iconName: 'ShieldCheck',
      status: 'idle',
      memoryData: {
        'vai_tro': 'TLS Termination + gRPC Transcoding',
        'bo_loc_active': 'grpc_web, cors, jwt_auth',
        'pool_grpc_noi_bo': 'Kết nối TCP/HTTP2 giữ ấm sẵn',
      },
      stats: [
        { label: 'Thông lượng', value: '18.4k rps' },
        { label: 'Độ trễ Transcode', value: '0.4ms' },
      ],
    },
    {
      id: 'order_service',
      kind: 'internal_service',
      label: 'Dịch vụ Đơn hàng (Service A)',
      sublabel: 'VPC Nội bộ / Mesh dịch vụ riêng',
      x: 82,
      y: 24,
      iconName: 'Cpu',
      status: 'idle',
      memoryData: {
        'runtime': 'Go 1.23 + Protobuf v3',
        'giao_thuc_noi_bo': 'Pure HTTP/2 gRPC (h2c)',
        'tuan_tu_hoa': 'Binary Protocol Buffers',
      },
      stats: [
        { label: 'Độ trễ', value: '1.2ms' },
        { label: 'Stream ID', value: '#104' },
      ],
    },
    {
      id: 'inventory_service',
      kind: 'internal_service',
      label: 'Dịch vụ Tồn kho (Service B)',
      sublabel: 'Hệ thống Streaming dữ liệu thông lượng cao',
      x: 82,
      y: 72,
      iconName: 'Workflow',
      status: 'idle',
      memoryData: {
        'runtime': 'Rust / tonic gRPC',
        'tinh_nang': 'Bidirectional Stream / mTLS',
        'bo_nho_dem': 'Zero-Copy Protobuf bytes',
      },
      stats: [
        { label: 'Active Streams', value: '42' },
        { label: 'Nén dữ liệu', value: 'gzip / snappy' },
      ],
    },
  ],

  connections: [
    {
      id: 'conn_ext_envoy',
      from: 'external_client',
      to: 'envoy_gateway',
      label: 'Internet công cộng: HTTPS / REST hoặc gRPC-Web (TLS)',
      protocol: 'HTTPS/REST',
      bidirectional: true,
    },
    {
      id: 'conn_envoy_order',
      from: 'envoy_gateway',
      to: 'order_service',
      label: 'VPC Nội bộ: Kênh gRPC ghép kênh qua HTTP/2 (Multiplexed)',
      protocol: 'HTTP/2 gRPC',
      bidirectional: true,
    },
    {
      id: 'conn_order_inventory',
      from: 'order_service',
      to: 'inventory_service',
      label: 'Nội bộ Đông-Tây: Luồng gRPC hai chiều (Bi-directional Stream)',
      protocol: 'HTTP/2 gRPC',
      bidirectional: true,
    },
  ],

  scenarios: [
    {
      id: 'external_to_internal_transcoding',
      name: 'Chuyển đổi giao thức tại Envoy Gateway (Envoy Edge Transcoding)',
      badge: 'Cổng biên Ingress',
      difficulty: 'Cơ bản',
      description: 'Khám phá cách trình duyệt gửi JSON hoặc gRPC-Web, và Envoy Gateway tự động biên dịch sang nhị phân Protobuf siêu nhỏ gọn trên các luồng HTTP/2 nội bộ.',
      steps: [
        {
          stepNumber: 1,
          title: 'Bước 1: Trình duyệt gửi request REST hoặc gRPC-Web',
          description: 'Trình duyệt gửi POST /api/v1/orders với payload JSON. Lưu ý: JavaScript trong trình duyệt không thể can thiệp sâu vào HTTP/2 binary framing hay đọc Trailer headers bằng Fetch API.',
          activeNodes: ['external_client', 'envoy_gateway'],
          activeConnections: ['conn_ext_envoy'],
          packets: [
            {
              id: 'pkt_ext_call',
              from: 'external_client',
              to: 'envoy_gateway',
              label: 'POST /v1/orders {items:[42]} (JSON: 320 bytes)',
              payload: 'POST /v1/orders HTTP/1.1\nHost: api.masterhub.tech\nContent-Type: application/json\n\n{"customerId":"c_99","items":[{"id":"sku_1","qty":2}]}',
              type: 'request',
              color: '#06b6d4',
            },
          ],
          nodeUpdates: {
            external_client: {
              status: 'active',
            },
            envoy_gateway: {
              status: 'processing',
              memoryData: {
                'ingress_request': 'Đã nhận JSON trên cổng công cộng 443',
              },
            },
          },
          inspector: {
            title: 'Tiếp nhận request tại biên mạng (JSON / HTTP)',
            protocol: 'HTTP/1.1 hoặc HTTP/2 qua Public TLS',
            direction: 'Trình duyệt Web (Mạng ISP) -> Envoy Ingress Gateway',
            rawWireFrame: `POST /v1/orders HTTP/1.1\nHost: api.masterhub.tech\nContent-Type: application/json\nContent-Length: 54\n\n{"customerId":"c_99","items":[{"id":"sku_1","qty":2}]}`,
            decodedView: `Loại dữ liệu: Chuỗi văn bản UTF-8 JSON (54 bytes body + 266 bytes headers)\nBảo mật: Giải mã chứng chỉ TLS tại cổng biên (TLS Termination).`,
            keyArchitecturalInsight: 'Internet công cộng đòi hỏi giao thức dễ tương thích (HTTP/REST), dễ đi qua firewall mạng và lập trình viên có thể đọc/debug được dễ dàng.',
            codeContract: {
              language: 'typescript',
              filename: 'client-api.ts',
              code: `// Trình duyệt gửi gọi API thông thường
const res = await fetch('https://api.masterhub.tech/v1/orders', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ customerId: 'c_99', items: [{ id: 'sku_1', qty: 2 }] })
});`,
            },
          },
        },
        {
          stepNumber: 2,
          title: 'Bước 2: Envoy chuyển đổi sang Protobuf & Ghép luồng Multiplexing',
          description: 'Envoy thẩm định JWT token, nén cấu trúc JSON thành nhị phân Protobuf chỉ còn 18 bytes, gán vào một Stream ID trong kết nối HTTP/2 nội bộ giữ sẵn.',
          activeNodes: ['envoy_gateway', 'order_service'],
          activeConnections: ['conn_envoy_order'],
          packets: [
            {
              id: 'pkt_grpc_wire',
              from: 'envoy_gateway',
              to: 'order_service',
              label: 'HTTP/2 HEADERS + DATA (Protobuf: 18 bytes)',
              payload: 'HEADERS: :path=/order.OrderService/CreateOrder, te=trailers, content-type=application/grpc\nDATA: [Flags:0x00][Len:18][0A 04 63 5F 39 39 12 0A 08 01 10 02]',
              type: 'request',
              color: '#8b5cf6',
            },
          ],
          nodeUpdates: {
            envoy_gateway: {
              status: 'success',
              memoryData: {
                'ty_le_tiet_kiem': '54 bytes JSON -> 18 bytes Protobuf (Giảm tới 66%!)',
                'stream_cap_phat': 'HTTP/2 Stream ID #105',
              },
            },
            order_service: {
              status: 'processing',
              memoryData: {
                'active_rpc': 'Đang thực thi RPC CreateOrder',
              },
            },
          },
          inspector: {
            title: 'Khung truyền gRPC nội bộ qua HTTP/2 (Binary Framing)',
            protocol: 'HTTP/2 Binary Framing + Protocol Buffers v3',
            direction: 'Envoy Gateway -> Dịch vụ Đơn hàng (VPC Nội bộ)',
            rawWireFrame: `:method: POST\n:scheme: http\n:path: /order.OrderService/CreateOrder\ncontent-type: application/grpc\nte: trailers\n\n[5-byte gRPC prefix: 00 00 00 00 12]\n[18-byte binary protobuf payload]`,
            decodedView: `Thông điệp Protobuf: CreateOrderRequest {\n  customer_id: "c_99"\n  items: [{ id: "sku_1", quantity: 2 }]\n}\nKích thước wire: 18 bytes (thay vì 54 bytes như JSON)\nTốc độ giải mã: Nhanh gấp ~8 lần so với JSON.parse()`,
            keyArchitecturalInsight: 'Các microservice nội bộ loại bỏ hoàn toàn gánh nặng parse JSON. Protobuf giải mã nhị phân trực tiếp ánh xạ vào struct bộ nhớ mà không cần bóc tách chuỗi.',
            codeContract: {
              language: 'protobuf',
              filename: 'order.proto',
              code: `syntax = "proto3";
package order;

service OrderService {
  rpc CreateOrder (CreateOrderRequest) returns (CreateOrderResponse);
}

message CreateOrderRequest {
  string customer_id = 1;
  repeated OrderItem items = 2;
}

message OrderItem {
  string id = 1;
  int32 quantity = 2;
}`,
            },
          },
        },
        {
          stepNumber: 3,
          title: 'Bước 3: Gọi luồng Streaming nội bộ Đông-Tây (East-West)',
          description: 'Dịch vụ Đơn hàng gọi sang Dịch vụ Tồn kho qua gRPC Stream để khóa hàng. Cả hai giao tiếp qua một kết nối TCP duy nhất tái sử dụng liên tục.',
          activeNodes: ['order_service', 'inventory_service'],
          activeConnections: ['conn_order_inventory'],
          packets: [
            {
              id: 'pkt_stream_call',
              from: 'order_service',
              to: 'inventory_service',
              label: 'StreamReserveStock (Stream ID #7)',
              payload: 'STREAM DATA: [LockStock SKU:sku_1 Qty:2]',
              type: 'stream',
              color: '#10b981',
            },
          ],
          nodeUpdates: {
            inventory_service: {
              status: 'success',
              memoryData: {
                'trang_thai_kho': 'ĐÃ KHÓA: SKU sku_1 (Số lượng 2)',
              },
            },
            order_service: {
              status: 'success',
              memoryData: {
                'trang_thai_don': 'XÁC NHẬN: Đơn hàng #ORD-8812',
              },
            },
          },
          inspector: {
            title: 'Luồng truyền nội bộ giữa các microservice (East-West)',
            protocol: 'HTTP/2 Bidirectional Stream',
            direction: 'Order Service <-> Inventory Service',
            rawWireFrame: `HTTP/2 Stream #7:\nFrame 1: HEADERS\nFrame 2: DATA (12 bytes binary)\nFrame 3: HEADERS (grpc-status: 0)`,
            decodedView: `Kết quả: grpc-status = 0 (OK)\nĐộ trễ round-trip trong mạng VPC: 0.8ms\nKết nối: Tái sử dụng socket TCP có sẵn, không tốn thời gian bắt tay TCP Handshake!`,
            keyArchitecturalInsight: 'Trong mạng lưới microservice, kỹ thuật ghép kênh HTTP/2 Multiplexing cho phép hàng trăm lệnh RPC chạy đồng thời trên 1 socket TCP, xóa bỏ hoàn toàn hiện tượng cạn kiệt socket mạng.',
          },
        },
        {
          stepNumber: 4,
          title: 'Bước 4: Trả kết quả kèm gRPC Trailers về Client',
          description: 'Dịch vụ Đơn hàng trả về mã grpc-status: 0 trong Trailer headers. Envoy ánh xạ mã này thành HTTP 201 Created JSON trả về cho trình duyệt.',
          activeNodes: ['order_service', 'envoy_gateway', 'external_client'],
          activeConnections: ['conn_envoy_order', 'conn_ext_envoy'],
          packets: [
            {
              id: 'pkt_resp_envoy',
              from: 'order_service',
              to: 'envoy_gateway',
              label: 'gRPC Trailers: grpc-status: 0 (OK)',
              payload: 'HEADERS: :status=200\nDATA: [OrderCreated binary]\nTRAILERS: grpc-status=0, grpc-message=""',
              type: 'response',
              color: '#10b981',
            },
            {
              id: 'pkt_resp_browser',
              from: 'envoy_gateway',
              to: 'external_client',
              label: 'HTTP/1.1 201 Created {orderId:"ORD-8812"}',
              payload: 'HTTP/1.1 201 Created\nContent-Type: application/json\n\n{"orderId":"ORD-8812","status":"CONFIRMED"}',
              type: 'response',
              color: '#06b6d4',
            },
          ],
          nodeUpdates: {
            external_client: {
              status: 'success',
              memoryData: {
                'phan_hoi_cuoi': 'Đơn hàng #ORD-8812 tạo thành công (201)',
              },
            },
          },
          inspector: {
            title: 'Ánh xạ gRPC Trailers sang HTTP Status Code',
            protocol: 'gRPC Trailer Resolution',
            direction: 'Internal gRPC -> Envoy -> External HTTP Response',
            rawWireFrame: `Nội bộ: grpc-status: 0 -> Bên ngoài: HTTP 201 Created`,
            decodedView: `Quy tắc chuyển đổi Trailer:\n- grpc-status: 0 (OK) -> HTTP 200 / 201\n- grpc-status: 5 (NOT_FOUND) -> HTTP 404\n- grpc-status: 16 (UNAUTHENTICATED) -> HTTP 401\n- grpc-status: 7 (PERMISSION_DENIED) -> HTTP 403`,
            keyArchitecturalInsight: 'Lưu ý rằng gRPC truyền mã trạng thái trong khung TRAILER ở cuối luồng thay vì Header mở đầu. Trình duyệt web thông thường không đọc được Trailer, đây chính là lý do Gateway trung gian như Envoy là bắt buộc!',
          },
        },
      ],
    },
    {
      id: 'grpc_streaming_modes',
      name: '4 Chế độ Streaming trong gRPC (Streaming Modes)',
      badge: 'Làm chủ giao thức',
      difficulty: 'Nâng cao',
      description: 'Khám phá 4 chế độ: Unary (Request-Response cổ điển), Server Streaming (truyền dữ liệu thời gian thực), Client Streaming (upload file) và Bidirectional Streaming (giao tiếp hai chiều).',
      steps: [
        {
          stepNumber: 1,
          title: 'Chế độ 1: Unary RPC (Giao tiếp một - một)',
          description: 'Gửi 1 request, nhận đúng 1 response dạng nhị phân Protobuf bọc trong khung HTTP/2.',
          activeNodes: ['order_service', 'inventory_service'],
          activeConnections: ['conn_order_inventory'],
          packets: [
            {
              id: 'pkt_unary_req',
              from: 'order_service',
              to: 'inventory_service',
              label: 'Unary: GetItemDetails(sku_1)',
              payload: 'RPC GetItemDetails (1 request vào, 1 response ra)',
              type: 'request',
              color: '#06b6d4',
            },
          ],
          inspector: {
            title: 'Mô hình gRPC Unary',
            protocol: 'Unary Call (1:1)',
            direction: 'Client -> Server',
            rawWireFrame: `rpc GetItemDetails (ItemRequest) returns (ItemResponse);`,
            decodedView: `Đặc tính:\n- 1 Request, 1 Response\n- Toàn bộ payload được buffer hoàn tất trước khi thực thi\n- Lựa chọn mặc định cho 85% các cuộc gọi microservice`,
            keyArchitecturalInsight: 'Unary RPC mang lại cảm giác lập trình hàm đồng bộ quen thuộc nhưng hưởng trọn ưu thế nén Protobuf và tái sử dụng kết nối mạng.',
          },
        },
        {
          stepNumber: 2,
          title: 'Chế độ 2: Server Streaming (Truyền dòng dữ liệu liên tục)',
          description: 'Client gửi 1 request; Server trả về liên tục một dòng dữ liệu (Stream) trên luồng HTTP/2 đang mở.',
          activeNodes: ['inventory_service', 'order_service'],
          activeConnections: ['conn_order_inventory'],
          packets: [
            {
              id: 'pkt_server_stream',
              from: 'inventory_service',
              to: 'order_service',
              label: 'Dòng dữ liệu chunk 1..N (Cập nhật tồn kho liên tục)',
              payload: 'STREAM DATA CHUNKS: [Tồn=99] -> [Tồn=98] -> [Tồn=95]',
              type: 'stream',
              color: '#8b5cf6',
            },
          ],
          inspector: {
            title: 'Mô hình gRPC Server Streaming',
            protocol: 'Server Streaming (1:N)',
            direction: 'Server -> Client (Đẩy dữ liệu liên tục)',
            rawWireFrame: `rpc WatchStock (StockRequest) returns (stream StockUpdate);`,
            decodedView: `Các trường hợp ứng dụng tiêu biểu:\n- Bảng giá chứng khoán thời gian thực\n- Đọc log hệ thống theo thời gian thực (tail -f)\n- Bắn từng token của mô hình AI LLM nội bộ qua cụm GPU`,
            keyArchitecturalInsight: 'Server streaming gửi nhiều thông điệp trong cùng 1 chuỗi DATA frame của HTTP/2 mà không cần cài đặt thêm WebSockets hay cơ chế Polling tốn tài nguyên.',
          },
        },
      ],
    },
  ],

  evolution: {
    coreProblemStatement: 'JSON truyền qua HTTP/1.1 rất tuyệt vời cho trình duyệt web, nhưng lại là thảm họa cho các cụm microservices nội bộ. Việc giải mã chuỗi văn bản ngốn tới 15-25% CPU máy chủ, kích thước gói tin bị phình to do lặp lại các tên trường chuỗi, và giới hạn số kết nối TCP gây nghẽn cổ chai nghiêm trọng khi tải cao.',
    historicalPainPoints: [
      {
        era: '1998 - 2005',
        technology: 'SOAP / XML qua HTTP (WSDL)',
        criticalLimitation: 'Kích thước gói tin XML quá cồng kềnh, cấu trúc namespace phức tạp, việc biên dịch schema cứng nhắc và hiệu năng xử lý rất kém.',
      },
      {
        era: '2005 - 2015',
        technology: 'REST qua HTTP/1.1 sử dụng JSON',
        criticalLimitation: 'Dễ đọc với con người, nhưng các key chuỗi lặp đi lặp lại gây lãng phí 60-80% băng thông. Trình duyệt bị giới hạn (tối đa 6 socket TCP cho mỗi host) gây nghẽn luồng (Head-of-line blocking). Thiếu hợp đồng kiểu dữ liệu chặt chẽ giữa các đội ngũ phát triển.',
      },
      {
        era: '2015 - 2018',
        technology: 'GraphQL qua HTTP',
        criticalLimitation: 'Giải quyết được vấn đề thừa/thiếu dữ liệu cho ứng dụng di động, nhưng việc phân tích và thẩm định cây truy vấn GraphQL AST ở mỗi request ngốn rất nhiều CPU backend và làm mất khả năng cache ở tầng HTTP.',
      },
      {
        era: '2015 - Nay',
        technology: 'gRPC (HTTP/2 + Protobuf) kết hợp Envoy Edge Gateway',
        criticalLimitation: 'Chuẩn mực kiến trúc hiện đại: Mã hóa nhị phân Protobuf thu nhỏ kích thước dữ liệu tối đa, cơ chế ghép kênh HTTP/2 trên một socket duy nhất xóa bỏ cạn kiệt socket, và proxy cổng biên (Envoy) giúp kết nối trình duyệt mượt mà.',
      },
    ],
    whyItMattersNow: 'Lưu lượng mạng giữa các microservice nội bộ (Đông-Tây) lớn gấp 50 đến 100 lần lưu lượng người dùng bên ngoài (Bắc-Nam). Việc giảm kích thước gói tin và tải CPU giải mã giúp tiết kiệm hàng triệu USD chi phí hạ tầng điện toán đám mây.',
    comparisonMatrix: {
      dimensions: [
        'Định dạng tuần tự hóa (Serialization)',
        'Tầng vận chuyển (Transport Layer)',
        'Ghép kênh (Multiplexing)',
        'Hỗ trợ Streaming',
        'Tương thích trình duyệt',
      ],
      solutions: [
        {
          name: 'REST / JSON',
          values: ['Văn bản (UTF-8 JSON)', 'HTTP/1.1 hoặc HTTP/2', 'Hạn chế (Nghẽn trên HTTP/1)', 'Không (Chỉ có Request/Response)', 'Hỗ trợ tự nhiên (Mọi trình duyệt)'],
          verdict: 'Phù hợp nhất cho Public API đối ngoại và tích hợp với bên thứ ba.',
        },
        {
          name: 'GraphQL',
          values: ['Văn bản (Phản hồi JSON)', 'HTTP/1.1 hoặc HTTP/2', 'HTTP tiêu chuẩn', 'Subscriptions (Cần WebSockets)', 'Hỗ trợ tự nhiên qua SDK'],
          verdict: 'Rất tốt cho màn hình ứng dụng frontend phức tạp cần tổng hợp dữ liệu từ nhiều nguồn.',
        },
        {
          name: 'WebSockets',
          values: ['Văn bản hoặc Nhị phân', 'Nâng cấp kết nối TCP WebSocket', 'Tự chia khung tầng ứng dụng', 'Hai chiều toàn phần (Full Duplex)', 'Hỗ trợ sẵn trên trình duyệt'],
          verdict: 'Lý tưởng cho game và chat thời gian thực, nhưng thiếu hợp đồng kiểu dữ liệu và định tuyến RPC.',
        },
        {
          name: 'gRPC + Protobuf',
          isRecommended: true,
          values: ['Nhị phân (Protocol Buffers)', 'Khung nhị phân HTTP/2', 'Toàn diện (1 Socket chạy hàng ngàn RPC)', 'Unary, Server, Client, Hai chiều', 'Cần qua Envoy / gRPC-Web'],
          verdict: 'Tiêu chuẩn vàng không thể thay thế cho giao tiếp giữa các microservices nội bộ.',
        },
      ],
    },
  },

  caseStudies: [
    {
      id: 'netflix_ipc_grpc',
      title: 'Netflix IPC: Cắt giảm 68% băng thông truyền tải giữa các microservice trong VPC',
      companyOrDomain: 'Nền tảng Truyền phát Video & Cloud',
      scaleMetric: 'Hơn 2.500 Microservices xử lý >5 tỷ lệnh RPC mỗi ngày',
      problem: 'Các dịch vụ nội bộ từng giao tiếp qua JSON trên HTTP. Việc parse chuỗi JSON chiếm mất 18% CPU trên toàn cụm máy chủ EC2, và việc lặp lại các trường JSON đã làm phình to chi phí truyền dữ liệu liên vùng (cross-AZ data transfer) của AWS lên tới hàng triệu đô mỗi năm.',
      architecturalSolution: 'Chuyển đổi toàn bộ tầng giao tiếp microservice nội bộ sang gRPC với Protocol Buffers v3. Triển khai Envoy làm sidecar proxy để cân bằng tải ở tầng Layer 7 và ngắt mạch (Circuit Breaking) tự động.',
      beforeAfterMetrics: [
        { metric: 'Băng thông truyền tải qua các Availability Zone', before: '14.2 TB/ngày', after: '4.5 TB/ngày (-68.3%)' },
        { metric: 'Tỷ lệ CPU hao phí để parse dữ liệu', before: '19.4%', after: '2.8% (-85.5%)' },
        { metric: 'Độ trễ trung bình của các cuộc gọi RPC', before: '4.1ms', after: '1.2ms (-70.7%)' },
      ],
      keyLessonsLearned: [
        'Quy chuẩn phiên bản schema chặt chẽ trong file .proto ngăn chặn tình trạng phá vỡ hợp đồng dữ liệu giữa các nhóm kỹ thuật độc lập.',
        'Bắt buộc phải có cân bằng tải ở tầng Layer 7 (như Envoy); các bộ cân bằng tải Layer 4 truyền thống sẽ đẩy toàn bộ traffic vào duy nhất một pod do kết nối HTTP/2 kéo dài.',
      ],
    },
    {
      id: 'uber_driver_dispatch',
      title: 'Hệ thống điều phối xe Uber: Truyền tọa độ tài xế thời gian thực qua Bi-directional Stream',
      companyOrDomain: 'Gọi xe công nghệ & Logistics thời gian thực',
      scaleMetric: '5.000.000 luồng truyền tọa độ tài xế đồng thời',
      problem: 'Ứng dụng tài xế liên tục gửi tọa độ GPS và nhận đề xuất cuốc xe. Việc dùng HTTP Polling hoặc WebSocket dạng văn bản làm quá tải sóng 3G/4G và gây tụt pin điện thoại tài xế rất nhanh.',
      architecturalSolution: 'Thiết kế đường ống gRPC Streaming hai chiều. Ứng dụng di động kết nối tới Edge Envoy Gateway qua gRPC trên nền HTTP/2. Gateway thẩm định token và ghép các tọa độ GPS vào các luồng stream duy nhất chạy đến cụm điều phối Go nội bộ.',
      beforeAfterMetrics: [
        { metric: 'Dung lượng data 4G tiêu hao mỗi giờ lái xe', before: '14.5 MB', after: '2.1 MB (-85.5%)' },
        { metric: 'Tỷ lệ hao pin trên điện thoại tài xế', before: '18% / giờ', after: '9% / giờ (-50%)' },
        { metric: 'Độ trễ nhận lời mời cuốc xe mới', before: '1.400ms (Polling)', after: '85ms (Bi-di push)' },
      ],
      keyLessonsLearned: [
        'Mã hóa nhị phân Protobuf giúp giảm thời gian chip 4G phải thức giấc phát sóng (Radio wake-up time), từ đó tiết kiệm pin vượt trội.',
        'Sử dụng gRPC KeepAlive pings định kỳ để ngăn chặn tường lửa NAT của các nhà mạng viễn thông tự ý ngắt socket đang chờ.',
      ],
    },
  ],

  glossary: [
    {
      id: 'protobuf_varint',
      term: 'Protocol Buffers (Protobuf)',
      category: 'Protocol',
      shortDefinition: 'Cơ chế tuần tự hóa dữ liệu nhị phân độc lập ngôn ngữ và nền tảng, mã hóa dựa trên thẻ số (Tag-based encoding).',
      deepExplanation: 'Thay vì truyền các chuỗi khóa như "customer_id", Protobuf biên dịch các trường thành các thẻ số nguyên nhỏ (Tag, ví dụ: 1). Các giá trị số sử dụng chuẩn nén Varint biến thiên (Zig-zag encoding), giúp các số nguyên nhỏ chỉ tốn đúng 1 byte trên đường truyền.',
      commonPitfall: 'Thay đổi số thứ tự (Tag) của một trường đã có trong file .proto; hành động này sẽ phá vỡ hoàn toàn tính tương thích ngược với các client phiên bản cũ.',
      codeSnippet: `syntax = "proto3";\nmessage User { int64 id = 1; string name = 2; }`,
    },
    {
      id: 'http2_multiplexing',
      term: 'Ghép kênh HTTP/2 (HTTP/2 Stream Multiplexing)',
      category: 'Protocol',
      shortDefinition: 'Khả năng truyền song song nhiều luồng request/response độc lập trên một kết nối TCP duy nhất.',
      deepExplanation: 'Trong HTTP/1.1, một kết nối TCP chỉ có thể xử lý một request tại một thời điểm. HTTP/2 chia nhỏ thông điệp thành các khung nhị phân (Binary Frames) có gắn mã Stream ID, cho phép đan xen các gói tin trên cùng một kết nối mà không bị chặn lẫn nhau.',
      commonPitfall: 'Lầm tưởng ghép kênh giải quyết mọi vấn đề mạng: nếu tầng mạng hệ điều hành làm rơi 1 gói tin TCP, toàn bộ các luồng con trên kết nối đó vẫn phải tạm dừng chờ truyền lại (vấn đề này được giải quyết triệt để trong HTTP/3 QUIC).',
    },
    {
      id: 'grpc_web',
      term: 'gRPC-Web',
      category: 'Pattern',
      shortDefinition: 'Thư viện JavaScript và đặc tả truyền tin cho phép trình duyệt giao tiếp với dịch vụ gRPC backend thông qua proxy trung gian (Envoy).',
      deepExplanation: 'Các API fetch() và XMLHttpRequest trên trình duyệt không cho phép can thiệp trực tiếp vào khung nhị phân HTTP/2 hay đọc Trailer headers. gRPC-Web đóng gói các trailer này vào thân HTTP hoặc chuỗi base64 để trình duyệt xử lý được.',
      commonPitfall: 'Cố gắng gọi trực tiếp server gRPC thuần từ ứng dụng React trên trình duyệt mà không dựng proxy dịch ngược Envoy gRPC-Web phía trước.',
    },
    {
      id: 'grpc_trailers',
      term: 'gRPC Trailers',
      category: 'Protocol',
      shortDefinition: 'Các header HTTP/2 được gửi SAU KHI các khung dữ liệu (DATA frames) đã truyền xong nhằm truyền tải mã lỗi và trạng thái RPC cuối cùng.',
      deepExplanation: 'Vì một cuộc gọi streaming RPC có thể bị lỗi ở giữa chừng sau khi đã gửi đi thành công một số gói dữ liệu, gRPC không thể báo trạng thái trong Header ban đầu. Thay vào đó, nó gửi "grpc-status" và "grpc-message" trong các khung Trailer ở cuối cùng.',
      commonPitfall: 'Chỉ kiểm tra mã HTTP 200 OK của request rồi vội kết luận RPC thành công; kết quả nghiệp vụ thực sự nằm ở trường "grpc-status: 0" bên trong Trailers.',
    },
    {
      id: 'l4_vs_l7_lb',
      term: 'Cân bằng tải L4 vs L7 (L4 vs L7 Load Balancing)',
      category: 'Anti-Pattern',
      shortDefinition: 'Sự khác biệt cốt tử giữa cân bằng tải kết nối TCP (Layer 4) và cân bằng tải từng luồng RPC độc lập (Layer 7).',
      deepExplanation: 'Vì gRPC tái sử dụng 1 kết nối TCP lâu dài, bộ cân bằng tải L4 (như AWS NLB) chỉ điều hướng lúc bắt tay TCP ban đầu và đẩy 100% các lệnh RPC sau đó vào cùng một máy chủ backend. Muốn phân tải đều từng RPC, BẮT BUỘC phải dùng proxy Layer 7 (như Envoy) hoặc Client-Side Load Balancing.',
      commonPitfall: 'Đặt dịch vụ gRPC microservice sau một bộ cân bằng tải TCP L4 và thắc mắc tại sao chỉ có đúng 1 pod bị quá tải 100% trong khi các pod còn lại ngồi chơi.',
    },
  ],

  roadmap: [
    {
      levelNumber: 1,
      levelName: 'Level 1: Nền tảng - Cú pháp Protobuf & Unary RPCs',
      targetRole: 'Junior / Mid-Level Backend Engineer',
      badge: 'Level 1',
      objectives: [
        'Viết định nghĩa file .proto chuẩn xác với các kiểu dữ liệu vô hướng, repeated fields và enum.',
        'Sinh mã nguồn client và server tự động bằng công cụ protoc hoặc Buf CLI.',
        'Xây dựng các hàm xử lý Unary RPC (Request-Response) cơ bản bằng Go hoặc Node.js.',
      ],
      interviewChallenge: {
        question: 'Tại sao tuyệt đối không được phép đổi số thứ tự (Tag) của một trường đã tồn tại trong file .proto?',
        seniorAnswerKey: 'Vì Protobuf không truyền tên trường trên mạng mà chỉ truyền số thứ tự thẻ (Tag) dưới dạng byte Varint. Nếu đổi Tag 1 từ "id" thành "email", các client phiên bản cũ khi nhận dữ liệu sẽ cố nhồi chuỗi email vào biến số nguyên id, gây lỗi hỏng dữ liệu ngầm (silent data corruption) cực kỳ nguy hiểm.',
      },
    },
    {
      levelNumber: 2,
      levelName: 'Level 2: Thực chiến Production - Streaming, Interceptors & Mã lỗi',
      targetRole: 'Senior Backend Engineer',
      badge: 'Level 2',
      objectives: [
        'Xây dựng thành thạo các hàm xử lý Server Streaming và Bidirectional Streaming.',
        'Thiết kế gRPC Interceptors tái sử dụng cho việc theo dõi phân tán (OpenTelemetry Tracing) và xác thực JWT.',
        'Ánh xạ mã lỗi chuẩn mực sử dụng mã trạng thái chính quy của gRPC (OK, NOT_FOUND, PERMISSION_DENIED).',
      ],
      interviewChallenge: {
        question: 'Cơ chế thời hạn hủy bỏ (gRPC Deadlines) ngăn chặn sự cố sập dây chuyền (Cascading Outage) giữa các microservice như thế nào?',
        seniorAnswerKey: 'Khi request đi vào hệ thống, một thời hạn Deadline (ví dụ: 500ms) được đính kèm. Khi Service A gọi Service B rồi Service B gọi tiếp Service C, quỹ thời gian còn lại được truyền qua header "grpc-timeout". Nếu đã trôi qua 480ms, Service C sẽ lập tức hủy bỏ tác vụ với mã DEADLINE_EXCEEDED thay vì tiếp tục tính toán vô ích cho một request mà người dùng đã bấm hủy.',
      },
    },
    {
      levelNumber: 3,
      levelName: 'Level 3: Chịu tải cao - Envoy Ingress, gRPC-Web & Transcoding',
      targetRole: 'Lead / Staff Architect',
      badge: 'Level 3',
      objectives: [
        'Cấu hình bộ lọc grpc_json_transcoder trên Envoy Proxy để cung cấp song song endpoint REST/JSON và gRPC.',
        'Thiết lập cầu nối gRPC-Web và xử lý các cấu hình CORS cho ứng dụng web trên trình duyệt.',
        'Tối ưu chu kỳ KeepAlive pings và quản lý nhóm kết nối (Connection Pooling).',
      ],
      interviewChallenge: {
        question: 'Tại sao mã JavaScript nguyên bản trên trình duyệt web không thể tự thực hiện cuộc gọi gRPC tiêu chuẩn?',
        seniorAnswerKey: 'Vì các API mạng trên trình duyệt (fetch/XHR) không cho phép lập trình viên tiếp cận các header kết thúc luồng (HTTP/2 Trailers) - nơi gRPC gửi mã trạng thái grpc-status. Thêm vào đó, trình duyệt không cho phép can thiệp trực tiếp vào việc dựng các khung nhị phân (Binary Framing) của HTTP/2.',
      },
    },
    {
      levelNumber: 4,
      levelName: 'Level 4: Kiến trúc sư Principal - Service Mesh, Cân bằng tải L7 & Zero-Downtime',
      targetRole: 'Principal Systems Architect',
      badge: 'Level 4',
      objectives: [
        'Thiết kế lưới dịch vụ Istio/Linkerd mTLS với cơ chế tự động xoay vòng chứng chỉ bảo mật hai chiều.',
        'Cấu hình xả kết nối (Connection Draining) và xử lý frame GOAWAY khi cập nhật phiên bản mới (Rolling Deployment) trên Kubernetes.',
        'Thiết kế cân bằng tải phía client (Client-side LB) và chuyển vùng dự phòng thông qua giao thức xDS.',
      ],
      interviewChallenge: {
        question: 'Khi triển khai pod mới trong Kubernetes, làm thế nào để tránh làm đứt các luồng gRPC stream đang xử lý dở trên các pod cũ bị hủy?',
        seniorAnswerKey: 'Khi nhận tín hiệu SIGTERM, server gRPC trên pod cũ phải lập tức gửi một frame HTTP/2 GOAWAY chứa Stream ID cuối cùng vừa nhận. Frame này báo cho các client biết rằng không được gửi thêm RPC mới vào socket này nữa, đồng thời cho phép các luồng cũ đang chạy dở có khoảng thời gian 30 giây để hoàn tất xử lý một cách an toàn.',
      },
    },
  ],

  codeLab: [
    {
      id: 'proto_definition',
      title: 'Định nghĩa Protocol Buffer thực chiến (.proto)',
      language: 'protobuf',
      filename: 'ecommerce.proto',
      description: 'Hợp đồng kiểu dữ liệu nghiêm ngặt cho việc đặt hàng và luồng cập nhật trạng thái đơn hàng thời gian thực.',
      code: `syntax = "proto3";

package commerce.v1;

option go_package = "github.com/masterhub/commerce/v1;commercev1";

service OrderService {
  // Unary RPC: Tạo đơn hàng tiêu chuẩn (1 request, 1 response)
  rpc CreateOrder(CreateOrderRequest) returns (CreateOrderResponse);

  // Server Streaming: Theo dõi hành trình đơn hàng theo thời gian thực
  rpc TrackOrder(TrackOrderRequest) returns (stream OrderStatusUpdate);
}

message OrderItem {
  string sku_id = 1;
  int32 quantity = 2;
  int64 price_cents = 3;
}

message CreateOrderRequest {
  string customer_id = 1;
  repeated OrderItem items = 2;
  string idempotency_key = 3;
}

message CreateOrderResponse {
  string order_id = 1;
  string status = 2;
  int64 total_cents = 3;
  int64 created_at = 4;
}

message TrackOrderRequest {
  string order_id = 1;
}

message OrderStatusUpdate {
  string order_id = 1;
  string current_state = 2; // Ví dụ: "ĐANG CHUẨN BỊ", "ĐANG GIAO", "ĐÃ GIAO"
  string driver_location = 3;
  int64 timestamp = 4;
}`,
    },
    {
      id: 'envoy_transcoding',
      title: 'Cấu hình Transcoding trên Envoy Proxy (YAML)',
      language: 'yaml',
      filename: 'envoy.yaml',
      description: 'Tự động dịch các request REST/JSON từ bên ngoài thành các lệnh gọi nhị phân gRPC nội bộ.',
      code: `static_resources:
  listeners:
  - name: listener_ingress
    address:
      socket_address: { address: 0.0.0.0, port_value: 8080 }
    filter_chains:
    - filters:
      - name: envoy.filters.network.http_connection_manager
        typed_config:
          "@type": type.googleapis.com/envoy.extensions.filters.network.http_connection_manager.v3.HttpConnectionManager
          stat_prefix: ingress_http
          route_config:
            name: local_route
            virtual_hosts:
            - name: local_service
              domains: ["*"]
              routes:
              - match: { prefix: "/" }
                route: { cluster: internal_grpc_service }
          http_filters:
          # Bộ lọc chuyển đổi tự động giữa REST/JSON <-> gRPC Protobuf
          - name: envoy.filters.http.grpc_json_transcoder
            typed_config:
              "@type": type.googleapis.com/envoy.extensions.filters.http.grpc_json_transcoder.v3.GrpcJsonTranscoder
              proto_descriptor: "/etc/envoy/proto.pb"
              services: ["commerce.v1.OrderService"]
              print_options:
                add_whitespace: true
                always_print_primitive_fields: true
          - name: envoy.filters.http.router
            typed_config:
              "@type": type.googleapis.com/envoy.extensions.filters.http.router.v3.Router

  clusters:
  - name: internal_grpc_service
    type: LOGICAL_DNS
    dns_lookup_family: V4_ONLY
    # Ép buộc sử dụng ghép kênh HTTP/2 trên socket nội bộ
    typed_extension_protocol_options:
      envoy.extensions.upstreams.http.v3.HttpProtocolOptions:
        "@type": type.googleapis.com/envoy.extensions.upstreams.http.v3.HttpProtocolOptions
        explicit_http_config:
          http2_protocol_options: {}
    load_assignment:
      cluster_name: internal_grpc_service
      endpoints:
      - lb_endpoints:
        - endpoint:
            address:
              socket_address:
                address: order-service.internal.vpc
                port_value: 50051`,
    },
  ],

  quizzes: [
    {
      id: 'quiz_grpc_1',
      question: 'Tại sao bộ cân bằng tải Layer 4 (TCP Load Balancer) không thể phân bổ đều lưu lượng giữa các pod replica của một dịch vụ gRPC?',
      scenarioContext: 'Đội ngũ hạ tầng cấu hình một client Go gRPC kết nối tới bộ cân bằng tải mạng AWS NLB đặt trước 4 pod Kubernetes. Kết quả: 1 pod chạy 100% CPU trong khi 3 pod còn lại hoàn toàn không có tải.',
      options: [
        {
          id: 'opt_1',
          text: 'Vì gRPC duy trì một kết nối TCP/HTTP2 lâu dài duy nhất. Bộ cân bằng tải L4 chỉ điều hướng lúc bắt tay TCP một lần, dẫn đến toàn bộ các luồng RPC sau đó đều đổ dồn vào đúng 1 pod đó.',
          isCorrect: true,
          explanation: 'Chính xác! Ở tầng Layer 4, bộ cân bằng tải chỉ thấy kết nối TCP chứ không nhìn thấy từng luồng HTTP/2 bên trong. Do gRPC giữ kết nối TCP mở vĩnh viễn, toàn bộ các request RPC tiếp theo đi theo đường ống đó vào đúng pod ban đầu. Muốn phân tải đều, bắt buộc phải dùng proxy Layer 7 (như Envoy) hoặc Client-side Load Balancing.',
        },
        {
          id: 'opt_2',
          text: 'Vì định dạng nhị phân Protobuf không thể đọc được bởi card mạng của máy chủ Linux.',
          isCorrect: false,
          explanation: 'Sai. Card mạng định tuyến các gói tin mà không quan tâm đến nội dung bên trong payload.',
        },
        {
          id: 'opt_3',
          text: 'Vì gRPC bắt buộc phải chạy trên giao thức UDP thay vì TCP.',
          isCorrect: false,
          explanation: 'Sai. gRPC tiêu chuẩn chạy trên HTTP/2, và HTTP/2 hoạt động trên nền TCP.',
        },
      ],
    },
    {
      id: 'quiz_grpc_2',
      question: 'Các mã trạng thái của gRPC (như grpc-status: 0 cho OK, 5 cho NOT_FOUND) được truyền ở đâu trong giao thức mạng HTTP/2?',
      scenarioContext: 'Một lập trình viên cố gắng đọc response.headers.get("grpc-status") trong câu gọi Fetch và chỉ nhận về giá trị null.',
      options: [
        {
          id: 'opt_1',
          text: 'Nằm trong các khung HTTP/2 TRAILER được gửi ở tận cùng của luồng truyền sau khi tất cả các khung dữ liệu DATA đã gửi xong.',
          isCorrect: true,
          explanation: 'Chính xác! Vì một lệnh RPC có thể truyền nhiều gói tin (streaming) và bị lỗi ở giữa chừng, mã trạng thái không thể xác định ở các header mở đầu. gRPC gửi mã trạng thái trong khung Trailer ở cuối cùng sau khi toàn bộ dữ liệu nghiệp vụ đã được truyền tải.',
        },
        {
          id: 'opt_2',
          text: 'Nằm trong tham số truy vấn trên thanh địa chỉ URL (?status=0).',
          isCorrect: false,
          explanation: 'Sai! gRPC không sử dụng query parameter để truyền mã trạng thái trả về.',
        },
        {
          id: 'opt_3',
          text: 'Nằm bên trong chứng chỉ bảo mật của quá trình bắt tay TLS.',
          isCorrect: false,
          explanation: 'Sai! Quá trình bắt tay TLS diễn ra trước khi có bất kỳ khung truyền HTTP nào.',
        },
      ],
    },
    {
      id: 'quiz_grpc_3',
      question: 'Trách nhiệm kiến trúc trọng yếu nhất của một Edge API Gateway (Envoy) khi làm cầu nối giữa Internet và mạng lưới gRPC nội bộ là gì?',
      scenarioContext: 'Thiết kế kiến trúc cổng vào Ingress cho hàng triệu thiết bị di động và web kết nối vào 50 microservices nội bộ.',
      options: [
        {
          id: 'opt_1',
          text: 'Giải mã TLS công cộng, thẩm định token đăng nhập và chuyển đổi (transcode) định dạng JSON/gRPC-Web thành các khung nhị phân HTTP/2 Protobuf tốc độ cao.',
          isCorrect: true,
          explanation: 'Chính xác! Edge Gateway đóng vai trò lá chắn bảo vệ mạng nội bộ khỏi internet công cộng, quản trị chứng chỉ TLS, giới hạn tốc độ và chuyển đổi giao thức thân thiện với trình duyệt (REST/JSON) thành nhị phân gRPC tối ưu cho mạng nội bộ.',
        },
        {
          id: 'opt_2',
          text: 'Nén toàn bộ các bảng dữ liệu database thành các file định dạng nén zip.',
          isCorrect: false,
          explanation: 'Sai! API Gateway quản lý định tuyến mạng, không làm nhiệm vụ nén file cơ sở dữ liệu.',
        },
        {
          id: 'opt_3',
          text: 'Chuyển đổi toàn bộ lưu lượng mạng TCP thành sóng phát thanh Bluetooth.',
          isCorrect: false,
          explanation: 'Sai! Bluetooth là giao thức không dây khoảng cách gần, không liên quan đến kiến trúc cloud.',
        },
      ],
    },
  ],

  mentalModel: {
    id: 'grpc_network_topology_mental_model',
    topicTitle: 'Kiến trúc gRPC: Mạng Nội bộ (VPC) vs. Mạng Ngoài Internet',
    mattPocockPrinciple: 'Bên Ngoài dành cho Client Đa dạng; Nội bộ dành cho Dịch vụ Đồng nhất Hiệu năng cao',
    oneSentenceTruth: 'gRPC mang lại thông lượng gấp 7-10 lần và độ trễ cực thấp trong mạng microservice nội bộ nhờ ghép kênh HTTP/2 và Protobuf, trong khi Edge Gateway tạo ra mặt tiền REST/JSON thân thiện đáp ứng các client đa dạng ngoài internet.',
    invariants: [
      'Quy tắc 1: Trình duyệt web không thể gọi gRPC nguyên bản trực tiếp vì JavaScript trên trình duyệt không thể tạo khung nhị phân HTTP/2 tùy ý hoặc đọc Trailer headers.',
      'Quy tắc 2: Kênh gRPC nội bộ tái sử dụng duy nhất một kết nối TCP bền vững cho hàng trăm cuộc gọi đồng thời, loại bỏ chi phí bắt tay TCP Handshake.',
      'Quy tắc 3: Trạng thái gRPC được truyền tải qua HTTP/2 TRAILERS ở cuối luồng (grpc-status: 0..16), chứ không nằm ở HTTP header mở đầu.',
    ],
    typeSnippet: {
      filename: 'grpc-status-contract.ts',
      code: `// Chuẩn Matt Pocock: Định nghĩa Mã Trạng thái & Ranh giới Mạng gRPC
export enum GrpcStatusCode {
  OK = 0,
  CANCELLED = 1,
  UNKNOWN = 2,
  INVALID_ARGUMENT = 3,
  DEADLINE_EXCEEDED = 4,
  NOT_FOUND = 5,
  ALREADY_EXISTS = 6,
  PERMISSION_DENIED = 7,
  RESOURCE_EXHAUSTED = 8,
  UNAUTHENTICATED = 16,
}

export type GrpcNetworkZone = 
  | {
      zone: 'EXTERNAL_PUBLIC';
      transport: 'HTTPS / TLS 1.3';
      serialization: 'JSON' | 'gRPC-Web';
      ingressProxy: 'Envoy / Traefik / NGINX';
    }
  | {
      zone: 'INTERNAL_PRIVATE_VPC';
      transport: 'HTTP/2 Cleartext (h2c) hoặc mTLS';
      serialization: 'Protobuf (Nhị phân)';
      multiplexing: 'Một Socket TCP duy nhất gắn Stream IDs';
    };`,
    },
    seniorTradeOffs: {
      pros: [
        'Hợp đồng kiểu dữ liệu nghiêm ngặt nhờ trình biên dịch .proto giúp xóa bỏ hoàn toàn hiện tượng lệch kiểu giữa client và server.',
        'Mã hóa nhị phân thu nhỏ kích thước dữ liệu từ 60-80% so với định dạng JSON.',
        'Tích hợp sẵn khả năng Streaming, thiết lập thời hạn hủy lệnh (Deadlines) và lan truyền tín hiệu hủy (Cancellation Propagation).',
      ],
      cons: [
        'Không thể xem và debug trực tiếp bằng các công cụ đơn giản như curl hay Network tab của trình duyệt nếu thiếu proxy hoặc grpcurl.',
        'Bắt buộc phải có giải pháp cân bằng tải tầng Layer 7 (như Envoy/k8s gRPC LB) vì các bộ cân bằng tải L4 bị ghìm vào một kết nối TCP duy nhất.',
        'Đòi hỏi thêm tầng chuyển đổi gRPC-Web proxy khi phục vụ người dùng trên trình duyệt web.',
      ],
      whenToUse: 'Hệ thống giao tiếp nội bộ lưu lượng lớn giữa các microservices (Lưu lượng Đông-Tây), các mesh dịch vụ, truyền dữ liệu viễn trắc (telemetry) thời gian thực và các hệ thống phân tán quy mô lớn.',
    },
  },
};
