# Transactional Outbox — Nội Dung Chuẩn Hóa (Phần 5 · vNext)

> **Tài liệu nguồn (Source of Truth) cho toàn bộ nội dung, sơ đồ, tooltip từ khóa và kịch bản Slide Techtalk của Phần 5.**
>
> **Nguyên tắc biên tập:**
> - **Mỗi trang = 1 câu hỏi duy nhất.** Tách bạch tuyệt đối *Bối cảnh* → *Vấn đề* → *Giải pháp* → *Rủi ro Production* → *Vận hành & Đánh đổi* → *Code*.
> - **Bỏ trang Từ điển rời:** Các thuật ngữ đánh dấu dạng `` `[[term_id]]` `` sẽ hiển thị gạch chân mảnh trong UI; người xem **bấm trực tiếp vào từ đó** để mở Tooltip giải thích ngay tại chỗ.
> - **Slide tối giản chữ:** Mặt slide chỉ giữ 1 tiêu đề + 1 visual + 1 câu chốt (`≤ 25–30 từ`); toàn bộ lời diễn giải nằm trong Speaker Notes (phím `N`).

---

## PHẦN A · 6 TRANG NỘI DUNG (WORKSPACE PAGES)

### Page 01 · Bối cảnh (Context)
- **Câu hỏi duy nhất:** *Hệ thống đang ở trạng thái nào trước khi sự cố xảy ra?*
- **Layout:** `overview` (bất đối xứng 5/7)
- **Kicker:** `01 / BỐI CẢNH HỆ THỐNG`
- **Tiêu đề:** `Đặt hàng xong, kho phải biết để giữ hàng`
- **Mở đầu:** Khi hệ thống còn là một Monolith dùng chung 1 database, mọi thứ đơn giản vì nằm trong cùng một `BEGIN ... COMMIT`. Câu chuyện chỉ bắt đầu đổi khác khi ta tách dịch vụ và tách database.

#### 3 Nhịp bối cảnh (chưa nói lỗi, chưa nói Outbox)
1. **Khi còn chung 1 Database (Monolith)**
   - Order và Inventory là 2 bảng nằm trong cùng 1 PostgreSQL.
   - 1 transaction cục bộ đảm bảo: tạo đơn và trừ tồn kho **cùng thành công hoặc cùng hủy**.
2. **Khi tách Service & tách Database**
   - Đội ngũ và lưu lượng lớn dần: `Order Service` sở hữu `Order DB`, `Inventory Service` sở hữu `Inventory DB`.
   - Hai database độc lập nhau qua mạng → **không còn transaction cục bộ chung** nữa.
3. **Nhu cầu giao tiếp bất đồng bộ**
   - Khách bấm đặt đơn `#8842`: `Order Service` lưu đơn vào `Order DB`, rồi phát sự kiện `OrderCreated` lên Message Broker để `Inventory Service` giữ hàng.
   - Từ đúng khoảnh khắc này, một câu hỏi xuất hiện: *làm sao chắc chắn cả 2 việc đó luôn khớp nhau?*

- **Câu chốt chuyển trang:** `Tách database mang lại khả năng scale độc lập — nhưng cũng lấy đi ranh giới nguyên tử (ACID) giữa 2 hệ thống.`

---

### Page 02 · Vấn đề (The Dual-Write Trap)
- **Câu hỏi duy nhất:** *Vì sao ghi vào DB + Broker lại gãy, và tại sao 3 cách chữa quen thuộc đều thất bại?*
- **Layout:** `stage` (Sơ đồ tương tác 2 chiều Ghost ↔ Phantom + 3 thẻ cách chữa sai)
- **Kicker:** `02 / VẤN ĐỀ CỐT LÕI`
- **Tiêu đề:** `Bẫy Dual-Write: đảo thứ tự nào cũng gãy`
- **Mở đầu:** `[[dual_write]]` là việc ghi vào 2 hệ thống độc lập (Database và Message Broker) mà không có ranh giới nguyên tử chung. Dù bạn ghi tuần tự từng lệnh, khe hở giữa 2 lệnh vẫn luôn tồn tại.

