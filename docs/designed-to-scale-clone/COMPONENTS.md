# Component Specifications — Designed to Scale Clone

Đặc tả chi tiết toàn bộ hệ thống component để tái tạo ứng dụng học kiến trúc tương tác theo mẫu `https://designed-to-scale.vercel.app`. Mỗi component bao gồm giải phẫu cấu trúc (Anatomy), thông số kích thước/tokens, các trạng thái tương tác và mẫu markup sẵn dùng.

---

## Nhóm 1: App Shell & Top Navigation

### 1.1 Window Shell (`.window`)
- **Desktop (`>=1200px`):** `display: grid; grid-template-rows: 54px minmax(0, 1fr); width: 100vw; height: 100vh; overflow: hidden;`
- **Body Grid (`.body`):**
  - Learn mode Desktop: `grid-template-columns: 296px minmax(0, 1fr) 376px`
  - Learn mode Tablet: `grid-template-columns: minmax(0, 1fr) 340px`
  - Section mode (`Practice`, `Blueprints`, `Cheatsheets`): `grid-template-columns: minmax(0, 1fr)`
  - Mobile Stack: `display: block` (scroll dọc tự nhiên)
- **Paper Grain:** Phủ lớp `::after` với SVG noise `opacity: 0.05; mix-blend-mode: multiply; pointer-events: none;`.

### 1.2 Topbar (`.topbar`)
- **Chiều cao:** `54px`, viền dưới `1px solid var(--line-strong)`, gradient sáng nhẹ phía trên (`--a-bar-top → transparent`).
- **Thứ tự từ trái sang phải (Desktop):**
  1. `.menu-btn` (chỉ hiện khi `< 1200px`): `36×36px`, `border-radius: 9px`, viền `1.3px solid var(--line-input)`.
  2. `.brand`: Logo SVG 3-node isometric (`filter: drop-shadow(1px 1.5px 0 var(--a-logo-drop))`) + `.brand__name` (`19px/800`, `-0.03em`), từ thứ 2 bọc `<span>` có dải highlight xanh phía dưới.
  3. `.nav`: 4 tab mode (`Learn`, `Practice`, `Blueprints`, `Cheatsheets`), `gap: 18px`.
     - Mặc định: `height: 34px; padding: 0 18px; font-size: 14px; font-weight: 600; color: var(--ink-2);`
     - Active (`.nav__item.btn-pop.is-active`): `padding: 0 24px`, nền `var(--green)`, viền `1.5px solid var(--stroke-on)`, bóng `var(--pop-shadow)`.
  4. `.search` trigger button: `width: 330px; height: 34px; border-radius: 9px; border: 1.3px solid var(--line-input); background: var(--a-input-bg);` chứa icon kính lúp + placeholder mờ + badge `<kbd>Ctrl K</kbd>`. Mobile `<=639px`: thu thành nút vuông `36×36px`.
  5. `.lang__btn`: `height: 34px; border-radius: 9px;` hiển thị icon globe + mã `EN` + chevron xoay `180deg` khi mở.
  6. `.theme-btn`: nút vuông `34×34px; border-radius: 9px;`. Hover xoay icon `-18deg`. Ở Dark mode: nền `var(--green)`, viền & icon `var(--green-3)`.
  7. `.credit` (tùy chọn thương hiệu của bạn): hộp icon vuông `28×28px` nền `--ink` (hover xoay `-8deg` + `scale(1.06)`) kèm 2 dòng chữ (`9.5px` + `12.5px/800`).

```html
<header class="topbar">
  <button class="menu-btn" aria-label="Open menu">☰</button>
  <a class="brand" href="#/">
    <svg class="logo" width="28" height="28">...</svg>
    <span class="brand__name">System <span>Design</span></span>
  </a>
  <nav class="nav">
    <button class="nav__item btn-pop is-active">Learn</button>
    <button class="nav__item">Practice</button>
    <button class="nav__item">Blueprints</button>
    <button class="nav__item">Cheatsheets</button>
  </nav>
  <button class="search" aria-label="Search">
    <span class="search__hint">Search lessons & concepts…</span>
    <kbd>Ctrl K</kbd>
  </button>
  <div class="lang">...</div>
  <button class="theme-btn" aria-label="Toggle theme">☾</button>
</header>
```

