# Project Rules — Techmaster Architect Masterlab

Quy ước dự án áp dụng cho toàn bộ repo này khi thiết kế, lập kế hoạch, triển khai và kiểm chứng.

## 1. Thứ tự Nguồn sự thật (Sources of Truth — Code First)

1. **Codebase hiện tại là Nguồn sự thật số 1 (Primary Source of Truth):**
   - **Stack:** React 19, TypeScript, Vite 8, Tailwind CSS v4, `lucide-react`, `motion`.
   - **Kiến trúc ứng dụng & 5 Topics hiện có:** `caching`, `grpc`, `saga`, `outbox` (Deep Dive 7 phân khu), và `outbox-v2` (Bản thuyết trình 10 phút với **10 minimal-text SVG slides** + 8 SVG visualizers chuyên biệt trong `src/components/slides/` + kịch bản nói tại [docs/outbox-v2-talk/script.md](docs/outbox-v2-talk/script.md)).
   - **Playbook kiến trúc nội bộ của repo:** [.skills/masterlab-architecture/SKILL.md](.skills/masterlab-architecture/SKILL.md) — chuẩn 7 phân khu (`evolution`, `primitives`, `sequence_contracts`, `case_studies`, `glossary`, `roadmap`, `code_lab_quiz`), chuẩn ngôn ngữ **Technical Hybrid**, quy tắc **Tiered Minimal-Text Slide** (`≤ 25–35` từ trên slide chính, Speaker Notes ẩn phím `N`), và quy tắc **CẤM `<foreignObject>` trong SVG** để xuất PNG 2x không lỗi tainted canvas.
   - **Dữ liệu Outbox đang chạy thực tế:**
     - [src/data/outboxModuleData.ts](src/data/outboxModuleData.ts) (19 Approved Decisions, 15 Invariants, 10 Failure Scenarios, 4 Business-First Case Studies, 16 Glossary terms, Roadmap Stages 1–3 + Topics 20–32 `NOT STARTED`, 4-Phase Implementation Plan)
     - [src/data/outboxEvolutionStages.ts](src/data/outboxEvolutionStages.ts) & [src/data/outbox-v2/evolution-stages.ts](src/data/outbox-v2/evolution-stages.ts) (6-stage Causal Evolution Ladder `GĐ 0 → GĐ 5`)
     - [src/data/outbox-v2/talk-guide.ts](src/data/outbox-v2/talk-guide.ts) (10-slide deck)
     - `src/modules/outbox/labs/` (`lab1_outbox_schema.ts`, `lab2_polling_publisher.ts`, `lab3_consumer_inbox.ts`)
2. **Tài liệu Đối soát Chuyên môn (Domain Reference & Gap Check):**
   - [transactional-outbox-nats-jetstream-design-handoff.md](transactional-outbox-nats-jetstream-design-handoff.md) — dùng để đối chiếu 19 Approved Decisions, 15 Non-Negotiable Principles và các chủ đề `NOT STARTED` (Topics 20–32; tuyệt đối không tự ý coi là `APPROVED`). Khi code và doc khác nhau, **ưu tiên code đang chạy**, nhưng phải báo rõ điểm lệch nếu phát hiện lỗi kỹ thuật so với các nguyên tắc bất biến.
3. **Target UI Redesign Contract (áp dụng khi thực hiện đợt redesign theo `designed-to-scale`):**
   - [docs/designed-to-scale-clone/STYLE-CONTRACT.md](docs/designed-to-scale-clone/STYLE-CONTRACT.md)
   - [docs/designed-to-scale-clone/COMPONENTS.md](docs/designed-to-scale-clone/COMPONENTS.md)
   - [docs/designed-to-scale-clone/tokens.css](docs/designed-to-scale-clone/tokens.css)
   - Ảnh mẫu đối chiếu (14 màn hình): `docs/designed-to-scale-clone/screenshots/`

## 2. Hợp đồng Thiết kế UI cho đợt Redesign (`designed-to-scale`)

Khi chỉnh sửa nhỏ trên UI hiện hành, giữ nhất quán với giao diện hiện tại. Khi triển khai đợt redesign theo `designed-to-scale`, áp dụng các ràng buộc sau (ưu tiên cao hơn theme Slate cũ trong `.skills/masterlab-architecture/SKILL.md`):

1. **Bản sắc màu sắc:**
   - **Light mode (Warm Tactile Technical Notebook):** nền giấy ấm `--paper: #f4ebe0` → `--sheet: #f9f2e8` → `--stage-bg: #faf3e9`, chữ mực `--ink: #1d1b18`, giữ lớp paper grain SVG (`feTurbulence`, `opacity: 0.05`). Không dùng trắng tinh `#ffffff` làm nền trang.
   - **Dark mode (Midnight Phosphor Terminal):** nền `--paper: #0b0c11`, accent xanh lân tinh `--green-3: #62d26f`, bỏ bóng cứng trên tag/tile/chapter và chuyển sang viền màu sáng (`--tone-*`).
   - Giữ **Code / Terminal / Wire Inspector** tương phản cao, rõ ràng ở cả 2 chế độ.
