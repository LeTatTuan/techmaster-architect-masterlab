# TechMaster Architect — System Design MasterLab

[![React 19](https://img.shields.io/badge/React-19.x-0284c7.svg)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-2563eb.svg)](https://www.typescriptlang.org)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06b6d4.svg)](https://tailwindcss.com)
[![Vite](https://img.shields.io/badge/Vite-8.x-7c3aed.svg)](https://vitejs.dev)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-059669.svg)](https://opensource.org/licenses/Apache-2.0)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FLeTatTuan%2Ftechmaster-architect-masterlab&project-name=techmaster-architect-masterlab&repository-name=techmaster-architect-masterlab)

- **Live Demo (Vercel)**: [https://techmaster-architect-masterlab.vercel.app](https://techmaster-architect-masterlab.vercel.app)
- **Repository**: [https://github.com/LeTatTuan/techmaster-architect-masterlab](https://github.com/LeTatTuan/techmaster-architect-masterlab)

**TechMaster Architect MasterLab** là nền tảng học tập, mô phỏng tương tác và trình chiếu kiến trúc hệ thống phân tán (**Distributed Systems & High Concurrency**) dành cho Backend Engineers, Tech Leads và Solution Architects. Thay vì đọc lý thuyết rời rạc, người học được trực tiếp kích hoạt các kịch bản sự cố thực tế (*Dual-Write Crash, DB Pool Exhaustion, Stale Worker GC Pause, Poison Event, Archive Replay, Cache Stampede, Deadline Cascade*) ngay trên trình duyệt.

---

## 4 Chủ Đề Kiến Trúc Cốt Lõi

### 01 · Client Caching ↔ Tracking ↔ Redis Coherence
- **Bài toán**: Stale Reads trên cache cục bộ và bão truy vấn đánh sập database (**Cache Stampede / Thundering Herd**) ở quy mô hàng trăm nghìn req/s.
- **Kiến trúc giải quyết**: Giao thức **RESP3** với `CLIENT TRACKING on`, **BCAST Mode** lọc theo Prefix Trie và cơ chế **Invalidation Buffer Token** triệt tiêu Race Condition giữa luồng đọc DB và bản tin Invalidation từ Redis.

### 02 · gRPC Internal vs. External Network
- **Bài toán**: Head-of-Line Blocking trên HTTP/1.1, chi phí CPU cao khi serialize JSON và rào cản giao tiếp giữa Web/Mobile Client với cụm Microservices nội bộ.
- **Kiến trúc giải quyết**: **HTTP/2 Multiplexing Streams**, mã hóa nhị phân **Protocol Buffers v3**, **Envoy Edge Gateway** chuyển đổi động `JSON ↔ gRPC Transcoding`, và **Deadline Propagation** + `gRPC Trailers` xuyên suốt Service Mesh.

### 03 · Distributed Saga Transactions & Compensations
- **Bài toán**: Two-Phase Commit (**2PC / XA**) giữ khóa phân tán dài gây nghẽn cổ chai và rủi ro Distributed Deadlock khi đồng bộ nhiều cơ sở dữ liệu độc lập.
- **Kiến trúc giải quyết**: **Orchestrated Saga State Machine**, chuỗi bù trừ ngược ($C_n \to C_1$), **Pivot Step**, **Semantic Lock**, **Idempotency Token** và mô hình kết hợp Transactional Outbox / CDC.

### 04 · Transactional Outbox + NATS JetStream *(19 Approved Decisions · 15 Invariants)*
- **Bài toán**: **Dual-Write Problem** giữa PostgreSQL và Message Broker (*Ghost Order* khi crash sau DB Commit, *Phantom Event* khi DB Rollback sau Publish, cạn DB Connection Pool khi nhét Network I/O vào DB Transaction).
- **Kiến trúc giải quyết**: Ghi nguyên tử Business State + `outbox_events` trong 1 PostgreSQL ACID Transaction (`D01`), **Polling Publisher** chạy `FOR UPDATE SKIP LOCKED` + **Lease TTL 30s** + **Fencing Token (`claim_generation`)** (`D04/D06/D08`), phát sự kiện lên **NATS JetStream** kèm `Nats-Msg-Id` (`D05`), bảo vệ phía Consumer bằng bảng **Consumer Inbox (`processed_events`)** khớp **90-Day Replay Horizon** (`D09/D18`), **Per-Aggregate Partitioning** (`D16/D17`), **Durable Quarantine** trước `msg.term()` (`D10/D15`) và dọn bảng bằng `DROP PARTITION < 50ms` (`D18/D19`).

---

## Điểm Nổi Bật Về Trải Nghiệm Học & Trình Chiếu

- **Chuỗi Tiến Hóa Nhân Quả & Mô Phỏng Lỗi (`GĐ 0 → GĐ 5`)**: Ở Mục 1 của Topic 04, mỗi giai đoạn giải thích rõ lỗi chí mạng của bước trước dẫn tới bước kế tiếp, đi kèm màn hình mô phỏng bảng trắng có timeline 4 nhịp (`t1 → t4`), chế độ **Tự chạy (Auto-Play)** và thanh chỉ số nhảy sống.
- **Interactive Whiteboard Case Labs & Bộ Icon Vẽ Tay (`SketchArchIcons`)**: Bộ 20 icon SVG nét vẽ tay kiểu bảng trắng (lấy cảm hứng từ Koboyo, hỗ trợ `currentColor` chuẩn Light/Dark) minh họa trực tiếp 3 Case Studies (*E-commerce Ghost Orders*, *Payment 90-Day Replay Horizon*, *Inventory 3-Lane Poison Event Quarantine*).
- **Chế Độ Slide Keynote 10:00 × Phương Pháp Feynman 4 Bước**:
  - Khung hình trình chiếu `100vh` trực quan, hỗ trợ đồng hồ đếm giờ `00:00 / 10:00` (đổi cảnh báo Amber/Rose), ngăn kéo **Speaker Notes + Bẫy Q&A** (phím `N`), điều hướng phím `←` / `→` / `Esc`.
  - Tích hợp **Quick Glossary Popover** (`WAL`, `Replay Horizon`, `Quarantine vs DLQ`, `At-Least-Once`...) và **Case Lab Q&A Popover** mở mô phỏng ngay trong lúc thuyết trình mà không dừng đồng hồ.
- **Sơ Đồ Thuần SVG + Xuất Ảnh SVG / PNG 2x**: `DiagramViewport` hỗ trợ Zoom/Pan/Fit, **Focus Lens**, **Semantic Passport** (soi trạng thái & hàng xóm từng node), không dùng `<foreignObject>` nên xuất ảnh PNG 2x sắc nét.
- **Dual Light / Dark Mode**: Chuyển đổi mượt mà qua Tailwind CSS v4 (`@custom-variant dark`), lưu trạng thái vào `localStorage`, giữ nền tối `bg-slate-950` cho toàn bộ Code Lab, Terminal Simulator và Wire Inspector.

---

## Chuẩn 7 Phân Khu Kiến Trúc (7 Core Sections)

Mỗi chủ đề trong `CourseSidebar` (thanh cây thu gọn `272px ↔ 68px` + mobile drawer) đều cung cấp 7 phân khu thống nhất:

| # | Phân Khu | Nội Dung Chính |
|:---:|---|---|
| **01** | **Lý Do & Tiến Hóa** | Bản chất Pattern (What/Solves/Why/Significance, Pros/Cons/Caveats), chuỗi tiến hóa nhân quả + mô phỏng lỗi từng giai đoạn, ma trận so sánh 5 chiều full-width, Sổ Quyết Định (`D01–D19`) và Ma trận điểm lỗi. |
| **02** | **Kiến Trúc & Sandbox** | Gộp 1 tab có chuyển chế độ **Guided Scenario** ↔ **Live Sandbox & Fault Injection** trực tiếp trên `PacketFlowCanvas` thuần SVG + xuất SVG/PNG 2x. |
| **03** | **Sequence & Contracts** | Biểu đồ tuần tự tương tác (`InteractiveSequenceCanvas` với UML arrows, activation bars, `ALT`/`OPT`/`LOOP`) ghép `SequenceContractInspector` 5 tab (Schema, Wire Frames, Decoded, Headers/Trailers, Notes). |
| **04** | **Case Studies Thực Chiến** | ≥ 3 bài toán Production đa domain kèm **Interactive Whiteboard Mini-Lab** (Before/After + Live Telemetry), chỉ số đo lường Trước/Sau và bài học kiến trúc. |
| **05** | **Từ Điển Keywords** | Tra cứu nhanh theo danh mục (`Protocol`, `Pattern`, `Data Structure`, `Anti-Pattern`), giải thích sâu và bẫy Production thực tế. |
| **06** | **Lộ Trình & Plan Triển Khai** | Chuyển tab giữa **Lộ trình học 3–4 chặng** (kèm câu hỏi phỏng vấn Senior) và **Plan Triển Khai 4 Phase** ánh xạ trực tiếp tới `D01–D19`, Exit Criteria và rủi ro. |
| **07** | **Code Lab & Quiz** | Mental Model (15 Non-Negotiable Principles), Multi-file Code Lab (`lab1..lab3`), Terminal Simulator và trắc nghiệm tình huống Production. |

---

## Cấu Trúc Thư Mục Thực Tế

```text
.
├── vercel.json                                  # Cấu hình deploy Vite SPA, caching & security headers
├── index.html                                   # Entry HTML + OpenGraph / SEO metadata
├── .skills/
│   └── masterlab-architecture/
│       ├── SKILL.md                             # Playbook chuẩn kiến trúc, UI/UX, Slide & Quality Gates
│       └── references/new-topic-checklist.md    # Blueprint & Definition of Done khi thêm chủ đề mới
└── src/
    ├── types/architecture.ts                    # Contract Types (FullTopicData, EvolutionStageItem, FeynmanGuide)
    ├── modules/
    │   ├── caching/                             # Topic 01: Redis Client Tracking (lab1..lab3)
    │   ├── grpc/                                # Topic 02: gRPC In/Out Network (lab1..lab3)
    │   ├── saga/                                # Topic 03: Distributed Saga Transactions (lab1..lab3)
    │   └── outbox/                              # Topic 04: Transactional Outbox + NATS JetStream
    │       ├── index.ts
    │       └── labs/
    │           ├── lab1_outbox_schema.ts        # PostgreSQL Outbox Schema, Partitioning & Atomic TX
    │           ├── lab2_polling_publisher.ts    # FOR UPDATE SKIP LOCKED + Lease + Fencing + Nats-Msg-Id
    │           └── lab3_consumer_inbox.ts       # Consumer Inbox, Error Classifier & Quarantine -> Term()
    ├── data/
    │   ├── outboxModuleData.ts                  # Dữ liệu chuẩn 19 Decisions, 15 Principles, 16 Glossary Terms
    │   ├── outboxEvolutionStages.ts             # Chuỗi tiến hóa 6 giai đoạn + 13 kịch bản mô phỏng lỗi
    │   ├── sequenceData.ts                      # Kịch bản Sequence UML & hợp đồng gói tin mạng
    │   └── feynmanSlideData.ts                  # Feynman 4 bước + Slide Keynote 8-slide & 10:00 deck
    ├── utils/diagramExport.ts                   # Xuất SVG sạch & PNG 2x từ canonical SVG
    └── components/
        ├── CourseSidebar.tsx                    # Sidebar cây đa chủ đề × 7 phân khu
        ├── TopBar.tsx                           # Thanh điều hướng 56px + nút Slide Mode & Light/Dark
        ├── FeynmanBriefCard.tsx                 # Thẻ tóm tắt Feynman 4 bước đầu chủ đề
        ├── SlideDeckMode.tsx                    # Trình chiếu Keynote 100vh + Timer 10:00 + Q&A Popovers
        ├── icons/SketchArchIcons.tsx            # Bộ 20 SVG icon vẽ tay kiểu bảng trắng (currentColor)
        ├── case-studies/OutboxCaseStudyVisuals.tsx # 3 Whiteboard Interactive Case Labs + Live Telemetry
        ├── slides/                              # SlideVisualBlocks.tsx & TenMinuteSlideBlocks.tsx
        ├── diagrams/                            # DiagramViewport & SemanticPassport
        ├── sequence/                            # InteractiveSequenceCanvas & SequenceContractInspector
        └── sections/                            # 7 phân khu + EvolutionInteractiveLadder.tsx
```

---

## Chạy Môi Trường Local (Getting Started)

### 1. Yêu cầu môi trường
- **Node.js**: `>= 20.x` (khuyên dùng Node 20 LTS hoặc 22 LTS)
- **npm**: `>= 10.x`

### 2. Cài đặt & Khởi chạy
```bash
# 1. Clone repository
git clone https://github.com/LeTatTuan/techmaster-architect-masterlab.git
cd techmaster-architect-masterlab

# 2. Cài đặt dependencies
npm install

# 3. Khởi chạy Dev Server tại http://localhost:3000
npm run dev
```

### 3. Kiểm tra kiểu TypeScript & Đóng gói Production
```bash
# Kiểm tra TypeScript (0 errors)
npm run lint

# Build bản Production vào thư mục dist/
npm run build

# Xem trước bản build cục bộ
npm run preview
```

---

## Hướng Dẫn Deploy Lên Vercel

Ứng dụng là **React + Vite SPA thuần tĩnh (`dist/`)** và **không cần bất kỳ biến môi trường bí mật nào ở runtime** — sẵn sàng chạy trên **Vercel Hobby (Free)**.

### Cách 1: Import Từ GitHub (Khuyên Dùng — Tự Động CI/CD)
1. Bấm nhanh nút **Deploy with Vercel** ở đầu trang hoặc vào [vercel.com/new](https://vercel.com/new).
2. Chọn **Import Git Repository** → chọn `LeTatTuan/techmaster-architect-masterlab` (nhánh `main`).
3. Đặt **Project Name** là `techmaster-architect-masterlab` (để khớp URL `https://techmaster-architect-masterlab.vercel.app`).
4. Vercel sẽ tự đọc file **`vercel.json`** trong repo:
   - **Framework Preset**: `Vite`
   - **Install Command**: `npm install` *(chủ động dùng npm thay vì lệch lockfile)*
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **SPA Rewrite**: mọi đường dẫn được điều hướng sạch về `/index.html`, kèm header cache `immutable` 1 năm cho `/assets/*` và security headers (`X-Content-Type-Options`, `Referrer-Policy`).
5. Bấm **Deploy** — từ sau đó, mỗi lần bạn `git push origin main`, Vercel sẽ tự động build và cập nhật bản Production.

### Cách 2: Deploy Nhanh Bằng Vercel CLI
```bash
# Đăng nhập Vercel lần đầu
npx vercel login

# Deploy bản Preview để kiểm tra
npx vercel

# Deploy thẳng lên Production
npx vercel --prod
```

---

## Mở Rộng Chủ Đề Kiến Trúc Mới

Dự án đi kèm bộ Playbook chuẩn hóa tại `.skills/masterlab-architecture/`:
- Đọc [`.skills/masterlab-architecture/SKILL.md`](.skills/masterlab-architecture/SKILL.md) để nắm nguyên tắc 7 phân khu, chuẩn thuần SVG (không `<foreignObject>`), Dual-Theme, Technical Hybrid và Slide Keynote.
- Làm theo danh sách kiểm định tại [`.skills/masterlab-architecture/references/new-topic-checklist.md`](.skills/masterlab-architecture/references/new-topic-checklist.md) khi bổ sung chủ đề mới (ví dụ: *Rate Limiting, CQRS, Raft Consensus, Distributed Sharding*).

---

## Giấy Phép

Phân phối theo giấy phép **Apache-2.0 License**.
