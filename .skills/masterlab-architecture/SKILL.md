---
name: masterlab-architecture
description: Playbook điều phối trung tâm (Orchestrator Skill v2) cho TechMaster Architect — System Design MasterLab. Định tuyến 6 sub-skill chuyên biệt trong `.skills/`, quy định chuẩn 7 phân khu, bố cục Sidebar cây thu gọn, sơ đồ thuần SVG (diagram-design + archify), bài giảng Slide Visual-First × Phương pháp Feynman 4 bước, chuẩn ngôn ngữ Technical Hybrid, Quality Gates và quy trình GitHub.
---

# MasterLab Architecture — Orchestrator Playbook (v2)

Playbook này là điểm vào chuẩn cho mọi tác vụ thiết kế, mở rộng chủ đề, nâng cấp giao diện và kiểm định chất lượng trên kho lưu trữ **TechMaster Architect — System Design MasterLab**.

---

## 1. Điều Phối Hệ Sinh Thái Skill (Skill Routing & 2-Lane Workflow)

### A. Quy Tắc 2 Làn Làm Việc & Tuân Thủ Design Handoff (`.md`)
- **Làn nhanh (Direct Execution)**: Sửa bug nhỏ, chỉnh copy/style cục bộ, thêm 1 câu quiz/glossary → thực thi trực tiếp, không cần hỏi dài dòng.
- **Làn sâu (Grilling-First)**: Thêm chủ đề kiến trúc mới, tái cấu trúc layout/điều hướng lớn, bổ sung loại biểu đồ/slide mới → ưu tiên chạy 1–2 vòng `grilling` (Design Tree Frontier) để chốt yêu cầu trước khi sửa code.
- **Quy Tắc Tuân Thủ Design Handoff (`.md`)**: Khi người dùng cung cấp tài liệu Design Handoff đã chốt các quyết định (`APPROVED`), **tài liệu `.md` là nguồn chân lý cao nhất (Source of Truth)**:
  1. Không hỏi lại các quyết định đã `APPROVED`, không tự ý giản lược/bỏ sót bất kỳ quyết định nào — mọi quyết định `APPROVED` phải ánh xạ 1-1 vào **Sổ Quyết Định (`approvedDecisions`)** ở Mục 1 và xuyên suốt Labs/Glossary/Slides.
  2. Không tự gộp mất các **Non-Negotiable Design Principles** (liệt kê đầy đủ trong `mentalModel.invariants`) và các bảng **Failure Scenarios** (`failureMatrices`).
  3. Các chủ đề đang ở trạng thái `NOT STARTED` tuyệt đối **không tự động chọn đáp án hoặc coi là `APPROVED`** — chỉ đưa vào Roadmap mở kèm câu hỏi grilling mở đầu.

### B. Bảng Định Tuyến Sub-Skill trong `.skills/`