#### 2 Chiều gãy trên sơ đồ
- **Chiều 1 — Ghi DB trước, Publish sau → `[[ghost_order]]`:**
  - `Order Service` chạy `INSERT orders #8842` và `COMMIT` thành công.
  - Pod bị kill (deploy, OOM, mất mạng) đúng trước khi gọi `publish`.
  - **Hệ quả:** Đơn có trong DB, nhưng kho không hề biết → không giữ hàng, có thể bán vượt tồn mà không ai phát hiện.
- **Chiều 2 — Publish trước, ghi DB sau → `[[phantom_event]]`:**
  - `Order Service` publish `OrderCreated #8843` lên Broker trước; kho nhận và trừ hàng ngay.
  - Lệnh `INSERT orders` sau đó gặp lỗi constraint hoặc deadlock → `ROLLBACK`.
  - **Hệ quả:** Message đã gửi đi không thu hồi được → kho trừ hàng cho một đơn không tồn tại.

#### Vì sao 3 cách chữa bản năng đều thất bại?
1. **Ghi DB rồi Publish, lỗi thì Retry:** Lệnh retry nằm trong RAM của process. Process chết ngay sau `COMMIT` thì không còn ai nhớ để retry → vẫn mất sự kiện.
2. **Đưa lệnh Publish vào trong DB Transaction:** Broker không tham gia transaction của DB — `COMMIT` lỗi sau khi publish vẫn sinh `[[phantom_event]]`. Tệ hơn, DB phải giữ connection & lock suốt lúc chờ mạng → Broker chậm sẽ làm cạn sạch DB connection pool.
3. **Dùng Two-Phase Commit (2PC / XA):** Các broker phổ biến (NATS, Kafka, RabbitMQ) không hỗ trợ XA với database; kể cả có, 2PC giữ lock xuyên suốt 2 pha và buộc DB sống chết cùng Broker.

- **Câu chốt chuyển trang:** `Không thể ghi nguyên tử vào 2 hệ thống độc lập. Cách duy nhất: chỉ ghi 1 nơi cho chắc, rồi chuyển đi sau.`

---

### Page 03 · Giải pháp cốt lõi (Transactional Outbox)
- **Câu hỏi duy nhất:** *Transactional Outbox giải quyết tận gốc bằng cách nào?*
- **Layout:** `stage` (Sơ đồ 3 bước + khung nét đứt `1 ACID TRANSACTION`)
- **Kicker:** `03 / GIẢI PHÁP CỐT LÕI`
- **Tiêu đề:** `Ghi 1 nơi, chuyển đi sau, nhận chịu trùng`
- **Mở đầu:** Thay vì gọi thẳng Broker trong luồng API, ta lưu luôn "ý định gửi sự kiện" thành một dòng trong bảng `outbox_events` nằm **ngay cùng database** với bảng nghiệp vụ.

#### Cơ chế 3 bước
1. **Bước 1 — Ghi chung 1 ACID Transaction (API):**
   - Trong cùng 1 `BEGIN ... COMMIT` trên `Order DB`: `INSERT orders #8842` + `INSERT outbox_events (PENDING)`.
   - Commit thì cả hai cùng tồn tại; rollback thì cả hai cùng biến mất. Không còn khe hở giữa 2 lệnh ghi.
2. **Bước 2 — Relay chuyển đi ngoài Transaction (Worker riêng):**
   - Một tiến trình độc lập (Relay) đọc các dòng `PENDING`, publish lên Message Broker (ví dụ NATS JetStream), nhận xác nhận rồi mới đánh dấu `PUBLISHED`.
   - Broker chậm hay sập thì API vẫn nhận đơn bình thường; Relay tự gửi bù khi Broker hồi lại.
3. **Bước 3 — Consumer xử lý `[[idempotency]]` (Phía nhận):**
   - Outbox đảm bảo giao nhận `[[at_least_once]]`, **không phải** `exactly-once`.
   - Nếu Relay chết sau khi Broker nhận nhưng trước khi đánh dấu `PUBLISHED`, sự kiện sẽ được gửi lại. Do đó Consumer bắt buộc phải xử lý trùng an toàn.

- **Verdict Bar:** `Đảm bảo: 0 Ghost Order · 0 Phantom Event · DB không treo theo Broker. Không đảm bảo: gửi đúng 1 lần duy nhất — việc chặn tác dụng phụ trùng thuộc về Bước 3.`

