# Transactional Outbox — Kịch bản thuyết trình 10 phút

Deck nằm ở chủ đề **04b · Outbox v2 · Talk 10 phút** → bấm **Mở Slide Keynote (10:00)**.
Phím tắt: `←` / `→` đổi slide, `N` mở ghi chú, `Esc` thoát. Bấm ▶ trên đồng hồ khi bắt đầu nói.

Nội dung trên slide lấy từ `src/data/outbox-v2/talk-guide.ts`. Sửa ở đó thì sửa cả file này.

| # | Slide | Thời lượng | Mốc kết thúc |
|---|---|---|---|
| 1 | Bài toán (`problem_pattern`) | 0:40 | 0:40 |
| 2 | Dual Write (`dual_write`) | 0:40 | 1:20 |
| 3 | Tiến hóa (`GĐ 0 → GĐ 5`) | 2:00 | 3:20 |
| 4 | Outbox (3 bước + Stress Test GĐ 5) | 1:15 | 4:35 |
| 5 | Độ tin cậy (Idempotency · Multi-Relay · Ordering) | 1:10 | 5:45 |
| 6 | Sự cố & Phục hồi (5 kịch bản) | 1:15 | 7:00 |
| 7 | Vận hành (4 trụ Production) | 1:00 | 8:00 |
| 8 | Trade-off (Polling vs CDC · Khi không dùng) | 1:00 | 9:00 |
| 9 | Tóm tắt | 0:30 | 9:30 |
| 10 | Hỏi đáp | — | — |

Nếu tới mốc 3:20 mà chưa xong Slide 3, nhảy thẳng từ GĐ 2 sang GĐ 5 rồi qua Slide 4.
Nếu tới mốc 7:00 mà chưa xong Slide 6, chỉ trình diễn 2 kịch bản **Crash** và **Poison** rồi sang Slide 7.

---

## Slide 1 — Bài toán: Dual-Write vs Transactional Outbox (0:00 → 0:40)

Màn hình mở ở chế độ **So sánh Trước / Sau** (trái: Dual-Write gãy giữa 2 lệnh; giữa: cột `Δ THAY ĐỔI`; phải: Outbox 1 ACID TX).

> Khách đặt đơn #8842. Order Service lưu đơn vào database xong, đang định gửi sự kiện `OrderCreated` cho kho
> thì pod bị kill vì deploy. Đơn có trong database, nhưng kho không hề biết: hàng không được giữ, có thể bán
> vượt tồn, và không ai phát hiện cho tới khi khách khiếu nại.
>
> Đây là bài toán **Dual Write**. Chỉ vào khung phải: **Transactional Outbox** gộp đơn hàng và dòng `outbox` vào
> đúng 1 ACID transaction, rồi để Relay chuyển đi ngoài transaction và Consumer xử lý idempotent.
>
> Trong 10 phút này mình sẽ đi 7 mảnh ghép: bài toán → tiến hóa → cơ chế cốt lõi → độ tin cậy/song song →
> sự cố & phục hồi → vận hành → trade-off.

**Nếu bị hỏi "chuyện này hiếm lắm, có đáng không?"**: hiếm trên từng request, nhưng ở quy mô lớn thì chắc chắn
xảy ra. Mỗi lần deploy, OOM hay mất mạng là một cơ hội. Khi xảy ra thì không ai phát hiện.

## Slide 2 — Dual Write gãy theo cả 2 chiều (0:40 → 1:20)

Bấm toggle giữa **Chiều 1 (Ghost)** ↔ **Chiều 2 (Phantom)**, rồi chỉ 3 ô cách chữa thất bại ở đáy sơ đồ.

