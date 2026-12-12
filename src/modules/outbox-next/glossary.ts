/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Inline glossary dictionary for Part 5 (Transactional Outbox).
 * Synced with docs/part5-outbox/content.md (Section B).
 * Rendered via click-to-open V2TermTooltip inside copy — no standalone glossary page.
 */

import { V2GlossaryTerm } from '../../components/componentv2';

export const outboxNextGlossary: Record<string, V2GlossaryTerm> = {
  dual_write: {
    id: 'dual_write',
    term: 'Dual-Write',
    definition:
      'Ghi vào 2 hệ thống độc lập (như Database và Message Broker) mà không có transaction nguyên tử chung.',
    productionNote: 'Ghi tuần tự vẫn dính lỗi, không cần phải chạy song song.',
  },
  ghost_order: {
    id: 'ghost_order',
    term: 'Ghost Order',
    definition:
      'Dữ liệu đã lưu trong DB nhưng sự kiện không bao giờ được phát đi vì service chết giữa chừng.',
    productionNote: 'Rất khó phát hiện tự động, thường chỉ lộ ra khi khách hàng khiếu nại.',
  },
  phantom_event: {
    id: 'phantom_event',
    term: 'Phantom Event',
    definition:
      'Sự kiện đã phát sang Broker nhưng lệnh ghi DB sau đó bị rollback.',
    productionNote: 'Phía nhận đã trừ kho/gửi mail cho một bản ghi không tồn tại.',
  },
  at_least_once: {
    id: 'at_least_once',
    term: 'At-Least-Once',
    definition:
      'Cam kết sự kiện sẽ đến ít nhất 1 lần (không mất), nhưng có thể bị gửi lặp lại.',
    productionNote: 'Mọi hệ thống Outbox thực tế đều ở mức này, không phải exactly-once.',
  },
  idempotency: {
    id: 'idempotency',
    term: 'Idempotency',
    definition:
      'Xử lý cùng một sự kiện 1 lần hay nhiều lần đều cho ra đúng 1 kết quả nghiệp vụ duy nhất.',
    productionNote: 'Là điều kiện bắt buộc ở Consumer khi đi cùng Outbox.',
  },
  consumer_inbox: {
    id: 'consumer_inbox',
    term: 'Consumer Inbox',
    definition:
      'Bảng processed_events lưu event_id đã xử lý, ghi chung 1 transaction với logic nghiệp vụ.',
    productionNote: 'Phải giữ dữ liệu tối thiểu bằng cửa sổ Archive Replay (ví dụ 90 ngày).',
  },
  skip_locked: {
    id: 'skip_locked',
    term: 'FOR UPDATE SKIP LOCKED',
    definition:
      'Lệnh khóa dòng của PostgreSQL cho phép nhiều worker bỏ qua dòng đang bị worker khác giữ.',
    productionNote: 'Giúp scale nhiều Relay mà không chờ khóa, nhưng tự nó không giữ thứ tự theo aggregate.',
  },
  fencing_token: {
    id: 'fencing_token',
    term: 'Fencing Token',
    definition:
      'Số thứ tự tăng dần (claim_generation) mỗi lần claim dòng outbox để nhận diện worker hợp lệ mới nhất.',
    productionNote: 'Chặn worker cũ tỉnh dậy sau GC pause ghi đè trạng thái DB, không chặn gửi trùng lên Broker.',
  },
  poison_event: {
    id: 'poison_event',
    term: 'Poison Event',
    definition:
      'Sự kiện luôn gây lỗi mỗi lần xử lý (ví dụ sai schema, dữ liệu hỏng) và không bao giờ tự khỏi dù retry.',
    productionNote: 'Nếu không tách riêng sẽ làm tắc toàn bộ worker hoặc gây bão retry.',
  },
  quarantine: {
    id: 'quarantine',
    term: 'Durable Quarantine',
    definition:
      'Kho lưu trữ bền vững (bảng DB) chứa các poison event để kỹ sư kiểm tra và replay lại sau khi sửa bug.',
    productionNote: 'Trên NATS JetStream, msg.term() không tự đẩy sang DLQ — phải ghi Quarantine trước.',
  },
  wal: {
    id: 'wal',
    term: 'WAL (Write-Ahead Log)',
    definition:
      'Nhật ký ghi trước của PostgreSQL lưu mọi thay đổi dữ liệu trước khi ghi xuống bảng chính.',
    productionNote: 'CDC (Debezium) đọc WAL để lấy độ trễ thấp, nhưng connector chết lâu sẽ làm WAL phình ổ đĩa.',
  },
  drop_partition: {
    id: 'drop_partition',
    term: 'DROP PARTITION',
    definition:
      'Xóa nguyên một phân vùng bảng theo thời gian trong O(1) thay vì chạy DELETE từng dòng.',
    productionNote: 'Tránh tạo hàng triệu dead tuples và tránh đè autovacuum của DB chính.',
  },
};
