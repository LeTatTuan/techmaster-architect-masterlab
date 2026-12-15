# Full-App `designed-to-scale` UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nâng cấp toàn bộ giao diện ứng dụng **TechMaster Architect MasterLab** (đủ 5 topics: `caching`, `grpc`, `saga`, `outbox`, `outbox-v2`, 7 phân khu, Code Labs, Fault Simulator và Slide Deck Mode) sang hệ thiết kế **Warm Tactile Technical Notebook (Light)** & **Midnight Phosphor Terminal (Dark)** theo chuẩn `designed-to-scale`, bổ sung 3 Cross-topic Hubs (`Thực hành`, `Kiến trúc mẫu`, `Tra cứu`), Command Palette (`Ctrl+K`), Unified Right Rail và Isometric 2.5D `PacketFlowCanvas`.

**Architecture:** Gỡ hoàn toàn cơ chế scoping `html[data-theme-variant="tactile"]` và cờ `isTactile`, biến hệ token Warm Tactile / Midnight Phosphor thành theme duy nhất toàn ứng dụng (mặc định Light Mode, persist `localStorage`, hỗ trợ View Transitions API). Tổ chức App Shell theo **Adaptive Locked Shell** (`html[data-layout]` 3 chế độ `desktop` / `tablet` / `stack`) kết hợp **Dual-axis Navigation**: giữ trọn cây **5 topics × 7 phân khu** trong `Học` và dựng 3 Cross-topic Hubs full-width (`Thực hành`, `Kiến trúc mẫu`, `Tra cứu`, khử trùng `outbox`/`outbox-v2` về 4 trụ cột gốc) liên kết ngược về đúng bài học qua `url-state.ts` + nút `See it ▶`.

**Tech Stack:** React 19, TypeScript, Vite 8, Tailwind CSS v4, `lucide-react`, `motion`, Pure SVG (zero `<foreignObject>`), `tsx --test` (unit tests), Playwright MCP (Visual QA).

**Specs & Contracts:**
- [STYLE-CONTRACT.md](../../designed-to-scale-clone/STYLE-CONTRACT.md)
- [COMPONENTS.md](../../designed-to-scale-clone/COMPONENTS.md)
- [tokens.css](../../designed-to-scale-clone/tokens.css)
- [audit-report.md](../../../designed-to-scale-crawl/audit-report.md)
- [GEMINI.md](../../../GEMINI.md) & [.skills/masterlab-architecture/SKILL.md](../../../.skills/masterlab-architecture/SKILL.md)

---

## Global Constraints

1. **Zero `<foreignObject>` trong mọi SVG:** `grep -rn "foreignObject" src/` phải trả về 0 kết quả; mọi SVG dùng màu literal khi render/export, `diagramExport.ts` xuất nền đặc `#FAF3E9` (Light) / `#0E1015` (Dark).
2. **DOM & Accessibility vệ sinh (né 3 lỗi của trang mẫu `designed-to-scale`):**
   - Chỉ mount **duy nhất 1 thẻ `<main>`** và **1 thẻ `<h1>`** tại mọi thời điểm chuyển chế độ (`Learn` / `Practice` / `Blueprints` / `Cheatsheets`).
   - Tách `<p class="subtitle">` hoàn toàn khỏi `<h1>` (không nối text node gây dính chữ).
   - **Không dùng hash routing (`#/...`)**; mọi điều hướng dùng History API + query params trong `src/utils/url-state.ts`, fallback an toàn khi query sai.
3. **Typography Tiếng Việt chuẩn:** `Be Vietnam Pro` (`400;500;600;700;800`, heading `line-height: 1.18–1.28`, prose `1.65–1.68`) cho toàn bộ UI/prose; `JetBrains Mono` (`font-feature-settings: "calt" 0, "liga" 0; font-variant-numeric: tabular-nums;`) riêng cho `code`, `<kbd>`, HUD metrics, bộ đếm và nhãn kỹ thuật trên diagram.
4. **Tactile & Dark Mode Rules:** Light mode nền `--paper: #f4ebe0` → `--sheet: #f9f2e8` → `--stage-bg: #faf3e9` + paper grain SVG `feTurbulence` (`opacity: 0.05`) + hard offset shadow (`1.5px 2.5px 0 var(--drop)`) + `:active` press (`translate(1px, 1.5px)`). Dark mode `--paper: #0b0c11`, `--green-3: #62d26f`, **bỏ box-shadow cứng trên tag/tile/chapter** và chuyển sang viền sáng `--tone-*`.
5. **High-Contrast Code/Terminal/Wire Protection:** Mọi `<pre>`, `[data-code-surface="dark"]`, Wire Inspector và Terminal giữ nền tối tương phản cao (`#0f1015` / `#e5e7eb`) ở cả Light & Dark mode.
6. **Bảo toàn 100% tính đúng đắn chuyên môn:** Giữ nguyên **19 Approved Decisions**, **15 Invariants**, **10 Failure Scenarios**, trạng thái **`NOT STARTED` của Topics 20–32** trong `src/data/outboxModuleData.ts`, và quy tắc **`≤ 25–35` từ** trên mặt slide chính `outbox-v2` + Speaker Notes phím `N`.
7. **Git Hygiene:** Commit theo Conventional Commits tiếng Anh, không ghi thông tin AI; không commit `designed-to-scale-crawl/`; không push/merge khi chưa được yêu cầu.

---

## Review Focus (5 Failure Modes Dễ Cắn Người Dùng Nhất)