> Dual Write là ghi vào 2 hệ thống độc lập — database và message broker — mà **không có ranh giới nguyên tử
> chung**. Ghi tuần tự cũng dính; vấn đề không nằm ở chữ "đồng thời".
>
> Nó lệch theo **2 chiều**. Chiều 1 (**Ghost**): ghi DB trước rồi chết trước publish → DB có đơn, sự kiện mất.
> Bấm sang Chiều 2 (**Phantom**): đảo thứ tự publish trước rồi DB lỗi rollback → sự kiện đã đi, đơn ma.
>
> 3 cách chữa quen thuộc đều gãy: **Retry** nằm trong RAM chết cùng process; **Publish trong TX** khiến broker
> chậm làm cạn DB pool mà COMMIT lỗi vẫn ra Phantom; **2PC/XA** không được Kafka/NATS/RabbitMQ hỗ trợ.
>
> Kết luận: **không thể ghi nguyên tử vào 2 hệ thống. Chỉ ghi 1 nơi, rồi chuyển đi sau.**

**Nếu bị hỏi "sao không dùng 2PC?"**: các broker phổ biến không hỗ trợ XA/2PC với DB; kể cả làm được, 2PC giữ lock
suốt 2 pha và buộc DB sống chết cùng broker.

## Slide 3 — Tiến hóa: GĐ 0 → GĐ 5 (1:20 → 3:20)

Màn hình mở sẵn thang tiến hóa 6 giai đoạn (`GĐ 0 → GĐ 5`) kèm mô phỏng lỗi tương tác.

1. **(15s) GĐ 0 — Monolith 1 DB:**
   > Nếu chưa tách DB thì **đừng dùng Outbox** — dùng thẳng local ACID. Tách DB là mất ranh giới ACID chung.
2. **(40s) GĐ 1 → GĐ 2 — Dual-Write & Publish trong TX:**
   > Bấm **Mô phỏng** trên GĐ 1 (`Ghost`) rồi nhảy GĐ 2 (`NATS Lag 500ms + Burst`): publish trong transaction
   > vẫn sinh Phantom khi COMMIT lỗi, lại còn giữ connection chờ mạng làm cạn DB pool và kéo sập API.
3. **(45s) GĐ 3 → GĐ 4 — Basic Outbox & Quên bảo vệ phía Consumer:**
   > GĐ 3 tách bảng outbox giải phóng API, nhưng nhiều relay SELECT thường gây Race / Stale Overwrite.
   > GĐ 4 sửa xong phía Publisher nhưng quên Consumer Inbox & Quarantine thì vẫn trừ tiền 2x và tắc hàng đợi vì Poison.
4. **(20s) GĐ 5 — Production Baseline:**
   > Nhấn **Tiếp → GĐ 5**: Atomic TX + `SKIP LOCKED`/Fencing + Consumer Inbox + Durable Quarantine.

**Nếu bị hỏi "đảo thứ tự publish trước rồi mới commit có hơn không?"**: không, chỉ đổi Ghost thành Phantom.

## Slide 4 — Outbox: Ghi 1 nơi, chuyển đi sau (3:20 → 4:35)

Slide mở ở **Toàn cảnh** (3 bước + khung nét đứt 1 transaction). Bấm lần lượt **Bước 1 → 2 → 3**, rồi chuyển tab
**Mô phỏng GĐ 5 (Stress Test)**.

> **Bước 1.** Trong cùng 1 transaction: INSERT đơn hàng và INSERT 1 dòng vào bảng `outbox` — "cần báo kho: đơn #8842".
> Commit thì cả hai cùng có, rollback thì cả hai cùng mất. Dual Write biến mất vì ta chỉ ghi vào 1 database.
>
> **Bước 2.** Một relay riêng đọc bảng outbox (ngoài transaction của API), publish lên broker, thành công mới đánh dấu
> `PUBLISHED`. Relay chết thì dòng vẫn nằm trong DB, lần sau gửi lại.
>
> **Bước 3.** Relay chết sau publish mà trước khi đánh dấu `PUBLISHED` thì sự kiện bị gửi lại. Vì vậy consumer phải
> **idempotent**: ghi `event_id` vào `processed_events` trong cùng transaction với việc trừ hàng, rồi mới ACK.

