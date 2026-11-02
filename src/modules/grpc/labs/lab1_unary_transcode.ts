/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LabItem } from '../../../types/architecture';

export const grpcLab1: LabItem = {
  id: 'lab1_unary_transcode',
  title: 'Lab 1: Envoy Edge Transcoding & Giao Diện Protobuf',
  difficulty: 'Cơ bản',
  badge: 'Lab 01',
  estimatedTime: '20 phút',
  overview: 'Cầu nối giữa trình duyệt Web công khai và mạng lưới Microservices nội bộ: Cung cấp endpoint REST/JSON thân thiện ở tầng biên (Edge), trong khi Envoy tự động chuyển đổi gói tin sang dạng nhị phân Protocol Buffers qua kênh nội bộ HTTP/2 tốc độ cao.',
  objectives: [
    'Định nghĩa hợp đồng dữ liệu chuẩn Protobuf v3 và giao diện RPC Service.',
    'Cấu hình Envoy Reverse Proxy tích hợp bộ lọc grpc_json_transcoder.',
    'Quan sát mức độ thu gọn payload trên đường truyền và loại bỏ chi phí xử lý CPU của JSON.parse.',
  ],
  files: [
    {
      filename: 'order_service.proto',
      language: 'protobuf',
      annotations: [
        { line: 5, note: 'Annotation google.api.http ánh xạ URL REST vào phương thức gRPC.' },
        { line: 15, note: 'Các field tag gọn nhẹ (1, 2) thay thế hoàn toàn chuỗi string key cồng kềnh của JSON.' },
      ],
      code: `syntax = "proto3";

package order.v1;

service OrderService {
  rpc CreateOrder (CreateOrderRequest) returns (CreateOrderResponse);
}

message CreateOrderRequest {
  string customer_id = 1;
  repeated OrderItem items = 2;
  int64 total_cents = 3;
}

message OrderItem {
  string sku = 1;
  int32 quantity = 2;
}

message CreateOrderResponse {
  string order_id = 1;
  string status = 2;
  int64 created_at = 3;
}`,
    },
    {
      filename: 'envoy_transcoder.yaml',
      language: 'yaml',
      annotations: [
        { line: 12, note: 'Filter grpc_json_transcoder tự động giải mã JSON thành định dạng nhị phân Protobuf.' },
        { line: 25, note: 'Bắt buộc kích hoạt HTTP/2 Multiplexing trên kết nối nội bộ hướng tới upstream cluster.' },
      ],
      code: `static_resources:
  listeners:
  - name: edge_ingress
    address:
      socket_address: { address: 0.0.0.0, port_value: 8080 }
    filter_chains:
    - filters:
      - name: envoy.filters.network.http_connection_manager
        typed_config:
          "@type": type.googleapis.com/envoy.extensions.filters.network.http_connection_manager.v3.HttpConnectionManager
          stat_prefix: ingress_http
          http_filters:
          - name: envoy.filters.http.grpc_json_transcoder
            typed_config:
              "@type": type.googleapis.com/envoy.extensions.filters.http.grpc_json_transcoder.v3.GrpcJsonTranscoder
              proto_descriptor: "/etc/envoy/order_service.pb"
              services: ["order.v1.OrderService"]
              print_options:
                add_whitespace: true
          - name: envoy.filters.http.router
            typed_config:
              "@type": type.googleapis.com/envoy.extensions.filters.http.router.v3.Router
  clusters:
  - name: order_backend_cluster
    typed_extension_protocol_options:
      envoy.extensions.upstreams.http.v3.HttpProtocolOptions:
        "@type": type.googleapis.com/envoy.extensions.upstreams.http.v3.HttpProtocolOptions
        explicit_http_config:
          http2_protocol_options: {}`,
    },
  ],
  executionSteps: [
    {
      command: 'curl -X POST http://localhost:8080/v1/orders -d \'{"customer_id":"c_99","total_cents":35000}\'',
      output: `[Envoy Ingress] Nhận request HTTP/1.1 JSON kích thước 148 bytes trên port 8080\n[Transcoder] Chuyển đổi thành frame nhị phân Protobuf chỉ còn 16 bytes (Giảm 89% kích thước!)\n[HTTP/2 Uplink] Gắn vào Stream ID #101 trên socket ấm nội bộ có sẵn\n[Response] HTTP/1.1 201 Created {"order_id":"ORD-4091","status":"CONFIRMED"}`,
      explanation: 'Client bên ngoài sử dụng JSON quen thuộc; cụm nội bộ hưởng lợi từ Protobuf nhị phân siêu tốc.',
    },
  ],
  architecturalTakeaway: 'Envoy Transcoding giúp triển khai gRPC hiệu năng cao cho toàn bộ backend mà không buộc client trình duyệt hay đối tác bên ngoài phải thay đổi quy chuẩn REST/JSON.',
};
