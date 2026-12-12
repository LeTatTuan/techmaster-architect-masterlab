/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Placeholder skeleton configuration for Part 5 (outbox-next).
 * Page count, titles, and actual domain content will be finalized in Phase 5.
 */

import { VNextTopicConfig } from './types';

export const outboxNextConfig: VNextTopicConfig = {
  id: 'outbox-next',
  code: '05',
  name: 'Transactional Outbox · Khung Mới (vNext)',
  tagline:
    'Bộ khung data-driven cho Phần 5 (dùng tokens Midnight Keynote ở Phase 1). Số lượng page và nội dung chi tiết sẽ được chốt ở Phase 5.',
  statusBadge: 'Phase 2 · Skeleton',
  pages: [
    {
      id: 'sample-overview',
      order: '01',
      title: '01. Khung Tổng Quan (Mẫu)',
      shortTitle: 'Tổng Quan',
      icon: 'compass',
      layout: 'overview',
      eyebrow: 'LAYOUT MẪU · OVERVIEW',
      summary:
        'Khung bố cục mở đầu gồm banner định nghĩa ngắn gọn và lưới các thẻ thông điệp chính. Dùng để kiểm tra typography, độ thoáng và tương phản Light/Dark.',
      blocks: [
        {
          id: 'ov-slot-1',
          label: 'SLOT 01 · PROBLEM',
          title: 'Khối Đặt Vấn Đề',
          description: 'Vị trí đặt câu chuyện mở đầu hoặc nỗi đau kiến trúc (sẽ đổ nội dung ở Phase 5).',
          tone: 'danger',
        },
        {
          id: 'ov-slot-2',
          label: 'SLOT 02 · CORE IDEA',
          title: 'Khối Tư Duy Cốt Lõi',
          description: 'Vị trí tóm tắt nguyên lý giải quyết bài toán trong 1–2 câu rõ ràng.',
          tone: 'accent',
        },
        {
          id: 'ov-slot-3',
          label: 'SLOT 03 · GUARANTEE',
          title: 'Khối Cam Kết & Phạm Vi',
          description: 'Vị trí chốt những gì hệ thống đảm bảo và những gì cần lưu ý.',
          tone: 'success',
        },
      ],
    },
    {
      id: 'sample-stage',
      order: '02',
      title: '02. Khung Sân Khấu Sơ Đồ (Mẫu)',
      shortTitle: 'Sân Khấu Sơ Đồ',
      icon: 'layers',
      layout: 'stage',
      eyebrow: 'LAYOUT MẪU · DIAGRAM STAGE',
      summary:
        'Khung sân khấu rộng 16:9 dành cho sơ đồ thuần SVG (Phase 4) kết hợp thanh điều khiển bước tối giản và dải chỉ số bên dưới.',
      blocks: [
        {
          id: 'st-slot-1',
          label: 'METRIC 01',
          title: 'Trạng thái DB Transaction',
          description: 'Slot hiển thị trạng thái hoặc độ trễ theo từng nhịp chạy.',
          tone: 'success',
        },
        {
          id: 'st-slot-2',
          label: 'METRIC 02',
          title: 'Trạng thái Broker / Relay',
          description: 'Slot cảnh báo lag, retry hoặc tiêm lỗi trực tiếp.',
          tone: 'warn',
        },
        {
          id: 'st-slot-3',
          label: 'METRIC 03',
          title: 'Trạng thái Consumer',
          description: 'Slot xác nhận idempotency / quarantine khi sự cố xảy ra.',
          tone: 'accent',
        },
      ],
    },
    {
      id: 'sample-split',
      order: '03',
      title: '03. Khung So Sánh & Code (Mẫu)',
      shortTitle: 'So Sánh & Code',
      icon: 'columns',
      layout: 'split',
      eyebrow: 'LAYOUT MẪU · SPLIT & CODE',
      summary:
        'Khung 2 cột đối chiếu phương án hoặc luồng Trước/Sau, đi kèm bề mặt Code/SQL nền tối độ tương phản cao ở cả 2 chế độ Sáng/Tối.',
      blocks: [
        {
          id: 'sp-left',
          label: 'CỘT TRÁI · PHƯƠNG ÁN A',
          title: 'Khối Đối Chiếu Trái',
          description: 'Dùng để so sánh cách làm cũ / Trade-off nhánh 1 hoặc rủi ro cần tránh.',
          tone: 'warn',
        },
        {
          id: 'sp-right',
          label: 'CỘT PHẢI · PHƯƠNG ÁN B',
          title: 'Khối Đối Chiếu Phải',
          description: 'Dùng để đặt phương án khuyến nghị / Trade-off nhánh 2 và tiêu chí chọn.',
          tone: 'success',
        },
        {
          id: 'sp-code',
          label: 'CONTRACT / CODE SLOT',
          title: 'Khối Mã Nguồn & Schema',
          description: 'Luôn giữ nền tối #0B0E14 + font JetBrains Mono để đọc rõ trên mọi nền.',
          codeHint: `-- Placeholder SQL / TypeScript Contract (Phase 5)\nBEGIN;\n  -- Business write + Outbox write in 1 local ACID transaction\nCOMMIT;`,
        },
      ],
    },
  ],
};