---

## Nhóm 2: Left Sidebar & Course Tree

### 2.1 Course Tree Accordion (`.sidebar` / `.course`)
- **Desktop width:** `296px`, `padding: 26px 13px 14px 25px`, flex column (`tree-root` cố định trên + `.course` cuộn giữa + `.progress` neo dưới).
- **Tablet/Mobile Drawer:** `position: fixed; width: min(330px, 88vw); z-index: 45; border-inline-end: 1.5px solid var(--ink);` trượt từ `-105%` → `0` (`0.34s var(--ease-snappy)`), có `.drawer-backdrop` mờ phía sau, thêm lưới 2×2 `.drawer-nav` ở đầu và `.drawer-foot` (language + credit) ở đáy khi `<=639px`.
- **Module Row (`.mod`):**
  - Header `.mod__head`: `min-height: 34px; font-size: 14px; font-weight: 600;` gồm chevron (xoay `90deg` khi `.is-open`) + SVG folder màu (9 màu) + tiêu đề (tối đa 2 dòng) + bộ đếm `0/3` (`11px`, `--muted-2`).
  - Collapse/Expand mượt bằng CSS Grid trick: `.mod__body { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.34s var(--ease-snappy); }` → `.is-open { grid-template-rows: 1fr; }`.
- **Tree Connector Lines & Lesson Items (`.mod__lessons` / `.lesson`):**
  - Đường dọc `::before` `1px solid var(--line-tree)` bên trái và nhánh ngang `13px` nối vào từng `.lesson`.
  - Item mặc định: `min-height: 30px; font-size: 13px; font-weight: 500;` hover gạch chân chữ (`text-underline-offset: 3px`).
  - Item hiện tại (`.lesson.is-current > a`): dùng class `.btn-pop` (nền xanh `--green`, viền `1.5px`, bóng cứng `--pop-shadow`, chữ `700`).
  - Item hoàn thành: icon `.lesson__mark--done` đổi sang dấu check màu xanh `--green-ink`.
  - Item chưa mở (`.lesson.is-soon`): chữ `--muted-2` + pill `SOON` (`9.5px/700`, viền `--line-strong`).

### 2.2 Collapsible Progress Card (`.progress.card`)
- **Cấu trúc:** Card bo `12px`, nền `--paper-2`, neo dưới đáy sidebar.
- **Header (`.progress__head`):** `height: 46px`, gồm eyebrow `PROGRESS` + tỉ lệ `0 / 40` + chevron xoay `-90deg` khi mở.
- **Progress Bar (`.bar`):** `height: 13px; border-radius: 7px; border: 1.3px solid #5d564e; background: var(--surface-subtle);`. Thanh fill bên trong là gradient `#bddb9e → #b2d491` có đường viền dọc ngăn bên phải `1.3px`, `transition: width 0.6s`.
- **Module Checklist (`.progress__list`):** Mỗi hàng `height: 27px; font-size: 12.5px;` gồm `.check` (`16×16px`, bo `3px`) có 3 trạng thái:
  - Trống: viền `--line-input-hover`, nền `--surface-elevated`.
  - Một phần (`.is-part`): nền chia đôi 50/50 `linear-gradient(90deg, #cde6ba 50%, #fbf7f1 50%)`.
  - Hoàn thành (`.is-on`): nền `--green-check-bg`, viền `--green-check-border`, dấu tick bật vào bằng `scale(0.3) → 1` (`var(--ease-spring)`).

---

## Nhóm 3: Main Sheet, Interactive Stage & Timeline