---

### Page 04 · Rủi ro Production (4 Edge Cases)
- **Câu hỏi duy nhất:** *Khi chạy thật ở tải cao, 4 bài toán nào bắt buộc phải chặn?*
- **Layout:** `overview` (Step Rail 4 nhánh bên trái ↔ Phân tích & Cách chặn bên phải)
- **Kicker:** `04 / THỰC CHIẾN PRODUCTION`
- **Tiêu đề:** `4 bài toán sống còn khi đưa Outbox lên Production`
- **Mở đầu:** Hiểu 3 bước cốt lõi mới chỉ là bản demo. Khi scale nhiều worker, gặp GC pause hay dữ liệu lỗi, hệ thống sẽ gãy ở đúng 4 điểm sau nếu thiếu lớp bảo vệ.

#### 4 Nhánh Edge Case
1. **Sự kiện đến trùng (Duplicate Delivery) → `[[consumer_inbox]]`**
   - *Chuyện gì xảy ra:* Relay chết trước khi đánh dấu `PUBLISHED`, hoặc Consumer trừ kho xong rồi chết trước khi gửi `ACK` → Broker gửi lại cùng một sự kiện.
   - *Cách chặn:* Tạo bảng `processed_events` có `UNIQUE(event_id)`. Consumer chèn `event_id` (`ON CONFLICT DO NOTHING`) và cập nhật tồn kho **trong cùng 1 transaction** rồi mới `ACK`. Dedup ở Broker (như `Nats-Msg-Id`) chỉ kéo dài vài phút nên chỉ là lớp phụ.
2. **Scale nhiều Relay song song → `[[skip_locked]]` + `[[fencing_token]]`**
   - *Chuyện gì xảy ra:* Chạy 3 Relay cùng `SELECT PENDING` sẽ bốc trùng nhau. Nếu 1 Relay bị đứng (GC pause) lâu hơn thời gian giữ khóa, Relay khác lấy lại dòng đó — rồi Relay cũ tỉnh dậy ghi đè trạng thái.
   - *Cách chặn:* Dùng `FOR UPDATE SKIP LOCKED` kèm `locked_until` (lease 30s) để tách dòng cho từng worker. Mỗi lần claim tăng `claim_generation` (`[[fencing_token]]`); lệnh `UPDATE` chỉ thành công khi generation còn khớp.
3. **Sai thứ tự sự kiện (Out-of-Order)**
   - *Chuyện gì xảy ra:* Đơn `#8842` có `OrderCreated` rồi `OrderCancelled`. Relay A đang giữ `Created`, Relay B bỏ qua dòng bị khóa và đẩy `Cancelled` đi trước → kho nhận lệnh Hủy trước khi biết có đơn.
   - *Cách chặn:* Giữ thứ tự theo từng `aggregate_id` (chỉ claim sự kiện cũ nhất chưa gửi của mỗi đơn, hoặc chia làn theo `aggregate_id`). Phía Consumer kiểm tra `aggregate_version` liên tiếp.
4. **`[[poison_event]]` làm tắc hàng đợi → `[[quarantine]]`**
   - *Chuyện gì xảy ra:* Một sự kiện bị hỏng schema/payload luôn gây lỗi. Retry mãi sẽ làm tắc các sự kiện phía sau; bỏ qua luôn thì mất dữ liệu.
   - *Cách chặn:* Phân loại lỗi tạm thời (retry có backoff) vs lỗi vĩnh viễn. Với lỗi vĩnh viễn (hoặc vượt ngưỡng retry), **ghi bền vào bảng `event_quarantine` trước** rồi mới gọi `msg.term()` trên NATS JetStream để mở đường và bật cảnh báo xử lý sau.

---

### Page 05 · Vận hành & Đánh đổi (Ops & Trade-offs)
- **Câu hỏi duy nhất:** *Cái giá phải trả là gì, chọn Polling hay CDC, và khi nào KHÔNG nên dùng?*
- **Layout:** `split` (Đối chiếu Polling vs CDC + Khi nào KHÔNG dùng + 3 chỉ số vận hành)
- **Kicker:** `05 / VẬN HÀNH & ĐÁNH ĐỔI`
- **Tiêu đề:** `Polling vs CDC, vận hành bền và khi nào không dùng`
- **Mở đầu:** Outbox không miễn phí: bạn đổi lấy độ tin cậy bằng độ trễ thêm 1 nhịp, thêm bảng cần dọn, thêm tiến trình Relay phải giám sát và bắt buộc Consumer phải idempotent.

