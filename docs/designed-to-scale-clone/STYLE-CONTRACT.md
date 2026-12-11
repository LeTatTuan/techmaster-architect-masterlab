# Style Contract — Designed to Scale Clone

Tài liệu đặc tả đầy đủ hệ thống thiết kế (Design System & Style Contract) trích xuất trực tiếp từ `https://designed-to-scale.vercel.app` để tái tạo chính xác tinh thần thẩm mỹ, bố cục, chất liệu và tương tác khi xây dựng một ứng dụng học kiến trúc tương tác tương tự.

> File CSS token sẵn sàng copy-paste: [tokens.css](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/tokens.css)  
> Đặc tả chi tiết từng component: [COMPONENTS.md](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/COMPONENTS.md)

---

## 1. Bản sắc Thẩm mỹ (Aesthetic Direction)

Ứng dụng sử dụng phong cách **Warm Tactile Technical Notebook** (sổ tay kỹ thuật xúc giác) ở Light mode và chuyển mượt sang **Midnight Phosphor Terminal** ở Dark mode.

### 5 Trụ cột nhận diện không được phá vỡ

1. **Giấy ấm & Mực than (không dùng trắng tinh `#fff` hay đen kịt `#000`):**
   - Light mode: nền giấy kem ấm `#f4ebe0` (`--paper`), bề mặt tăng dần độ sáng (`#f4ebe0` → `#f7efe4` → `#f9f2e8` → `#faf3e9` → `#fbf7f1`), chữ mực `#1d1b18`.
   - Dark mode: nền đêm xanh chì `#0b0c11` (`--paper`), các lớp card nhích nhẹ lên `#101116` → `#121419` → `#16181e`, accent xanh lân tinh `#62d26f`.
2. **Chất liệu nhiễu giấy (Tactile Paper Grain):**
   - Phủ một lớp `::after` toàn cửa sổ bằng SVG `feTurbulence` (`baseFrequency=".85"`, `numOctaves="3"`, `opacity: 0.05`, `mix-blend-mode: multiply`) kết hợp radial highlight nhẹ phía trên `radial-gradient(120% 80% at 50% 0%, var(--a-ambient-glow), transparent 60%)`.
3. **Bóng cứng xúc giác (Hard Offset Pop Shadow):**
   - Nút chính, tab active, modal, badge dùng viền đậm `1.3px–1.5px` kèm bóng đổ cứng không mờ (`1.5px 2.5px 0 var(--drop)` cho nút, `3px 4px 0 var(--drop)` cho modal/dropdown).
   - Khi nhấn (`:active`): bóng biến mất (`box-shadow: none`) và phần tử lún xuống đúng vector bóng (`transform: translate(1px, 1.5px)`), tạo cảm giác bấm phím cơ học thật.
4. **Phối cặp Font tối ưu Tiếng Việt (Be Vietnam Pro + JetBrains Mono):**
   - **Be Vietnam Pro** (`--font-sans`, weights `400–800`) làm font chủ đạo cho toàn bộ giao diện, tiêu đề, menu, nội dung bài học tiếng Việt và chú thích — đảm bảo dấu thanh tiếng Việt cân đối, thoáng và dễ đọc lâu dài.
   - **JetBrains Mono** (`--font-mono`, tắt ligatures `font-feature-settings: "calt" 0, "liga" 0`) giữ nguyên vai trò cho dữ liệu kỹ thuật: `<code>`, `<kbd>`, chỉ số HUD (`.chip__value`), bộ đếm tiến độ, bảng số liệu (`tabular-nums`) và nhãn endpoint/SQL trên diagram (`GET /products`, `400 ms`).
5. **Bút nhớ dòng (Highlighter Marker Underline):**
   - Nhấn mạnh tên thương hiệu và thuật ngữ quan trọng (`.term`) bằng dải màu xanh lá nhạt đặt ở nửa dưới chữ: `background: linear-gradient(transparent 58%, var(--a-term-underline) 58%)`.