1. **Dual `<main>` / Dual `<h1>` & Stuck Focus khi chuyển View:** Chuyển giữa `Học`, `Thực hành`, `Kiến trúc mẫu`, `Tra cứu` hoặc mở/đóng `SlideDeckMode` không bao giờ để 2 `<main>` hoặc 2 `<h1>` tồn tại song song trong DOM; chuyển view tự reset scroll của vùng nội dung lên đầu.
2. **Nhân đôi dữ liệu `outbox` vs `outbox-v2`:** Trong 3 Cross-topic Hubs và nhóm nội dung của Command Palette (`Ctrl+K`), nội dung dùng chung phải được khử trùng về đúng 4 trụ cột gốc (`caching`, `grpc`, `saga`, `outbox`), trong khi Sidebar và nhóm `Topics & Slides` vẫn hiển thị đủ 5 topics + 10 slides `outbox-v2`.
3. **Xung đột phím tắt toàn cục (`← →`, `R`, `Space`, `1–4`, `Ctrl+K`, `Esc`):** Gõ chữ trong ô tìm kiếm (`GlossarySection` / Command Palette) không được kích hoạt chuyển bước hay pause animation; `Space` khi đang điều khiển Stage không được cuộn giật trang; khi `SlideDeckMode` hoặc Command Palette mở thì phím nền bị chặn hoàn toàn.
4. **Deep-link Query Params hỏng / tương thích ngược:** URL cũ `?topic=outbox-v2&mode=slides&slide=3` phải mở đúng Slide 3 của `outbox-v2`; URL mới `?view=cheatsheets&detail=outbox` hoặc query rác `?topic=nope&view=xyz&section=999&slide=-5` phải fallback sạch về giá trị hợp lệ mà không crash hay vòng lặp `replaceState`.
5. **Mobile `stack` (`<= 959px`) & Stage Fullscreen Overlap:** Trên màn hình `390×844`, thanh `← Trước / Tiếp →` cố định dưới đáy phải có padding-bottom tương ứng cho nội dung để không che khuất nút/thẻ cuối; nút Fullscreen mở `.dts-stage-full` (`z-index: 60`) đóng được bằng `Esc` hoặc nút `Minimize`, và SVG export PNG 2x không bị lỗi tainted canvas hay nền trong suốt.

---

## File Structure & Zero-Overlap Wave Ownership Matrix

| Wave | Mục tiêu | Files Sở hữu (Create / Modify) |
| :--- | :--- | :--- |
| **Wave 0** | Checkpoint commit cụm WIP Isometric 2.5D hiện có | Git staging cụm WIP đã có (`EvolutionInteractiveLadder.tsx`, 4 slide diagrams, `isometric-svg-primitives.tsx`, `evolution-isometric-canvas.tsx`, `outbox-v2-tactile.css`) |
| **Wave 1** | Global Design Tokens, Fonts, Responsive Layout Mode, URL State, Keyboard Arbiter & Diagram Export BG | `index.html`, `src/index.css`, `src/styles/tactile-theme.css` (thay/mở rộng từ `outbox-v2-tactile.css`), `src/utils/layout-mode.ts`, `src/utils/url-state.ts`, `src/utils/keyboard-arbiter.ts`, `src/utils/diagramExport.ts`, `tests/url-state.test.ts`, `tests/keyboard-arbiter.test.ts`, `tests/layout-mode.test.ts` |
| **Wave 2** | App Shell, Topbar 54px, Command Palette (`Ctrl+K`), Course Tree Sidebar + Collapsible Progress Card, `FeynmanBriefCard` Compact, 3 Cross-topic Hubs (`Practice`, `Blueprints`, `Cheatsheets`) | `src/utils/search-index.ts`, `tests/search-index.test.ts`, `src/components/CommandPalette.tsx`, `src/components/TopBar.tsx`, `src/components/CourseSidebar.tsx`, `src/components/FeynmanBriefCard.tsx`, `src/components/hubs/PracticeHub.tsx`, `src/components/hubs/BlueprintsHub.tsx`, `src/components/hubs/CheatsheetsHub.tsx`, `src/components/RightGuideRail.tsx`, `src/App.tsx` |
| **Wave 3** | Isometric 2.5D `PacketFlowCanvas` (5 topics) + Unified Right Rail Wiring + Đồng bộ 7 Sections, SVGs & `SlideDeckMode` | `src/components/PacketFlowCanvas.tsx`, `src/components/TimelineController.tsx`, `src/components/ProtocolInspector.tsx`, `src/components/diagrams/DiagramViewport.tsx`, `src/components/sections/EvolutionInteractiveLadder.tsx`, `src/components/sections/EvolutionSection.tsx`, `src/components/sections/PrimitivesSection.tsx`, `src/components/sections/SequenceContractsSection.tsx`, `src/components/sequence/InteractiveSequenceCanvas.tsx`, `src/components/sequence/SequenceContractInspector.tsx`, `src/components/sections/CaseStudiesSection.tsx`, `src/components/case-studies/OutboxCaseStudyVisuals.tsx`, `src/components/sections/GlossarySection.tsx`, `src/components/sections/RoadmapSection.tsx`, `src/components/sections/CodeLabQuizSection.tsx`, `src/components/labs/LabExplorer.tsx`, `src/components/SlideDeckMode.tsx`, `src/components/slides/*` (reskin remaining 2D slides) |
| **Wave 4** | Verification Gates + Playwright Visual QA đối chiếu 14 ảnh mẫu + Polish | Không tạo tính năng mới; chỉ fix bug/visual polish phát hiện từ Visual QA |

---

## Wave 0 — Checkpoint WIP Isometric 2.5D

### Task 0: Commit sạch cụm WIP Isometric 2.5D hiện có

**Files:**
- Stage & commit: `src/components/sections/EvolutionInteractiveLadder.tsx`, `src/components/slides/evolution-isometric-canvas.tsx`, `src/components/slides/isometric-svg-primitives.tsx`, `src/components/slides/evolution-stage-visualizer.tsx`, `src/components/slides/failure-recovery-diagram.tsx`, `src/components/slides/outbox-flow-diagram.tsx`, `src/components/slides/problem-pattern-delta-diagram.tsx`, `src/styles/outbox-v2-tactile.css`
- Leave untouched / untracked: `designed-to-scale-crawl/`, `docs/ui-redesign-handoff-prompt.md`, `transactional-outbox-nats-jetstream-design-handoff.md`, `package-lock.json`

- [ ] **Step 1: Xác minh build & lint hiện tại trước khi checkpoint**
  - Run: `npm run lint && npm run build`
  - Expected: Exit code 0, 0 TypeScript errors, bundle build thành công.
- [ ] **Step 2: Xác minh 0 `<foreignObject>` trong `src/`**
  - Run: `grep -rn "foreignObject" src/ | grep -v "^[^:]*:[0-9]*:\s*[/*]" || true`
  - Expected: Không có thẻ `<foreignObject>` thực trong JSX/SVG (chỉ cho phép comment giải thích).
- [ ] **Step 3: Commit checkpoint riêng cho cụm WIP Isometric 2.5D**
  - Run:
    ```bash
    git add src/components/sections/EvolutionInteractiveLadder.tsx \
      src/components/slides/evolution-isometric-canvas.tsx \
      src/components/slides/isometric-svg-primitives.tsx \
      src/components/slides/evolution-stage-visualizer.tsx \
      src/components/slides/failure-recovery-diagram.tsx \
      src/components/slides/outbox-flow-diagram.tsx \
      src/components/slides/problem-pattern-delta-diagram.tsx \
      src/styles/outbox-v2-tactile.css
    git commit -m "feat(outbox-v2): upgrade evolution ladder and talk diagrams to isometric 2.5D SVG"
    ```

