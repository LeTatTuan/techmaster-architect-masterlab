# Design Clone Kit — `designed-to-scale.vercel.app`

Bộ tài liệu và tài nguyên trực quan trích xuất trực tiếp từ `https://designed-to-scale.vercel.app` (thiết kế bởi `@DilumSanjaya`), cung cấp đầy đủ **Style Contract**, **CSS Design Tokens**, **Component Specifications** và **14 ảnh chụp màn hình** để xây dựng một ứng dụng học kiến trúc / system design tương tác có chất lượng tương đương.

---

## 1. Cấu trúc Bộ tài liệu

| File | Mục đích |
| :--- | :--- |
| [STYLE-CONTRACT.md](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/STYLE-CONTRACT.md) | Hợp đồng thiết kế đầy đủ: Bản sắc thẩm mỹ, bảng màu Light/Dark, Typography scale, Layout & 3 Responsive Modes, Ngôn ngữ Isometric 2.5D SVG, Motion & Easing. |
| [COMPONENTS.md](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/COMPONENTS.md) | Bản thiết kế chi tiết 26+ component thuộc 6 nhóm (Topbar, Course Tree, Stage & HUD, Right Guide Rail, Search/Language Modals, Practice/Blueprints/Cheatsheets) + Keyboard Shortcuts. |
| [tokens.css](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/tokens.css) | File CSS Tokens & Tactile Primitives (Light + Dark variables, paper grain overlay, `.btn-pop`, `.btn-ghost`, `.card`, `.term`, keyframes) sẵn sàng copy-paste vào dự án mới. |
| `screenshots/` | 14 ảnh chụp độ phân giải chuẩn bao phủ đầy đủ 4 chế độ, Light/Dark mode, Modal/Dropdown và 3 breakpoints (Desktop, Tablet, Mobile). |

---

## 2. Danh mục 14 Ảnh chụp tham chiếu (`screenshots/`)

### Chế độ Learn (3-Column App Shell)
1. [01-learn-desktop-light-step1.png](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/screenshots/01-learn-desktop-light-step1.png) — Desktop `1440×900`, Light mode, trạng thái khởi đầu (Step 1/10, HUD rỗng `—`, Progress thu gọn).
2. [02-learn-desktop-light-step8.png](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/screenshots/02-learn-desktop-light-step8.png) — Desktop `1440×900`, Light mode, Step 8/10 (`Slow query`): đầy đủ isometric nodes, packet animation, HUD cảnh báo vàng, Progress accordion mở rộng, callout `KEY IDEA`, diff `WHAT CHANGED` và `YOU'LL LEARN` đã check 4/5.
3. [03-learn-desktop-dark.png](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/screenshots/03-learn-desktop-dark.png) — Desktop `1440×900`, Dark mode (Midnight `#0b0c11` + Phosphor Green `#62d26f`, luminous borders trên tags/badges/callouts).

### Overlays & Pickers
4. [04-search-modal-light.png](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/screenshots/04-search-modal-light.png) — Command Palette (`Ctrl+K`) với kết quả phân nhóm (`CONCEPTS`, `STEPS`), highlight `<mark>` vàng và item đang chọn có phím `↵`.
5. [05-language-menu-light.png](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/screenshots/05-language-menu-light.png) — Language Switcher popover dạng lưới 2 cột (22 ngôn ngữ, có cả Tiếng Việt).

