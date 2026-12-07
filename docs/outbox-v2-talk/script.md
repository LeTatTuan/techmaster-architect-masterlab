# Transactional Outbox — Kịch bản thuyết trình 10 phút

Deck nằm ở chủ đề **04b · Outbox v2 · Talk 10 phút** → bấm **Mở Slide Keynote (10:00)**.
Phím tắt: `←` / `→` đổi slide, `N` mở ghi chú, `Esc` thoát. Bấm ▶ trên đồng hồ khi bắt đầu nói.

Nội dung trên slide lấy từ `src/data/outbox-v2/talk-guide.ts`. Sửa ở đó thì sửa cả file này.

| # | Slide | Thời lượng | Mốc kết thúc |
|---|---|---|---|
| 1 | Bài toán | 0:45 | 0:45 |
| 2 | Dual Write | 0:45 | 1:30 |
| 3 | Mô phỏng (GĐ 1–2) | 2:30 | 4:00 |
| 4 | Outbox (3 bước + GĐ 5) | 1:30 | 5:30 |
| 5 | 4 edge case | 2:30 | 8:00 |
| 6 | Trade-off | 1:15 | 9:15 |
| 7 | Tóm tắt | 0:30 | 9:45 |
| 8 | Hỏi đáp | — | — |

Nếu tới mốc 4:00 mà chưa xong slide 3, bỏ tab "Mô phỏng tương tác" và sang slide 4.
Nếu tới mốc 8:00 mà chưa xong slide 5, bỏ các nút "Xem mô phỏng".

---

## Slide 1 — Bài toán (0:00 → 0:45)

> Khách đặt đơn #8842. Order Service lưu đơn vào database xong, đang định gửi sự kiện `OrderCreated` cho kho
> thì pod bị kill vì deploy. Đơn có trong database, nhưng kho không hề biết: hàng không được giữ, có thể bán
> vượt tồn, và không ai phát hiện cho tới khi khách khiếu nại.
>
> Đây là bài toán **Dual Write**. Transactional Outbox là cách giải phổ biến nhất.
>
> Mình sẽ đi 4 phần: bài toán, các cách thử và vì sao gãy, edge case khi lên production, và cái giá phải trả.

**Nếu bị hỏi "chuyện này hiếm lắm, có đáng không?"**: hiếm trên từng request, nhưng ở quy mô lớn thì chắc chắn
xảy ra. Mỗi lần deploy, OOM hay mất mạng là một cơ hội. Khi xảy ra thì không ai phát hiện.

## Slide 2 — Dual Write (0:45 → 1:30)

> Dual Write là ghi vào 2 hệ thống độc lập — database và message broker — mà **không có ranh giới nguyên tử
> chung**. Ghi tuần tự cũng dính; vấn đề không nằm ở chữ "đồng thời".
>
> Nó lệch theo **2 chiều**. Ghost: database có đơn, sự kiện mất. Phantom: sự kiện đã đi, database rollback.
>
> Hai cách chữa quen thuộc đều gãy. Retry thì nằm trong RAM: process chết sau COMMIT là không ai nhớ phải retry.
> Đưa publish vào trong transaction thì broker không tham gia transaction đó: COMMIT lỗi sau khi publish vẫn ra
> Phantom, lại còn giữ connection trong lúc chờ mạng.
>
> Kết luận: **không thể ghi nguyên tử vào 2 hệ thống. Chỉ ghi 1 nơi, rồi chuyển đi sau.**

## Slide 3 — Mô phỏng (1:30 → 4:00)

Màn hình mở sẵn tab **GĐ 1 · Ghost**, đứng ở bước 1. Bấm **Bước tiếp** để đi từng mũi tên; lời dẫn của từng
bước hiện ngay trên sơ đồ. Bấm thẳng vào một mũi tên để nhảy tới bước đó.

1. **(≈50s) GĐ 1 · Ghost.** Bấm tới bước 3 (COMMIT OK):
   > Đơn đã lưu bền vững. Từ đây không rút lại được nữa.

   Bước 4–5 là nhánh trên của khung ALT, đường bình thường: publish, kho giữ hàng. Bấm sang bước 6, nhánh
   `[pod bị kill ngay sau COMMIT]`: nhánh trên mờ đi vì trong dòng thời gian này nó không xảy ra.
   > Pod chết đúng khe giữa COMMIT và publish. Retry không cứu được, vì process đã chết thì không còn ai để retry.
2. **(≈40s) GĐ 2 · Phantom.** Bấm tab, đi tới bước 3:
   > Đưa publish vào trong transaction. Connection DB bị giữ suốt lúc chờ broker.

   Bước 4: kho đã giữ hàng. Bước 6, nhánh `[COMMIT lỗi → ROLLBACK]`:
   > Broker không tham gia transaction của DB. COMMIT lỗi thì đơn mất, còn sự kiện đã đi, không thu hồi được.
