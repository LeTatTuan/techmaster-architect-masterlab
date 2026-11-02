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

## 5. Quy Trình Đồng Bộ GitHub Bằng Personal Access Token

Quy trình chuẩn để liên kết và push mã nguồn lên GitHub tự động từ AI Studio:

1. **Lưu Token an toàn**:
   - Token GitHub và thông tin cấu hình được lưu vào file `.env` ở thư mục gốc.
   - File `.env` PHẢI luôn nằm trong `.gitignore` để không bao giờ bị lộ ra ngoài.
2. **Push mã nguồn qua Authenticated URL**:
   - Sử dụng lệnh Git tạm thời với định dạng: `https://<TOKEN>@github.com/<USERNAME>/<REPO>.git`.
   - Ngay sau khi push xong, remote URL được reset về URL chuẩn không chứa token (`https://github.com/<USERNAME>/<REPO>.git`).
3. **Phân quyền tối thiểu**:
   - Khuyến nghị sử dụng GitHub Fine-grained Personal Access Token chỉ cấp quyền `Read and Write` trên 1 repository chỉ định với hạn dùng ngắn.