---

## 2. Hệ thống Màu sắc (Color System)

### 2.1 Bề mặt & Viền (Surfaces & Borders)

| Token | Light Mode | Dark Mode | Vai trò |
| :--- | :--- | :--- | :--- |
| `--paper` | `#f4ebe0` | `#0b0c11` | Nền gốc toàn trang (`body`, `.window`) |
| `--paper-2` | `#f7efe4` | `#101116` | Nền phụ: card trong rail phải, progress card, Practice/Blueprint/Cheatsheet cards |
| `--sheet` | `#f9f2e8` | `#111318` | Tờ bài học chính ở giữa (`.sheet`) |
| `--card` | `#f8f0e6` | `#121419` | Nền card mặc định, modal Search, Language dropdown |
| `--card-2` | `#f6eee3` | `#0f1015` | Footer modal (`.sx__foot`) |
| `--stage-bg` | `#faf3e9` | `#0e1015` | Nền khung diagram tương tác (`.stage`) |
| `--surface-elevated` | `#fbf7f1` | `#16181e` | Nút ghost, tool button, option button, toast, HUD chips |
| `--surface-code` | `#f1e8db` | `#191b21` | Nền inline `<code>` |
| `--surface-selected` | `#eef3e2` | `#16271b` | Hàng đang chọn trong Search / Language menu / Cheatsheet path hover |
| `--line-soft` | `#e6ddd0` | `#1b1d23` | Đường kẻ rất nhẹ |
| `--line` | `#ddd3c5` | `#23262d` | Viền card, đường phân cách bảng |
| `--line-strong` | `#c6bbac` | `#343740` | Viền topbar, viền HUD chip, viền nét đứt phân vùng |
| `--stroke` | `#1d1b18` | `#6a6e7b` | Viền đậm modal, tile, input số |
| `--stroke-2` | `#34302b` | `#5a5e6a` | Viền tag, nút ghost, nút tool, chapter badge |
| `--stroke-on` | `#1d1b18` | `#62d26f` | Viền trạng thái active/selected (chuyển sang xanh neon ở Dark mode!) |

### 2.2 Màu chữ (Ink Hierarchy)

| Token | Light Mode | Dark Mode | Tỉ lệ tương phản & Vai trò |
| :--- | :--- | :--- | :--- |
| `--ink` | `#1d1b18` | `#f2f3f5` | Tiêu đề, chữ nhấn mạnh, nhãn active |
| `--ink-2` | `#34302b` | `#d3d6dc` | Văn bản giải thích chính (`.guide__body p`), breadcrumb, nút nav chưa active |
| `--muted` | `#6f6961` | `#9699a3` | Mô tả phụ, phụ đề, nhãn HUD, legend, footer hint |
| `--muted-2` | `#8b847a` | `#777a85` | Bộ đếm module (`0/3`), dấu `/` breadcrumb, mục "soon" |

### 2.3 Bảng màu Ngữ nghĩa (Semantic Accents)

