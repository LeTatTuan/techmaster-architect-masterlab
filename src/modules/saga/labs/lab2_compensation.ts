/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LabItem } from '../../../types/architecture';

export const sagaLab2: LabItem = {
  id: 'lab2_compensation',
  title: 'Lab 2: Bù Trừ Ngược Tự Động & Khóa Chống Lặp Idempotency Token',
  difficulty: 'Nâng cao',
  badge: 'Lab 02',
  estimatedTime: '25 phút',
  overview: 'Khi một bước ở giữa Saga thất bại, bạn không thể dùng lệnh SQL ROLLBACK vì các bước trước đó đã commit xong vào database riêng của từng service. Xây dựng chuỗi giao dịch bù trừ ngược (Compensating Transactions) với sự bảo vệ của Idempotency Key.',
  objectives: [
    'Thực thi các giao dịch bù trừ theo đúng thứ tự đảo ngược (C_n-1, C_n-2, ... C_1).',
    'Bắt buộc áp dụng Idempotency Token cho các handler nhả kho và hoàn tiền để chống thực thi trùng lặp.',
    'Bảo đảm tính Nhất quán cuối cùng (Eventual Consistency) ngay cả khi lệnh gọi bù trừ bị lỗi mạng và phải retry nhiều lần.',
  ],
  files: [
    {
      filename: 'compensation_engine.ts',
      language: 'typescript',
      annotations: [
        { line: 12, note: 'Duyệt mảng ngược chiều để đảm bảo bước mới commit gần nhất được hoàn tác trước.' },
        { line: 25, note: 'Giao dịch bù trừ phải được retry liên tục kèm Idempotency Key cho đến khi thành công.' },
      ],
      code: `export class ResilientSagaRunner<TContext> {
  async rollback(executedSteps: any[], ctx: TContext) {
    console.warn('[Compensation Engine] Bắt đầu chuỗi hoàn tác bù trừ ngược...');

    // Đảo ngược mảng để hoàn tác: C_n -> C_1
    const rollbacks = [...executedSteps].reverse();

    for (const step of rollbacks) {
      let attempts = 0;
      let success = false;

      while (!success && attempts < 3) {
        attempts++;
        try {
          console.log(\`[Compensation] Lần thử \${attempts}: Đang bù trừ \${step.name}...\`);
          await step.compensate(ctx);
          success = true;
          console.log(\`[Compensation Success] \${step.name} đã được bù trừ hoàn tất.\`);
        } catch (err: any) {
          console.error(\`[Compensation Retry] \${step.name} thất bại: \${err.message}\`);
          await new Promise((r) => setTimeout(r, 200 * attempts));
        }
      }

      if (!success) {
        console.error(\`[CRITICAL ALERT] Bù trừ cho \${step.name} thất bại sau 3 lần retry! Gửi cảnh báo On-call ngay.\`);
      }
    }
  }
}`,
    },
  ],
  executionSteps: [
    {
      command: 'runner.triggerFailureAt("ProcessPayment")',
      output: `[Bước 1: Inventory] Đã commit (Tạm giữ 1 sản phẩm #LK-99)\n[Bước 2: Payment] Ngân hàng trả về lỗi 402 Thẻ bị từ chối!\n[Compensation Engine] Kích hoạt chuỗi bù trừ ngược...\n[Compensation] Lần thử 1: Bù trừ bước Inventory (Nhả kho #LK-99)...\n[Compensation Success] Số lượng tồn kho đã được khôi phục nguyên vẹn.\n[Saga Aborted] Trạng thái đơn hàng: CANCELLED_PAYMENT_DECLINED.`,
      explanation: 'Các giao dịch bù trừ chạy lùi để cân bằng lại sổ cái phân tán.',
    },
  ],
  architecturalTakeaway: 'Giao dịch bù trừ là một transaction TIẾN VỀ PHÍA TRƯỚC (New Forward Commit), không phải SQL Rollback. Nó bắt buộc phải có tính Idempotent để an toàn trước các lần retry mạng.',
};

export const sagaLab3: LabItem = {
  id: 'lab3_outbox_pattern',
  title: 'Lab 3: Transactional Outbox Pattern Với PostgreSQL & Debezium CDC',
  difficulty: 'Tình huống Senior',
  badge: 'Lab 03',
  estimatedTime: '25 phút',
  overview: 'Giải quyết hiểm họa Dual-Write kinh điển: Tuyệt đối không bao giờ vừa ghi vào cơ sở dữ liệu vừa bắn event lên Kafka trong hai tác vụ riêng lẻ. Sử dụng Transactional Outbox Pattern để lưu trữ thực thể nghiệp vụ và bản ghi Outbox trong cùng một transaction SQL nguyên tử.',
  objectives: [
    'Định nghĩa cấu trúc bảng outbox_events trong PostgreSQL.',
    'Thực hiện ghi INSERT đơn hàng và INSERT outbox nguyên tử bên trong một khối BEGIN ... COMMIT duy nhất.',
    'Mô phỏng cơ chế CDC (Debezium / Kafka Connect) đọc log giao dịch WAL của PostgreSQL để phát event lên Kafka.',
  ],
  files: [
    {
      filename: 'outbox_transaction.sql',
      language: 'sql',
      annotations: [
        { line: 5, note: 'Bảng Orders và OutboxEvent được commit cùng nhau trong một transaction SQL nguyên tử.' },
        { line: 18, note: 'Triệt tiêu hoàn toàn rủi ro Dual-Write: Cả hai cùng thành công hoặc không bảng nào bị thay đổi.' },
      ],
      code: `-- Atomic Outbox Commit Pattern
BEGIN;

-- 1. Chèn thực thể nghiệp vụ (Domain Entity)
INSERT INTO orders (id, customer_id, total_amount, status)
VALUES ('ord_8819', 'cust_42', 350.00, 'PENDING');

-- 2. Chèn bản ghi sự kiện vào Outbox trong CÙNG transaction
INSERT INTO outbox_events (
    id, aggregate_type, aggregate_id, event_type, payload
) VALUES (
    gen_random_uuid(),
    'Order',
    'ord_8819',
    'OrderCreated',
    '{"orderId":"ord_8819","customerId":"cust_42","total":350.00}'
);

COMMIT;
-- Bảo đảm: Ngay cả khi tiến trình bị sập nguồn trước khi gửi Kafka, dữ liệu không bao giờ bị mất!`,
    },
  ],
  executionSteps: [
    {
      command: 'psql -f outbox_transaction.sql',
      output: `BEGIN\nINSERT 0 1 (orders)\nINSERT 0 1 (outbox_events)\nCOMMIT\n[Debezium CDC] Đọc offset WAL log #40921 -> Bắn sự kiện 'OrderCreated' lên Kafka topic 'orders'`,
      explanation: 'Ứng dụng chỉ ghi duy nhất vào Database. CDC tailing đảm bảo truyền phát At-Least-Once lên Kafka.',
    },
  ],
  architecturalTakeaway: 'Transactional Outbox Pattern bảo đảm dữ liệu Database và sự kiện Kafka luôn đồng bộ tuyệt đối mà không cần đến Two-Phase Commit phân tán.',
};