### 3.1 Lesson Header (`.lesson-head`)
- **Breadcrumb (`.crumb`):** `12.5px/500`, ví dụ `01. Foundations / Lesson 1 of 3` (dấu `/` màu `--muted-2`).
- **Title Row (`.lesson-head__row`):** Flex `justify-content: space-between; gap: 24px`.
  - Trái: H1 `.title` (`30px/800`, `-0.015em`).
  - Phải: `.tags` nhóm 3 pill `.tag` (`height: 25px; border-radius: 13px; border: 1.3px solid var(--stroke-2); box-shadow: 0 1.5px 0 var(--drop-2); font-size: 11.5px/600`):
    - `.tag--sand`: Thời lượng (`10 min`)
    - `.tag--mint`: Độ khó (`Beginner`)
    - `.tag--violet`: Số bước (`10 steps`)
- **Subtitle (`.subtitle`):** 1 câu tóm tắt bài học (`13px`, `--muted`, `margin-top: 6px`).

### 3.2 Interactive Diagram Stage (`.stage.card`)
- **Container:** `flex: 1; min-height: 0; background: var(--stage-bg); position: relative; overflow: hidden;` (Stack mode: `height: clamp(300px, min(76vw, 68dvh), 580px)`).
- **4 Lớp bên trong `.stage`:**
  1. **Top-Left Metrics HUD (`.stage__hud`):**
     - Vị trí: `top: 12px; inset-inline: 12px 210px; gap: 8px; display: flex; flex-wrap: wrap;` (Tablet/Mobile: 1 hàng cuộn ngang không thanh cuộn).
     - Mỗi `.chip`: `min-width: 112px; padding: 6px 11px 7px 12px; border-radius: 9px; border: 1px solid var(--line-strong); background: var(--a-hud-bg);`.
     - Có **thanh chỉ thị màu dọc 3px bên trái** (`::before`, `top: 8px; bottom: 8px`): `data-level="good"` (xanh `#4caf50`), `warn` (vàng `#e8a33a` + số màu `#a5650c`), `bad` (đỏ `#e5534b` + số màu `#c0392b`).
     - Khi đổi giá trị: thêm `.is-changed` kích hoạt `chip-flash` + `.chip__value.is-swap` (`value-in`).
  2. **Top-Right Controls (`.stage__tools`):**
     - Nút `.tool` (`height: 30px; padding: 0 11px; border-radius: 8px; border: 1.3px solid var(--stroke-2); background: var(--surface-elevated); box-shadow: 0 1.5px 0 var(--drop-2); font-size: 12px/600`): `Fit` (chỉ hiện khi zoomed), `Replay (R)`, `Pause (Space)` (active nền `--green`), `Expand Fullscreen` (chỉ hiện ở Stack mode, kích hoạt `.stage.is-full { position: fixed; inset: 0; z-index: 50; }`).
     - Tablet/Mobile: di chuyển xuống góc **dưới phải** (`bottom: 8px; top: auto;`) và ẩn nhãn chữ (`span { display: none }`).
  3. **Pan/Zoom Canvas (`.stage__canvas`):**
     - `inset: 58px 14px 34px; user-select: none;` chứa `<svg class="stage-svg">`. Hỗ trợ zoom/pan (`.is-zoomed` -> `cursor: grab`, `.is-dragging` -> `cursor: grabbing`).
     - **Floating Diagram Pills** (vẽ bên trong SVG): hộp bo tròn `rx="13"` nền trắng kem hoặc đỏ cảnh báo (`#f8d5cf` viền `#8f2a22`), icon nhỏ + text **JetBrains Mono** cho kỹ thuật/endpoint (`https://shop.example`, `GET /products`, `400 ms · scanning`) hoặc **Be Vietnam Pro** cho nhãn tiếng Việt, kèm CPU/Load mini-gauge pill (icon trạng thái + thanh progress xanh/vàng/đỏ + `%`).
  4. **Bottom-Left Legend (`.stage__legend`):**
     - `bottom: 10px; inset-inline-start: 14px; gap: 16px; font-size: 11px; color: var(--muted);`
     - Mỗi mục gồm chấm màu `.lg` (`10×10px`, viền `1.4px solid var(--dot-edge)`) + nhãn (`request`, `response`, `handshake`...).