Bấm tab **"Mô phỏng GĐ 5 (Stress Test)"** → Tự chạy:

> Broker sập, replay sự kiện cũ, poison event — cùng lúc. Không mất đơn, không trừ kép, không nghẽn dây chuyền.
> Message trùng vẫn đến, nhưng tạo **0 duplicate side-effect**.

## Slide 5 — Độ tin cậy: Chống trùng, Song song & Thứ tự (4:35 → 5:45)

Chuyển qua 3 tab SVG (`1 · Idempotency`, `2 · Multi-Relay & Fencing`, `3 · Ordering`).

1. **(25s) Tab 1 — Idempotency:**
   > Trùng đến từ **cả hai đầu** (relay chết trước `PUBLISHED`, consumer chết trước `ACK`). Dedup ở broker chỉ kéo dài
   > vài phút, nên `INSERT processed_events(event_id) ON CONFLICT DO NOTHING` trong cùng TX nghiệp vụ là bắt buộc.
2. **(25s) Tab 2 — Multi-Relay & Fencing:**
   > Scale nhiều relay dùng `FOR UPDATE SKIP LOCKED` + lease 30s (`locked_until`). Khi Relay cũ bị GC pause quá 30s tỉnh
   > dậy, `claim_generation` (fencing token) chặn nó ghi đè trạng thái DB (`0 Rows Affected`).
   > *(Lưu ý: Fencing chặn ghi DB, không thu hồi được gói đã gửi lên broker — consumer idempotent chặn nốt.)*
3. **(20s) Tab 3 — Per-Aggregate Ordering:**
   > `SKIP LOCKED` tự nó phá thứ tự giữa các sự kiện cùng đơn. Giải quyết bằng chia làn theo `aggregate_id` (chỉ claim
   > sự kiện cũ nhất chưa gửi của mỗi aggregate) kết hợp consumer kiểm tra version: `version > last + 1` thì `NAK with delay`,
   > còn `version <= last` thì bỏ qua và `ACK`.

## Slide 6 — Sự cố & Phục hồi: 5 kịch bản trên 1 sơ đồ (5:45 → 7:00)

Bấm lần lượt 5 nút kịch bản trên sơ đồ Recovery (~15s mỗi kịch bản):

1. **1 · Crash:** Relay chết giữa chừng → hết lease 30s → Standby Relay reclaim với `claim_generation` mới, không mất tin.
2. **2 · Timeout:** Publish / ACK quá hạn → cắt theo deadline cứng và retry có backoff, DB Pool của Order API hoàn toàn tách biệt.
3. **3 · Broker Down:** Broker sập 5 phút → Order API vẫn trả `200 OK`, Outbox DB giữ backlog bền và tự xả khi Broker hồi.
4. **4 · Poison:** Payload hỏng schema → ghi bền vào `event_quarantine` (idempotent) **trước** khi gọi `msg.term()`, mở tắc hàng đợi mà không mất dữ liệu.
5. **5 · Replay:** Archive Replay ngày thứ 45 → cửa sổ dedup broker đã hết từ lâu, nhưng Consumer Inbox giữ ≥ 90 ngày chặn sạch trừ kép.

**Nếu bị hỏi "NATS gọi `msg.term()` có tự đưa sang DLQ không?"**: không. `Term()` chỉ dừng delivery trên JetStream;
phải ghi Durable Quarantine idempotent trước khi gọi `Term()`.

## Slide 7 — Vận hành Production: 4 trụ cột (7:00 → 8:00)

Bấm lần lượt 4 góc phần tư (`Retry & Backoff`, `Monitoring`, `Retention`, `Partitioning`), ~15s mỗi trụ:

