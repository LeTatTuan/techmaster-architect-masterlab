# Outbox v2 Tactile UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` + `superpowers:dispatching-parallel-agents` (recommended for parallel waves) or `superpowers:executing-plans` (native sequential). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nâng cấp toàn bộ giao diện `outbox-v2` (trang đọc 7 phân khu, 10 Slides Keynote và 8 SVG diagrams) sang hệ thống thiết kế Warm Tactile Technical Notebook (Light `#f4ebe0` mặc định) / Midnight Phosphor Terminal (Dark `#0b0c11` + `#62d26f`) với font **Be Vietnam Pro + JetBrains Mono**, cô lập hoàn toàn không ảnh hưởng 4 topic còn lại.

**Architecture:** Dùng kiến trúc 2 tầng seam loose-coupled: (1) CSS Theme Scope `html[data-theme-variant="tactile"]` cho toàn bộ bề mặt, paper grain, font và tactile primitives trong 7 phân khu mà không nhân bản component; (2) seam duy nhất `talk-diagram-palette.ts` + `<TactileSvgStageBackdrop />` phục vụ cả 8 SVG diagrams để có thể tách thành 2 batch chạy song song không xung đột file. Wave 1 khóa 2 seam gốc; Wave 2 chạy song song 5 worker hoàn toàn tách biệt file ownership; Wave 3 chạy Final Gate Agent kiểm định Dual-Axis (Standards + Spec) và Visual QA bằng Playwright.

**Tech Stack:** React 19, TypeScript, Vite 8, Tailwind CSS v4, `lucide-react`, `motion`, Pure SVG (zero `<foreignObject>`), Playwright MCP (Visual QA).

**Spec & References:**
- Style Contract: `docs/designed-to-scale-clone/STYLE-CONTRACT.md`
- Component Specs: `docs/designed-to-scale-clone/COMPONENTS.md`
- Base Tokens: `docs/designed-to-scale-clone/tokens.css`
- Visual Reference Screenshots: `docs/designed-to-scale-clone/screenshots/` (14 ảnh)
- Project Rules & Repo Playbook: `GEMINI.md`, `.skills/masterlab-architecture/SKILL.md`

---

## Global Constraints

- **Scope Isolation (Q1):** Chỉ kích hoạt style mới khi `currentTopic === 'outbox-v2'`; 4 topic `caching`, `grpc`, `saga`, `outbox` giữ nguyên 100% theme Slate/Cyan hiện tại.
- **Typography:** `Be Vietnam Pro` (`400;500;600;700;800`) cho toàn bộ UI & tiếng Việt (`line-height` heading `1.18–1.28`, prose `1.65–1.68`); `JetBrains Mono` (tắt ligatures `font-feature-settings: "calt" 0, "liga" 0`, bật `tabular-nums`) chỉ cho code, `<kbd>`, metrics, bộ đếm và nhãn kỹ thuật trên diagram.
- **Tactile Rules:** Light mode dùng nền giấy ấm `--paper: #f4ebe0` → `--sheet: #f9f2e8` → `--stage-bg: #faf3e9`, chữ mực `#1d1b18`, paper grain `feTurbulence` `opacity: 0.05`, bóng cứng offset (`1.5px 2.5px 0 var(--drop)`) và lún `:active` (`translate(1px, 1.5px)`, `box-shadow: none`). Dark mode nền `#0b0c11`, accent `#62d26f`, bỏ bóng cứng trên tag/badge/tile và chuyển sang luminous borders (`--tone-*`).
- **Pure SVG / Export Safety:** **CẤM tuyệt đối `<foreignObject>`** trong mọi SVG để `src/utils/diagramExport.ts` xuất PNG 2x không bị tainted canvas.
- **Code / Terminal Contrast:** Code blocks, Terminal Simulator và Wire Inspector phải giữ độ tương phản tối rõ ràng ở cả Light và Dark mode.
- **Tiered Minimal-Text Slides:** Giữ nguyên quy tắc `≤ 25–35` từ trên mặt slide chính (`outbox-v2`), Speaker Notes ẩn mặc định sau phím `N`.
- **Quality Gates:** `npm run lint` (`tsc --noEmit`) = 0 lỗi, `npm run build` (`vite build`) = 0 lỗi.

## Review Focus

Năm nhóm lỗi biên dễ bỏ sót khi triển khai redesign scoped:
1. **CSS Leakage sang 4 topic cũ:** Rule trong `outbox-v2-tactile.css` hoặc `index.css` vô tình đổi màu nền/font/viền của `caching`, `grpc`, `saga`, `outbox` → *Pinned in Task 1 & Task 8*.
2. **Dark/Light Theme Conflict với `localStorage`:** User đã lưu `techmaster_theme = 'dark'` từ phiên trước nhưng lần đầu mở `outbox-v2` chưa lưu preference phải vào Light mode, còn khi bấm toggle phải giữ đúng lựa chọn → *Pinned in Task 3 & Task 8*.
3. **Deep-link Query Invalid (`?topic=unknown&mode=slides&slide=99`):** Tham số URL sai/vượt giới hạn gây crash hoặc trang trắng thay vì fallback an toàn → *Pinned in Task 3*.
4. **Export PNG 2x bị trong suốt hoặc lỗi font/tainted canvas:** SVG không có nền đặc `<rect fill={palette.paper} />` ở lớp đáy hoặc lỡ dùng `<foreignObject>` làm ảnh PNG xuất ra bị đen/trong suốt hoặc fail → *Pinned in Task 2, Task 6, Task 7, Task 8*.
5. **Slide `100vh` tràn dọc hoặc Timeline `1 → 10` vỡ trên Mobile (`390×844`):** Footer timeline 10 chấm bị chồng chữ trên màn hẹp hoặc đè nội dung slide trên `1440×900` → *Pinned in Task 5 & Task 8*.