### 3.3 Horizontal Step Timeline (`.timeline.card`)
- **Padding:** `10px 14px; margin-top: 12px;`
- **Header:** Eyebrow `IN THIS LESSON` (`13px`) + `Step 8 of 10` (`11.5px`, `--muted`).
- **Track & Rail:**
  - Đường ray ngang `.timeline__rail` (`height: 1.3px; top: 13px; background: var(--line-rail);`) đặt từ tâm bước 1 tới tâm bước N (`inset-inline: calc(100% / var(--n) / 2)`).
  - Thanh fill bên trong `.timeline__rail span` màu `--ink` (Dark: `--green-3`), `transition: width 0.7s var(--ease-rail)`.
- **Steps Grid (`.timeline__steps`):** `grid-template-columns: repeat(var(--n), minmax(0, 1fr))`.
  - Dot `.timeline__dot`: vòng tròn `26×26px` (`22×22px` trên mobile), chữ `11.5px/700`.
    - Chưa qua: nền `--card`, viền `1.3px solid #5f584f`.
    - Đã qua (`.is-done`): nền `--green-done-bg`, viền `--stroke-2`.
    - Hiện tại (`.is-current`): nền `--green`, viền `1.5px solid var(--stroke-on)`, bóng `1px 1.5px 0 var(--drop)`, `transform: scale(1.08)`.
  - Label `.timeline__label`: `11.5px`, `min-height: 2.6em`. Khi hẹp (`.timeline.is-tight` trên mobile): chỉ hiện label của bước hiện tại!

---

## Nhóm 4: Right Complementary Rail (Guide & Goals)

### 4.1 Step Guide Card (`.guide.card`)
- **Width (Desktop):** `376px` (`340px` Tablet), nền `--paper-2`, `padding: 15px 16px 12px; display: flex; flex-direction: column;`.
- **Meta Row (`.guide__meta`):** Eyebrow `STEP 8 / 10` (`12.5px`) + Chapter Pill `.chapter` (`height: 22px; border-radius: 11px; font-size: 10.5px/800; uppercase`) với 7 biến thể màu: `sand`, `red` (`PROBLEM`), `green` (`SOLUTION`), `blue`, `amber`, `violet` (`INSIGHT`), `ink`.
- **Scrollable Body (`.guide__content`):**
  - `.guide__title`: `19px/800` (**Be Vietnam Pro**, `line-height: 1.28`), `margin: 14px 0 10px`.
  - `.guide__body p`: `13.5px–14px` (**Be Vietnam Pro**), `line-height: 1.68`, hỗ trợ `<b>`, `<code>` (**JetBrains Mono**), `.term` (marker highlight).
  - **Callout Box (`.callout`):** `border-radius: 10px; padding: 11px 12px 12px; gap: 11px; display: flex;` gồm hộp icon vuông `28×28px` (bo `8px`, viền `1.3px`) + tiêu đề `10px/800 UPPERCASE` + đoạn giải thích `12.2px`. Có 4 biến thể:
    - `.callout--insight` (tím nhạt — `KEY IDEA`)
    - `.callout--tip` (xanh lá nhạt — `TIP`)
    - `.callout--warn` (đỏ nhạt — `WATCH OUT`)
    - `.callout--next` (kem sáng — `NEXT LESSON`)
  - **Diff Changelog (`.changes` — `WHAT CHANGED`):** Danh sách thay đổi kiến trúc ở bước hiện tại, mỗi dòng có badge vuông `16×16px` (`border-radius: 4px`):
    - `+` `.chg--add` (xanh `#dcefd2` / `#24521c`)
    - `−` `.chg--del` (đỏ `#f8d5cf` / `#8f2a22`)
    - `~` `.chg--mod` (vàng `#fbe5bd` / `#6d4a0c`)
  - **Inline Compare Table (`.compare`) & Takeaways (`.takeaways`):** Bảng so sánh 2 cột đầu có header tô tím (`--violet-tile`) & xanh (`--green-tile`); danh sách takeaways có ô vuông tick xanh `16×16px`.