1. **Retry & Backoff:** Exponential backoff (`1s → 2s → 4s → 8s`) + full jitter tránh retry storm; giới hạn số lần thử (bounded retry) rồi đẩy Quarantine + Alert.
2. **Monitoring (4 chỉ số vàng):** Quan trọng nhất là **Oldest PENDING Age** (tuổi sự kiện chưa gửi cũ nhất — tăng vọt nghĩa là relay/broker đang kẹt), kèm **Quarantine > 0**, **Outbox Size**, **Consumer Lag**.
3. **Retention Alignment:** Broker dedup chỉ ~2 phút; nếu Archive cho phép Replay 90 ngày thì bảng `processed_events` phải giữ tối thiểu **90 ngày** (hoặc có Business Idempotency Key bền lâu hơn).
4. **Cleanup & Partitioning:** Chia partition theo thời gian → Archive (có integrity check) → kiểm tra **0 dòng unresolved** → `DETACH`/`DROP PARTITION` ở `O(1)`, 0 bloat. Tuyệt đối tránh `DELETE` hàng loạt.

## Slide 8 — Trade-off: Polling vs CDC & Khi KHÔNG dùng (8:00 → 9:00)

> Cái giá phải trả: thêm độ trễ (tối đa 1 chu kỳ polling), thêm bảng phải dọn, thêm relay phải vận hành & giám sát,
> và bắt buộc chấp nhận at-least-once (mọi consumer phải idempotent).
>
> So sánh 2 cách đọc outbox: **Polling** đơn giản, chạy mọi DB nhưng trễ hơn và tốn query; **CDC (Debezium đọc WAL)**
> trễ thấp gần realtime nhưng phải vận hành thêm connector và có rủi ro **WAL phình đầy ổ** khi connector chết lâu.
>
> **3 trường hợp KHÔNG dùng Outbox:** Monolith chung 1 DB (dùng local ACID); dữ liệu chấp nhận mất (log, clickstream,
> metrics); hoặc không có consumer tiêu thụ bất đồng bộ.

## Slide 9 — Tóm tắt (9:00 → 9:30)

Đọc 3 dòng **Là gì / Được / Trả giá**, dừng một nhịp, rồi chốt:

> **Đừng cố ghi 2 nơi cùng lúc. Ghi 1 nơi cho chắc, rồi chuyển đi sau.**

---

## Slide 10 — Ngân hàng hỏi đáp

Mỗi câu trả lời không quá 30 giây. Câu không chắc: thừa nhận, ghi lại, hẹn trả lời sau.

**Q1. Sao không dùng 2PC?**
Các broker phổ biến (Kafka, RabbitMQ, NATS) không hỗ trợ XA/2PC với database. Kể cả làm được, 2PC giữ lock suốt
2 pha và buộc database sống chết cùng broker; coordinator chết giữa prepare và commit thì các bên bị treo.
Outbox vẫn nhận đơn khi broker sập và gửi bù sau.

**Q2. Outbox có đảm bảo exactly-once không?**
Không, chỉ at-least-once. Trùng đến từ relay (chết sau khi broker nhận, trước khi đánh dấu) và từ consumer (chết trước ACK).
"Exactly-once" thực tế là at-least-once + consumer idempotent.

**Q3. Kafka có transaction, sao không dùng luôn?**
Kafka transaction chỉ nguyên tử trong phạm vi Kafka (consume → process → produce), không bao gồm database bên ngoài.

**Q4. Đã có dedup ở broker (`Nats-Msg-Id`, Kafka idempotent producer), bỏ `processed_events` được không?**
Không. Dedup của broker chỉ chặn trùng phía publish trong một cửa sổ ngắn. Nó không chặn consumer xử lý xong rồi chết
trước ACK, cũng không chặn khi replay sự kiện cũ.

