---
name: masterlab-architecture
description: Hướng dẫn tiêu chuẩn (Playbook & Skill Spec) để thiết kế và mở rộng các repository học tập kiến trúc hệ thống (System Design & Concurrency MasterLab), áp dụng chuẩn 7 Section, giao diện Cockpit mật độ cao, tiêu chuẩn song ngữ kỹ thuật Technical Hybrid, và quy trình CI/CD GitHub.
---

# MasterLab Architecture Skill Specification

Playbook này định nghĩa bộ tiêu chuẩn vàng để xây dựng, phát triển và mở rộng các kho lưu trữ học tập mô phỏng kiến trúc hệ thống phân tán (Distributed Systems & Concurrency Interactive Lab) theo chuẩn TechMaster Architect / Concurrency Hub.

---

## 1. Cấu Trúc Thư Mục Chuẩn (Multi-Directory Domain Tree)

Mỗi chủ đề kiến trúc phân tán mới được đóng gói thành một Domain độc lập:

```text
src/
├── types/
│   └── architecture.ts              # Contract Types (TypeScript Interface & Unions)
├── modules/                         # Multi-topic Domain Modules
│   └── <topic_name>/                # Ví dụ: caching, grpc, saga, ratelimiting, cqrs
│       ├── index.ts                 # Module entrypoint & metadata
│       └── labs/                    # Danh sách bài Lab theo cấp độ
│           ├── lab1_<slug>.ts       # Beginner / Foundation Lab
│           ├── lab2_<slug>.ts       # Intermediate / Advanced Lab
│           └── lab3_<slug>.ts       # Senior Edge-Case Lab
├── data/
│   └── <topic_name>ModuleData.ts    # Dữ liệu 7 Sections đầy đủ của topic
└── components/                      # UI components tái sử dụng (Cockpit layout, Inspector, Stepper)
```

---

## 2. Tiêu Chuẩn 7 Phân Khu Bắt Buộc (7 Core Sections)

Mỗi topic kiến trúc phải cung cấp đầy đủ 7 phân khu sau mà không được bỏ sót:

1. **Lý do & Tiến hóa (Evolution Matrix)**:
   - Mô tả nỗi đau thực tế (pain points) của giải pháp cũ (legacy approach).
   - Bảng ma trận so sánh 5 chiều: Cơ chế đồng bộ, Băng thông mạng, Tải CPU, Độ trễ (P99 latency), Nguy cơ lỗi (Failure mode).
2. **Mô phỏng Primitives (Topology + Stepper + Wire Inspector)**:
   - Sơ đồ topo mạng trực quan (Client, Gateway, Cache, Service, Database).
   - Thanh điều khiển bước chạy (Play, Pause, Step Next, Step Prev, Speed 0.5x - 2x).
   - Wire Inspector hiển thị cấu trúc gói tin thô (Raw Protocol Packet) và giải mã (Decoded Frame).
3. **Sandbox Simulator**:
   - Bảng điều khiển thử nghiệm tải cao (Concurrency Slider) và tiêm lỗi (Network Delay, Packet Drop, Out-of-order, Service Crash).
   - Báo cáo chỉ số thời gian thực (Throughput, P99 Latency, Error Rate).
4. **Case Studies Thực Chiến**:
   - Phân tích sự cố thực tế từ các tech giants (Shopify, Netflix, Uber, Grab, Booking.com...).
   - Bao gồm: Bối cảnh tải cao, Cơ chế kích hoạt lỗi, Giải pháp kiến trúc áp dụng, và Số liệu cải thiện đo lường được.
5. **Từ điển Thuật ngữ (Glossary)**:
   - Danh sách thuật ngữ có phân loại danh mục (Protocol, Architecture, Reliability, Storage).
   - Hỗ trợ tìm kiếm nhanh và xem giải nghĩa chuẩn kỹ thuật.
6. **Lộ trình Phát triển (Career Roadmap & Interview Prep)**:
   - 4 cấp độ kỹ sư: Junior $\to$ Mid-level $\to$ Senior $\to$ Staff/Principal Architect.
   - Bộ câu hỏi phỏng vấn System Design thực tế kèm tiêu chí đánh giá câu trả lời.
7. **Code Lab & Quiz (Thực hành & Đánh giá)**:
   - Mô hình tư duy Matt Pocock (Mental Model Formula: $Context \to Action \to Result$).
   - Multi-File Code Viewer với tab chuyển đổi file (`.ts`, `.proto`, `.yaml`, `.sql`).
   - Terminal Simulator tương tác với nút "Simulate Execution" hiển thị log runtime.
   - Bộ câu hỏi trắc nghiệm tình huống chuyên sâu có giải thích chi tiết đáp án.