- **Navigation Footer (`.guide__nav`):**
  - Nút `← Back` (`.btn-ghost`, `height: 38px`) + Nút `Next: <Tên bước> →` (`.btn-pop.btn-next`, `flex: 1; height: 38px;`).
  - Dòng gợi ý phím tắt (`.guide__hint`): `[←] [→] step · [R] replay · [Space] pause` (`10.5px`, `--muted-2`).
  - Ở Stack mode (`<=959px`): `.guide__nav` neo cố định dưới đáy màn hình (`position: fixed; bottom: 0;`).

### 4.2 Learning Objectives Card (`.goals.card`)
- **Vị trí:** Dưới `.guide` trong `.rail`, nền `--paper-2`, `padding: 13px 16px 12px`.
- **Cấu trúc:** Eyebrow `YOU'LL LEARN` (`12.5px`) + danh sách các mục tiêu.
- **Trạng thái động:** Mỗi mục có hộp `.check` `16×16px`. Khi người học đi tới bước giải quyết mục tiêu đó, mục chuyển sang `.is-hit` (chữ chuyển từ `--muted` → `--ink`, ô `.check` chuyển `.is-on` bật dấu tick xanh).

---

## Nhóm 5: Overlays, Modals & Pickers

### 5.1 Command Palette Search Modal (`.sx`)
- **Kích hoạt:** Click `.search` hoặc nhấn `Ctrl+K` / `Cmd+K`.
- **Backdrop:** `background: var(--a-backdrop); backdrop-filter: blur(2px) saturate(0.9);`.
- **Dialog (`.sx__dialog`):** `width: 740px` (mobile `min(740px, 100vw - 20px)`), `max-height: min(660px, 100% - 130px)`, `top: 76px`, `border: 1.5px solid var(--stroke); border-radius: 14px; box-shadow: 3px 4px 0 var(--drop), 0 40px 80px -30px var(--a-dialog-shadow);`.
- **3 Khu vực:**
  1. **Search Bar (`.sx__bar`, `height: 60px`):** Icon kính lúp + `<input>` (`16px/600`) + nút `Clear` + nút `<kbd>esc</kbd>`.
  2. **Grouped Results (`.sx__list`):** Chia nhóm (`LESSONS`, `CONCEPTS`, `STEPS`) kèm bộ đếm bên phải.
     - Mỗi item (`.sx__item`): Grid `32px | 1fr | auto`, `padding: 8px 10px; border-radius: 10px;`.
     - Icon `32×32px`: Lesson (folder màu trên nền kem), Concept (bookmark trên nền tím `--violet`), Step (vòng tròn số thứ tự).
     - Từ khóa khớp bọc `<mark>` (nền `#fde3a7`, gạch chân dưới `1.5px #e3ae3c`).
     - Item đang chọn bằng bàn phím (`.is-sel`): nền `--surface-selected`, viền `var(--stroke-on)`, bóng `1.5px 2px 0 var(--drop)`, hiện phím `<kbd>↵</kbd>`.
     - Trạng thái rỗng (`.sx__empty`): gợi ý các chip từ khóa phổ biến dạng pill bấm được.
  3. **Footer (`.sx__foot`, `height: 40px`):** Nền `--card-2`, hướng dẫn phím `↑ ↓ move · ↵ open · esc close` + tổng số kết quả bên phải.