#### 1. So sánh 2 cách đọc bảng Outbox
| Tiêu chí | Polling Publisher (Khuyên dùng mặc định) | CDC đọc `[[wal]]` (Debezium) |
| :--- | :--- | :--- |
| **Cách hoạt động** | Worker chạy `SELECT ... SKIP LOCKED` định kỳ | Đọc thẳng transaction log (`[[wal]]`) của DB |
| **Độ trễ** | Thêm tối đa 1 chu kỳ poll (vài chục–vài trăm ms) | Rất thấp, gần realtime |
| **Vận hành** | Đơn giản: chỉ cần App + DB sẵn có | Phức tạp hơn: thêm Connector / Kafka Connect |
| **Rủi ro đặc thù** | Tạo tải query nhẹ lên DB, backlog khi relay chậm | Connector chết lâu làm `[[wal]]` phình đầy ổ đĩa |
| **Phù hợp với** | Đa số hệ thống, đội ngũ vừa & nhỏ | Tải cực lớn, cần độ trễ cực thấp, có đội Infra |

#### 2. 3 trường hợp KHÔNG nên dùng Outbox
1. **Monolith dùng chung 1 database:** Dùng thẳng local ACID transaction cho đơn giản.
2. **Dữ liệu chấp nhận mất:** Log, clickstream, telemetry — không đáng trả chi phí vận hành Outbox.
3. **Không có consumer bất đồng bộ nào:** Đừng thêm Broker và Outbox chỉ để "cho giống kiến trúc lớn".

#### 3. 3 nguyên tắc vận hành Production
- **Chỉ số cảnh báo quan trọng nhất:** *Oldest PENDING Age* (tuổi của sự kiện chưa gửi cũ nhất) + cảnh báo ngay khi `Quarantine > 0`.
- **Giữ lịch sử Inbox khớp cửa sổ Replay:** Nếu hệ thống cho phép replay dữ liệu cũ trong 90 ngày, bảng `processed_events` phải giữ tối thiểu 90 ngày.
- **Dọn bảng bằng `[[drop_partition]]`:** Chia partition theo ngày/tuần, archive xong thì `DROP PARTITION` (O(1), không bloat) — tránh chạy `DELETE` hàng triệu dòng gây nghẽn autovacuum.

---

### Page 06 · Code thực chiến (Contracts & Implementation)
- **Câu hỏi duy nhất:** *3 đoạn code cốt lõi để triển khai thực tế trông như thế nào?*
- **Layout:** `code` (Code Frame `#0B0E14` bên trái + Giải thích ngắn từng điểm neo bên phải)
- **Kicker:** `06 / TRIỂN KHAI THỰC TẾ`
- **Tiêu đề:** `3 mảnh ghép code cốt lõi: Schema, Relay & Consumer Inbox`
- **Mở đầu:** Ba đoạn mã tối giản dưới đây gom đúng các bất biến quan trọng nhất từ Page 03 và Page 04 để bạn tham khảo trực tiếp khi triển khai.

#### 1. Ghi nguyên tử trong 1 Transaction (`01_outbox_atomic.sql`)
```sql
BEGIN;

INSERT INTO orders (id, customer_id, status)
VALUES ($1, $2, 'CREATED');

INSERT INTO outbox_events (
  event_id, aggregate_id, aggregate_version, event_type, payload, status
) VALUES (
  $3, $1, 1, 'OrderCreated', $4::jsonb, 'PENDING'
);

COMMIT;
```