---

## 3. Tiêu Chuẩn Ngôn Ngữ: Technical Hybrid Standard

Để đảm bảo tài liệu vừa giữ được tính hàn lâm chuyên nghiệp chuẩn quốc tế, vừa giúp kỹ sư Việt Nam tiếp thu nhanh nhất, quy tắc biên soạn ngôn ngữ tuân theo nguyên lý:

### A. Giữ Nguyên Thuật Ngữ Tiếng Anh (Zero Misleading Translation)
Không dịch máy các thuật ngữ kỹ thuật đã trở thành chuẩn quốc tế:
- **Giao thức & Đơn vị mạng**: `RESP3`, `PUSH Frame`, `HTTP/2 Multiplexing Streams`, `Protobuf Binary Wire Format`, `TCP Handshake`, `gRPC Trailers`.
- **Mẫu thiết kế & Khái niệm phân tán**: `Client Tracking`, `BCAST Mode`, `Saga Orchestration`, `Choreography`, `Pivot Step`, `Compensating Transaction`, `Transactional Outbox Pattern`, `CDC WAL`, `Semantic Lock`, `Idempotency Key`.
- **Trạng thái & Lệnh**: `CLIENT TRACKING on`, `BCAST`, `COMMIT`, `ROLLBACK`, `402 Payment Required`, `CANCEL_REQUESTED`.

### B. Ưu Tiên Tiếng Việt Tự Nhiên Cho Phần Diễn Giải
- Giải thích cơ chế, bối cảnh, sự cố và tư duy thiết kế bằng tiếng Việt đời thực, văn phong kỹ sư thực chiến.
- **Tránh xa văn phong AI Slop**: Không dùng các từ sáo rỗng như "cách mạng hóa", "bức tranh toàn cảnh nhiệm màu", "trợ thủ đắc lực vô song".
- Thay vào đó dùng ngôn từ chính xác: "giảm tải truy vấn", "triệt tiêu race condition", "nghẽn cổ chai", "bão truy vấn làm sập database", "bảo toàn tính nhất quán cuối cùng".

### C. Ghi Nhãn Song Ngữ Khi Cần
- Ví dụ: `Pivot Step (Bước then chốt không thể hoàn tác)`, `Compensable Transactions (Giao dịch có thể bù trừ)`, `Invalidation Storm (Cơn bão vô hiệu hóa cache)`.

---

## 4. Tiêu Chuẩn Giao Diện (UI & UX Cockpit)

- **Mật độ thông tin cao (High Density)**: Không có padding/margin thừa; sử dụng layout 2 cột split-pane (trái: mô phỏng/code, phải: inspector/metrics).
- **Zero-Pill Discipline**: Hạn chế lạm dụng badge bo tròn lòe loẹt. Dùng viền sắc cạnh và tag kỹ thuật rõ ràng.
- **Bảo toàn độ tương phản Code Block**: Cả ở Dark Mode lẫn Light Mode, toàn bộ các khung Code Snippet, Terminal và Wire Inspector đều dùng nền tối chuyên dụng (`bg-slate-900` / `bg-slate-950`) để syntax highlight luôn nổi bật theo chuẩn GitHub / Stripe Docs.
- **Phản hồi trạng thái tức thì**: Các nút bấm có trạng thái `active`, `hover`, spinner và badge trạng thái rõ ràng.

---

## 5. Tiêu Chuẩn Thiết Kế Slide Visual-First (Keynote Strict & Interactive Charts)

Mọi bài giảng trình chiếu trong ứng dụng phải tuân thủ nguyên tắc **"Show, Don't Wall-of-Text"** (trực quan hóa trước, chữ tối thiểu), kết hợp Phương pháp Feynman 4 bước với bộ skill `slides` + `diagram-design` + `archify`:

