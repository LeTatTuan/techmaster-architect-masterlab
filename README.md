# TechMaster Architect: System Design & Concurrency MasterLab

[![React 19](https://img.shields.io/badge/React-19.x-blue.svg)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-v4-cyan.svg)](https://tailwindcss.com)
[![Vite](https://img.shields.io/badge/Vite-6.x-purple.svg)](https://vitejs.dev)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache%202.0-green.svg)](https://opensource.org/licenses/Apache-2.0)

**TechMaster Architect MasterLab** là nền tảng mô phỏng kiến trúc hệ thống và xử lý đồng thời (High Concurrency & Distributed Systems) chuẩn Production, được thiết kế chuyên sâu dành cho Senior Software Engineers, Tech Leads và Software Architects. 

Nền tảng giúp làm chủ các mẫu hình kiến trúc phân tán phức tạp thông qua không gian tương tác trực quan (Interactive Visual Simulation), mô phỏng truyền nhận gói tin (Packet-level Inspector) và hệ thống bài Lab thực chiến đa tệp tin (Multi-File Hands-on Labs).

---

## 🌟 3 Trụ Cột Kiến Trúc Cốt Lõi (3 Core Architectural Pillars)

### 1. Client Caching ↔ Tracking ↔ Redis Coherence
* **Vấn đề thực tế**: Hiện tượng đọc dữ liệu cũ (Stale Reads) và bão truy vấn làm sập database (Cache Invalidation Storm / Cache Stampede) trong hệ thống phân tán.
* **Giải pháp kiến trúc**: Ứng dụng giao thức **RESP3** với `CLIENT TRACKING on`, chế độ **BCAST Mode** kết hợp lọc cây tiền tố (Prefix Trie), và bộ đệm **Invalidation Buffer Token** nhằm triệt tiêu hoàn toàn Race Condition giữa luồng đọc Database và bản tin Invalidation từ Redis.

### 2. gRPC Internal vs. External Network
* **Vấn đề thực tế**: Hiện tượng tắc nghẽn luồng xử lý (Head-of-Line Blocking), chi phí serialize/deserialize chuỗi JSON nặng nề làm tiêu tốn CPU, và rào cản giao tiếp giữa Web Client với cụm Microservices nội bộ.
* **Giải pháp kiến trúc**: Tận dụng cơ chế **HTTP/2 Multiplexing Streams**, mã hóa nhị phân **Protocol Buffers v3**, sử dụng **Envoy Gateway** chuyển đổi động JSON $\leftrightarrow$ gRPC Transcoding, và lan truyền thời hạn xử lý (**Deadline Propagation**) xuyên suốt Service Mesh.

### 3. Distributed Saga Transactions & Compensations
* **Vấn đề thực tế**: Giao thức khóa 2 giai đoạn (Two-Phase Commit - 2PC) gây nghẽn cổ chai, rủi ro Distributed Deadlock, và bài toán cập nhật dữ liệu nguyên tử trên nhiều cơ sở dữ liệu phân tán.
* **Giải pháp kiến trúc**: Máy trạng thái điều phối trung tâm (**Orchestrated State Machine**) với chuỗi hoàn tác bù trừ ngược ($C_n \to C_1$), khóa chống thực thi lặp (**Idempotency Token**), kết hợp mẫu hình **Transactional Outbox Pattern** và công nghệ **Debezium CDC** đọc log PostgreSQL WAL.

---

## 📐 Chuẩn Kiến Trúc 7 Phân Khu Concurrency Hub

Mỗi chủ đề trong hệ thống đều tuân thủ nghiêm ngặt tiêu chuẩn 7 phân khu học tập chuyên sâu:

| # | Phân Khu | Mục Đích & Nội Dung |
|:---:|---|---|
| **01** | **Lý do & Tiến hóa** | Bối cảnh lịch sử, nguyên nhân gốc rễ của sự cố, và ma trận so sánh 5 chiều giữa các giải pháp công nghệ. |
| **02** | **Mô phỏng Primitives** | Sơ đồ topo mạng SVG động, thanh trượt dòng thời gian (Timeline Scrubber), và bộ kiểm tra cấu trúc gói tin (Packet Inspector). |
| **03** | **Sandbox Simulator** | Phòng thí nghiệm tự do cho phép tiêm lỗi hệ thống (Network Latency, Packet Drop, Node Crash) và kiểm thử tải đồng thời. |
| **04** | **Case Studies Thực Chiến** | Bài học thực tế và báo cáo sự cố (Post-mortems) từ các tập đoàn lớn: Shopify, Netflix, Uber, Grab kèm số liệu đo lường. |
| **05** | **Từ điển Thuật ngữ** | Tra cứu nhanh các khái niệm phân tán: RESP3, Protobuf, Invalidation, 2PC, CDC, Outbox, Idempotency. |
| **06** | **Lộ trình Phát triển** | Khung năng lực 4 cấp độ kỹ sư kiến trúc và các thử thách mô phỏng phỏng vấn System Design thực tế. |
| **07** | **Code Lab & Quiz** | Mô hình tư duy Matt Pocock, hợp đồng TypeScript, trình chạy giả lập bài lab tương tác và câu hỏi tình huống thực tế. |

---

## 📂 Cấu Trúc Thư Mục Module Hóa (Modular Domain Folder Tree)

Mã nguồn dự án được tổ chức theo từng Domain độc lập, hỗ trợ mở rộng không giới hạn các chủ đề và bài lab:

```text
src/
├── types/
│   └── architecture.ts               # Hợp đồng dữ liệu & Type Definitions dùng chung
├── modules/                          # Các miền kiến trúc độc lập (Domain Modules)
│   ├── caching/                      # [Domain 1: Redis Client Tracking]
│   │   ├── index.ts                  # Barrel export & metadata của module
│   │   └── labs/                     # Chuỗi bài lab thực chiến từ cơ bản đến nâng cao
│   │       ├── lab1_resp3_basics.ts      # Lab 1: RESP3 Invalidation & Local LRU
│   │       ├── lab2_bcast_prefix.ts      # Lab 2: BCAST Mode Prefix Trie
│   │       └── lab3_stale_writeback.ts   # Lab 3: Invalidation Buffer Guard
│   ├── grpc/                         # [Domain 2: gRPC In/Out Network]
│   │   ├── index.ts
│   │   └── labs/
│   │       ├── lab1_unary_transcode.ts   # Lab 1: Envoy Edge Transcoding & Protobuf
│   │       ├── lab2_bidi_streaming.ts    # Lab 2: Go Bidirectional Streaming
│   │       └── lab3_deadline_mesh.ts     # Lab 3: Deadline Context & Trailers
│   └── saga/                         # [Domain 3: Distributed Saga Transactions]
│       ├── index.ts
│       └── labs/
│           ├── lab1_orchestrator.ts      # Lab 1: Saga Orchestrator State Machine
│           ├── lab2_compensation.ts      # Lab 2: Reverse Compensation & Idempotency
│           └── lab3_outbox_pattern.ts    # Lab 3: Transactional Outbox & Debezium CDC
├── components/
│   ├── labs/
│   │   └── LabExplorer.tsx           # Trình duyệt bài lab đa tệp tin & Terminal Runner
│   ├── sections/                     # 7 phân khu chuẩn Concurrency Hub
│   │   ├── EvolutionSection.tsx
│   │   ├── PrimitivesSection.tsx
│   │   ├── SandboxSection.tsx
│   │   ├── CaseStudiesSection.tsx
│   │   ├── GlossarySection.tsx
│   │   ├── RoadmapSection.tsx
│   │   └── CodeLabQuizSection.tsx
│   ├── TopBar.tsx                    # Thanh điều hướng chọn Domain & Dark/Light mode
│   └── SubNavBar.tsx                 # Thanh chuyển đổi nhanh 7 phân khu
├── data/                             # Dữ liệu học tập & kịch bản mô phỏng
├── App.tsx                           # Điểm điều phối ứng dụng trung tâm
├── index.css                         # Tailwind CSS v4 & theme tokens
└── main.tsx                          # React 19 bootstrap entry
```

---

## 🚀 Hướng Dẫn Cài Đặt & Khởi Chạy (Getting Started)

### 1. Yêu cầu môi trường
* **Node.js**: >= 18.x
* **npm**: >= 9.x

### 2. Cài đặt các gói phụ thuộc
```bash
npm install
```

### 3. Khởi chạy môi trường phát triển (Dev Server)
```bash
npm run dev
```
Ứng dụng sẽ khởi chạy tại: `http://localhost:3000`

### 4. Kiểm tra TypeScript & Đóng gói sản phẩm (Production Build)
```bash
npm run build
```

---

## 🌓 Hỗ Trợ Chế Độ Sáng/Tối (Light & Dark Theme)

* Hệ thống được trang bị cơ chế chuyển đổi giao diện **Light Mode** và **Dark Mode** mượt mà.
* Tự động lưu cấu hình lựa chọn của người dùng vào `localStorage` (`techmaster_theme`) để duy trì trạng thái qua các phiên làm việc.
* Thiết kế đạt chuẩn tương phản cao (High Contrast), tối ưu cho lập trình viên làm việc ban đêm cũng như trình chiếu ban ngày.

---

## 📄 Bản Quyền & Giấy Phép
Dự án được phân phối dưới giấy phép **Apache-2.0 License**.
