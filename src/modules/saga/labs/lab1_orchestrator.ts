/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LabItem } from '../../../types/architecture';

export const sagaLab1: LabItem = {
  id: 'lab1_orchestrator',
  title: 'Lab 1: Máy Trạng Thái Điều Phối Saga Tập Trung (Orchestrator)',
  difficulty: 'Cơ bản',
  badge: 'Lab 01',
  estimatedTime: '20 phút',
  overview: 'Xây dựng bộ điều phối Saga Workflow chuẩn production. Nắm vững cách xâu chuỗi các Local Transaction độc lập giữa các Microservices, lưu trữ lịch sử thực thi từng bước và phát hiện sớm các sự cố trung gian.',
  objectives: [
    'Định nghĩa các bước giao dịch xuôi (T1: Tạo đơn hàng, T2: Giữ kho, T3: Thanh toán).',
    'Duy trì log thực thi bất biến (Immutable Step Execution Log) để theo dõi tiến trình giao dịch.',
    'Đạt thông lượng xử lý cao giữa các dịch vụ mà không cần giữ khóa phân tán trên cơ sở dữ liệu.',
  ],
  files: [
    {
      filename: 'saga_coordinator.ts',
      language: 'typescript',
      annotations: [
        { line: 8, note: 'Hợp đồng SagaStep quy định hàm thực thi xuôi (execute) và bù trừ ngược (compensate).' },
        { line: 20, note: 'Thực thi các bước xuôi tuần tự, lưu vết từng bước vào Execution Log.' },
      ],
      code: `export interface SagaStep<TContext> {
  name: string;
  execute: (ctx: TContext) => Promise<void>;
  compensate: (ctx: TContext) => Promise<void>;
}

export class OrderSagaCoordinator<TContext> {
  private executedSteps: SagaStep<TContext>[] = [];

  constructor(private steps: SagaStep<TContext>[]) {}

  async run(ctx: TContext): Promise<{ success: boolean; error?: string }> {
    for (const step of this.steps) {
      try {
        console.log(\`[Saga Forward] Bắt đầu \${step.name}...\`);
        await step.execute(ctx);
        this.executedSteps.push(step);
        console.log(\`[Saga Forward] Commit \${step.name} thành công.\`);
      } catch (err: any) {
        console.error(\`[Saga Failure] Bước \${step.name} thất bại: \${err.message}\`);
        return { success: false, error: err.message };
      }
    }
    return { success: true };
  }
}`,
    },
  ],
  executionSteps: [
    {
      command: 'coordinator.run(orderContext)',
      output: `[Saga Forward] Bắt đầu Bước 1: OrderCreated (Pending)...\n[Saga Forward] Commit Bước 1 thành công.\n[Saga Forward] Bắt đầu Bước 2: ReserveInventory (Tạm giữ #LK-44)...\n[Saga Forward] Commit Bước 2 thành công.\n[Saga Forward] Bắt đầu Bước 3: ProcessPayment ($350)...\n[Saga Forward] Commit Bước 3 thành công.\n[Saga Result] Luồng giao dịch phân tán hoàn tất với tính Nhất quán cuối cùng (Eventual Consistency)!`,
      explanation: 'Tất cả các dịch vụ commit cục bộ độc lập mà không cần giữ khóa dữ liệu phân tán 2PC.',
    },
  ],
  architecturalTakeaway: 'Saga Orchestration duy trì tính sẵn sàng (High Availability) cao nhờ loại bỏ cơ chế khóa chặn của Two-Phase Commit, cho phép từng service commit độc lập.',
};