---

## Orchestration Architecture & Model Allocation (Antigravity Pro)

### 1. Sơ đồ sóng thực thi (Execution DAG)

```text
[COORDINATOR AGENT · Gemini 4 Neon (High)]
   │
   ├── WAVE 1 (2 tasks song song — Khóa Contracts & Seams)
   │     ├── Task 1 [L2] · Tactile CSS Theme Scope & Be Vietnam Pro Fonts
   │     └── Task 2 [L2] · SVG Palette Seam + TactileSvgStageBackdrop
   │
   ├── (Checkpoint Wave 1: Coordinator chạy `npm run lint` trước khi mở Wave 2)
   │
   ├── WAVE 2 (5 tasks song song — 0 file trùng lặp!)
   │     ├── Task 3 [L2] · URL Deep-Link & Root Theme Scope (App.tsx)
   │     ├── Task 4 [L3] · App Chrome Facade (TopBar, CourseSidebar, FeynmanBriefCard)
   │     ├── Task 5 [L3] · SlideDeckMode Tactile Shell + SlideStepTimeline (1→10)
   │     ├── Task 6 [L3] · SVG Tactile Upgrade — Batch A (4 core flow/trap diagrams)
   │     └── Task 7 [L3] · SVG Tactile Upgrade — Batch B (4 evolution/reliability/recovery/ops diagrams)
   │
   ├── (Checkpoint Wave 2: Coordinator chạy `npm run lint && npm run build`)
   │
   └── WAVE 3 (Final Gate Agent — Độc lập, không viết code sửa)
         └── Task 8 [L3 Gate] · Dual-Axis Review (Standards + Spec) + Playwright Visual QA
               ├── PASS → Coordinator báo cáo hoàn thành & sẵn sàng commit
               └── FAIL → Coordinator dispatch fix tới đúng owner task → re-run Gate
```

### 2. Ma trận Level Task, Model & Thinking Effort (Antigravity Pro)

| Vai trò / Task | Level | Model (Antigravity Pro) | Effort | Bể Quota | Ghi chú phân bổ |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Coordinator Agent** | **L3** | `Gemini 4 Neon` | `High` | Gemini | Giữ 512K context toàn bộ plan + status các wave + tổng hợp review; không đốt bể Claude. |
| **Task 1** (CSS Scope & Fonts) | **L2** | `Gemini 4 Neon` | `Medium` | Gemini | Ánh xạ cơ học token từ `tokens.css` vào selector scoped `[data-theme-variant="tactile"]`. |
| **Task 2** (SVG Palette & Backdrop Seam) | **L2** | `Claude Sonnet 5.5` | `Medium` | Claude | Seam thị giác cốt lõi quyết định chất lượng màu/lưới/stroke của cả 8 SVG diagrams. |
| **Task 3** (URL State & `App.tsx`) | **L2** | `Gemini 4 Neon` | `Medium` | Gemini | Pure TypeScript URL parser + React state/effects, logic rõ ràng không cần Claude. |
| **Task 4** (App Chrome Facade) | **L3** | `Claude Sonnet 5.5` | `High` | Claude | Mặt tiền tương tác (`TopBar`, `CourseSidebar`, `FeynmanBriefCard`), cần gu tactile sắc nét. |
| **Task 5** (SlideDeckMode + Step Timeline) | **L3** | `Claude Opus 5.5` *(fallback: `Sonnet 5.5`)* | `High` | Claude | Hạng mục mặt tiền quan trọng nhất của `outbox-v2` (100vh Keynote + Timeline `1→10` + Notes Drawer). |
| **Task 6** (SVG Diagrams Batch A — 4 files) | **L3** | `Claude Sonnet 5.5` | `High` | Claude | Chỉnh 4 SVG lớn (~2.200 dòng) sang Tactile 2D Editorial, song song hoàn toàn với Task 7. |
| **Task 7** (SVG Diagrams Batch B — 4 files) | **L3** | `Claude Sonnet 5.5` | `High` | Claude | Chỉnh 4 SVG lớn (~2.580 dòng) sang Tactile 2D Editorial, song song hoàn toàn với Task 6. |
| **Task 8 — Final Gate Agent** | **L3 Gate** | `Gemini 4 Neon` | `High` | Gemini | Chạy build/lint, Dual-Axis Review (Standards + Spec) và Playwright chụp ảnh đối chiếu multimodal với `docs/designed-to-scale-clone/screenshots/`. |

### 3. Ma trận Quyền sở hữu File (Zero-Overlap File Ownership)

| Task | Files được phép tạo / sửa (độc quyền) |
| :--- | :--- |
| **Task 1** | `index.html`, `src/styles/outbox-v2-tactile.css` *(NEW)*, `src/index.css` |
| **Task 2** | `src/components/slides/talk-diagram-palette.ts`, `src/components/slides/tactile-svg-stage-backdrop.tsx` *(NEW)* |
| **Task 3** | `src/utils/url-state.ts` *(NEW)*, `src/App.tsx` |
| **Task 4** | `src/components/TopBar.tsx`, `src/components/CourseSidebar.tsx`, `src/components/FeynmanBriefCard.tsx` |
| **Task 5** | `src/components/slides/slide-step-timeline.tsx` *(NEW)*, `src/components/SlideDeckMode.tsx`, `src/components/slides/talk-slide-blocks.tsx` |
| **Task 6** | `src/components/slides/problem-pattern-delta-diagram.tsx`, `src/components/slides/dual-write-trap-diagram.tsx`, `src/components/slides/failure-sequence-diagram.tsx`, `src/components/slides/outbox-flow-diagram.tsx` |
| **Task 7** | `src/components/slides/evolution-stage-visualizer.tsx`, `src/components/slides/reliability-concurrency-diagram.tsx`, `src/components/slides/failure-recovery-diagram.tsx`, `src/components/slides/operations-lifecycle-diagram.tsx` |
| **Task 8** | *(Read-only)* Chạy CLI verification + Playwright screenshot audit (lưu ảnh QA vào scratch directory, không sửa source). |