**Q5. `PUBLISHED` có nghĩa là kho đã xử lý xong?**
Không. `PUBLISHED` chỉ là broker đã xác nhận nhận được (`PubAck`). Consumer có thể đang lag, đang retry hoặc lỗi.
Ba trạng thái `Outbox PUBLISHED` ≠ `Consumer ACK` ≠ `Business Completion` độc lập với nhau.

**Q6. Có cách nào khác ngoài Outbox không?**
"Listen to yourself": publish trước, chính service tự consume để ghi database — đổi lại đọc ngay sau khi ghi có thể
chưa thấy, và broker thành nguồn chân lý. Hoặc CDC đọc thẳng bảng nghiệp vụ — nhưng khi đó schema database lộ ra
thành hợp đồng sự kiện.

**Q7. Fencing token để làm gì?**
Relay bị GC pause lâu hơn lease, dòng bị relay khác lấy lại, rồi relay cũ tỉnh dậy ghi đè trạng thái.
Mỗi lần claim tăng `claim_generation`; UPDATE chỉ thành công khi generation còn khớp. Nó **không** chặn gửi trùng lên broker.

**Q8. Chọn chu kỳ polling thế nào?**
Đánh đổi giữa độ trễ và tải lên database. Poll ngay lần nữa khi batch vừa đầy, ngủ lâu hơn khi rỗng, hoặc dùng
`LISTEN/NOTIFY` của Postgres để đánh thức relay. Con số cụ thể phải đo trên tải thật.

**Q9. Dọn bảng outbox thế nào?**
Partition theo thời gian, archive rồi `DETACH`/`DROP PARTITION` khi mọi dòng đã ở trạng thái cuối (0 dòng unresolved).
Tránh `DELETE` hàng loạt vì gây bloat và đè autovacuum.

**Q10. Payload sự kiện nên chứa gì?**
Hybrid Event: đủ để consumer xử lý mà không phải gọi ngược lại, hạn chế PII. Tách bạch 3 định danh `event_id` (danh tính),
`aggregate_version` (thứ tự state) và `event_version` (phiên bản schema).

**Q11. Cần giám sát những gì?**
Tuổi của sự kiện cũ nhất chưa gửi (`Oldest PENDING Age` — quan trọng nhất), số sự kiện lỗi, kích thước bảng outbox,
consumer lag, và số sự kiện trong quarantine.

**Q12. Outbox liên quan gì tới Saga?**
Saga là quy trình nhiều bước giữa các service; mỗi bước cần phát sự kiện tin cậy. Outbox là "đường ống",
Saga là "kịch bản" điều phối và bù trừ.

**Q13. Scale nhiều consumer trên NATS JetStream mà vẫn giữ thứ tự theo aggregate thế nào?**
JetStream không có Kafka-like key partitioning tự động. Cần chia partition theo `(aggregate_type, aggregate_id)` ở tầng ứng
dụng hoặc subject topology bằng Consistent/Rendezvous Hashing (tránh `hash(key) % worker_count` vì đổi số worker sẽ xáo trộn
ánh xạ), kèm Dynamic Lease Ownership và kiểm tra Fencing tại state boundary. Phân biệt rõ: *Application Partition Ownership ≠ JetStream Consumer Ownership*.

---

## Phụ lục — Kiến thức cần chắc

*(Ghi chú đồng bộ trạng thái: trong deck thuyết trình v2, `PENDING` tương đương trạng thái `NEW` ở Decision 06 / `outbox` Deep Dive; vòng đời đầy đủ là `PENDING/NEW → PROCESSING → PUBLISHED | FAILED | DEAD_LETTER`.)*

### Claim dòng outbox an toàn với nhiều relay (kèm Head-of-Line Ordering)