2. **Typography (Bắt buộc dùng Be Vietnam Pro):**
   - **Font chính (`--font-sans`):** `Be Vietnam Pro` (`400;500;600;700;800`) cho toàn bộ UI, tiêu đề, menu và nội dung giải thích tiếng Việt. Cỡ chữ nền `14px`, `line-height` tiêu đề `1.18–1.28`, đoạn văn `1.65–1.68` để dấu tiếng Việt thoáng, không dính dòng.
   - **Font kỹ thuật (`--font-mono`):** `JetBrains Mono` (tắt ligatures `font-feature-settings: "calt" 0, "liga" 0`, bật `tabular-nums`) chỉ dùng cho `code`, `kbd`, chỉ số HUD (`.chip__value`), bộ đếm tiến độ, bảng số liệu và nhãn kỹ thuật/endpoint trên diagram.
3. **Chất liệu xúc giác (Tactile Primitives):**
   - Nút chính (`.btn-pop`), tab active, modal, dropdown dùng viền đậm `1.3px–1.5px` + bóng cứng offset (`1.5px 2.5px 0 var(--drop)` cho nút, `3px 4px 0 var(--drop)` cho modal).
   - Khi `:active`: bỏ shadow và dịch `translate(1px, 1.5px)`. Không dùng drop-shadow mềm kiểu SaaS hiện đại trên nút/badge.
4. **Responsive Layout Modes (`html[data-layout]`):**
   - `desktop` (`>= 1200px`): App shell khóa `100vh`, 3 cột (`296px | minmax(0, 1fr) | 376px`) ở Learn; toàn chiều rộng ở Practice/Blueprints/Cheatsheets.
   - `tablet` (`960px – 1199px`): 2 cột (`1fr | 340px`), sidebar chuyển thành slide-in drawer.
   - `stack` (`<= 959px`): Cuộn dọc tự nhiên, sticky topbar, fixed bottom `Back / Next`, nút mở fullscreen cho stage.
5. **Chuẩn SVG & Isometric 2.5D Diagram:**
   - **Thuần SVG, CẤM `<foreignObject>`** (giữ nguyên tính năng xuất SVG / PNG 2x từ `src/utils/diagramExport.ts`).
   - Lưới hình thoi `28×14` (tỉ lệ `2:1`) fade radial ra mép; khối 2.5D đủ 6 lớp; gói tin di chuyển mượt theo path với 2 nút `Replay (R)` và `Pause (Space)`.

## 3. Phân bổ Model trên Antigravity gói Pro

Tối ưu theo 2 bể quota tách biệt của Antigravity Pro (bể Gemini rộng hơn; bể Claude chặt hơn, đặc biệt Opus):

| Giai đoạn | Model khuyến nghị | Mục đích & Giới hạn quota |
| :--- | :--- | :--- |
| **Grilling (`/grill-me`)** | `Gemini 4 Neon` (`High` / `Extra`) | Đọc toàn bộ `src/` + `docs/` + file handoff trong 512K context để chốt scope, mapping section và trade-off mà không tốn bể Claude. |
| **Spec & Plan (`/plan`)** | `Gemini 4 Neon` (`High` / `Extra`) | Thiết kế TypeScript schema (`steps[]`, `blueprints[]`, `incidents[]`) và chia task độc lập dựa trên codebase thực tế + Style Contract. |
| **Execute — UI & Components** | `Claude Sonnet 5.5` *(chủ lực)* + `Claude Opus 5.5` *(chốt mặt tiền)* | Giao toàn bộ App Shell, Sidebar, HUD, Timeline, Guide Rail, Practice/Blueprints/Cheatsheets UI cho **Sonnet 5.5**; chỉ dùng **Opus 5.5** cho **Isometric 2.5D SVG Renderer** và lượt polish UI cuối cùng. |
| **Execute — Logic & Data tiếng Việt** | `Gemini 4 Neon` (`Medium`) / `Gemini 4 Hydrogen` | Logic state machine mô phỏng Outbox/NATS, animation loop, đồng bộ data tiếng Việt; dùng **Hydrogen** cho boilerplate/rename/fix lint. |
| **Điều phối & Visual QA** | `Gemini 4 Neon` (`High` điều phối, `Medium` QA) | Làm Coordinator cho `/teamwork` hoặc Orchestrator Mode để giữ toàn cảnh; dùng Playwright chụp ảnh đối chiếu trực tiếp với `docs/designed-to-scale-clone/screenshots/`. |

## 4. Quy chuẩn Thực thi & Kiểm chứng

- **Không trộn scope:** Tách rõ thay đổi UI Shell/Tokens, Isometric Stage Engine và Data/Labs thành các đơn vị nhỏ, dễ review.
- **Lệnh kiểm chứng bắt buộc trước khi kết luận hoàn thành:**
  1. `npm run lint` (`tsc --noEmit`) pass 0 lỗi.
  2. `npm run build` (`vite build`) pass 0 lỗi.
  3. Kiểm tra trực quan trên trình duyệt (Light mode + Dark mode, Desktop `1440×900` + Mobile `390×844`), kiểm tra không có `<foreignObject>` trong SVG và đối chiếu với `docs/designed-to-scale-clone/screenshots/` (nếu thuộc phạm vi redesign).