---

## Wave 1 — Foundation Contracts & Seams (Chạy song song)

### Task 1: Tactile CSS Theme Scope & Be Vietnam Pro Fonts

**Level:** L2 · **Model:** `Gemini 4 Neon` (`Medium`) · **Wave:** 1

**Files:**
- Modify: `index.html:1-22`
- Create: `src/styles/outbox-v2-tactile.css`
- Modify: `src/index.css:1-82`

**Interfaces:**
- Consumes: `docs/designed-to-scale-clone/tokens.css`, `docs/designed-to-scale-clone/STYLE-CONTRACT.md`
- Produces:
  - Google Fonts loaded globally: `Be Vietnam Pro` (`400;500;600;700;800`) + `JetBrains Mono` (`500;600;700;800`)
  - Scoped CSS variables & overrides under `html[data-theme-variant="tactile"]` (Light) and `html[data-theme-variant="tactile"].dark` (Dark)
  - Utility classes: `.tactile-shell` (paper grain `::after`), `.tactile-pop`, `.tactile-ghost`, `.tactile-card`, `.tactile-sheet`, `.tactile-tag`, `.tactile-tag--sand`, `.tactile-tag--mint`, `.tactile-tag--violet`, `.tactile-kbd`, `.tactile-term`

- [x] **Step 1: Nhúng font `Be Vietnam Pro` vào `index.html` mà không bỏ font cũ của 4 topic khác**
  Cập nhật `<link href="https://fonts.googleapis.com/css2?...">` trong `index.html` để load thêm `family=Be+Vietnam+Pro:wght@400;500;600;700;800` bên cạnh `DM Sans`, `Plus Jakarta Sans`, `JetBrains Mono`. Cập nhật `lang="vi"`. Không đổi mặc định `<body>` class cũ cho 4 topic kia.

- [x] **Step 2: Tạo `src/styles/outbox-v2-tactile.css` cô lập hoàn toàn dưới `html[data-theme-variant="tactile"]`**
  - Copy đầy đủ bảng biến Light (`--paper: #f4ebe0`, `--paper-2: #f7efe4`, `--sheet: #f9f2e8`, `--card: #f8f0e6`, `--stage-bg: #faf3e9`, `--ink: #1d1b18`, `--green: #cfe3b2`, `--pop-shadow: 1.5px 2.5px 0 var(--drop)`, v.v.) vào `html[data-theme-variant="tactile"]`.
  - Copy đầy đủ bảng biến Dark (`--paper: #0b0c11`, `--sheet: #111318`, `--stage-bg: #0e1015`, `--green: #1a3320`, `--green-3: #62d26f`, `--stroke-on: #62d26f`, `--tone-*`, bỏ bóng cứng trên `.tactile-tag`) vào `html[data-theme-variant="tactile"].dark`.
  - Ánh xạ lại các biến nền hiện hành (`--bg-app`, `--bg-card`, `--bg-card-subtle`, `--bg-inset`, `--bg-header`, `--text-primary`, `--text-secondary`, `--text-muted`, `--border-main`, `--border-subtle`) và font (`body`, `h1..h6`, `.font-display` → `"Be Vietnam Pro"`; `code`, `kbd`, `.font-mono` → `"JetBrains Mono"` với `font-feature-settings: "calt" 0, "liga" 0; font-variant-numeric: tabular-nums;`) **chỉ bên trong `html[data-theme-variant="tactile"]`**.
  - Định nghĩa `.tactile-shell::after` (paper grain SVG `feTurbulence`, `opacity: 0.05`, `mix-blend-mode: multiply`, `pointer-events: none`), `.tactile-pop` (nền `--green`, viền `1.5px solid var(--stroke-on)`, bóng `var(--pop-shadow)`), `.tactile-ghost` (nền `--surface-elevated`, viền `1.3px solid var(--stroke-2)`, bóng `0 1.5px 0 var(--drop-2)`), hiệu ứng lún `:active` (`box-shadow: none; transform: translate(1px, 1.5px)`), `.tactile-kbd`, `.tactile-card`, `.tactile-sheet`, `.tactile-term`.
  - Bảo vệ tương phản Code/Terminal/Wire Inspector: giữ nền tối (`#0f1015` / `#121419`) cho các khối `<pre>` và `[data-code-surface="dark"]` ở cả 2 chế độ.
  - Thêm scoped overrides nhẹ cho các container card/border của 7 phân khu khi nằm trong `html[data-theme-variant="tactile"] #main-workspace` để màu nền giấy ấm và viền `--line` nhất quán mà không rò rỉ ra topic khác.

- [x] **Step 3: Import `src/styles/outbox-v2-tactile.css` vào `src/index.css`**
  Thêm `@import "./styles/outbox-v2-tactile.css";` ngay sau `@import "tailwindcss";` (hoặc cuối `src/index.css`) để Tailwind v4 xử lý đúng thứ tự cascade.

- [x] **Step 4: Kiểm chứng không rò rỉ selector & typecheck**
  Run: `grep -nE "^(body|:root|\.dark)\b" src/styles/outbox-v2-tactile.css || echo "OK: fully scoped"`
  Expected: `OK: fully scoped` (mọi selector đều bắt đầu bằng `html[data-theme-variant="tactile"]` hoặc class `.tactile-*` riêng).
  Run: `npm run lint && npm run build`
  Expected: Exit code 0.

---

### Task 2: SVG Diagram Palette Seam & Shared Tactile Stage Backdrop