| Nhóm | Light Fill | Light Border / Ink | Dark Fill | Dark Border / Ink | Ứng dụng |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Green (Primary Active)** | `#cfe3b2` | `#1d1b18` / `#1d1b18` | `#1a3320` | `#62d26f` / `#62d26f` | `.btn-pop`, active nav tab, current lesson, current step dot, Next CTA |
| **Green Tile (Tip / Done)** | `#e8efd9` | `#c9d6b3` / `#2f8a43` | `#13231a` | `#2c5334` / `#5cc86b` | `.callout--tip`, `.verdict--best`, `.bp-part`, cột 3 bảng so sánh |
| **Violet (Insight / Meta)** | `#e7ddf5` / `#ebe3f1` | `#d5c8e2` | `#2a2543` / `#1b192b` | `#9d88e2` / `#d5caff` | `.callout--insight`, tag `10 steps`, icon Concept trong Search, cột 2 bảng so sánh |
| **Sand / Amber (Warn / Time)** | `#f6e6c9` / `#fbe5bd` | `#e8a33a` / `#6d4a0c` | `#27210f` / `#2b2313` | `#e3ae3c` / `#f6d58f` | Tag `10 min`, HUD level `warn`, `.verdict--ok`, `.bp-next`, `.chg--mod` |
| **Mint (Level / Done)** | `#dff0de` | `#34302b` | `#15281c` | `#62d26f` / `#b6edba` | Tag `Beginner`, tag `0 of 23 done` |
| **Red (Problem / Error)** | `#f8d5cf` / `#fbebe7` | `#ebbcb3` / `#8f2a22` | `#2c1619` / `#27161a` | `#ef6a61` / `#ffb1aa` | Chapter `PROBLEM`, HUD level `bad`, `.callout--warn`, `.verdict--bad`, `.chg--del` |
| **Blue (Info / Architecture)** | `#d6e5f6` | `#34302b` | `#17263a` | `#5b9fe0` / `#b7d7f8` | `.chapter--blue`, `.tile--blue` |

> **Quy tắc Dark Mode quan trọng:** Ở Light mode, các tag/tile/chapter dùng bóng cứng `0 1.5px 0 var(--drop-2)` với viền tối đồng nhất. Khi sang Dark mode, **bỏ bóng cứng (`box-shadow: none`)** trên tag/tile/chapter và chuyển sang **viền màu sáng (tinted luminous border)** (`--tone-amber`, `--tone-green`, `--tone-violet`, `--tone-red`, `--tone-blue`) kết hợp chữ sáng cùng tông (`--tone-*-ink`).

### 2.4 Bảng màu 9 Thư mục Chuyên mục (Module Folders)

Mỗi chương trong cây bài học có icon thư mục với 2 màu (fill + stroke):

| Module | Class | Fill | Stroke |
| :--- | :--- | :--- | :--- |
| 01. Foundations | `.folder--sand` | `#d5b07a` | `#a4824e` |
| 02. Scaling | `.folder--green` | `#3fa456` | `#2a7a3d` |
| 03. Data & Storage | `.folder--violet` | `#7c63d0` | `#5a43a6` |
| 04. Communication | `.folder--orange` | `#e8834d` | `#b8602f` |
| 05. Reliability | `.folder--blue` | `#2f86ce` | `#1f63a0` |
| 06. Architecture | `.folder--teal` | `#2a9d8f` | `#1d7066` |
| 07. Security | `.folder--rose` | `#d9577a` | `#a83a58` |
| 08. Shipping | `.folder--olive` | `#8c9a3c` | `#626d26` |
| 09. Whole Systems | `.folder--slate` | `#64728a` | `#434e61` |

---

## 3. Hệ thống Kiểu chữ (Typography Scale — Be Vietnam Pro)