| Nhu cầu tác vụ | Skill cần đọc & áp dụng | Đầu ra kỳ vọng |
|---|---|---|
| Chốt yêu cầu, stress-test kiến trúc / UX | `.skills/grilling/SKILL.md` (gọi qua `grill-me`) | Design Tree theo vòng (`Q1..Qn` + gợi ý), chốt trước khi code |
| Thiết kế layout, điều hướng, a11y, responsive | `.skills/ui-ux-pro-max/SKILL.md` + `scripts/search.py` | Bố cục rõ phân cấp, bàn phím đầy đủ, tương phản đạt chuẩn |
| Vẽ sơ đồ Kiến trúc & Sequence | `.skills/diagram-design/SKILL.md` + `.skills/archify/SKILL.md` | Thuần SVG 4px-grid, orthogonal elbow, Zoom/Pan/Fit, Focus Lens, Passport, xuất SVG/PNG 2x |
| Thiết kế & nâng cấp Slide trình chiếu | `.skills/slides/SKILL.md` + Mục 6 bên dưới | Keynote `100vh` ít chữ, neo vào flow/chart tương tác, Speaker Notes phím `N` |
| Thêm Chủ đề Kiến trúc mới (Topic #4, #5...) | `references/new-topic-checklist.md` (cùng thư mục) | Đủ 7 phân khu + Feynman/Slide + SVG Topology + Sequence + Sidebar |

---

## 2. Cấu Trúc Thư Mục Chuẩn

```text
.skills/
├── masterlab-architecture/          # Orchestrator Playbook (file này + references/)
│   ├── SKILL.md
│   └── references/new-topic-checklist.md
├── grilling/ & grill-me/            # Chốt spec theo Design Tree Frontier
├── ui-ux-pro-max/                   # Design intelligence & UX/A11y search
├── diagram-design/ & archify/       # Chuẩn vẽ SVG & Viewer tương tác
└── slides/                          # Chiến lược & layout trình chiếu

src/
├── types/architecture.ts            # Contract Types (FullTopicData, SequenceScenario, FeynmanGuide)
├── modules/<topic>/                 # Domain entrypoint & labs theo cấp độ (lab1..lab3)
├── data/
│   ├── <topic>ModuleData.ts         # Dữ liệu chính của chủ đề
│   ├── sequenceData.ts              # Kịch bản Sequence & hợp đồng mạng (Wire/Schema/Trailers)
│   └── feynmanSlideData.ts          # Feynman 4 bước + Visual Slide Deck (Era, Faults, Trade-offs, Impact)
├── utils/diagramExport.ts           # Xuất SVG sạch & PNG 2x từ canonical SVG
└── components/
    ├── CourseSidebar.tsx            # Sidebar cây đa chủ đề × 7 mục con (272px ↔ 68px rail + mobile drawer)
    ├── TopBar.tsx                   # Header ngữ cảnh 56px (Breadcrumb + Chế độ Slide + Light/Dark)
    ├── FeynmanBriefCard.tsx         # Thẻ tóm tắt Feynman 4 bước đầu chủ đề (thu gọn được)
    ├── SlideDeckMode.tsx            # Trình chiếu Keynote 100vh + Speaker Notes Drawer (phím N)
    ├── slides/SlideVisualBlocks.tsx # Biểu đồ & flow tương tác cho Slide 1, 2, 3, 6, 7
    ├── icons/SketchArchIcons.tsx    # Bộ 20+ SVG icon vẽ tay kiểu bảng trắng (cảm hứng Koboyo, currentColor)
    ├── case-studies/                # Lab mô phỏng tương tác Before/After + Live Telemetry cho Mục 4 & Slide Q&A
    ├── diagrams/                    # DiagramViewport (Zoom/Pan/Fit/Focus/Export) & SemanticPassport
    ├── sequence/                    # InteractiveSequenceCanvas & SequenceContractInspector
    └── sections/                    # 7 phân khu nội dung chính
```

---

## 3. Chuẩn 7 Phân Khu Bắt Buộc (7 Core Sections)

Mỗi chủ đề kiến trúc trong `SectionId` phải cung cấp đầy đủ 7 phân khu thống nhất:

1. **`evolution` — Lý Do & Tiến Hóa**: Chuỗi tiến hóa nhân quả tương tác (`evolutionStages` → `EvolutionInteractiveLadder` gồm Stepper `GĐ 0 → GĐ N`, mô phỏng lỗi điển hình từng giai đoạn bằng `SketchArchIcons` + timeline 4 nhịp có Auto-Play + live telemetry và nút nhảy sang bước khắc phục), ma trận so sánh 5 chiều full-width (`table-fixed` trên `lg+`, stacked cards trên `< lg`, tuyệt đối không cuộn ngang ở desktop), kèm **Sổ Quyết Định (`approvedDecisions`)** và **Ma Trận Điểm Lỗi (`failureMatrices`)** khi chủ đề đi kèm Design Handoff.
2. **`primitives` — Kiến Trúc & Sandbox (Gộp 1 Tab)**: Chuyển chế độ bằng segmented control giữa **Kịch bản từng bước (Guided)** và **Live Sandbox & Tiêm lỗi (Fault Injection)** chạy trực tiếp trên cùng một `PacketFlowCanvas` thuần SVG.
3. **`sequence_contracts` — Sequence & Contracts**: Biểu đồ tuần tự tương tác (`InteractiveSequenceCanvas` với mũi tên UML, activation bars, khối `ALT`/`OPT`/`LOOP`) ghép với `SequenceContractInspector` 5 tab (Schema, Wire Frames, Decoded Payload, Headers/Trailers, Architectural Notes).
4. **`case_studies` — Case Studies Thực Chiến**: Bố cục **Master-Detail Business-First Cockpit** (thanh chọn kịch bản phía trên + 1 panel chi tiết không chồng thẻ dọc) gồm tối thiểu **3 ví dụ đa domain** + **≥ 1 Counterexample** ("Khi nào KHÔNG nên dùng"), mở đầu bằng **Bài toán Business & Rủi ro Doanh thu (`businessContext` / `businessStakes`)**, kết nối **Interactive Dual-View Simulator** (`Business App UI ↔ System Architecture Whiteboard` với `SketchArchIcons`, `visualKey` + `decisionRefs`, Before/After + Live Business/Engineering Telemetry, mở nhanh ngay trong Slide Keynote Q&A Popover), chỉ số Trước/Sau (`tabular-nums`) và bài học Senior.
5. **`glossary` — Từ Điển Keywords**: Thuật ngữ phân nhóm (`Protocol`, `Pattern`, `Data Structure`, `Anti-Pattern`), tìm kiếm nhanh, có pitfall thực tế.
6. **`roadmap` — Lộ Trình Kiến Trúc**: Bám khung 3 chặng (Fundamentals → Project Application → Cross-Project) + chặng mở (nếu có Open Roadmap `NOT STARTED`) + tab Plan Triển Khai (`implementationPlan`) kèm câu hỏi phỏng vấn thực chiến & đáp án Senior.
7. **`code_lab_quiz` — Code Lab & Quiz**: Mental Model (giữ đủ danh sách `Non-Negotiable Principles`), Multi-file Code Lab (`lab1..lab3`), Terminal Simulator và trắc nghiệm tình huống.

---

## 4. Chuẩn Giao Diện, Sơ Đồ Thuần SVG & Khả Năng Truy Cập

- **Khung điều hướng 1 lớp**: Dùng `CourseSidebar` cây mục lục bên trái (`272px` mở rộng ↔ `68px` icon rail, lưu `localStorage`) kết hợp 1 `TopBar` cao `56px` duy nhất. Không bao giờ chồng 2 thanh header ngang sticky.
- **Thẻ Feynman đầu bài**: Đặt `FeynmanBriefCard` thu gọn được ngay dưới banner chủ đề với liên kết nhảy thẳng vào Slide tương ứng.
- **Chuẩn Sơ Đồ (`diagram-design` + `archify`)**:
  - Dùng **thuần SVG** trên hệ lưới `4px`, định tuyến vuông góc (orthogonal elbow `r=8`), phân vùng Trust Boundary, nhãn nền đặc (opaque mask) chống đè nét.
  - **CẤM `<foreignObject>`** trong SVG để đảm bảo xuất PNG 2x không bao giờ bị lỗi tainted canvas.
  - Bọc trong `DiagramViewport` cung cấp sẵn Zoom/Pan/Fit, **Focus Lens** (làm mờ thành phần ngoài luồng đang chạy), **Semantic Passport** (nhấp node soi trạng thái & hàng xóm) và xuất **SVG / PNG 2x**.
- **Hệ Thẩm Mỹ & Dual-Theme**:
  - Tương thích hoàn chỉnh Light Mode (`#F8FAFC`/`#FFFFFF`) & Dark Mode (`#070A12`/`#0B0F19`), viền mảnh `1px`, **Code / Terminal / Wire Inspector luôn nền tối (`bg-slate-950`)** ở cả 2 chế độ.
  - **Zero-Pill Discipline**: Metadata tĩnh phân tách bằng dấu `·`, không bọc hàng loạt badge màu; **không dùng viền trái dày (`border-l-4`)**; mọi con số/tỉ lệ dùng `font-mono tabular-nums`; tiêu đề lớn dùng `text-wrap: balance`.
  - Hỗ trợ đầy đủ bàn phím (`focus-visible:ring-2`, `aria-label` cho nút chỉ có icon, skip-to-content link).

---

## 5. Chuẩn Ngôn Ngữ: Technical Hybrid Standard

- **Giữ nguyên thuật ngữ tiếng Anh chuẩn quốc tế**: `RESP3`, `PUSH Frame`, `HTTP/2 Multiplexing`, `Protobuf Binary Wire Format`, `gRPC Trailers`, `Client Tracking`, `BCAST`, `Saga Orchestration`, `Pivot Step`, `Compensating Transaction`, `Transactional Outbox`, `NATS JetStream`, `FOR UPDATE SKIP LOCKED`, `Fencing Token`, `Nats-Msg-Id`, `PubAck`, `AckExplicit`, `NakWithDelay`, `Term()`, `Consumer Inbox`, `Durable Quarantine`, `Semantic Lock`, `Idempotency Key`.
- **Tiếng Việt kỹ sư thực chiến cho phần diễn giải**: Rõ ràng, chính xác, không dịch máy gượng ép và **tránh tuyệt đối văn phong AI sáo rỗng** (*"cách mạng hóa"*, *"bức tranh toàn cảnh nhiệm màu"*...). Ghi chú song ngữ ngắn khi giới thiệu thuật ngữ khó lần đầu.

---

## 6. Tiêu Chuẩn Slide Visual-First × Phương Pháp Feynman 4 Bước

Áp dụng nguyên tắc **"Show, Don't Wall-of-Text"** (phối hợp `.skills/slides/SKILL.md`) với **Quy tắc phân tầng ít chữ (Tiered Minimal-Text Slide Rule)**:

- **Khung hình khóa `100vh` (`lg:h-screen`)**: Không cuộn dọc bất ngờ trên desktop cho các slide thuyết trình chính.
- **Phân tầng mật độ chữ theo vai trò slide**:
  - **Slide thuyết trình chính (Problem/Pattern, Dual-Write, Evolution, Flow, Architecture, Sequence, Trade-off)**: Tối giản chữ tối đa (**≤ 25–35 từ hiển thị trực tiếp** trên mặt slide, ưu tiên sơ đồ thuần SVG `diagram-design` / `archify` + nhãn ngắn 2–4 từ + tương tác bật/tắt trạng thái). Tuyệt đối không đặt các đoạn văn giải thích dài lên mặt slide.
  - **Nội dung diễn giải & Lời dẫn người nói mặc định ẨN**: Chuyển toàn bộ kịch bản nói, câu chuyện ví dụ, lời giải thích sâu và lưu ý phản biện vào **Speaker Notes Side Drawer (Phím `N`, mặc định đóng)** hoặc nút bật/tắt `Lời dẫn` (mặc định tắt) để người thuyết trình chỉ mở khi cần.
  - **Ngoại lệ cho Slide Kết luận (`Summary`) & Slide Hỏi đáp (`Q&A`)**: Được phép giữ đầy đủ văn bản tóm tắt, câu chốt và danh sách câu hỏi/đáp án tham chiếu để khán giả chụp lại hoặc tra cứu trực tiếp trong phần Q&A.
- **Speaker Notes Side Drawer (Phím `N`)**: Toàn bộ lời giảng dài và gợi ý Feynman nằm trong ngăn kéo nổi bên phải (overlay, không bóp/đẩy bố cục slide). Phím `←`/`→` chuyển slide; `Esc` đóng popover/drawer trước rồi mới thoát Slide Mode.
- **Mạch Slide neo vào 1 khối trực quan trung tâm**:
  1. **Slide 1 (Feynman 1 · ELI5 hoặc Problem vs Pattern Delta)**: Sơ đồ luồng SVG 2 tầng (*Đời thực ↔ Hệ thống*) hoặc sơ đồ **Before / After Architecture Delta** so sánh trực tiếp lỗi gốc với Pattern.
  2. **Slide 2 (Tiến hóa hoặc Bẫy lỗi cốt lõi)**: Biểu đồ thế hệ / sơ đồ bẫy 2 chiều tương tác (`Toggle` chuyển trạng thái) làm nổi bật điểm nghẽn (bottleneck).
  3. **Slide 3 (Tiến hóa GĐ 0 → GĐ N hoặc Ngộ nhận)**: Màn hình tiến hóa 1 chạm (`GĐ 0 → GĐ 5` + mô phỏng lỗi `t1 → t4` trên canvas SVG) hoặc 3 thẻ lật *"Ngộ nhận → Thực tế Production"*.
  4. **Slide 4 (Kiến trúc sống / Cơ chế Pattern)**: `PacketFlowCanvas` hoặc sơ đồ luồng bước chiếm `~78%` khung hình + điều khiển bước + Tiêm lỗi 1-click + nút `Lời dẫn` ẩn mặc định.
  5. **Slide 5 (Sequence sống / Edge Cases)**: `InteractiveSequenceCanvas` chiếm `~78%` khung hình + thanh 1 dòng mở **Wire Frame Popover** nền tối, hoặc ma trận edge cases kèm mô phỏng 1 chạm.
  6. **Slide 6 (Đánh đổi)**: Biểu đồ thanh 5 chiều / bảng so sánh nhanh + bối cảnh thực tế tự highlight phương án khuyên dùng.
  7. **Slide 7 (Case Study / Tóm tắt — *miễn giới hạn chữ*)**: Chuỗi 3 khối (*Điểm nghẽn → Giải pháp → Kết quả*) hoặc bản tóm tắt đầy đủ (*Là gì / Được / Trả giá* + câu chốt).
  8. **Slide 8 (Teach-Back / Hỏi đáp Q&A — *miễn giới hạn chữ*)**: Tự diễn đạt lưu `localStorage` + Rubric 3 ý, hoặc ngân hàng câu hỏi Q&A mở đáp án khi cần.

---

## 7. Quality Gates, Anti-Patterns & Quy Trình GitHub

### A. Quality Gates Bắt Buộc Trước Khi Bàn Giao
1. **Kiểm tra biên dịch & kiểu**: Chạy sạch `tsc --noEmit` (`lint`) và `npm run build` (`vite build`) với 0 lỗi.
2. **Không dùng inline CSS layout**: Dùng Tailwind CSS v4 (thanh tiến độ/biểu đồ dùng SVG `<rect>` hoặc lưới rời rạc, chỉ trừ `transform` pan/zoom trong `DiagramViewport`).
3. **Không hồi quy giao diện**: Kiểm chứng đủ Light/Dark mode, desktop (`1440px`) lẫn mobile drawer (`< lg`), kiểm tra không có `<foreignObject>` trong SVG và không có tràn ngang trên bảng ma trận.
4. **Định nghĩa hoàn thành khi thêm Chủ đề mới**: Đối chiếu đầy đủ mọi mục trong `references/new-topic-checklist.md`.

### B. Đồng Bộ GitHub An Toàn
- Giữ `GITHUB_TOKEN`, `GITHUB_USERNAME`, `GITHUB_REPO_URL` trong `.env`; kiểm tra `.env*` và `.aistudio/` luôn nằm trong `.gitignore`.
- Xóa mọi thư mục `.git` con lạc trong `.skills/*` trước khi `git add`.
- Push qua URL xác thực tạm thời (`https://${GITHUB_TOKEN}@github.com/...`), **tuyệt đối không lưu token vào `git remote`** và xác nhận lại bằng `git remote -v`.