#### 2. Polling Relay với `SKIP LOCKED` + Fencing (`02_polling_relay.sql`)
```sql
-- 1. Claim batch ngắn trong TX riêng (không gọi mạng ở đây)
WITH claimed AS (
  SELECT id FROM outbox_events
  WHERE status = 'PENDING'
     OR (status = 'PROCESSING' AND locked_until < now())
  ORDER BY created_at
  LIMIT 50
  FOR UPDATE SKIP LOCKED
)
UPDATE outbox_events o
SET status = 'PROCESSING',
    locked_until = now() + interval '30 seconds',
    claim_generation = o.claim_generation + 1
FROM claimed
WHERE o.id = claimed.id
RETURNING o.id, o.event_id, o.payload, o.claim_generation;

-- 2. Publish lên Broker ngoài TX (kèm header Nats-Msg-Id = event_id)
-- 3. Đánh dấu PUBLISHED có kiểm tra Fencing Token
UPDATE outbox_events
SET status = 'PUBLISHED', published_at = now()
WHERE id = $1 AND claim_generation = $2;
```

#### 3. Consumer Inbox & Quarantine (`03_consumer_inbox.ts`)
```ts
async function handleOrderCreated(msg: JetStreamMsg, db: DbClient) {
  try {
    await db.transaction(async (tx) => {
      const inserted = await tx.query(
        `INSERT INTO processed_events (event_id) VALUES ($1)
         ON CONFLICT (event_id) DO NOTHING RETURNING event_id`,
        [msg.eventId]
      );
      if (inserted.rowCount === 0) return; // Đã xử lý trước đó -> bỏ qua an toàn

      await tx.query(
        `UPDATE inventory SET reserved = reserved + $1 WHERE sku = $2`,
        [msg.payload.qty, msg.payload.sku]
      );
    });
    await msg.ack();
  } catch (err) {
    if (isPermanentError(err)) {
      await db.saveToQuarantine(msg, err); // BẮT BUỘC ghi bền TRƯỚC khi term()
      await msg.term();
      return;
    }
    await msg.nakWithDelay(backoffMs(msg.attempt));
  }
}
```

---

## PHẦN B · TỪ ĐIỂN INLINE (DỮ LIỆU CHO TOOLTIP — KHÔNG LÀM TRANG RIÊNG)

Khi người xem bấm vào thuật ngữ được gạch chân mảnh ngay trong văn bản, `V2TermTooltip` hiển thị đúng 2 dòng ngắn sau:

| ID | Thuật ngữ | Giải thích ngắn (1–2 câu) | Lưu ý Production |
| :--- | :--- | :--- | :--- |
| `dual_write` | **Dual-Write** | Ghi vào 2 hệ thống độc lập (như DB và Broker) mà không có transaction nguyên tử chung. | Ghi tuần tự vẫn dính lỗi, không cần phải chạy song song. |
| `ghost_order` | **Ghost Order** | Dữ liệu đã lưu trong DB nhưng sự kiện không bao giờ được phát đi vì service chết giữa chừng. | Rất khó phát hiện tự động, thường chỉ lộ ra khi khách hàng khiếu nại. |
| `phantom_event` | **Phantom Event** | Sự kiện đã phát sang Broker nhưng lệnh ghi DB sau đó bị rollback. | Phía nhận đã trừ kho/gửi mail cho một bản ghi không tồn tại. |
| `at_least_once` | **At-Least-Once** | Cam kết sự kiện sẽ đến ít nhất 1 lần (không mất), nhưng có thể bị gửi lặp lại. | Mọi hệ thống Outbox thực tế đều ở mức này, không phải exactly-once. |
| `idempotency` | **Idempotency** | Xử lý cùng một sự kiện 1 lần hay nhiều lần đều cho ra đúng 1 kết quả nghiệp vụ duy nhất. | Là điều kiện bắt buộc ở Consumer khi đi cùng Outbox. |
| `consumer_inbox` | **Consumer Inbox** | Bảng `processed_events` lưu `event_id` đã xử lý, ghi chung 1 transaction với logic nghiệp vụ. | Phải giữ dữ liệu tối thiểu bằng cửa sổ Archive Replay (ví dụ 90 ngày). |
| `skip_locked` | **FOR UPDATE SKIP LOCKED** | Lệnh khóa dòng của PostgreSQL cho phép nhiều worker bỏ qua dòng đang bị worker khác giữ. | Giúp scale nhiều Relay mà không chờ khóa, nhưng tự nó không giữ thứ tự theo aggregate. |
| `fencing_token` | **Fencing Token** | Số thứ tự tăng dần (`claim_generation`) mỗi lần claim dòng outbox để nhận diện worker hợp lệ mới nhất. | Chặn worker cũ tỉnh dậy sau GC pause ghi đè trạng thái DB, không chặn gửi trùng lên Broker. |
| `poison_event` | **Poison Event** | Sự kiện luôn gây lỗi mỗi lần xử lý (ví dụ sai schema, dữ liệu hỏng) và không bao giờ tự khỏi dù retry. | Nếu không tách riêng sẽ làm tắc toàn bộ worker hoặc gây bão retry. |
| `quarantine` | **Durable Quarantine** | Kho lưu trữ bền vững (bảng DB) chứa các poison event để kỹ sư kiểm tra và replay lại sau khi sửa bug. | Trên NATS JetStream, `msg.term()` không tự đẩy sang DLQ — phải ghi Quarantine trước. |
| `wal` | **WAL (Write-Ahead Log)** | Nhật ký ghi trước của PostgreSQL lưu mọi thay đổi dữ liệu trước khi ghi xuống bảng chính. | CDC (Debezium) đọc WAL để lấy độ trễ thấp, nhưng connector chết lâu sẽ làm WAL phình ổ đĩa. |
| `drop_partition` | **DROP PARTITION** | Xóa nguyên một phân vùng bảng theo thời gian trong O(1) thay vì chạy `DELETE` từng dòng. | Tránh tạo hàng triệu dead tuples và tránh đè autovacuum của DB chính. |