- **Primary UI & Prose (`--font-sans`):** `"Be Vietnam Pro", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
- **Technical & Data (`--font-mono`):** `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`
- **Google Fonts Import chuẩn:**
  ```html
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700;800&display=swap"
    rel="stylesheet"
  />
  ```
- **Weights sử dụng:** `400` (Regular — văn bản giải thích), `500` (Medium — tree item, subtitle), `600` (SemiBold — nav, tags, buttons), `700` (Bold — eyebrow, active states, card headers), `800` (ExtraBold — headings, hero score, brand).

| Role | Class tham chiếu | Font | Size | Weight | Line-height | Tracking | Ghi chú |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Score Hero** | `.pp__score b` | Mono | `46px` | `800` | `1.0` | `-0.03em` | Điểm số tổng kết bài Practice (`tabular-nums`) |
| **Page / Lesson H1** | `.title`, `.pg__title` | Be Vietnam Pro | `30px` (mobile: `clamp(22px, 6.4vw, 30px)`) | `800` | `1.18` | `-0.02em` | Tiêu đề bài học & trang danh mục |
| **Detail H1** | `.pp__title`, `.bp__title` | Be Vietnam Pro | `26px` (mobile: `clamp(22px, 6.2vw, 26px)`) | `800` | `1.2` | `-0.02em` | Tiêu đề màn hình Practice / Blueprint detail |
| **Brand Name** | `.brand__name` | Be Vietnam Pro | `19px` (<=380px: `16px`) | `800` | `1.05` | `-0.025em` | Kèm marker underline trên từ thứ 2 |
| **Guide H2** | `.guide__title`, `.bp__h2` | Be Vietnam Pro | `19px–20px` | `800` | `1.28` | `-0.015em` | Tiêu đề bước hiện tại ở rail phải |
| **Section / Card Title** | `.pg-sec__title`, `.bp-tile__title` | Be Vietnam Pro | `16px–17px` | `700–800` | `1.3` | `-0.01em` | Tiêu đề section & card trong grid |
| **HUD Metric Value** | `.chip__value` | Mono | `15px` (compact: `13.5px`) | `800` | `1.2` | `0` | `tabular-nums`, đổi màu theo `warn`/`bad` |
| **Top Nav / Module** | `.nav__item`, `.mod__head` | Be Vietnam Pro | `14px` | `600` | `1.3` | `0` | Chuyển sang `700` khi active |
| **Body Prose** | `.guide__body p`, `.subtitle` | Be Vietnam Pro | `13.5px–14px` | `400–500` | `1.68` | `0` | Màu `--ink-2`, đoạn cách nhau `10px`, đọc tiếng Việt rất thoáng |
| **Eyebrow Label** | `.eyebrow` | Be Vietnam Pro | `12px–13.5px` | `700–800` | `1.2` | `0.05em` | `UPPERCASE` (`BƯỚC 8 / 10`, `TRONG BÀI NÀY`, `TIẾN ĐỘ`) |
| **Callout / List Copy** | `.callout p`, `.goals li` | Be Vietnam Pro | `13px` | `400–500` | `1.58` | `0` | Chữ trong hộp ghi chú & checklist |
| **Buttons / Tags** | `.btn-ghost`, `.tag`, `.tool` | Be Vietnam Pro | `12px–13.5px` | `600–700` | `1.2` | `0` | `white-space: nowrap` |
| **Inline Code / Kbd** | `code`, `kbd` | Mono | `0.88em` / `10.5px` | `600–700` | `1.2` | `0` | Tắt ligatures, nền `--surface-code` |
| **Micro Label / Badge** | `.chip__label`, `.chapter`, `.callout__title` | Be Vietnam Pro | `10px–10.5px` | `700–800` | `1.15` | `0.06–0.08em` | `UPPERCASE` |

> **Lưu ý khi viết tiếng Việt với Be Vietnam Pro:** Tăng nhẹ `line-height` cho tiêu đề (`1.18–1.28` thay vì `1.12` của bản tiếng Anh) để dấu mũ/dấu nặng (ví dụ `Ệ`, `Ổ`, `Ứ`) không bị sát dòng trên/dưới khi tiêu đề xuống 2 dòng trên mobile.

---

## 4. Kiến trúc Bố cục & Breakpoints (Layout Contract)

Ứng dụng quản lý responsive qua thuộc tính `data-layout` trên `:root` (`<html>`) kết hợp media queries bổ trợ:

| Mode (`html[data-layout]`) | Viewport Width | App Shell Structure | Đặc điểm hành vi |
| :--- | :--- | :--- | :--- |
| **`desktop`** | `>= 1200px` | Locked `100vw × 100vh` grid (`overflow: hidden`):<br>Row 1: `54px` Topbar<br>Row 2: `296px \| minmax(0, 1fr) \| 376px` | 3 cột cố định (Sidebar \| Main Sheet \| Right Rail). Cuộn độc lập trong `.course` và `.guide__content`. Khi vào Practice/Blueprints/Cheatsheets (`data-section`), sidebar ẩn và `.page` chiếm toàn chiều rộng `1fr`. |
| **`tablet`** | `960px – 1199px` | Locked `100dvh`:<br>Row 2: `minmax(0, 1fr) \| 340px` | Ẩn `.topbar > .nav`, hiện nút hamburger `.menu-btn`. `.sidebar` biến thành **fixed slide-in drawer** (`width: min(330px, 88vw)`) chứa luôn grid nav 2×2. Stage tools thu gọn thành icon-only ở góc dưới phải. |
| **`stack`** | `<= 959px` | Vertical scroll (`height: auto`, `min-height: 100dvh`) | Topbar `position: sticky; top: 0`. Sheet → Timeline → Guide → Goals xếp dọc. Stage có chiều cao `clamp(300px, min(76vw, 68dvh), 580px)` và hiện thêm nút **Fullscreen** (`.tool--expand`). Thanh `Back / Next` neo cố định dưới đáy (`position: fixed; bottom: 0` + `safe-area-inset-bottom`). |
| **Mobile Compact** (`@media width <= 639px`) | `<= 639px` | Thu gọn điều khiển phụ | Ẩn Language button & Credit trên Topbar (chuyển xuống `.drawer-foot` trong Drawer). Search thu thành nút icon `36×36px`. Language menu đổi thành **bottom sheet** (`bottom: 10px`, 1 cột). Grids chuyển về 1 cột; bảng so sánh `.cs-table--rows` biến thành stacked cards với `data-label`. |
| **Small Phone** (`@media width <= 380px`) | `<= 380px` | Giảm brand title | `.brand__name` giảm từ `19px` xuống `16px`. |
| **Touch Devices** (`@media hover: none`) | Thiết bị cảm ứng | Ẩn keyboard hints | Ẩn toàn bộ phím tắt `<kbd>` trong Search, `.guide__hint`, và footer modal. |

### Khoảng cách & Bo góc chuẩn

- **Topbar height:** `54px` (padding ngang `25px` trái / `18px` phải trên desktop; `12px` trên tablet/mobile).
- **Main Sheet (`.sheet`):** `border-radius: 14px`, `margin: 12px 0 14px 2px`, `padding: 0 16px 16px`.
- **Standard Card (`.card`):** `border-radius: 12px`, `padding: 14px–16px`.
- **Callout / Option / Chip:** `border-radius: 9px–10px`.
- **Button / Tool / Tile:** `border-radius: 8px`.
- **Pill Tag / Chapter / See-it:** `border-radius: 10px–14px` (half-height full pill).
- **Grid Gap chuẩn:** `14px` (cards grid, layout panels), `12px` (internal vertical rhythm), `8px–10px` (controls, chips, buttons).

---

## 5. Ngôn ngữ Diagram Isometric 2.5D (Stage SVG Contract)

Điểm khiến trang gốc vượt trội hơn mọi trang tài liệu thông thường là **hệ thống diagram 2.5D đẳng cự sống động** đặt trên lưới isometric mờ dần ra mép.

### 5.1 Nền Lưới Isometric
- **Pattern:** Hình thoi tỉ lệ `2:1` (`width="28" height="14"`, path `M0 7 L14 0 L28 7 L14 14 Z`), nét `0.8px`, màu `#a8916f` với `stroke-opacity="0.3"` (Light) — giảm opacity ở Dark mode.
- **Vignette Mask:** Dùng `radialGradient` hình ellipse (`scale(1, 0.6)`) từ `opacity: 1` ở tâm → `0.92` ở `42%` → `0.35` ở `78%` → `0` ở rìa để lưới tan mượt vào nền `.stage`.