---

## Wave 1 — Global Design Tokens, Fonts, Responsive Layout Mode & Core Utilities

### Task 1: Global Tactile Theme Tokens, Fonts (`Be Vietnam Pro` + `JetBrains Mono`) & Paper Grain

**Files:**
- Modify: `index.html`
- Modify: `src/index.css`
- Rename/Refactor: `src/styles/outbox-v2-tactile.css` → `src/styles/tactile-theme.css` (hoặc giữ import gọn trong `src/index.css` và xóa file cũ để tránh duplicate tokens)
- Modify: `src/utils/diagramExport.ts:46-48`

**Interfaces:**
- Produces:
  - Toàn bộ CSS custom properties từ `docs/designed-to-scale-clone/tokens.css` áp trực tiếp trên `:root` (Light) và `html.dark, html[data-theme="dark"]` (Dark).
  - Các primitive classes chuẩn toàn app: `.tactile-shell`, `.tactile-pop`, `.tactile-ghost`, `.tactile-card`, `.tactile-sheet`, `.tactile-kbd`, `.tactile-term`, `.tactile-tag` (`--sand`, `--mint`, `--violet`, `--red`, `--blue`), `.tactile-chapter` (7 biến thể), `.tactile-callout` (`--insight`, `--tip`, `--warn`, `--next`), `.tactile-chg` (`--add`, `--del`, `--mod`), `.dts-chip`, `.dts-stage-full`, `.cs-kv`, `.cs-table--vs`, `.bp-tile__range`, `.folder--*` (5 màu topic).
  - View Transitions CSS rules (`::view-transition-old(root)`, `::view-transition-new(root)`).
  - Layout mode rules ăn theo `html[data-layout="desktop" | "tablet" | "stack"]`.

- [ ] **Step 1: Cập nhật `index.html`**
  - Gỡ `class="dark"` mặc định trên `<html>` (đổi sang mặc định Light Warm Tactile; thêm inline script nhỏ tránh FOUC đọc `localStorage.getItem('techmaster_theme')` trước khi mount React).
  - Chỉ giữ Google Fonts cần thiết: `Be Vietnam Pro` (`400;500;600;700;800`) và `JetBrains Mono` (`500;600;700;800`), bỏ `Plus Jakarta Sans` & `DM Sans` thừa.
  - Cập nhật `<body class="antialiased min-h-screen">` dùng nền `var(--paper)` và chữ `var(--ink)`.
- [ ] **Step 2: Hợp nhất `docs/designed-to-scale-clone/tokens.css` + `src/styles/outbox-v2-tactile.css` thành `src/styles/tactile-theme.css` toàn app**
  - Gỡ mọi selector `html[data-theme-variant="tactile"]` → gắn trực tiếp vào `:root` và `:root.dark, :root[data-theme="dark"]`.
  - Áp `Be Vietnam Pro` (`--font-sans`) làm font mặc định cho `body` (`14px`), headings (`line-height: 1.18–1.28`), prose (`1.65–1.68`); `JetBrains Mono` (`calt 0, liga 0, tabular-nums`) cho `code, kbd, pre, .font-mono`.
  - Bổ sung đầy đủ CSS cho:
    - Paper grain `::after` trên `.tactile-shell` (`opacity: 0.05` Light, giảm còn `0.02` hoặc tắt ở Dark).
    - Responsive rules cho `html[data-layout="desktop"]` (`100vh` locked shell), `html[data-layout="tablet"]` (`100dvh`, 2 cột + drawer), `html[data-layout="stack"]` (cuộn dọc + fixed bottom bar + `safe-area-inset-bottom`).
    - Touch device `@media (hover: none)` ẩn `<kbd>` hints.
    - `@media (prefers-reduced-motion: reduce)` vô hiệu hóa animations.
    - Bảo toàn quy tắc High-Contrast Code/Terminal/Wire (`pre`, `[data-code-surface="dark"]`, `.bg-slate-950` luôn `#0f1015` / `#e5e7eb`).
    - Dark mode rule: bỏ `box-shadow` cứng trên `.tactile-tag`, `.tactile-tile`, `.tactile-chapter` và dùng viền sáng `--tone-*`.
- [ ] **Step 3: Cập nhật `src/index.css` & `src/utils/diagramExport.ts`**
  - `src/index.css`: import `./styles/tactile-theme.css`, map `@theme { --font-display: var(--font-sans); --font-body: var(--font-sans); --font-sans: var(--font-sans); --font-mono: var(--font-mono); }` và xóa bảng màu Slate/Cyan cũ.
  - `src/utils/diagramExport.ts`: đổi fallback `bgColor` thành `isDark ? '#0E1015' : '#FAF3E9'`.
- [ ] **Step 4: Kiểm chứng**
  - Run: `npm run lint && npm run build`
  - Expected: Pass 0 lỗi.
- [ ] **Step 5: Commit**
  - `git commit -m "feat(theme): promote warm tactile and midnight phosphor tokens globally"`

---

### Task 2: Responsive Layout Mode Hook (`html[data-layout]`), Extended URL State & Single Keyboard Arbiter (TDD)

**Files:**
- Create: `src/utils/layout-mode.ts`
- Modify: `src/utils/url-state.ts`
- Create: `src/utils/keyboard-arbiter.ts`
- Create: `tests/layout-mode.test.ts`
- Create: `tests/url-state.test.ts`
- Create: `tests/keyboard-arbiter.test.ts`

**Interfaces:**
- Produces (`src/utils/layout-mode.ts`):
  ```ts
  export type LayoutMode = 'desktop' | 'tablet' | 'stack';
  export function resolveLayoutMode(viewportWidth: number): LayoutMode;
  export function useLayoutMode(): LayoutMode; // syncs document.documentElement.dataset.layout
  ```
- Produces (`src/utils/url-state.ts`):
  ```ts
  export type AppViewMode = 'learn' | 'practice' | 'blueprints' | 'cheatsheets';
  export interface InitialUrlState {
    topic: TopicId | null;
    view: AppViewMode;
    section: SectionId | null;
    detail: string | null;
    openSlides: boolean;
    slideIndex: number;
  }
  export function parseInitialUrlState(search: string, maxSlides?: number): InitialUrlState;
  export function syncUrlState(state: {
    topic: TopicId;
    view: AppViewMode;
    section: SectionId;
    detail?: string | null;
    slideModeOpen: boolean;
    slideIndex?: number;
  }): void;
  ```