**Level:** L2 · **Model:** `Claude Sonnet 5.5` (`Medium`) · **Wave:** 1

**Files:**
- Modify: `src/components/slides/talk-diagram-palette.ts:1-55`
- Create: `src/components/slides/tactile-svg-stage-backdrop.tsx`

**Interfaces:**
- Consumes: `docs/designed-to-scale-clone/STYLE-CONTRACT.md` (Mục 2 & 5)
- Produces:
  - `MONO_FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace"`
  - `SANS_FONT = "'Be Vietnam Pro', system-ui, -apple-system, sans-serif"`
  - `TalkDiagramPalette` (giữ nguyên toàn bộ 16 field hiện có để tương thích ngược 100%, bổ sung thêm):
    - `gridStroke: string` (`#a8916f` light / `#343740` dark)
    - `gridOpacity: number` (`0.24` light / `0.28` dark)
    - `inkStroke: string` (`#1d1b18` light / `#6a6e7b` dark)
    - `inkStrokeOn: string` (`#1d1b18` light / `#62d26f` dark)
    - `dropShadow: string` (`#1d1b18` light / `#0000008c` dark)
    - `amber: string`, `amberWash: string`, `amberInk: string`
    - `tones: Record<'blue' | 'purple' | 'yellow' | 'green' | 'orange' | 'slab' | 'red', { fill: string; stroke: string; ink: string; badgeBg: string }>`
  - `TactileSvgStageBackdrop: React.FC<{ idPrefix: string; width: number; height: number; palette: TalkDiagramPalette }>` — vẽ nền đặc `<rect fill={palette.paper} />` (bảo đảm xuất PNG 2x không trong suốt!) + lưới kỹ thuật hình thoi `28×14` hoặc ô mảnh fade radial (`<radialGradient>` + `<mask>`), **thuần SVG 0 `<foreignObject>`**.

- [x] **Step 1: Nâng cấp `src/components/slides/talk-diagram-palette.ts`**
  - Cập nhật `SANS_FONT` sang `'Be Vietnam Pro'` và `MONO_FONT` sang `'JetBrains Mono'`.
  - Cập nhật giá trị Light mode của `getTalkDiagramPalette(false)` sang bảng màu Warm Tactile:
    - `paper: '#faf3e9'`, `ink: '#1d1b18'`, `muted: '#6f6961'`, `rule: '#c6bbac'`, `frameFill: '#f7efe4'`, `frameStroke: '#c6bbac'`, `tagFill: '#f1e8db'`, `link: '#1d1b18'` (hoặc xanh mực `#1f63a0` cho đường highlight), `success: '#2f8a43'`, `successWash: '#e8efd9'`, `danger: '#c0392b'`, `dangerWash: '#fbebe7'`, `rowActiveFill: '#eef3e2'`, `rowActiveStroke: '#1d1b18'`.
  - Cập nhật giá trị Dark mode của `getTalkDiagramPalette(true)` sang bảng màu Midnight Phosphor:
    - `paper: '#0e1015'`, `ink: '#f2f3f5'`, `muted: '#9699a3'`, `rule: '#343740'`, `frameFill: '#121419'`, `frameStroke: '#343740'`, `tagFill: '#191b21'`, `link: '#5b9fe0'`, `success: '#62d26f'`, `successWash: '#13231a'`, `danger: '#ef6a61'`, `dangerWash: '#27161a'`, `rowActiveFill: '#16271b'`, `rowActiveStroke: '#62d26f'`.
  - Bổ sung `tones` 7 màu pastel (`blue`, `purple`, `yellow`, `green`, `orange`, `slab`, `red`) cho cả Light và Dark mode khớp `STYLE-CONTRACT.md`.

