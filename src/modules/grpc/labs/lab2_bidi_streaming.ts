/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LabItem } from '../../../types/architecture';

export const grpcLab2: LabItem = {
  id: 'lab2_bidi_streaming',
  title: 'Lab 2: Bidirectional Streaming Băng Thông Cao Với Go',
  difficulty: 'Nâng cao',
  badge: 'Lab 02',
  estimatedTime: '25 phút',
  overview: 'Xây dựng dịch vụ gRPC Bidirectional Streaming kết nối nội bộ (East-West) bằng Go. Tìm hiểu cách Client và Server liên tục truyền nhận các luồng nhị phân xen kẽ qua duy nhất một kết nối TCP mà không tốn chi phí bắt tay lặp lại.',
  objectives: [
    'Hiện thực handler Bidirectional Streaming trong Go với phương thức stream.Send() và stream.Recv().',
    'Nắm vững cơ chế HTTP/2 Flow Control Windows và cách ngắt kết nối an toàn với tín hiệu EOF.',
    'So sánh hiệu năng vượt trội của cơ chế tái sử dụng socket so với HTTP Polling truyền thống.',
  ],
  files: [
    {
      filename: 'stream_server.go',
      language: 'go',
      annotations: [
        { line: 12, note: 'Vòng lặp nhận dữ liệu liên tục đọc các khối nhị phân Protobuf từ socket.' },
        { line: 24, note: 'Server stream phản hồi ngược lại bất đồng bộ mà không cần chờ client kết thúc luồng gửi.' },
      ],
      code: `package main

import (
	"io"
	"log"
	pb "github.com/masterhub/telemetry/v1"
)

type TelemetryServer struct {
	pb.UnimplementedTelemetryServiceServer
}

func (s *TelemetryServer) StreamCoordinates(stream pb.TelemetryService_StreamCoordinatesServer) error {
	for {
		chunk, err := stream.Recv()
		if err == io.EOF {
			log.Println("[Stream] Client đã đóng luồng ghi. Tiến hành kết thúc stream an toàn.")
			return nil
		}
		if err != nil {
			return err
		}

		log.Printf("[Stream Recv] Tài xế %s: Vĩ độ %.4f, Kinh độ %.4f", chunk.DriverId, chunk.Latitude, chunk.Longitude)

		// Gửi ngay kết quả điều phối trên cùng kết nối stream mà không cần mở socket mới
		resp := &pb.DispatchOffer{
			DriverId: chunk.DriverId,
			Status:   "SEARCHING_NEARBY",
		}
		if err := stream.Send(resp); err != nil {
			return err
		}
	}
}`,
    },
  ],
  executionSteps: [
    {
      command: 'go run stream_client.go',
      output: `[Client] Kết nối thành công tới internal mesh qua 1 socket TCP duy nhất\n[Stream Chunk 1] Đã gửi GPS -> Nhận DispatchOffer (0.4ms)\n[Stream Chunk 2] Đã gửi GPS -> Nhận DispatchOffer (0.3ms)\n[Stream Chunk 3] Đã gửi GPS -> Nhận DispatchOffer (0.3ms)`,
      explanation: 'Các luồng stream hoạt động trên kênh HTTP/2 mở sẵn, không tốn chi phí bắt tay 3 bước TCP.',
    },
  ],
  architecturalTakeaway: 'Bidirectional gRPC Streaming mang lại khả năng trao đổi dữ liệu thời gian thực dưới 1 mili-giây mà không cần gánh nặng hạ tầng của WebSockets hay HTTP Long-Polling.',
};

export const grpcLab3: LabItem = {
  id: 'lab3_deadline_mesh',
  title: 'Lab 3: Lan Truyền Deadline & Xử Lý Lỗi Qua HTTP/2 Trailers',
  difficulty: 'Tình huống Senior',
  badge: 'Lab 03',
  estimatedTime: '20 phút',
  overview: 'Ngăn chặn tình trạng nghẽn và timeout dây chuyền (Cascading Failure) trong chuỗi gọi Microservices: Lan truyền thời hạn xử lý (Deadline) qua gRPC Context và bóc tách mã lỗi chuẩn được trả về trong HTTP/2 Trailers.',
  objectives: [
    'Gắn Context Deadline trong Go/TypeScript và kiểm tra header "grpc-timeout" lan truyền qua các service.',
    'Bắt lỗi DEADLINE_EXCEEDED (Mã code 4) để dừng sớm các tác vụ tốn CPU khi yêu cầu đã bị hủy.',
    'Bóc tách và phân tích các trailing headers (Trailers) chứa thông tin chi tiết về sự cố.',
  ],
  files: [
    {
      filename: 'deadline_client.ts',
      language: 'typescript',
      annotations: [
        { line: 10, note: 'Thiết lập Deadline 500ms; tự động lan truyền đến tất cả các service hạ nguồn.' },
        { line: 22, note: 'Kiểm tra trường grpc-status nằm trong HTTP/2 Trailers khi hoàn tất.' },
      ],
      code: `import * as grpc from '@grpc/grpc-js';

export function callWithDeadline(client: any, requestPayload: any) {
  // 1. Thiết lập Deadline nghiêm ngặt 500ms
  const deadline = new Date();
  deadline.setMilliseconds(deadline.getMilliseconds() + 500);

  const call = client.ProcessPayment(requestPayload, { deadline }, (err: any, response: any) => {
    if (err) {
      if (err.code === grpc.status.DEADLINE_EXCEEDED) {
        console.error('[Timeout] Service phía trước đã hủy request: DEADLINE_EXCEEDED (Code 4)');
      } else {
        console.error('[gRPC Error]', err.message);
      }
      return;
    }
    console.log('[gRPC Success]', response);
  });

  // 2. Đọc mã trạng thái và metadata từ Trailers
  call.on('status', (status: grpc.StatusObject) => {
    console.log(\`[Trailers Received] Mã: \${status.code}, Chi tiết: \${status.details}\`);
  });
}`,
    },
  ],
  executionSteps: [
    {
      command: 'ts-node deadline_client.ts',
      output: `[Client] Gửi RPC với header grpc-timeout: 500m\n[Service A] Chuyển tiếp tới Service B (thời gian còn lại: 420m)\n[Service B] Database bị khóa! Vượt quá ngưỡng deadline 500m.\n[Trailers Received] grpc-status: 4 (DEADLINE_EXCEEDED)\n[Client] Hủy tác vụ êm thắm, không chiếm giữ kết nối lãng phí.`,
      explanation: 'Các worker hạ nguồn dừng tính toán ngay lập tức, triệt tiêu hoàn toàn công việc thừa (zombie work).',
    },
  ],
  architecturalTakeaway: 'Luôn gắn Deadline ngay tại API Gateway; các service phía sau sẽ tự động hủy xử lý khi hết hạn, bảo vệ toàn hệ thống khỏi kiệt quệ tài nguyên luồng (Thread Starvation).',
};