- Produces (`src/utils/keyboard-arbiter.ts`):
  ```ts
  export type KeyboardAction =
    | { type: 'toggle_search' }
    | { type: 'escape' }
    | { type: 'prev_step' }
    | { type: 'next_step' }
    | { type: 'replay' }
    | { type: 'toggle_pause' }
    | { type: 'select_option'; index: number };

  export interface KeyboardContext {
    searchOpen: boolean;
    slideModeOpen: boolean;
    stageFullscreen: boolean;
    drawerOpen: boolean;
    view: AppViewMode;
    hasActiveStage: boolean;
    hasActiveQuiz: boolean;
    isEditableTarget: boolean;
  }

  export function resolveGlobalKeyboardAction(
    event: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean },
    ctx: KeyboardContext
  ): { action: KeyboardAction | null; preventDefault: boolean };
  ```

- [ ] **Step 1: Viết failing tests cho 3 modules**
  - `tests/layout-mode.test.ts`: kiểm tra ranh giới `1200` → `'desktop'`, `1199` & `960` → `'tablet'`, `959` & `390` → `'stack'`.
  - `tests/url-state.test.ts`: kiểm tra:
    - Tương thích ngược `?topic=outbox-v2&mode=slides&slide=3` → `{ topic: 'outbox-v2', view: 'learn', openSlides: true, slideIndex: 2 }`.
    - Deep-link mới `?view=cheatsheets&detail=outbox` và `?topic=grpc&view=learn&section=sequence_contracts`.
    - Garbage inputs `?topic=invalid&view=unknown&section=foo&slide=-5` → fallback sạch (`topic: null, view: 'learn', section: null, slideIndex: 0`).
  - `tests/keyboard-arbiter.test.ts`: kiểm tra đúng 5 tầng ưu tiên:
    - `Ctrl+K` / `Cmd+K` luôn mở/đóng search trừ khi `slideModeOpen`.
    - Khi `searchOpen` → `ArrowRight`, `r`, ` `, `1` trả về `null` (không rò phím nền); chỉ `Escape` / `Ctrl+K` hoạt động.
    - Khi `slideModeOpen` → toàn bộ phím điều hướng nền trả về `null` (nhường cho `SlideDeckMode`).
    - Khi `isEditableTarget` → bỏ qua `ArrowLeft/Right`, `r`, ` `, `1–4`; vẫn nhận `Ctrl+K` & `Escape`.
    - Khi `view === 'learn' && hasActiveStage` → `ArrowLeft`/`ArrowRight`/`r`/` ` kích hoạt `prev_step`/`next_step`/`replay`/`toggle_pause` với `preventDefault: true` cho `Space`.
    - Khi `view === 'practice' && hasActiveQuiz` → `1`..`4` trả về `{ type: 'select_option', index: 0..3 }`.
- [ ] **Step 2: Chạy test xác nhận fail**
  - Run: `npx tsx --test tests/layout-mode.test.ts tests/url-state.test.ts tests/keyboard-arbiter.test.ts`
  - Expected: FAIL vì các module/signature mới chưa tồn tại.
- [ ] **Step 3: Triển khai `layout-mode.ts`, nâng cấp `url-state.ts`, triển khai `keyboard-arbiter.ts`**
  - Đảm bảo không dùng hash routing; giữ tương thích ngược cho call site cũ của `syncUrlState` (hoặc cập nhật đồng bộ trong `App.tsx` ở Wave 2, tạm giữ overload/params sạch để `npm run lint` luôn pass sau Wave 1).
- [ ] **Step 4: Chạy tests & lint xác nhận pass**
  - Run: `npx tsx --test tests/layout-mode.test.ts tests/url-state.test.ts tests/keyboard-arbiter.test.ts && npm run lint`
  - Expected: All tests PASS, 0 TS errors.
- [ ] **Step 5: Commit**
  - `git commit -m "feat(core): add responsive layout-mode hook, deep-link url-state, and keyboard arbiter"`

---

## Wave 2 — App Shell, Topbar, Command Palette (`Ctrl+K`), Course Tree Sidebar & 3 Cross-topic Hubs

### Task 3: Search Index (Khử trùng `outbox`/`outbox-v2`) & Command Palette Modal (`Ctrl+K`)

**Files:**
- Create: `src/utils/search-index.ts`
- Create: `tests/search-index.test.ts`
- Create: `src/components/CommandPalette.tsx`

**Interfaces:**
- Produces (`src/utils/search-index.ts`):
  ```ts
  export type SearchResultGroup = 'topics' | 'slides' | 'concepts' | 'decisions' | 'labs';
  export interface SearchItem {
    id: string;
    group: SearchResultGroup;
    title: string;
    subtitle: string;
    keywords: string;
    topicId: TopicId;
    sectionId?: SectionId;
    slideIndex?: number;
    view?: AppViewMode;
    detailId?: string;
    badge?: string;
  }
  export function buildSearchIndex(): SearchItem[];
  export function searchItems(items: SearchItem[], query: string, limitPerGroup?: number): Record<SearchResultGroup, SearchItem[]>;
  ```
- Consumes: `cachingModule`, `grpcModule`, `sagaModule`, `outboxModule`, `outboxV2Module`, `outboxV2TalkGuide`.

- [ ] **Step 1: Viết failing tests trong `tests/search-index.test.ts`**
  - Verify nhóm `topics` chứa đủ **5 topics** (kể cả `outbox-v2`) và nhóm `slides` chứa đủ **10 slides** của `outbox-v2`.
  - Verify nhóm `decisions` chứa đúng **19 Approved Decisions** (không bị nhân đôi thành 38 bởi `outbox-v2`).
  - Verify nhóm `concepts` (glossary) và `labs` khử trùng theo 4 trụ cột gốc (`caching`, `grpc`, `saga`, `outbox`), không trùng ID.
  - Verify tìm kiếm không phân biệt hoa thường / tiếng Việt có dấu & không dấu (normalize NFD) cho các từ khóa như `"skip locked"`, `"resp3"`, `"fencing"`, `"dual write"`.
- [ ] **Step 2: Chạy test xác nhận fail**
  - Run: `npx tsx --test tests/search-index.test.ts`