3. **(≈60s) Mô phỏng tương tác.** Bấm tab, rồi bấm GĐ 2 → kịch bản "NATS Lag 500ms + Burst" → Tự chạy.
   > Tầng lỗi thứ hai của GĐ 2: mỗi transaction giữ connection trong lúc chờ broker. Broker chậm là pool cạn,
   > API đặt hàng sập theo.

Nếu lố giờ, bỏ bước 3 và chỉ nói câu trích dẫn trên. Lời dẫn ở bước 3 của tab Phantom đã nhắc chuyện cạn pool.

**Nếu bị hỏi "đảo thứ tự có hơn không?"**: không, chỉ đổi Ghost thành Phantom. Thứ tự nào cũng còn khe hở giữa 2 lệnh ghi.

## Slide 4 — Outbox (4:00 → 5:30)

Slide mở ở **Toàn cảnh**: sơ đồ đủ 3 bước, khung đứt nét xanh là ranh giới 1 transaction. Bấm lần lượt
**1 · Ghi chung**, **2 · Relay chuyển đi**, **3 · Consumer idempotent** ở góc phải, hoặc bấm thẳng vào số bước
trên sơ đồ. Bước đang chọn sáng lên kèm gói tin chạy qua; mô tả và SQL của bước đó hiện ngay trên sơ đồ.

> **Bước 1.** Trong cùng 1 transaction: INSERT đơn hàng và INSERT 1 dòng vào bảng `outbox` — "cần báo kho: đơn #8842".
> Commit thì cả hai cùng có, rollback thì cả hai cùng mất. Đây là chỗ Dual Write biến mất: ta chỉ ghi vào 1 database.
>
> **Bước 2.** Một relay riêng đọc bảng outbox, publish lên broker, thành công mới đánh dấu `PUBLISHED`.
> Relay chết thì dòng vẫn nằm trong database, lần sau gửi lại.
>
> **Bước 3.** Chỉ vào ghi chú in nghiêng: relay chết sau PUBLISH mà trước MARK PUBLISHED thì sự kiện bị gửi lại.
> Vì vậy consumer phải idempotent: ghi `event_id` vào `processed_events` cùng transaction với việc trừ hàng, rồi mới ACK.
>
> Quay về **Toàn cảnh**: Outbox đảm bảo không mất sự kiện, không có sự kiện ma. Nó **không** đảm bảo
> exactly-once delivery — đó là việc của bước 3.

Bấm tab **"Mô phỏng GĐ 5 (Stress Test)"** → Tự chạy:

> Broker sập, replay sự kiện cũ, poison event — cùng lúc. Không mất đơn, không trừ kép, không nghẽn dây chuyền.
> Message trùng vẫn đến, nhưng không gây tác dụng phụ trùng.

## Slide 5 — 4 edge case (5:30 → 8:00)

Khoảng 35 giây mỗi case, theo nhịp *chuyện gì xảy ra → cách xử lý*.

1. **Gửi trùng.** Trùng đến từ **cả hai đầu**: relay chết sau khi broker nhận nhưng trước khi đánh dấu `PUBLISHED`;
   consumer chết sau khi trừ kho nhưng trước khi ACK. Cách xử lý: ghi `event_id` vào `processed_events` (unique)
   **trong cùng transaction** với việc trừ kho. Dedup của broker chỉ là lớp phụ.
2. **Nhiều relay.** Scale 3 relay mà SELECT thường thì cả 3 cùng gửi một dòng. Dùng `FOR UPDATE SKIP LOCKED`;
   thêm lease để relay chết thì dòng không kẹt; thêm fencing token để relay "tỉnh dậy" sau GC pause không ghi đè.
3. **Sai thứ tự.** `SKIP LOCKED` tự nó phá thứ tự: relay A khoá `Created`, relay B gửi `Cancelled` trước.
   Thứ tự phải thiết kế theo aggregate: claim sự kiện cũ nhất chưa gửi của mỗi đơn, hoặc chia key cho một worker.
4. **Poison event.** Một sự kiện lỗi vĩnh viễn: retry mãi thì tắc, bỏ qua thì mất. Phân loại lỗi; lỗi vĩnh viễn
   thì ghi bền vào bảng quarantine rồi mới bỏ qua, có alert và công cụ replay.