### Các Chế độ Mở rộng (Practice, Blueprints, Cheatsheets)
6. [06-practice-desktop-light.png](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/screenshots/06-practice-desktop-light.png) — Practice Hub (3-column card grid chia nhóm: *Fix the incident*, *Spot the weak point*, *Do the math*).
7. [07-blueprints-desktop-light.png](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/screenshots/07-blueprints-desktop-light.png) — Blueprints Hub (3-column cards kèm scale dots indicator và trạng thái `soon` viền nét đứt).
8. [08-cheatsheets-desktop-light.png](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/screenshots/08-cheatsheets-desktop-light.png) — Cheatsheets Hub (4-column grid theo module folder màu).
9. [09-practice-exercise-desktop-light.png](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/screenshots/09-practice-exercise-desktop-light.png) — Màn hình làm bài Practice tương tác (*The database is melting*: Stage bên trái + câu hỏi trắc nghiệm phím `1-4` bên phải).
10. [13-blueprint-detail-desktop-light.png](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/screenshots/13-blueprint-detail-desktop-light.png) — Blueprint Detail (*A SaaS web app* ở mốc `10K users`): Interactive Scale Slider ở dưới + danh sách `NEW AT THIS SIZE` tương tác bên phải.
11. [14-cheatsheet-detail-desktop-light.png](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/screenshots/14-cheatsheet-detail-desktop-light.png) — Cheatsheet Detail (*Foundations*): Chevron 6-step strip, Bento 3-column cards, Key–Value dotted leaders, note boxes và nút `See it ▶ step X`.

### Responsive Breakpoints
12. [10-tablet-layout-light.png](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/screenshots/10-tablet-layout-light.png) — Tablet `1080×900` (`data-layout="tablet"`): 2 cột (`Sheet | 340px Rail`), sidebar ẩn vào nút menu, stage tools chuyển xuống góc dưới phải dạng icon-only.
13. [11-mobile-stack-light.png](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/screenshots/11-mobile-stack-light.png) — Mobile `390×844` (`data-layout="stack"`, fullPage): bố cục dọc 1 cột, timeline thu gọn chỉ hiện tên step hiện tại, thêm nút Fullscreen diagram, thanh `Back / Next` neo cố định cuối viewport *(lưu ý: do chụp fullPage nên thanh fixed bottom xuất hiện ở vị trí viewport đầu tiên)*.
14. [12-mobile-drawer-open.png](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/screenshots/12-mobile-drawer-open.png) — Mobile `390×844` mở Slide-in Course Drawer (gồm 2×2 mode nav ở trên, cây bài học ở giữa, Progress + Language + Credit ở đáy).

---

## 3. Lộ trình Clone nhanh cho App mới

1. **Nhúng nền tảng thị giác:** Import cặp font **Be Vietnam Pro** (`400;500;600;700;800`, font chính tối ưu tiếng Việt) + **JetBrains Mono** (`500;600;700;800`, cho code/metrics/diagram pills) và copy [tokens.css](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/tokens.css) vào stylesheet gốc.
2. **Dựng App Shell 3 chế độ layout:** Gắn observer cập nhật `document.documentElement.dataset.layout` theo 2 ngưỡng `1200px` (`desktop` / `tablet`) và `960px` (`tablet` / `stack`), cộng thêm `data-theme="light|dark"`.
3. **Dựng dữ liệu bài học dạng khai báo (Declarative Step Schema):** Mỗi bài học là mảng `steps[]`, mỗi step khai báo `{ chapter, title, body, callout, changes, metrics, nodes, links, packets, goalsHit }` để đồng bộ 100% giữa Stage SVG, Metrics HUD, Timeline và Right Guide Rail.
4. **Dựng Isometric SVG Renderer:** Áp dụng công thức 6 lớp khối 2.5D và 7 bộ gradient trong mục 5 của [STYLE-CONTRACT.md](file:///home/letattuan/work/lutech/techmaster-architect-masterlab/docs/designed-to-scale-clone/STYLE-CONTRACT.md), dùng `requestAnimationFrame` để nội suy vị trí `.pkt` dọc theo SVG `<path>` (qua `getPointAtLength()`).
5. **Mở rộng các chế độ bổ trợ:** Tái sử dụng cùng một SVG Stage Engine cho **Practice** (chế độ chọn fix / click node lỗi) và **Blueprints** (chế độ kéo scale slider + inspect từng node).