- [ ] **Step 3: Implement `src/utils/search-index.ts` & `src/components/CommandPalette.tsx`**
  - `CommandPalette.tsx` tuân thủ `COMPONENTS.md §5.1`: backdrop blur `var(--a-backdrop)`, dialog `740px`, hard shadow `3px 4px 0 var(--drop)`, highlight `<mark>` vàng `--amber-mark`, điều hướng bàn phím `↑ / ↓ / Enter / Esc`, chip gợi ý khi query rỗng (`Dual Write`, `SKIP LOCKED`, `RESP3`, `HTTP/2`, `Saga`, `Quorum`), footer phím tắt.
- [ ] **Step 4: Chạy tests & lint**
  - Run: `npx tsx --test tests/search-index.test.ts && npm run lint`
  - Expected: PASS.
- [ ] **Step 5: Commit**
  - `git commit -m "feat(search): add deduplicated search index and Ctrl+K command palette"`

---

### Task 4: Topbar `54px`, Course Tree Sidebar + Collapsible Progress Card & Compact `FeynmanBriefCard`

**Files:**
- Modify: `src/components/TopBar.tsx`
- Modify: `src/components/CourseSidebar.tsx`
- Modify: `src/components/FeynmanBriefCard.tsx`

**Interfaces:**
- Produces (`TopBar.tsx`):
  ```ts
  interface TopBarProps {
    currentTopic: TopicId;
    activeView: AppViewMode;
    activeSection: SectionId;
    theme: 'light' | 'dark';
    slideCount: number;
    onSelectView: (view: AppViewMode) => void;
    onOpenSearch: () => void;
    onToggleTheme: () => void;
    onOpenMobileSidebar: () => void;
    onOpenSlideMode: () => void;
  }
  ```
- Produces (`CourseSidebar.tsx`):
  - Folder icon SVG 5 màu riêng biệt cho 5 topics (`caching` → blue, `grpc` → violet, `saga` → green, `outbox` → orange, `outbox-v2` → sand).
  - Tree connector lines (`--line-tree`), active lesson `.tactile-pop`.
  - **Collapsible Progress Card** ở đáy (mặc định thu gọn, click mở checklist 5 topics với `.check` 3 trạng thái: trống / `.is-part` chia đôi 50-50 / `.is-on` bật nảy `--ease-spring`).
  - Tablet/Mobile Slide-in Drawer (`width: min(330px, 88vw)`) chứa luôn lưới **2×2 Mode Nav** (`Học`, `Thực hành`, `Kiến trúc mẫu`, `Tra cứu`) ở đầu drawer.
  - Gỡ hoàn toàn cờ `isTactile`.
- Produces (`FeynmanBriefCard.tsx`):
  - Mặc định `isExpanded = false` (thanh compact 1 dòng với `oneSentenceEssence` + nút `Mở Slide Keynote` + `Xem 4 bước`).
  - Gỡ hoàn toàn cờ `isTactile`, dùng 100% hệ token tactile.

- [ ] **Step 1: Nâng cấp `TopBar.tsx` theo `COMPONENTS.md §1.2`**
  - Chiều cao `54px`, bố cục 6 phần tử: `.menu-btn` (`< 1200px`) · Logo SVG 3-node isometric + `TechMaster ` + `<span class="tactile-term">Architect</span>` · 4 Mode Tabs (`Học`, `Thực hành`, `Kiến trúc mẫu`, `Tra cứu`, tab active dùng `.tactile-pop`) · nút Search (`Ctrl K`, thu thành vuông `36×36px` trên mobile `<= 639px`) · nút `Slide Keynote` · nút Theme Toggle (`34×34px`, hover xoay `-18deg`, Dark mode nền `--green` viền `--green-3`). Không có Language Switcher.
- [ ] **Step 2: Nâng cấp `CourseSidebar.tsx` theo `COMPONENTS.md §2`**
  - Triển khai accordion mượt (`grid-template-rows: 0fr → 1fr`), 5 màu folder SVG, đường nối cây, và Collapsible Progress Card 3 trạng thái.
  - Trên `tablet`/`stack`: render Drawer + 2×2 `.drawer-nav` + `.drawer-backdrop`.
- [ ] **Step 3: Nâng cấp `FeynmanBriefCard.tsx`**
  - Đặt `useState(false)` mặc định thu gọn; gỡ toàn bộ nhánh Slate/Cyan cũ.
- [ ] **Step 4: Kiểm chứng**
  - Run: `npm run lint` (sẽ đồng bộ props trong `App.tsx` ở Task 6 nếu cần; giữ props mới backward-optional tạm hoặc chạy Task 4–6 cùng kiểm chứng).
- [ ] **Step 5: Commit sau khi khớp type với `App.tsx` (hoặc giữ optional props để commit sạch ngay)**
  - `git commit -m "feat(navigation): upgrade topbar, course tree sidebar progress card, and compact feynman brief"`

---

### Task 5: 3 Cross-topic Hubs (`PracticeHub`, `BlueprintsHub`, `CheatsheetsHub`) & `RightGuideRail`

**Files:**
- Create: `src/components/hubs/PracticeHub.tsx`
- Create: `src/components/hubs/BlueprintsHub.tsx`
- Create: `src/components/hubs/CheatsheetsHub.tsx`
- Create: `src/components/RightGuideRail.tsx`

**Interfaces:**
- Produces (`PracticeHub.tsx`):
  ```ts
  interface PracticeHubProps {
    detailId: string | null;
    onSelectDetail: (detailId: string | null) => void;
    onSeeInLearn: (topicId: TopicId, sectionId: SectionId) => void;
    onQuizStateChange?: (hasActiveQuiz: boolean) => void;
    keyboardOptionSignal?: { seq: number; optionIndex: number } | null;
  }
  ```
  - Gom 4 trụ cột gốc (`caching`, `grpc`, `saga`, `outbox`), chia 2 nhóm: *Hands-on Code Labs* (render `LabExplorer` + `CodeLab`) và *Architectural Quiz Suite* (UI chuẩn `COMPONENTS.md §6.1`: phím `1–4` `.opt__key`, `.verdict--best / bad` + `TAKEAWAY`, tổng kết `.pp__score` 46px mono, lưu `Done` vào `localStorage['techmaster_practice_done']`).
- Produces (`BlueprintsHub.tsx`):
  ```ts
  interface BlueprintsHubProps {
    detailId: string | null;
    onSelectDetail: (detailId: string | null) => void;
    onSeeInLearn: (topicId: TopicId, sectionId: SectionId) => void;
  }
  ```
  - Grid 4 trụ cột kèm chấm dải trưởng thành `.bp-tile__range` (`5px → 11px`).
  - Detail view gồm **Case Studies Thực chiến** (`CaseStudiesSection`) + **Interactive Scale/Phase Explorer** (thanh trượt `.bp-scale` cho Lộ trình 3 chặng + 4-Phase Plan `D01–D19`, giữ nguyên Topics 20–32 `NOT STARTED`, nút `See it ▶`).
  - Đảm bảo tách riêng `<h1>` và `<p class="subtitle">` (né lỗi dính chữ H1 của `designed-to-scale`).