- [x] **Step 2: Tạo `src/components/slides/tactile-svg-stage-backdrop.tsx`**
  - Nhận `{ idPrefix, width, height, palette }`.
  - Render `<defs>` với `<pattern id={`${idPrefix}-grid`} width="28" height="14">` (hình thoi 2:1 `M0 7 L14 0 L28 7 L14 14 Z`), `<radialGradient id={`${idPrefix}-fade`}>` (opacity `1 → 0.9 → 0.35 → 0`), `<mask id={`${idPrefix}-mask`}>`.
  - Render `<rect x={0} y={0} width={width} height={height} fill={palette.paper} />` làm nền đặc xuất PNG, phủ `<rect x={0} y={0} width={width} height={height} fill={`url(#${idPrefix}-grid)`} mask={`url(#${idPrefix}-mask)`} />`.
  - Tuyệt đối không dùng `<foreignObject>` hay CSS `var(...)` trong SVG (dùng literal colors từ `palette` để PNG export không bao giờ lỗi!).

- [x] **Step 3: Verify tương thích ngược & build**
  Run: `npm run lint`
  Expected: 0 lỗi TypeScript trên tất cả 8 SVG đang import `talk-diagram-palette.ts`.

---

## Wave 2 — Parallel Feature Execution (5 Tasks chạy song song, 0 file trùng)

> **Prerequisite:** Coordinator chạy `npm run lint` sau Wave 1 pass 0 lỗi trước khi dispatch đồng thời Tasks 3, 4, 5, 6, 7.

### Task 3: URL Deep-Link State & Root Theme Scope in `App.tsx`

**Level:** L2 · **Model:** `Gemini 4 Neon` (`Medium`) · **Wave:** 2

**Files:**
- Create: `src/utils/url-state.ts`
- Modify: `src/App.tsx:62-135, 283-380`

**Interfaces:**
- Consumes: `TopicId` từ `src/types/architecture.ts`, `html[data-theme-variant="tactile"]` từ Task 1
- Produces:
  - `parseInitialUrlState(search: string): { topic: TopicId | null; openSlides: boolean; slideIndex: number }`
  - `syncUrlState(topic: TopicId, slideModeOpen: boolean): void`
  - Gắn `document.documentElement.dataset.themeVariant = currentTopic === 'outbox-v2' ? 'tactile' : ''`
  - Default Light theme cho `outbox-v2` khi user chưa tự lưu preference trong `localStorage` (`techmaster_theme_explicit` hoặc xử lý an toàn với `techmaster_theme`)

- [x] **Step 1: Tạo `src/utils/url-state.ts` với boundary clamping an toàn**
  - Parse `?topic=outbox-v2&mode=slides&slide=3`:
    - Chỉ chấp nhận `topic` thuộc `['caching', 'grpc', 'saga', 'outbox', 'outbox-v2']`; giá trị lạ trả `null`.
    - `openSlides = params.get('mode') === 'slides'`.
    - `slideIndex`: convert 1-based (`slide=1..10`) sang 0-based (`0..9`), clamp về `[0, 9]`, `NaN` hoặc `<= 0` → `0`.
  - Viết hàm `syncUrlState` dùng `window.history.replaceState` cập nhật query gọn gàng khi người dùng bật/tắt Slide Mode ở `outbox-v2` (không gây reload trang).

- [x] **Step 2: Nối `url-state.ts` và Theme Scope vào `src/App.tsx`**
  - Khởi tạo `currentTopic`, `slideModeOpen`, `slideInitialIndex` từ `parseInitialUrlState(window.location.search)`.
  - Gắn `useEffect` đồng bộ `document.documentElement.dataset.themeVariant = currentTopic === 'outbox-v2' ? 'tactile' : ''` và `document.documentElement.dataset.theme = theme` (để tương thích cả CSS `[data-theme="dark"]` lẫn `.dark`).
  - Xử lý Q4 (Default Light cho `outbox-v2`): phân biệt `themeExplicit` (chỉ đặt khi user bấm `toggleTheme`). Khi chưa có `techmaster_theme` được user chọn rõ ràng, nếu `currentTopic === 'outbox-v2'` thì dùng `'light'`, ngược lại giữ `'dark'` như cũ.
  - Khi `currentTopic === 'outbox-v2'`: thêm class `tactile-shell` lên wrapper root của app (và đổi nền wrapper thành `bg-[var(--paper)] text-[var(--ink)]`), thêm nút CTA nổi bật `.tactile-pop` **"Mở Slide Keynote (10 phút)"** ngay tại Topic Banner Header (Q5).

- [x] **Step 3: Kiểm chứng edge cases & typecheck**
  Run: `npm run lint`
  Expected: 0 lỗi. Kiểm tra thủ công hàm `parseInitialUrlState` bằng `npx tsx -e` với các input biên: `""`, `"?topic=outbox-v2&mode=slides&slide=3"`, `"?topic=invalid&slide=999"`, `"?topic=outbox-v2&slide=-5"`.

---

### Task 4: App Chrome & Outbox-v2 Landing Facade (`TopBar`, `CourseSidebar`, `FeynmanBriefCard`)

**Level:** L3 · **Model:** `Claude Sonnet 5.5` (`High`) · **Wave:** 2

**Files:**
- Modify: `src/components/TopBar.tsx:1-95`
- Modify: `src/components/CourseSidebar.tsx:1-518`
- Modify: `src/components/FeynmanBriefCard.tsx:1-205`

**Interfaces:**
- Consumes: Utility classes `.tactile-pop`, `.tactile-ghost`, `.tactile-card`, `.tactile-tag*`, `.tactile-kbd` từ Task 1
- Produces: Giữ nguyên toàn bộ public props của `TopBar`, `CourseSidebar`, `FeynmanBriefCard` (chỉ thêm `slideCount?: number` optional ở `TopBarProps` với default tự tính `currentTopic === 'outbox-v2' ? 10 : 8`).

- [x] **Step 1: Nâng cấp `src/components/TopBar.tsx`**
  - Sửa bug hardcode `· 8 trang`: tính `const totalSlideCount = slideCount ?? (currentTopic === 'outbox-v2' ? 10 : 8);` và render `· ${totalSlideCount} trang`.
  - Khi `isTactile = currentTopic === 'outbox-v2'`:
    - Header cao `54px`, nền giấy mờ nhẹ kèm viền dưới `var(--line-strong)` (`STYLE-CONTRACT.md` Mục 4).
    - Nút **Chế độ Slide** dùng `.tactile-pop` (nền `--green`, viền `1.5px solid var(--stroke-on)`, bóng cứng offset + lún `:active`).
    - Nút **Theme Toggle** và nút **Mobile Menu** dùng viền `1.3px solid var(--line-input)`, bo `9px`, hiệu ứng xoay icon `-18deg` khi hover.
  - Khi `currentTopic !== 'outbox-v2'`: giữ nguyên 100% class Slate/Cyan hiện có.

- [x] **Step 2: Nâng cấp `src/components/CourseSidebar.tsx`**
  - Khi `isTactile = currentTopic === 'outbox-v2'`:
    - Bề mặt sidebar chuyển sang `--paper`, viền phải `--line-strong`.
    - Active topic & active section item dùng `.tactile-pop` (giống `.lesson.is-current > a` trong `COMPONENTS.md` Mục 2.1).
    - Đường nhánh cây bài học dùng `--line-tree`, icon hoàn thành dùng `--green-ink`, khung tiến độ dưới đáy dùng `.tactile-card` nền `--paper-2` với thanh progress chuẩn tactile.
  - Khi `currentTopic !== 'outbox-v2'`: giữ nguyên 100% style cũ.

- [x] **Step 3: Nâng cấp `src/components/FeynmanBriefCard.tsx`**
  - Khi `isTactile = guide.topicId === 'outbox-v2'`:
    - Khung ngoài dùng `.tactile-sheet` / `.tactile-card` (`border-radius: 14px`, nền `--sheet`), 4 ô bước bên trong dùng nền `--paper-2` viền `--line`.
    - Nút **Mở Slide Keynote (10:00)** dùng `.tactile-pop`, nút **Thu gọn / Xem 4 bước** dùng `.tactile-ghost`.
    - Nhãn bước `01..04` dùng `.tactile-tag` (sand / red / mint / violet) theo đúng 4 màu ngữ nghĩa, bỏ hoàn toàn tone Cyan cũ.
  - Khi `guide.topicId !== 'outbox-v2'`: giữ nguyên 100% style cũ.

- [x] **Step 4: Verify typecheck**
  Run: `npm run lint`
  Expected: 0 lỗi.

---

### Task 5: SlideDeckMode Tactile Shell + Horizontal Step Timeline (`1 → 10`)

**Level:** L3 · **Model:** `Claude Opus 5.5` (`High`) *(fallback `Claude Sonnet 5.5` nếu tiết kiệm quota)* · **Wave:** 2

**Files:**
- Create: `src/components/slides/slide-step-timeline.tsx`
- Modify: `src/components/SlideDeckMode.tsx`
- Modify: `src/components/slides/talk-slide-blocks.tsx`

**Interfaces:**
- Consumes: `.tactile-shell`, `.tactile-pop`, `.tactile-ghost`, `.tactile-sheet`, `.tactile-card`, `.tactile-kbd`, `.tactile-tag*` từ Task 1
- Produces:
  - `SlideStepTimeline: React.FC<{ labels: string[]; currentIndex: number; onSelect: (index: number) => void }>` — Horizontal Step Timeline `1 → 10` chuẩn `designed-to-scale` (ray nối tiến độ, chấm tròn `26×26px`, `.is-done` nền `--green-done-bg`, `.is-current` phóng to `scale(1.08)` nền `--green` + bóng cứng, responsive mobile `<= 639px` chỉ hiện label của bước hiện tại để không vỡ hàng).

- [x] **Step 1: Tạo `src/components/slides/slide-step-timeline.tsx`**
  - Implement chính xác cấu trúc `.timeline` trong `docs/designed-to-scale-clone/COMPONENTS.md` (Mục 3.3):
    - Track có thanh ray ngang `.timeline__rail` kéo từ tâm chấm 1 tới tâm chấm N (`calc(100% / N / 2)`), thanh fill tiến độ màu `--ink` (Light) / `--green-3` (Dark) chuyển động mượt `0.7s cubic-bezier(0.65, 0, 0.35, 1)`.
    - Chấm tròn số `1..N` bằng `JetBrains Mono` (`tabular-nums`), nhãn ngắn bằng `Be Vietnam Pro`.
    - Mobile (`< sm`): ẩn label các bước chưa chọn, chỉ hiển thị label của `currentIndex` để không bao giờ tràn/chồng chữ trên `390px`.

- [x] **Step 2: Nâng cấp `src/components/SlideDeckMode.tsx` riêng cho `isTactile = topicData.id === 'outbox-v2'`**
  - Khung slide `100vh`: nền `--paper` + `.tactile-shell` (paper grain), phần sân khấu chính bọc trong `.tactile-sheet` (`--sheet`, bo `14px`).
  - Header bar `54px`:
    - Giữ bộ đếm `00:00 / 10:00` bằng `JetBrains Mono` trong hộp chip tactile, nút `Case Lab`, `Thuật ngữ`, `Ghi chú (N)` và `Thoát` dùng `.tactile-ghost` (trạng thái active chuyển `.tactile-pop`).
    - Badge slide index dùng `.tactile-tag--sand` / `.tactile-tag--mint`.
  - Footer bar (Q6):
    - Khi `isTactile`: thay dải pill chữ phẳng bằng nút `← Trang trước` (`.tactile-ghost`) + `<SlideStepTimeline />` ở giữa + nút `Trang tiếp →` / `Vào Code Lab →` (`.tactile-pop`), cộng thêm dòng gợi ý phím tắt tactile `<kbd>←</kbd> <kbd>→</kbd> · <kbd>N</kbd> · <kbd>Esc</kbd>` (ẩn trên thiết bị cảm ứng / mobile nhỏ).
    - Khi không phải `outbox-v2`: giữ nguyên 100% footer cũ.
  - Speaker Notes Drawer (phím `N`), Case Lab Popover & Glossary Popover:
    - Chuyển bề mặt sang `--card` / `--paper-2`, viền đậm `1.5px solid var(--stroke)`, bóng modal cứng `3px 4px 0 var(--drop)` (Light) / viền sáng (Dark), nút đóng `.tactile-ghost`, chữ giải thích `Be Vietnam Pro` `line-height: 1.68`.

- [x] **Step 3: Nâng cấp `src/components/slides/talk-slide-blocks.tsx`**
  - Chuyển các tab switcher (`Toàn cảnh · Cơ chế 3 bước · Mô phỏng GĐ 5`), bảng so sánh Trade-off (Slide 08 — header cột 2 `--violet-tile`, cột 3 `--green-tile` giống `.compare` trong `COMPONENTS.md`), thẻ Tóm tắt (Slide 09 — `.tactile-card` + câu chốt với `.tactile-term` marker underline), và Accordion Q&A Bank 13 câu (Slide 10) sang phong cách Warm Tactile (Light + Dark).

- [x] **Step 4: Verify typecheck & build**
  Run: `npm run lint`
  Expected: 0 lỗi.

---

### Task 6: SVG Tactile 2D Editorial Upgrade — Batch A (4 Core Flow & Trap Diagrams)

**Level:** L3 · **Model:** `Claude Sonnet 5.5` (`High`) · **Wave:** 2

**Files:**
- Modify: `src/components/slides/problem-pattern-delta-diagram.tsx`
- Modify: `src/components/slides/dual-write-trap-diagram.tsx`
- Modify: `src/components/slides/failure-sequence-diagram.tsx`
- Modify: `src/components/slides/outbox-flow-diagram.tsx`

**Interfaces:**
- Consumes: `getTalkDiagramPalette`, `MONO_FONT`, `SANS_FONT`, `monoTextWidth` và `<TactileSvgStageBackdrop />` từ Task 2
- Produces: Giữ nguyên toàn bộ exported component names & props của 4 diagram.

- [x] **Step 1: Gắn `<TactileSvgStageBackdrop />` làm lớp nền đầu tiên trong cả 4 `<svg>`**
  Thay nền `<rect fill={palette.paper} />` rời bằng `<TactileSvgStageBackdrop idPrefix="..." width={...} height={...} palette={palette} />` với `idPrefix` duy nhất cho từng file để không trùng SVG `<defs>` ID khi render nhiều sơ đồ.

- [x] **Step 2: Chuyển ngôn ngữ tạo hình node, mũi tên, nhãn & thanh điều khiển của 4 diagram sang Tactile 2D Editorial**
  - Áp màu pastel theo vai trò từ `palette.tones`: Client/Order API (`slab` / `blue`), PostgreSQL/Outbox DB (`purple`), Relay/Worker (`yellow`), Broker (`orange`), Consumer/Inventory (`green`), Error/Ghost/Phantom (`red`).
  - Node chính dùng viền mực `stroke={palette.inkStroke}` `strokeWidth={1.8}`, thêm bóng cứng nhẹ kiểu tactile (`<rect transform="translate(2 3)" fill={palette.dropShadow} opacity={isDark ? 0.35 : 0.14} />`) trước thân node.
  - Mọi nhãn chữ tiếng Việt dùng `SANS_FONT` (`Be Vietnam Pro`), nhãn kỹ thuật/SQL/endpoint dùng `MONO_FONT` (`JetBrains Mono`), nhãn trên dây nối giữ opaque mask nền `palette.paper` chống đè nét.
  - Nút toggle chế độ phía trên mỗi diagram chuyển sang `.tactile-ghost` / `.tactile-pop` (không còn `bg-cyan-*` / `bg-slate-*` lạc tông).
  - Kiểm tra kỹ không dùng bất kỳ `<foreignObject>` nào.

- [x] **Step 3: Verify không `<foreignObject>` & typecheck**
  Run: `grep -n "<foreignObject" src/components/slides/problem-pattern-delta-diagram.tsx src/components/slides/dual-write-trap-diagram.tsx src/components/slides/failure-sequence-diagram.tsx src/components/slides/outbox-flow-diagram.tsx || echo "OK: 0 foreignObject"`
  Run: `npm run lint`
  Expected: `OK: 0 foreignObject` và 0 lỗi TypeScript.

---

### Task 7: SVG Tactile 2D Editorial Upgrade — Batch B (4 Evolution, Reliability, Recovery & Ops Diagrams)

**Level:** L3 · **Model:** `Claude Sonnet 5.5` (`High`) · **Wave:** 2

**Files:**
- Modify: `src/components/slides/evolution-stage-visualizer.tsx`
- Modify: `src/components/slides/reliability-concurrency-diagram.tsx`
- Modify: `src/components/slides/failure-recovery-diagram.tsx`
- Modify: `src/components/slides/operations-lifecycle-diagram.tsx`

**Interfaces:**
- Consumes: `getTalkDiagramPalette`, `MONO_FONT`, `SANS_FONT`, `monoTextWidth` và `<TactileSvgStageBackdrop />` từ Task 2
- Produces: Giữ nguyên toàn bộ exported component names & props của 4 diagram.

- [x] **Step 1: Gắn `<TactileSvgStageBackdrop />` với `idPrefix` duy nhất cho cả 4 `<svg>`**
  Tích hợp nền giấy + lưới radial vignette đồng nhất 100% với Batch A.

- [x] **Step 2: Đồng bộ Tactile 2D Editorial cho 4 diagram nâng cao**
  - `evolution-stage-visualizer.tsx`: Stepper `GĐ 0 → GĐ 5` dùng kiểu chấm/pill tactile, nút kịch bản fault dùng `.tactile-ghost` / `.tactile-pop`, live telemetry chips theo đúng kiểu `.chip` có thanh màu dọc 3px bên trái (`good/warn/bad`) + số `JetBrains Mono tabular-nums`.
  - `reliability-concurrency-diagram.tsx`: 3 tab (`Idempotency`, `Multi-Relay & Fencing`, `Ordering`) dùng pastel lanes (`blue` / `green`) và viền mực đậm; `REJECTED WRITE` dùng `palette.tones.red`.
  - `failure-recovery-diagram.tsx`: 5 nút kịch bản (`Crash`, `Timeout`, `Broker Down`, `Poison`, `Replay`) dùng `.tactile-ghost` / `.tactile-pop`; phân màu node nhất quán với Batch A.
  - `operations-lifecycle-diagram.tsx`: 4 góc phần tư (Retry Backoff, 4 Golden Metrics HUD, Retention Alignment 2m vs 90d, Partitioning `P_T1..P_T3`) dùng màu `palette.tones` + viền nét đứt mực ấm ở `P_T1 ARCHIVE → DROP ✓`.
  - Tuyệt đối không dùng `<foreignObject>` và không để màu `amberColor` / `cyan` hardcode lệch tông khỏi `palette`.

- [x] **Step 3: Verify không `<foreignObject>` & typecheck**
  Run: `grep -n "<foreignObject" src/components/slides/evolution-stage-visualizer.tsx src/components/slides/reliability-concurrency-diagram.tsx src/components/slides/failure-recovery-diagram.tsx src/components/slides/operations-lifecycle-diagram.tsx || echo "OK: 0 foreignObject"`
  Run: `npm run lint`
  Expected: `OK: 0 foreignObject` và 0 lỗi TypeScript.

---

## Wave 3 — Final Gate Agent (Độc lập, Dual-Axis + Visual QA)

### Task 8: Final Gate Agent — Build, Dual-Axis Review (Standards + Spec) & Browser Visual QA

**Level:** L3 Gate · **Model:** `Gemini 4 Neon` (`High`) · **Wave:** 3

**Role:** Đóng vai **Independent Final Gate** (không trực tiếp sửa code). Chỉ trả về **PASS** khi mọi tiêu chí đều có bằng chứng kiểm chứng thực tế; nếu **FAIL**, trả về danh sách lỗi có đường dẫn file, dòng code, ảnh chụp chứng cứ và gán đúng owner Task (`Task 1..7`) để Coordinator dispatch sửa rồi chạy lại Gate.

- [x] **Step 1: Static & Build Verification**
  - Run: `npm run lint` → Expected: exit code `0`.
  - Run: `npm run build` → Expected: exit code `0`.
  - Run: `grep -rn "<foreignObject" src/components/slides/` → Expected: 0 kết quả.

- [x] **Step 2: Axis A — Standards Review (Matt Pocock Style)**
  - Kiểm tra không có CSS leak ra 4 topic cũ (`caching`, `grpc`, `saga`, `outbox`).
  - Kiểm tra `Be Vietnam Pro` được nạp và áp đúng cho UI/tiếng Việt; `JetBrains Mono` tắt ligatures (`calt 0, liga 0`) cho số liệu/code.
  - Kiểm tra không có inline style layout trái quy chuẩn trong `.skills/masterlab-architecture/SKILL.md`.
  - Kiểm tra Code Lab / Wire Inspector giữ nền tối tương phản cao ở cả Light và Dark mode.

- [x] **Step 3: Axis B — Spec Compliance Review (9/9 Grilling Decisions)**
  - Đối chiếu từng mục `Q1..Q9` trong bản chốt:
    - `Q1` Scope isolation, `Q2` Tactile restyle, `Q3` Tactile 2D Editorial SVG, `Q4` Default Light + Dark toggle, `Q5` Deep-link `?topic=outbox-v2&mode=slides&slide=3`, `Q6` Horizontal Step Timeline `1 → 10`, `Q7` Shared backdrop + radial grid + 5 pastel tones, `Q8` CSS Theme Scope, `Q9` Dynamic `· 10 trang` + tactile `<kbd>` + active press.

- [x] **Step 4: Browser Visual QA & Regression Audit (Playwright MCP)**
  Khởi chạy `npm run dev` (cổng `3000`) và chụp ảnh kiểm chứng trực tiếp bằng Playwright (lưu vào thư mục scratch, không để rác trong repo):
  1. `/?topic=outbox-v2` — Desktop `1440×900` Light Mode (mặc định, chưa có `localStorage`): xác nhận Warm Paper `#f4ebe0`, Be Vietnam Pro, CTA `.tactile-pop`, `· 10 trang`.
  2. `/?topic=outbox-v2&mode=slides&slide=1` và `&slide=5`, `&slide=7`: xác nhận Slide `100vh` không tràn dọc, Horizontal Step Timeline `1 → 10` đẹp, SVG có nền giấy `#faf3e9` + lưới radial + pastel nodes sắc nét.
  3. Toggle sang **Dark Mode** trên cả trang đọc lẫn Slide `05`/`07`: xác nhận `#0b0c11` + `#62d26f`, luminous borders không bóng cứng trên tag/badge, SVG chuyển sang `#0e1015` rõ nét.
  4. Mobile `390×844` ở `/?topic=outbox-v2&mode=slides&slide=5`: xác nhận Timeline `1 → 10` không chồng chữ, không tràn ngang `scrollWidth <= innerWidth`.
  5. Test nút **Export PNG 2x** trên 1 SVG diagram: xác nhận không ném console error (không tainted canvas).
  6. Regression check: chuyển sang `caching` và `outbox` (v1) → xác nhận `data-theme-variant` trở về rỗng và giao diện Slate/Cyan cũ giữ nguyên 100%.

---

## Coordinator Agent Protocol

1. **Khởi động Wave 1:** Dispatch song song `Task 1` (`Gemini 4 Neon · Medium`) và `Task 2` (`Claude Sonnet 5.5 · Medium`). Chờ cả hai xong, chạy `npm run lint`.
2. **Khởi động Wave 2:** Dispatch song song `Task 3` (`Gemini 4 Neon · Medium`), `Task 4` (`Claude Sonnet 5.5 · High`), `Task 5` (`Claude Opus 5.5 · High`), `Task 6` (`Claude Sonnet 5.5 · High`), `Task 7` (`Claude Sonnet 5.5 · High`).
3. **Checkpoint tích hợp:** Khi cả 5 worker Wave 2 xong, chạy `npm run lint && npm run build`. Nếu có lỗi biên dịch ở file nào, báo thẳng đúng worker sở hữu file đó sửa.
4. **Chạy Wave 3 (Final Gate):** Dispatch `Task 8` (`Gemini 4 Neon · High`). Nếu Gate trả `FAIL`, gửi danh sách lỗi có chứng cứ về đúng worker sở hữu file để sửa, sau đó chạy lại Gate cho đến khi `PASS` 100%.
5. **Bàn giao:** Chỉ tổng hợp báo cáo kết quả cho người dùng sau khi Final Gate xác nhận `PASS`. Không tự push/merge lên remote khi chưa được yêu cầu.