### 5.2 Language Switcher Dropdown (`.lang__menu`)
- **Desktop:** Popover rộng `560px`, neo phải dưới `.lang__btn`, `border: 1.5px solid var(--stroke); border-radius: 14px; box-shadow: 3px 4px 0 var(--drop), ...`.
- **Grid:** 2 cột dọc (`grid-template-columns: 1fr 1fr; grid-template-rows: repeat(11, auto); grid-auto-flow: column;`).
- **Mỗi dòng (`.lang__item`):** Ô mã ngôn ngữ vuông `30×30px` (`.lang__tile`, active nền `--green`) + tên bản địa in hoa đậm (`12.5px/700`) + tên tiếng Anh (`11px`, `--muted`).
- **Mobile (`<=639px`):** Chuyển thành Bottom Sheet (`position: fixed; bottom: 10px; inset-inline: 10px; grid-template-columns: 1fr;`).

### 5.3 Toast Notification (`.toast`)
- Neo giữa phía trên (`top: 66px; left: 50%; transform: translateX(-50%)`), viền `1.5px solid var(--stroke)`, bóng `2px 3px 0 var(--drop)`, gồm hộp icon `32×32px` nền `--green` + dòng thông báo `13px/800`.

---

## Nhóm 6: 3 Chế độ Mở rộng (Practice, Blueprints, Cheatsheets)

Cả 3 trang dùng chung bộ **Page Primitives** (`items.css`):
- `.pg` (padding `20px 28px 44px`), `.pg__back` (`← All ...`), `.pg__head` (crumb + H1 `30px/800` + sub + tags phải).
- `.pg-sec__head`: Icon tile `28×28px` (`.tile`, 7 màu: `blue`, `orange`, `violet`, `green`, `sand`, `red`, `amber`, bóng `1px 1.5px 0 var(--drop)`) + H2 `17px/800` + ghi chú ngang hàng.
- `.see` ("See it" micro-pill `height: 20px; border-radius: 10px;`): Liên kết chéo nhảy thẳng tới đúng bước bài học (`▶ step 7`).

### 6.1 Practice Hub & Exercise Engine (`.pr-*`, `.pp-*`)
- **Practice Hub:** Grid 3 cột (`.pr-grid`), thẻ `.card.pr-card` (hover nâng `(-1px, -2px)` + bóng `2.5px 3.5px 0`), footer gồm `Topic · Level · Duration` + badge `Done` (xanh) hoặc mũi tên `→`.
- **3 Kiểu bài tập tương tác:**
  1. **Fix the incident (`.pp--stage`):** Split `1fr | 404px` (Stage diagram trái + Panel câu hỏi trắc nghiệm phải). Các phương án `.opt` có phím số `1, 2, 3, 4` (`.opt__key`), khi chọn hiện dấu đúng/sai (`.opt--best / ok / bad`) và hộp `.verdict` kèm phần `TAKEAWAY` ngăn bằng viền nét đứt.
  2. **Spot the weak point (`.stage__canvas.is-pick`):** Người dùng click trực tiếp vào khối trên SVG diagram (`.ent--block:hover { filter: brightness(1.05) saturate(1.25) }`) để chọn điểm lỗi, kèm thanh chip `.parts` liệt kê các thành phần đã chọn.
  3. **Do the math / Quick check (`.pp--solo`):** Card câu hỏi căn giữa (`width: min(760px, 100%)`) + card ghi chú số chuẩn (`width: 264px`) bên cạnh, chấm tiến độ `.pp__dots`, ô nhập số `.pp__answer input` (`height: 40px`, `16px/700`), bảng lời giải từng dòng `.working` và bảng tổng kết điểm số `.pp__score` (`46px/800`).

