# New Topic Blueprint & Definition of Done Checklist

Tài liệu tham chiếu cho `.skills/masterlab-architecture/SKILL.md`. Đọc file này bất cứ khi nào thêm một chủ đề System Design mới (ví dụ: `ratelimiting`, `cqrs`, `raft`, `sharding`) vào TechMaster Architect MasterLab.

---

## 1. Quy Trình Khởi Tạo (Grilling-First)

1. Chạy **1–2 vòng `grilling`** (`.skills/grilling/SKILL.md`) để chốt:
   - 3 kịch bản mô phỏng chính (Foundation → Advanced → Senior Edge-Case).
   - 3–4 node cốt lõi & phân vùng Trust Boundary cho sơ đồ SVG.
   - Ẩn dụ ELI5 đời thường, 3 ngộ nhận Production, và 3 lỗi tiêm trực tiếp (Fault Presets).
2. Sau khi chốt Design Tree, triển khai đầy đủ theo danh sách 7 bước dưới đây.

---

## 2. Danh Sách Tệp Bắt Buộc Khi Thêm Chủ Đề `<slug>`

### Bước 1 — Contract Type (`src/types/architecture.ts`)
- [ ] Thêm `'<slug>'` vào union `TopicId`.
- [ ] Bổ sung `NodeKind` hoặc `protocol` mới (nếu chủ đề sử dụng giao thức ngoài `RESP3`, `HTTP/2 gRPC`, `HTTPS/REST`, `Kafka Event`, `SQL`).
- [ ] Nếu xây dựng Interactive Case Study Lab mới, bổ sung mã vào union `CaseStudyVisualKey` và tái sử dụng/mở rộng bộ icon vẽ tay `src/components/icons/SketchArchIcons.tsx`.

### Bước 2 — Domain Module & Labs (`src/modules/<slug>/`)
- [ ] Tạo `src/modules/<slug>/labs/lab1_*.ts`, `lab2_*.ts`, `lab3_*.ts` (Foundation, Advanced, Senior Edge-Case) có đủ `files`, `executionSteps` (simulated terminal output) và `architecturalTakeaway`.
- [ ] Tạo `src/data/<slug>ModuleData.ts` chứa đủ:
  - `nodes` (3–5 node), `connections`, `scenarios` (tối thiểu 2–3 kịch bản kèm `inspector` raw wire & decoded).
  - `evolution` (chuỗi tiến hóa nhân quả tương tác `evolutionStages` có màn mô phỏng lỗi điển hình + timeline 4 nhịp ở từng giai đoạn, đồng bộ với `eraFlows` của Slide 03 + ma trận so sánh 5 chiều full-width; nếu có Design Handoff `.md` bắt buộc điền đủ 100% `approvedDecisions` và `failureMatrices`).
  - `caseStudies` (≥ 3 domain examples đa dạng + ≥ 1 Counterexample rõ ràng; gắn `visualKey` + `decisionRefs` để hiển thị Interactive Whiteboard Lab với Live Telemetry ở Mục 4 và Slide Q&A Popover), `glossary`, `roadmap` (giữ nguyên trạng thái `NOT STARTED` cho các topic mở), `codeLab`, `quizzes`, `mentalModel` (liệt kê đầy đủ toàn bộ `Non-Negotiable Principles`, không gộp mất).
- [ ] Tạo `src/modules/<slug>/index.ts` xuất `<slug>Module: FullTopicData`.

### Bước 3 — Sơ Đồ Kiến Trúc Thuần SVG (`src/components/PacketFlowCanvas.tsx`)
- [ ] Khai báo tọa độ 4px-grid cho `<slug>` trong `TOPIC_NODE_BOXES[<slug>]` (`viewBox="0 0 880 500"`).
- [ ] Khai báo các vùng ranh giới tin cậy trong `TOPIC_ZONES[<slug>]`.
- [ ] Đảm bảo mọi cạnh định tuyến vuông góc (orthogonal elbow), không dùng `<foreignObject>`, nhãn không đè đường dây, xuất được SVG & PNG 2x sạch.