### 5.2 Giải phẫu một khối 2.5D (Isometric Entity Anatomy)
Mỗi khối (Web Server, DNS, Load Balancer, Queue...) hoặc hình trụ (Database) được vẽ theo đúng 6 lớp từ dưới lên:
1. **Ambient Shadow:** Bóng mềm màu nâu ấm `#6b5236` (`opacity: 0.22–0.26`), `feGaussianBlur stdDeviation="4"` đến `6.5`, dịch xuống `translate(0, 9)`.
2. **Alert Glow (khi bottleneck/lỗi):** Lớp phát sáng đỏ cam `#f0552f` (`opacity: 0.49`, `blur stdDeviation="9"`) nhấp nháy bằng animation `.pulse` (`1.3s ease-in-out infinite`).
3. **Side Body (Mặt bên):** Fill bằng gradient `-side`, phủ thêm lớp tối mặt phải `#3a2a14` (`opacity: 0.05`) để tạo chiều sâu khối. Với Database hình trụ, phủ thêm `url(#cyl-sheen)` (dải sáng bóng dọc thân trụ).
4. **Top Face (Mặt trên):** Fill bằng gradient `-top` (nhạt hơn mặt bên ~10%), thêm vệt sáng specular trắng (`opacity: 0.22`, `blur-sm`) ở tâm mặt trên.
5. **Rim Highlight & Bevel:** Đường viền gờ mặt trên màu trắng (`stroke="#fff" stroke-opacity="0.75" stroke-width="1.6"`) kèm rãnh bóng mảnh bên dưới (`#5a4123`, `0.07`).
6. **Ink Outline + Icon + Label:** Viền ngoài thống nhất `#211e1b` (`stroke-width: 1.9`, `stroke-linejoin: round`), icon Lucide nét `1.9px`, tiêu đề `13.5px/800` + phụ đề `10px/600`.