### 6.2 Blueprints Hub & Scale Explorer (`.bp-*`)
- **Blueprints Hub:** Grid 3 cột (`.bp-grid`). Mỗi thẻ `.bp-tile` có icon tile + tiêu đề + mô tả + **Scale Dots Indicator** (`.bp-tile__range`: chuỗi chấm tròn lớn dần từ `5px → 11px` biểu thị dải scale từ `100` → `10M users`). Các mục sắp ra mắt dùng `.is-soon` (`border-style: dashed; background: transparent; opacity: 0.62`).
- **Blueprint Detail (`.bp`):** Split `1fr | 420px`.
  - Trái: Stage tương tác (`.is-inspect`: click bất kỳ khối nào trên diagram để mở inspector card `.bp-part` nền `--green-tile` giải thích vai trò + "since X users") + **Interactive Scale Slider** (`.bp-scale`) ở dưới:
    - Ray ngang `5px` + các mốc dừng (`100`, `1K`, `10K`, `100K`, `1M`, `10M`), chấm hiện tại `.is-now` phóng to `scale(1.65)` màu xanh `--green` kèm bóng cứng + 2 nút `← / →` (`34×34px`).
  - Phải: Câu chuyện kiến trúc theo từng mốc scale + danh sách `.bp-adds` ("NEW AT THIS SIZE": thẻ click được highlight tương ứng trên diagram + nút `.see` nhảy tới bài học) + hộp vàng `.bp-next` ("What breaks next") + nút CTA lớn `Grow to 100,000 users →`.

### 6.3 Cheatsheets Hub & Module Reference (`.cs-*`)
- **Cheatsheets Hub:** Grid 4 cột (`.cs-grid`), thẻ `.cs-tile` gồm folder màu + `MODULE 01` + tiêu đề + tóm tắt + số bài học.
- **Cheatsheet Detail:**
  1. **Chevron Process Strip (`.cs-path`):** Dải quy trình 6 bước nối liền ngang, giữa mỗi cột có **mũi tên tam giác xoay `45deg`** bằng `::before` ăn khớp viền card (tự xoay `135deg` khi chuyển dọc trên mobile!).
  2. **Big Numbers Strip (`.cs-nums`):** Grid 8 cột (4 trên tablet, 2 trên mobile), mỗi ô số lớn `18px/800 tabular-nums` + nhãn mô tả.
  3. **Bento Cards Grid (`.cs-cards`):** Grid 3 cột hỗ trợ `.cs-card--2` (span 2) và `.cs-card--3` (full width), bên trong chứa:
     - `.cs-steps`: Danh sách đánh số vòng tròn CSS counter (`17×17px`).
     - `.cs-kv`: Danh sách Key–Value có **đường chấm dẫn ngang tự co giãn** (`::after { border-bottom: 1.5px dotted var(--line-strong); flex: 1; }`) giống mục lục sách in!
     - `.cs-list`: Bullet vuông bo góc `5×5px`.
     - `.cs-table` / `.cs-table--vs`: Bảng tra cứu & bảng so sánh A vs B (header cột 2 tím, cột 3 xanh; trên mobile `<=639px` tự chuyển thành card 2 cột qua `td[data-label]::before`).
     - `.cs-note` / `.cs-note--warn`: Hộp lưu ý nhỏ màu xanh/đỏ.
     - Footer `.cs-card__see`: Dãy nút `See it ▶ step X`.

---

## Bảng Phím tắt Hệ thống (Keyboard Shortcuts Contract)

| Phím | Phạm vi | Hành động |
| :--- | :--- | :--- |
| `Ctrl + K` / `Cmd + K` | Toàn app | Mở / đóng Command Palette Search |
| `Esc` | Modal / Drawer / Fullscreen | Đóng overlay đang mở |
| `←` / `→` | Learn / Blueprints | Lùi / Tiến 1 bước hoặc 1 mốc scale |
| `R` | Learn / Practice / Blueprints | Chạy lại (Replay) animation bước hiện tại |
| `Space` | Learn / Practice / Blueprints | Tạm dừng / Tiếp tục luồng gói tin (Pause/Resume) |
| `↑` / `↓` / `Enter` | Search Modal | Di chuyển & mở kết quả đang chọn |
| `1` – `4` | Practice (Multiple choice) | Chọn nhanh đáp án tương ứng |