Nút "Xem mô phỏng" (dùng khi còn giờ): case 1 → GĐ 4 trừ tiền 2 lần, case 2 → GĐ 3 hai worker trùng dòng,
case 4 → GĐ 4 poison. Lưu ý: mô phỏng của case 1 và 4 dùng ví dụ **thanh toán / gia hạn** (invoice #991),
không phải kho hàng — nói trước một câu để khán giả không bị lạc.

## Slide 6 — Trade-off (8:00 → 9:15)

> Cái giá: thêm độ trễ — tối đa 1 chu kỳ polling; thêm bảng phải dọn; thêm relay phải vận hành và giám sát;
> và chấp nhận at-least-once.
>
> Relay có 2 cách đọc outbox. Polling đơn giản, chạy với mọi database, nhưng trễ hơn và tốn query.
> CDC đọc WAL như Debezium thì trễ thấp, nhưng phải vận hành thêm connector và có rủi ro WAL phình đầy ổ khi connector chết.
>
> Và quan trọng nhất: **khi nào không cần Outbox**. Monolith dùng chung 1 database thì dùng transaction cục bộ.
> Dữ liệu chấp nhận mất như log, clickstream thì không cần. Không ai tiêu thụ sự kiện thì đừng thêm broker chỉ cho đẹp.

## Slide 7 — Tóm tắt (9:15 → 9:45)

Đọc 3 dòng **Là gì / Được / Trả giá**, dừng một nhịp, rồi:

> **Đừng cố ghi 2 nơi cùng lúc. Ghi 1 nơi cho chắc, rồi chuyển đi sau.**

---

## Slide 8 — Ngân hàng hỏi đáp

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
Không. `PUBLISHED` chỉ là broker đã xác nhận nhận được. Consumer có thể đang lag, đang retry hoặc lỗi.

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
Partition theo thời gian, archive rồi `DETACH`/`DROP PARTITION` khi mọi dòng đã ở trạng thái cuối. Tránh `DELETE`
hàng loạt vì gây bloat và đè autovacuum. Không drop partition còn dòng lỗi.

**Q10. Payload sự kiện nên chứa gì?**
Đủ để consumer xử lý mà không phải gọi ngược lại, hạn chế dữ liệu cá nhân. Có `event_id`, `aggregate_id`, version
và `event_version` để tiến hoá schema.

**Q11. Cần giám sát những gì?**
Tuổi của sự kiện cũ nhất chưa gửi (quan trọng nhất), số sự kiện lỗi, kích thước bảng outbox, consumer lag,
số sự kiện trong quarantine.

**Q12. Outbox liên quan gì tới Saga?**
Saga là quy trình nhiều bước giữa các service; mỗi bước cần phát sự kiện tin cậy. Outbox là "đường ống",
Saga là "kịch bản" điều phối và bù trừ.

---

## Phụ lục — Kiến thức cần chắc

### Claim dòng outbox an toàn với nhiều relay

```sql
-- Bước 1: claim (transaction rất ngắn)
WITH picked AS (
  SELECT id FROM outbox
  WHERE status = 'PENDING'
     OR (status = 'IN_FLIGHT' AND locked_until < now())  -- lấy lại dòng của relay đã chết
  ORDER BY id
  LIMIT 100
  FOR UPDATE SKIP LOCKED                                  -- dòng relay khác đang giữ thì bỏ qua, không chờ
)
UPDATE outbox o
SET status = 'IN_FLIGHT',
    locked_until = now() + interval '30 seconds',
    claim_generation = o.claim_generation + 1
FROM picked
WHERE o.id = picked.id
RETURNING o.*;
COMMIT;

-- Bước 2: publish lên broker (ngoài transaction)

-- Bước 3: đánh dấu, chỉ khi generation còn khớp (fencing)
UPDATE outbox SET status = 'PUBLISHED'
WHERE id = $1 AND claim_generation = $2;
```

- Relay chết → lease hết hạn → relay khác lấy lại. Cái giá: có thể gửi trùng → consumer phải idempotent.
- Cách đơn giản hơn: giữ `FOR UPDATE` trong lúc publish; relay chết thì kết nối đứt, database tự nhả lock.
  Đổi lại transaction giữ connection khi chờ mạng — quay lại bệnh của GĐ 2, chỉ nhẹ hơn.

### Vì sao `SKIP LOCKED` phá thứ tự

Đơn #8842 có `Created` (id 1) và `Cancelled` (id 2). Relay A khoá id 1, relay B bỏ qua id 1 và gửi id 2 trước.
Retry cũng gây hệ quả tương tự (id 1 lỗi phải thử lại, id 2 đã đi).

Cách xử lý: claim sự kiện cũ nhất chưa gửi của mỗi `aggregate_id` (head-of-line), hoặc gán mỗi key cho một
worker/partition, và consumer kiểm tra version — nhảy cóc thì trả lại xử lý sau.

> *SKIP LOCKED giải quyết tranh chấp, nhưng tự nó phá thứ tự. Thứ tự phải được thiết kế theo từng aggregate.*

### Consumer idempotent đúng cách

```sql
BEGIN;
INSERT INTO processed_events (event_id) VALUES ($1) ON CONFLICT DO NOTHING;
-- 0 dòng được chèn → đã xử lý rồi → COMMIT và ACK, không làm gì thêm
UPDATE inventory SET reserved = reserved + $qty WHERE sku = $sku;
COMMIT;
-- rồi mới ACK message
```

Kiểm tra key ở một bước rồi ghi nghiệp vụ ở bước khác là sai: crash ở giữa hai bước, hoặc hai consumer chạy song song,
vẫn trừ kho 2 lần. `processed_events` phải giữ ít nhất bằng khoảng thời gian có thể replay sự kiện.