### Bước 4 — Kịch Bản Sequence & Hợp Đồng Mạng (`src/data/sequenceData.ts`)
- [ ] Thêm mảng `<slug>SequenceScenarios: SequenceScenario[]` (tối thiểu 1–2 kịch bản đầy đủ `lifelines`, `messages`, `fragments` dạng `ALT`/`OPT`/`LOOP`, `contract.wirePayload`, `schemaCode`, `decodedJson`, `headers`/`trailers`, `architecturalNotes`).
- [ ] Nối vào hàm `getSequenceScenariosByTopic(topicId)`.

### Bước 5 — Bộ Dữ Liệu Feynman 4 Bước & Visual Slide Deck (`src/data/feynmanSlideData.ts`)
- [ ] Thêm `feynmanGuides['<slug>']: FeynmanGuide` với đầy đủ:
  - `oneSentenceEssence` (1 câu chốt bản chất).
  - `everydayAnalogy` (`title`, `story`, và đúng **4 mappings** có cả `everydayShort` & `systemShort` ≤ 24 ký tự để khớp vừa khối SVG Slide 1).
  - `misconceptions`: đúng **3 ngộ nhận** có `mythShort`, `realityShort`, `riskTag` ngắn gọn cho thẻ lật Slide 3.
  - `firstPrinciples`: đúng **3 nguyên lý gốc** (`01`, `02`, `03`).
  - `teachBack`: `prompt`, `sampleHint`, đúng **3 `rubricCheckpoints`**.
  - `speakerCues`: đúng **8 ghi chú giảng viên** tương ứng Slide 1..8.
  - `visualDeck`:
    - `eraFlows`: đúng **3 thế hệ** có `flowNodes` (3 bước) và `bottleneckNodeIndex`.
    - `faultPresets`: đúng **3 nút Tiêm lỗi 1-click** khớp đúng `node.id` thật của `<slug>` để chạy trực tiếp trên `PacketFlowCanvas` ở Slide 4.
    - `tradeoffDimensions` (5 chiều) + `tradeoffSolutions` (3 phương án chấm điểm `0..100`) + `contextScenarios` (3 bối cảnh gợi ý) cho Slide 6.
    - `impactMetrics` (3 chỉ số Before/After định lượng kèm `beforePct`/`afterPct`/`deltaTag`) + `caseFlow3Steps` cho Slide 7.

### Bước 6 — Đăng Ký Điều Hướng & Trạng Thái (`CourseSidebar.tsx`, `App.tsx`, `PrimitivesSection.tsx`)
- [ ] Thêm metadata chủ đề vào `COURSE_TOPICS` và icon tương ứng trong `src/components/CourseSidebar.tsx`.
- [ ] Nối `<slug>Module` và icon vào `getTopicData()` và `DEFAULT_VISITED` trong `src/App.tsx`.
- [ ] Nếu có preset Sandbox riêng trong `src/components/sections/PrimitivesSection.tsx`, bổ sung cấu hình Live Sandbox & Fault Injection cho `<slug>`.

---

## 3. Checklist Kiểm Định Trước Khi Commit (Definition of Done)

- [ ] **TypeScript & Build**: `tsc --noEmit` và `npm run build` đều pass với 0 lỗi.
- [ ] **Chuẩn Technical Hybrid**: Thuật ngữ quốc tế giữ nguyên tiếng Anh; diễn giải tiếng Việt tự nhiên, không sáo rỗng.
- [ ] **Dual-Theme**: Kiểm tra hiển thị sắc nét trên cả Light Mode và Dark Mode; mọi khung Code / Wire / Terminal giữ nền tối `bg-slate-950`.
- [ ] **Responsive & 100vh Slide**:
  - Sidebar mở/thu gọn mượt trên desktop và chạy dạng drawer mượt trên mobile (`< lg`).
  - Toàn bộ 8 slide vừa khít `100vh` trên desktop, phím `←`/`→`/`N`/`Esc` hoạt động chính xác.
  - Bảng ma trận Mục 1 hiển thị full-width không cuộn ngang trên desktop.
- [ ] **Export Sơ Đồ**: Nút xuất SVG và PNG 2x trên cả Mục 2 (`PacketFlowCanvas`) và Mục 3 (`InteractiveSequenceCanvas`) tạo ảnh rõ nét, không lỗi font/taint.
- [ ] **An Toàn Git**: `.env` không nằm trong `git status`; không lưu token trong `git remote -v`.