- Produces (`CheatsheetsHub.tsx`):
  ```ts
  interface CheatsheetsHubProps {
    detailId: string | null;
    onSelectDetail: (detailId: string | null) => void;
    onSeeInLearn: (topicId: TopicId, sectionId: SectionId) => void;
  }
  ```
  - Grid **6 tờ**: 4 tờ theo trụ cột gốc (`Caching`, `gRPC`, `Saga`, `Transactional Outbox`) + 2 tờ tổng hợp (*19 Approved Decisions & 15 Invariants*, *Ma trận Lỗi & Bảng So sánh*).
  - Detail view dựng bằng Bento Cards (`.cs-cards`), danh sách `.cs-kv` chấm dẫn ngang, bảng `.cs-table--vs` (responsive stacked cards `data-label` trên `<= 639px`), và nút `.see` (`See it ▶`) nhảy về đúng phân khu trong `Học`.
- Produces (`RightGuideRail.tsx`):
  ```ts
  export interface RightRailObjective {
    id: string;
    label: string;
    completed: boolean;
  }
  export interface RightGuideRailProps {
    stepLabel: string; // e.g. "BƯỚC 2 / 6"
    chapterLabel: string;
    chapterTone: 'sand' | 'red' | 'green' | 'blue' | 'amber' | 'violet' | 'ink';
    title: string;
    body: React.ReactNode;
    callout?: { kind: 'insight' | 'tip' | 'warn' | 'next'; title: string; text: string };
    changes?: { kind: 'add' | 'del' | 'mod'; text: string }[];
    objectives: RightRailObjective[];
    canPrev: boolean;
    canNext: boolean;
    nextLabel?: string;
    onPrev: () => void;
    onNext: () => void;
    showKeyboardHints?: boolean;
  }
  ```

- [ ] **Step 1: Triển khai `PracticeHub.tsx`, `BlueprintsHub.tsx`, `CheatsheetsHub.tsx`**
  - Mỗi Hub chỉ dùng 1 `<h1>` tách riêng `<p class="subtitle">`, không tạo thẻ `<main>` riêng bên trong (để `App.tsx` kiểm soát duy nhất 1 `<main>`).
- [ ] **Step 2: Triển khai `RightGuideRail.tsx` chuẩn `COMPONENTS.md §4`**
  - Gồm Step Guide Card (`.guide.card`, header meta, scrollable body, Callouts, `WHAT CHANGED` diff badges `+ / − / ~`, footer `← Trước / Tiếp →` + `[←][→] [R] [Space]`) và Learning Objectives Card (`.goals.card` với `.check.is-on` bật nảy khi hoàn thành).
- [ ] **Step 3: Kiểm chứng**
  - Run: `npm run lint`
  - Expected: 0 lỗi.
- [ ] **Step 4: Commit**
  - `git commit -m "feat(hubs): add practice, blueprints, cheatsheets cross-topic hubs and unified right guide rail"`

---

### Task 6: Nâng cấp `App.tsx` sang Adaptive Locked Shell (`100vh`) + Wiring Toàn Hệ Thống

**Files:**
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `useLayoutMode`, `parseInitialUrlState`, `syncUrlState`, `resolveGlobalKeyboardAction`, `CommandPalette`, `TopBar`, `CourseSidebar`, `PracticeHub`, `BlueprintsHub`, `CheatsheetsHub`, `RightGuideRail`.

- [ ] **Step 1: Thay thế hoàn toàn cờ `isTactile` và theme mặc định**
  - Mặc định `theme = 'light'` nếu chưa lưu `techmaster_theme` trong `localStorage`; bỏ logic tự đổi theme theo topic.
  - Khi bấm toggle theme, sử dụng `document.startViewTransition?.(...)` (fallback bình thường nếu trình duyệt không hỗ trợ).
- [ ] **Step 2: Áp dụng Adaptive Locked Shell (`html[data-layout]`)**
  - Gọi `useLayoutMode()` cập nhật `html[data-layout]`.
  - Đảm bảo **duy nhất 1 thẻ `<main id="main-workspace">`** và **duy nhất 1 thẻ `<h1>`** được mount trong DOM dù ở chế độ `learn`, `practice`, `blueprints`, hay `cheatsheets`.
  - Cấu trúc grid trên `desktop`:
    - `view === 'learn'` + phân khu Interactive (`evolution` khi có `evolutionStages`, `primitives`, `sequence_contracts`): 3 cột `296px | minmax(0, 1fr) | 376px` (Right Rail được điền qua slot state/portal hoặc callback render từ phân khu Interactive).
    - `view === 'learn'` + phân khu nội dung rộng (`case_studies`, `glossary`, `roadmap`, `code_lab_quiz`, hoặc `evolution` của `caching`/`grpc`/`saga`): 2 cột `296px | minmax(0, 1fr)`.
    - `view !== 'learn'` (`practice` / `blueprints` / `cheatsheets`): 1 cột full-width `minmax(0, 1fr)` (ẩn Sidebar trên desktop, vẫn mở được qua nút menu trên tablet/mobile).
- [ ] **Step 3: Gắn Single Keyboard Arbiter & URL Deep-Link Sync**
  - Gắn `window.addEventListener('keydown', ...)` dùng `resolveGlobalKeyboardAction` xử lý `Ctrl+K`, `Esc`, `←/→`, `R`, `Space`, `1–4`.
  - Nút `See it ▶` từ 3 Hub gọi `handleSeeInLearn(topicId, sectionId)` chuyển thẳng về `view = 'learn'`, `currentTopic`, `activeSection`, đóng detail và cuộn main lên đầu.
- [ ] **Step 4: Kiểm chứng**
  - Run: `npm run lint && npm run build`
  - Expected: Pass 0 lỗi.
- [ ] **Step 5: Commit**
  - `git commit -m "feat(shell): adopt adaptive 3-column locked shell, unified hubs routing, and keyboard arbiter"`

---

## Wave 3 — Isometric 2.5D `PacketFlowCanvas`, Unified Right Rail Wiring & Đồng bộ 7 Sections + `SlideDeckMode`

### Task 7: Nâng cấp `PacketFlowCanvas.tsx` lên True Isometric 2.5D (Cả 5 Topics) + `DiagramViewport` Tactile