### 5.3 7 Bộ Gradient Khối Isometric (Light Mode)

| Loại khối | Top Gradient (`x2="0.35" y2="1"`) | Side Gradient (`y2="1"`) | Vai trò tiêu biểu |
| :--- | :--- | :--- | :--- |
| **Blue** (`g-blue`) | `#dfebf9` → `#cde0f5` | `#bcd3ef` → `#a9c5e8` | Web Server, App Server, Compute |
| **Purple** (`g-purple`) | `#f2eaf9` → `#e6dbf4` | `#d9cbef` → `#cbbae6` | Database (hình trụ), Storage |
| **Yellow** (`g-yellow`) | `#fff3d6` → `#fee7b8` | `#fcdb9c` → `#f6cd82` | DNS Resolver, Backups, Queue |
| **Orange** (`g-orange`) | `#fee6cc` → `#fcd4ad` | `#f9c697` → `#f3b47f` | Load Balancer, Gateway, Heavy Worker |
| **Green** (`g-green`) | `#e2f2d7` → `#d1e9c2` | `#c3e1b2` → `#b3d79f` | Cache (Redis), CDN, Healthy Replica |
| **Slab** (`g-slab`) | `#f7f0e7` → `#f0e7dc` | `#ece2d5` → `#e3d7c8` | Client Platform, Users / Laptop base |
| **Store** (`g-store`) | `#f6f1fa` → `#ece4f4` | `#e2d8ee` → `#d6c9e6` | Object Storage, Blob Store |

### 5.4 Ngôn ngữ Dây nối & Gói tin (Links & Packets)

- **Dây nối (`.link`):** `stroke-width: 1.9px`, bo góc vuông mềm (`Q` quadratic corner) theo lưới 2:1, mũi tên tam giác đặc `markerWidth="5.2"`.
  - Solid active: `var(--wire)` (`#1d1b18` light / `#dfe2e8` dark)
  - Dashed (`.link--dashed`): `stroke-dasharray: 5, 4.5`
  - Inactive/Cached (`.link--off`): `#b0a698`, `dasharray: 4, 5`
  - Heartbeat (`.link--beat`): `#3fa456`, `dasharray: 1.5, 5.5`
  - Broken/Cut (`.link--cut`): `#c0392b`, `dasharray: 7, 6`