---

## PHẦN C · KỊCH BẢN SLIDE TECHTALK (7 SLIDES — 1-1 VỚI MẠCH KỂ CHUYỆN)

| Slide | Layout | Tiêu đề trên mặt Slide | Visual / Trọng tâm | Speaker Notes (ẩn phím `N`) |
| :---: | :---: | :--- | :--- | :--- |
| **01** | `hero` | `Đơn #8842 đã lưu — nhưng kho không hề biết` | 1 câu chuyện bối cảnh + 1 câu hook | Mở bằng bối cảnh tách 2 DB (Order DB & Inventory DB). Chưa nhắc từ "Outbox". |
| **02** | `stage` | `Bẫy Dual-Write: đảo thứ tự nào cũng gãy` | Sơ đồ 2 chiều `Ghost ↔ Phantom` + 3 cách chữa sai | Nhấn mạnh: Retry chết cùng RAM; Publish trong TX cạn pool & vẫn Phantom; 2PC không khả dụng với broker phổ biến. |
| **03** | `stage` | `Transactional Outbox: ghi 1 nơi, chuyển đi sau` | Sơ đồ 3 bước + khung `1 ACID TX` | Đi chậm 3 bước: `1 ACID TX` → `Relay ngoài TX` → `Consumer Idempotent`. Chốt: không phải exactly-once. |
| **04** | `split` | `2 lớp khóa bắt buộc khi scale` | Trái: `Consumer Inbox` (chống trùng) · Phải: `SKIP LOCKED + Fencing` (nhiều Relay) | Nhấn mạnh dedup ở Broker chỉ vài phút; Fencing chặn stale worker ghi đè DB. |
| **05** | `split` | `Giữ thứ tự & Chặn Poison Event` | Trái: `Ordering theo aggregate_id` · Phải: `Quarantine trước msg.term()` | Bẫy Q&A NATS: `msg.term()` không tự tạo DLQ, quên ghi Quarantine trước là mất sự kiện vĩnh viễn. |
| **06** | `split` | `Polling vs CDC & 3 lúc KHÔNG dùng Outbox` | Trái: Bảng ngắn Polling vs CDC · Phải: 3 trường hợp không dùng + `Oldest PENDING Age` & `DROP PARTITION` | Nhắc thực tế: Monolith 1 DB thì đừng thêm Outbox cho tự làm khổ mình. |
| **07** | `quote` | `Đừng cố ghi 2 nơi cùng lúc. Ghi 1 nơi cho chắc, rồi chuyển đi sau.` | Câu chốt duy nhất + 3 dòng tóm tắt | Dừng 2 giây ở câu chốt rồi mở phần Hỏi đáp (Q&A). |