**Files:**
- Modify: `src/components/PacketFlowCanvas.tsx`
- Modify: `src/components/diagrams/DiagramViewport.tsx`
- Modify: `src/components/TimelineController.tsx`
- Modify: `src/components/ProtocolInspector.tsx`

**Interfaces:**
- Consumes: `IsometricSvgDefs`, `IsoHexBlock`, `IsoCylinder25D`, `IsoFloatingPill`, `IsoHudStrip`, `IsoPacketLegend`, `IsoPlaybackControls`, `usePacketAnimator` từ `src/components/slides/isometric-svg-primitives.tsx`, và `TactileSvgStageBackdrop` từ `src/components/slides/tactile-svg-stage-backdrop.tsx`.
- Produces: `PacketFlowCanvas` giữ nguyên prop signature (có thêm optional `isPaused`, `onTogglePause`, `onReplay`, `hudChips`, `isFullscreen`, `onToggleFullscreen`) để dùng mượt cả trong `PrimitivesSection` lẫn `SlideDeckMode`.

- [ ] **Step 1: Nâng cấp `PacketFlowCanvas.tsx` lên True Isometric 2.5D 6 lớp**
  - Ánh xạ tọa độ isometric 2:1 sạch đẹp cho cả **4 bộ topology gốc** (`caching`, `grpc`, `saga`, `outbox` — `outbox-v2` dùng `outbox`):
    - `database` / `redis` → `IsoCylinder25D` (tím/xanh lá).
    - `client` / `gateway` / `orchestrator` / `internal_service` / `event_bus` → `IsoHexBlock` (xanh dương / cam / vàng / slab).
  - Nền lưới hình thoi `28×14` fade radial (`TactileSvgStageBackdrop`).
  - Dây nối vuông góc mềm theo lưới 2:1 + gói tin chuyển động mượt qua `requestAnimationFrame` (`SVGPathElement.getPointAtLength`), dừng/chạy lại bằng `Pause (Space)` / `Replay (R)`.
  - 4 lớp `.stage`: Top-left Metrics HUD (`.dts-chip`), Top-right Stage Tools (`Fit`, `Replay`, `Pause`, `Fullscreen`, xuất SVG/PNG 2x), Pan/Zoom Canvas, Bottom-left Packet Legend.
  - **0 `<foreignObject>`, 0 `var(...)` bên trong SVG.**
- [ ] **Step 2: Reskin `DiagramViewport.tsx`, `TimelineController.tsx`, `ProtocolInspector.tsx`**
  - `DiagramViewport.tsx`: nút tool dùng `.tactile-ghost`, nền `--stage-bg`, viền `--line-strong`, bỏ Slate/Cyan.
  - `TimelineController.tsx`: chuyển sang thanh Step Timeline tròn `1 → N` nối đường ray `.timeline__rail` giống `COMPONENTS.md §3.3`.
  - `ProtocolInspector.tsx`: vỏ card dùng `--card` / `--paper-2`, còn vùng `Decoded` / `Raw Wire` / `Contract` giữ nền tối tương phản cao `[data-code-surface="dark"]`.
- [ ] **Step 3: Kiểm chứng**
  - Run: `npm run lint && grep -rn "<foreignObject" src/ || true`
  - Expected: 0 TS errors, 0 `<foreignObject>`.
- [ ] **Step 4: Commit**
  - `git commit -m "feat(stage): upgrade PacketFlowCanvas to isometric 2.5D SVG for all 5 topics"`

---

### Task 8: Kết nối Unified Right Rail cho 3 Phân khu Interactive (`Evolution`, `Primitives`, `Sequence`)

**Files:**
- Modify: `src/components/sections/EvolutionInteractiveLadder.tsx`
- Modify: `src/components/sections/EvolutionSection.tsx`
- Modify: `src/components/sections/PrimitivesSection.tsx`
- Modify: `src/components/sections/SequenceContractsSection.tsx`
- Modify: `src/components/sequence/InteractiveSequenceCanvas.tsx`
- Modify: `src/components/sequence/SequenceContractInspector.tsx`

- [ ] **Step 1: Lift Right Rail cho `EvolutionInteractiveLadder` (chế độ full)**
  - Khi `compact={false}` và nhận callback/slot Right Rail từ `App.tsx`, đưa Guide + Callout + What Changed + Learning Goals + `Back / Next` lên **Unified Right Rail (`376px`)** của AppShell; đồng thời bỏ duplicate `window` keydown listener (dùng chung Keyboard Arbiter từ `App.tsx`). Khi `compact={true}` (nhúng trong Slide Deck) giữ gọn 1 cột như hiện tại.
- [ ] **Step 2: Đồng bộ `EvolutionSection.tsx` & `PrimitivesSection.tsx`**
  - Thay toàn bộ class `bg-white dark:bg-[#0B101D]`, `text-cyan-*`, `border-slate-*` bằng hệ token tactile (`tactile-card`, `tactile-tag`, `tactile-pop`, `tactile-ghost`, `.cs-table--vs`).
  - Trong `PrimitivesSection.tsx`: kết nối Right Rail hiển thị Step Guide + `ProtocolInspector` (hoặc Live Fault Sandbox Controls & Logs) + Learning Goals động theo số bước đã chạy qua.
- [ ] **Step 3: Đồng bộ `SequenceContractsSection.tsx`, `InteractiveSequenceCanvas.tsx` & `SequenceContractInspector.tsx`**
  - Reskin SVG `InteractiveSequenceCanvas.tsx` sang palette Warm Tactile (Light: `#FAF3E9` + đường mực `#1D1B18` + màu ngữ nghĩa pastel đậm) & Midnight Phosphor (Dark: `#0E1015` + `#62D26F` / `#5B9FE0`), giữ dạng 2D Sequence editorial sạch, 0 `<foreignObject>`.
  - Kết nối `SequenceContractInspector` + Learning Goals lên Right Rail; giữ Wire/Schema/JSON blocks `[data-code-surface="dark"]`.
- [ ] **Step 4: Kiểm chứng**
  - Run: `npm run lint && npm run build`
  - Expected: Pass 0 lỗi.
- [ ] **Step 5: Commit**
  - `git commit -m "feat(sections): wire unified right rail and reskin evolution, primitives, and sequence sections"`

---

### Task 9: Đồng bộ 4 Phân khu Còn lại (`CaseStudies`, `Glossary`, `Roadmap`, `CodeLabQuiz`) & `SlideDeckMode` Toàn 5 Topics