- **Gói tin di chuyển (`.pkt`, `r="4.3"` hoặc hình vuông nhỏ, viền `1.5px var(--dot-edge)`):**
  - Request: tròn cam `#f3b47f` (`.lg`)
  - Response / Push: tròn xanh lá `#9fd28f` (`.lg--res`, `.lg--push`)
  - Handshake / Empty: tròn trắng kem `#fbf6ef` (`.lg--empty`)
  - Slow / Message: tròn/vuông vàng `#efb041` (`.lg--slow`, `.lg--msg`)
  - Heavy request: vuông cam đậm `#e8834d` (`.lg--heavy`)
  - Write / Copy: vuông xám tím `#5d5466` (dark: `#b8b0cc`) (`.lg--write`)
  - Poison / Fail: đỏ `#e5534b` viền `#8f2a22` (`.lg--poison`, `.lg--fail`)
  - Ping: nền `#f4fbef`, viền xanh lá `2px #2f8a43` (`.lg--ping`)
  - Kill: nền `#fde3df`, viền đỏ `2px #c0392b` (`.lg--kill`)

---

## 6. Motion & Micro-interactions

- **Easing chuẩn:**
  - `--ease-snappy: cubic-bezier(0.2, 0.7, 0.2, 1)` — dùng cho hầu hết chuyển cảnh (accordion, drawer, modal, hover lift, page-in, guide swap).
  - `--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1)` — dùng cho checkmark bật nảy (`.check svg`), xoay nhẹ icon theme/credit.
  - `--ease-rail: cubic-bezier(0.65, 0, 0.35, 1)` — dùng cho thanh tiến độ timeline (`.timeline__rail span`, `0.7s`).
- **Staggered Step Transition (`.guide__content.is-in`):** Khi bấm Next/Back, nội dung cũ tạo ghost trượt ra (`0.15s`), nội dung mới trượt vào theo chiều đi (`--slide`) với delay tăng dần `0.13s → 0.16s → 0.19s → 0.22s`.
- **HUD Change Feedback:** Khi một metric thay đổi giá trị: chữ dùng `value-in` (`0.42s`, trượt lên `4px`) và khung `.chip.is-changed` tỏa vòng xanh `chip-flash` (`1.5s ease-out`).
- **Card Hover Lift (Practice / Blueprints / Cheatsheets):** Nâng nhẹ theo hướng ngược bóng `transform: translate(-1px, -2px)`, tăng bóng thành `2.5px 3.5px 0 var(--drop)`, viền chuyển `--stroke-hi` trong `0.18s`.
- **Theme Switch Transition:** Hỗ trợ View Transitions API (`::view-transition-old(root)` / `::view-transition-new(root)`).

---

## 7. Checklist Tuân thủ khi Clone (Do / Don't)

- **NÊN:** Giữ độ tương phản rõ giữa 3 tầng nền (`--paper` → `--sheet` → `--stage-bg`), dùng **Be Vietnam Pro** cho toàn bộ UI & văn bản tiếng Việt kết hợp **JetBrains Mono** (tắt ligatures) riêng cho số liệu/code/diagram technical labels, giữ bóng cứng offset ở Light mode và chuyển sang viền sáng màu ở Dark mode.
- **NÊN:** Thiết kế nội dung bài học ngắn gọn theo từng bước (2–3 đoạn ngắn + 1 callout + diff `What changed` + 1 mục tiêu checkable), khớp trực tiếp với animation trên stage.
- **KHÔNG NÊN:** Dùng drop shadow mềm mờ kiểu Material/SaaS hiện đại trên nút hay badge, không trộn thêm font serif/sans thứ 3 ngoài cặp Be Vietnam Pro + JetBrains Mono, không nhồi màu gradient neon lòe loẹt vào Light mode.