```sql
-- Bước 1: claim ngắn (transaction rất ngắn, COMMIT trước khi gọi broker)
WITH head_of_line AS (
  SELECT DISTINCT ON (aggregate_type, aggregate_id)
         created_at, id
  FROM outbox_events
  WHERE (status IN ('PENDING', 'FAILED') AND next_retry_at <= now())
     OR (status = 'PROCESSING' AND locked_until < now())  -- reclaim dòng của relay đã chết
  ORDER BY aggregate_type, aggregate_id, aggregate_version ASC
),
picked AS (
  SELECT o.created_at, o.id
  FROM outbox_events o
  JOIN head_of_line h ON o.created_at = h.created_at AND o.id = h.id
  ORDER BY o.created_at ASC
  LIMIT 100
  FOR UPDATE OF o SKIP LOCKED                              -- bỏ qua dòng relay khác đang giữ
)
UPDATE outbox_events o
SET status = 'PROCESSING',
    locked_by = $1,
    locked_until = now() + interval '30 seconds',
    claim_generation = o.claim_generation + 1,
    attempts = o.attempts + 1
FROM picked p
WHERE o.created_at = p.created_at AND o.id = p.id
RETURNING o.*;
COMMIT;

-- Bước 2: publish lên broker (ngoài transaction, kèm Nats-Msg-Id = event_id)

-- Bước 3: đánh dấu PUBLISHED kèm partition key (created_at) + fencing token
UPDATE outbox_events
SET status = 'PUBLISHED',
    published_at = now(),
    locked_by = NULL,
    locked_until = NULL
WHERE created_at = $1
  AND id = $2
  AND locked_by = $3
  AND claim_generation = $4;
```

- Relay chết → lease hết hạn → relay khác lấy lại với `claim_generation` mới. Cái giá: có thể gửi trùng → consumer phải idempotent.
- Cách đơn giản hơn: giữ `FOR UPDATE` trong lúc publish; relay chết thì kết nối đứt, database tự nhả lock.
  Đổi lại transaction giữ connection khi chờ mạng — quay lại bệnh của GĐ 2, chỉ nhẹ hơn.

### Vì sao `SKIP LOCKED` phá thứ tự

Đơn #8842 có `Created` (v1) và `Cancelled` (v2). Nếu không dùng `head_of_line`, Relay A khoá v1, Relay B bỏ qua v1 và
gửi v2 trước. Retry cũng gây hệ quả tương tự (v1 lỗi phải thử lại, v2 đã đi).

Cách xử lý: kết hợp **Per-aggregate head-of-line claiming** ở Postgres + **Consumer sequence validation**:
- `version > last + 1` (thiếu version / gap) → `ROLLBACK` + `NAK with delay` (không âm thầm bỏ qua gap).
- `version <= last` (event cũ / duplicate) → bỏ qua side-effect và `ACK`.

> *SKIP LOCKED giải quyết tranh chấp, nhưng tự nó phá thứ tự. Thứ tự phải được thiết kế theo từng aggregate.*

### Consumer idempotent đúng cách

```sql
BEGIN;
-- 1. Kiểm tra thứ tự aggregate (nếu yêu cầu strict ordering)
--    version > last + 1 → ROLLBACK + msg.nak(delayMs)
--    version <= last    → COMMIT + msg.ack() (idempotent skip)

-- 2. Chèn event_id vào Inbox trong cùng transaction
INSERT INTO processed_events (event_id) VALUES ($1) ON CONFLICT DO NOTHING;
-- 0 dòng được chèn → đã xử lý rồi → COMMIT và ACK, không làm gì thêm

-- 3. Cập nhật nghiệp vụ trong CÙNG transaction
UPDATE inventory SET reserved = reserved + $qty WHERE sku = $sku;
COMMIT;
-- 4. Chỉ gọi msg.ack() SAU KHI COMMIT thành công
```

Kiểm tra key ở một bước rồi ghi nghiệp vụ ở bước khác là sai: crash ở giữa hai bước, hoặc hai consumer chạy song song,
vẫn trừ kho 2 lần. `processed_events` phải giữ ít nhất bằng khoảng thời gian có thể replay sự kiện (ví dụ ≥ 90 ngày).