**Files:**
- Modify: `src/components/sections/CaseStudiesSection.tsx`
- Modify: `src/components/case-studies/OutboxCaseStudyVisuals.tsx`
- Modify: `src/components/sections/GlossarySection.tsx`
- Modify: `src/components/sections/RoadmapSection.tsx`
- Modify: `src/components/sections/CodeLabQuizSection.tsx`
- Modify: `src/components/labs/LabExplorer.tsx`
- Modify: `src/components/SlideDeckMode.tsx`
- Modify: `src/components/slides/SlideVisualBlocks.tsx`, `src/components/slides/TenMinuteSlideBlocks.tsx`, `src/components/slides/talk-slide-blocks.tsx`, `src/components/slides/dual-write-trap-diagram.tsx`, `src/components/slides/failure-sequence-diagram.tsx`, `src/components/slides/operations-lifecycle-diagram.tsx`, `src/components/slides/reliability-concurrency-diagram.tsx` (chỉ các file còn sót màu Slate/Cyan hoặc nhánh `isTactile`)

- [ ] **Step 1: Đồng bộ `CaseStudiesSection.tsx` & `OutboxCaseStudyVisuals.tsx`**
  - Chuyển switcher tabs sang `.tactile-pop` / `.tactile-card`, counterexample badge sang `.tactile-tag--sand`, reskin Business App UI & SVG visuals sang Warm Tactile / Midnight Phosphor.
- [ ] **Step 2: Đồng bộ `GlossarySection.tsx` & `RoadmapSection.tsx`**
  - `GlossarySection.tsx`: dùng Bento cards + `.tactile-tag` + `.cs-kv` + giữ snippet terminal tối tương phản cao.
  - `RoadmapSection.tsx`: dùng tab `.tactile-pop` / `.tactile-ghost`, scale badges, giữ nguyên trạng thái **`NOT STARTED`** của Topics 20–32 và 4-Phase Plan `D01–D19`.
- [ ] **Step 3: Đồng bộ `CodeLabQuizSection.tsx` & `LabExplorer.tsx`**
  - Dùng `.tactile-card`, `.tactile-pop`, `.opt` với phím số `1–4` và `.verdict` cho Quiz; giữ mọi code/SQL/Go/TS blocks & terminal execution log ở `[data-code-surface="dark"]`.
- [ ] **Step 4: Gỡ sạch nhánh `isTactile` khỏi `SlideDeckMode.tsx` & các slide blocks**
  - Đảm bảo **cả 5 topics** (8 slides cho `caching`/`grpc`/`saga`/`outbox` + 10 slides cho `outbox-v2`) chạy trên cùng nền Warm Tactile / Midnight Phosphor, giữ nguyên `SlideStepTimeline`, quy tắc `≤ 25–35` từ trên mặt slide `outbox-v2`, và Speaker Notes phím `N`.
- [ ] **Step 5: Kiểm chứng**
  - Run: `npm run lint && npm run build && grep -rn "isTactile\|data-theme-variant" src/ || true`
  - Expected: 0 TS errors, build pass, 0 còn sót `isTactile` hay `data-theme-variant`.
- [ ] **Step 6: Commit**
  - `git commit -m "feat(sections): harmonize case studies, glossary, roadmap, code labs, and slide deck for all topics"`

---

## Wave 4 — Verification Gates & Playwright Visual QA

### Task 10: Automated Checks, Playwright Visual QA (Light/Dark × 3 Viewports) & Polish

**Files:**
- Sửa các lỗi nhỏ / polish trực quan phát hiện trong quá trình QA (không mở thêm scope mới).

- [ ] **Step 1: Chạy toàn bộ Verification Gates tĩnh**
  - Run:
    ```bash
    npm run lint
    npm run build
    npx tsx --test tests/*.test.ts
    grep -rn "<foreignObject" src/ || true
    ```
  - Expected: `tsc --noEmit` 0 lỗi, `vite build` 0 lỗi, toàn bộ unit tests PASS, 0 `<foreignObject>`.
- [ ] **Step 2: Chạy dev/preview server & Playwright Visual QA**
  - Khởi chạy `npm run preview -- --port 4173` ở background.
  - Dùng Playwright MCP kiểm tra & chụp màn hình đối chiếu trực tiếp với `docs/designed-to-scale-clone/screenshots/`:
    1. **Desktop `1440×900` Light Mode & Dark Mode:**
       - `Học`: kiểm tra đủ 5 topics (`caching`, `grpc`, `saga`, `outbox`, `outbox-v2`), 3 cột locked shell trên Interactive sections, `PacketFlowCanvas` Isometric 2.5D, Collapsible Progress Card mở/đóng, `FeynmanBriefCard` thu gọn mặc định.
       - `Thực hành`, `Kiến trúc mẫu`, `Tra cứu`: kiểm tra Hub Grid → Detail View → nút `See it ▶` nhảy về đúng topic/section; kiểm tra không trùng dữ liệu Outbox.
       - `Command Palette` (`Ctrl+K`): kiểm tra tìm `"SKIP LOCKED"`, `"RESP3"`, `"Dual Write"`, điều hướng `↑/↓/Enter/Esc`.
       - `SlideDeckMode`: kiểm tra `?topic=outbox-v2&mode=slides&slide=3` (Light/Dark + phím `N` Speaker Notes) và 1 topic khác (VD `caching`).
    2. **Tablet `1024×768` (Light):** kiểm tra `html[data-layout="tablet"]`, 2 cột + Slide-in Drawer có lưới nav 2×2.
    3. **Mobile `390×844` (Light & Dark):** kiểm tra `html[data-layout="stack"]`, cuộn dọc, sticky Topbar, nút Search thu gọn `36×36px`, thanh `← Trước / Tiếp →` cố định đáy không che nội dung, nút Fullscreen cho Stage.
    4. **DOM Audit qua `browser_evaluate`:**
       - Đếm `document.querySelectorAll('main').length === 1` trên mọi view.
       - Đếm `document.querySelectorAll('h1').length === 1` trên mọi view.
       - Xác nhận `document.querySelectorAll('svg foreignObject').length === 0`.
       - Xác nhận 0 console errors & 0 uncaught page errors.
- [ ] **Step 3: Sửa triệt để mọi lỗi hiển thị / contrast / overflow (nếu phát hiện)**
  - Re-run `npm run lint && npm run build && npx tsx --test tests/*.test.ts`.
- [ ] **Step 4: Commit polish cuối (nếu có)**
  - `git commit -m "polish(ui): refine responsive spacing, dark mode borders, and visual QA findings"`