### A. Kỷ Luật "Ít Chữ" & Khung Hình 1 Màn Hình (`100vh`)
- **Giới hạn mật độ chữ**: Mỗi mặt slide chỉ giữ **≤ 30–40 từ hiển thị trực tiếp** (1 tiêu đề cốt lõi + nhãn ngắn trên node/biểu đồ/KPI). Tuyệt đối không viết đoạn văn 3–5 dòng trên mặt slide.
- **Đẩy diễn giải sâu ra khỏi mặt slide**: Toàn bộ lời giảng chi tiết, ngữ cảnh đầy đủ và ghi chú Feynman nằm trong **Speaker Notes Side Drawer** (bật/tắt nhanh bằng phím **`N`**, trượt overlay bên phải không làm co giật bố cục) hoặc bung ra theo dạng **click-to-inspect** khi bấm vào từng khối.
- **Khung hình khóa chuẩn Desktop (`h-screen`)**: Trên màn hình desktop (`lg+`), toàn bộ Header + Slide Canvas + Filmstrip Footer vừa khít `100vh`, không phát sinh thanh cuộn dọc bất ngờ.

### B. Bản Đồ Trực Quan Bắt Buộc Cho Mạch 8 Slide
Mỗi slide phải neo vào **đúng 1 khối đồ họa, flow chart hoặc biểu đồ tương tác làm trung tâm**:
1. **Slide 1 — Ẩn dụ ELI5**: Sơ đồ luồng SVG 2 tầng (*Đời thực ↔ Hệ thống*), click từng khối để sáng đường nối ánh xạ.
2. **Slide 2 — Tiến hóa & Điểm nghẽn**: Sơ đồ dòng thời gian tương tác 3 thế hệ — chọn mốc để sáng đỏ vị trí bottleneck trên luồng.
3. **Slide 3 — Ngộ nhận Production**: Thẻ tương tác lật/chuyển chế độ *"Ngộ nhận → Thực tế"* ngắn gọn kèm nhãn rủi ro cụ thể.
4. **Slide 4 — Bản chất & Kiến trúc sống**: Nhúng trực tiếp `PacketFlowCanvas` chiếm `~75–80%` diện tích slide, tích hợp điều khiển bước chạy và **nút Tiêm lỗi 1-click (Live Fault Demo)**; chi tiết bước/node thu gọn thành thanh 1 dòng + popover.
5. **Slide 5 — Sequence & Hợp đồng mạng**: Nhúng trực tiếp `InteractiveSequenceCanvas` chiếm tối đa khung hình; Wire Frame và ghi chú giao thức mở qua ngăn kéo/popover khi cần soi.
6. **Slide 6 — Đánh đổi Kiến trúc**: Biểu đồ thanh so sánh 5 chiều giữa các phương án kèm **3 nút bối cảnh nhanh** (click bối cảnh → tự highlight giải pháp khuyến nghị + lý do 1 dòng).
7. **Slide 7 — Case Study Thực Chiến**: Biểu đồ cột ngang định lượng **Before / After** (`tabular-nums`, nổi bật tỷ lệ cải thiện) đi kèm chuỗi luồng 3 khối *Điểm nghẽn → Giải pháp → Kết quả*.
8. **Slide 8 — Tự giảng lại (Teach-Back Check)**: Ô tự diễn đạt lưu bền vững trên `localStorage` kèm 3 tiêu chí đối chiếu trực quan và nút chuyển thẳng vào Code Lab & Quiz.

### C. Kỷ Luật Biểu Đồ & Tương Tác
- Mọi sơ đồ/biểu đồ đều phải dùng thuần SVG hoặc Tailwind layout sạch (không dùng `<foreignObject>` trong SVG exportable), tương thích đầy đủ cả Light Mode và Dark Mode.
- Mọi số liệu, phần trăm, bước chạy dùng `font-mono tabular-nums`; tiêu đề slide dùng `text-wrap: balance`; không dùng viền trái dày (`border-l-4`) hay cụm pill trang trí dày đặc.

---

## 6. Quy Trình Đồng Bộ GitHub Bằng Personal Access Token

Quy trình chuẩn để liên kết và push mã nguồn lên GitHub tự động từ AI Studio:

1. **Lưu Token an toàn**:
   - Token GitHub và thông tin cấu hình được lưu vào file `.env` ở thư mục gốc.
   - File `.env` PHẢI luôn nằm trong `.gitignore` để không bao giờ bị lộ ra ngoài.
2. **Push mã nguồn qua Authenticated URL**:
   - Sử dụng lệnh Git tạm thời với định dạng: `https://<TOKEN>@github.com/<USERNAME>/<REPO>.git`.
   - Ngay sau khi push xong, remote URL được reset về URL chuẩn không chứa token (`https://github.com/<USERNAME>/<REPO>.git`).
3. **Phân quyền tối thiểu**:
   - Khuyến nghị sử dụng GitHub Fine-grained Personal Access Token chỉ cấp quyền `Read and Write` trên 1 repository chỉ định với hạn dùng ngắn.

