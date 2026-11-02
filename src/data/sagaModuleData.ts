/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FullTopicData } from '../types/architecture';

export const sagaTopicData: FullTopicData = {
  id: 'saga',
  name: 'Giao dịch Phân tán Saga & Cơ chế Bù trừ (Saga & Compensations)',
  tagline: 'Đạt được tính nhất quán cuối cùng (Eventual Consistency) giữa các microservice mà không bị nghẽn Two-Phase Commit',
  summary: 'Khám phá cách mẫu thiết kế Saga Pattern điều phối quy trình làm việc đa dịch vụ phân tán thông qua việc commit dữ liệu cục bộ và tự động kích hoạt các giao dịch bù trừ (Compensating Transactions) khi có lỗi xảy ra.',

  nodes: [
    {
      id: 'saga_orchestrator',
      kind: 'orchestrator',
      label: 'Bộ điều phối Saga (Coordinator)',
      sublabel: 'Temporal / Cadence State Machine',
      x: 48,
      y: 18,
      iconName: 'GitMerge',
      status: 'idle',
      memoryData: {
        'state_machine': 'OrderSagaStateMachine',
        'saga_id': 'saga_ord_9012',
        'buoc_hien_tai': 'INIT',
        'nhat_ky_su_kien': '[]',
      },
      stats: [
        { label: 'Sagas Đang chạy', value: '1.420' },
        { label: 'Tỷ lệ Bù trừ', value: '1.8%' },
      ],
    },
    {
      id: 'order_service',
      kind: 'internal_service',
      label: 'Dịch vụ Đơn hàng (Order Service)',
      sublabel: 'Dịch vụ Khởi tạo Giao dịch',
      x: 16,
      y: 52,
      iconName: 'ShoppingBag',
      status: 'idle',
      memoryData: {
        'ma_don_hang': 'ORD-9012',
        'trang_thai_don': 'PENDING (Chờ xử lý)',
        'tong_tien': '8.750.000 đ',
      },
      stats: [
        { label: 'Database', value: 'orders_db' },
        { label: 'Trạng thái', value: 'PENDING' },
      ],
    },
    {
      id: 'inventory_service',
      kind: 'internal_service',
      label: 'Dịch vụ Tồn kho (Inventory Service)',
      sublabel: 'Microservice Giữ chỗ & Khóa hàng',
      x: 48,
      y: 75,
      iconName: 'Boxes',
      status: 'idle',
      memoryData: {
        'san_pham': 'MacBook Pro M4',
        'so_luong_khoa': '0',
        'trang_thai': 'IDLE',
      },
      stats: [
        { label: 'Tồn kho', value: '48 chiếc' },
        { label: 'Thời gian giữ', value: '15 phút' },
      ],
    },
    {
      id: 'payment_service',
      kind: 'internal_service',
      label: 'Dịch vụ Thanh toán (Payment Service)',
      sublabel: 'Cổng kết nối Ngân hàng / Stripe',
      x: 82,
      y: 52,
      iconName: 'CreditCard',
      status: 'idle',
      memoryData: {
        'cong_thanh_toan': 'Stripe Connect / VNPay',
        'idempotency_key': 'chưa có',
        'trang_thai_tien': 'IDLE',
      },
      stats: [
        { label: 'Độ trễ P99', value: '620ms' },
        { label: 'Tỷ lệ lỗi thẻ', value: '3.2%' },
      ],
    },
  ],

  connections: [
    {
      id: 'conn_order_orch',
      from: 'order_service',
      to: 'saga_orchestrator',
      label: 'StartOrderSaga(OrderPayload)',
      protocol: 'Kafka Event',
      bidirectional: true,
    },
    {
      id: 'conn_orch_inv',
      from: 'saga_orchestrator',
      to: 'inventory_service',
      label: 'Lệnh: ReserveStock / ReleaseStock',
      protocol: 'HTTP/2 gRPC',
      bidirectional: true,
    },
    {
      id: 'conn_orch_pay',
      from: 'saga_orchestrator',
      to: 'payment_service',
      label: 'Lệnh: ProcessPayment / RefundPayment',
      protocol: 'HTTP/2 gRPC',
      bidirectional: true,
    },
  ],

  scenarios: [
    {
      id: 'saga_happy_path',
      name: 'Luồng Thành công Trọn vẹn (Happy Path Commit Flow)',
      badge: 'Luồng Commit chuẩn',
      difficulty: 'Cơ bản',
      description: 'Theo dõi từng bước của một giao dịch phân tán đa dịch vụ: Đơn hàng tạo tạm thời -> Khóa giữ hàng trong kho -> Trừ tiền thẻ ngân hàng -> Xác nhận đơn hàng thành công.',
      steps: [
        {
          stepNumber: 1,
          title: 'Bước 1: Dịch vụ Đơn hàng kích hoạt Bộ điều phối Saga',
          description: 'Đơn hàng được lưu vào database với trạng thái PENDING. Dịch vụ Đơn hàng phát sự kiện "OrderCreated" tới Saga Coordinator để bắt đầu quy trình làm việc.',
          activeNodes: ['order_service', 'saga_orchestrator'],
          activeConnections: ['conn_order_orch'],
          packets: [
            {
              id: 'pkt_saga_start',
              from: 'order_service',
              to: 'saga_orchestrator',
              label: 'StartSaga: ORD-9012 ($350)',
              payload: '{"sagaId":"saga_ord_9012","orderId":"ORD-9012","sku":"MBP_M4","amount":35000}',
              type: 'request',
              color: '#8b5cf6',
            },
          ],
          nodeUpdates: {
            order_service: {
              status: 'active',
              memoryData: {
                'trang_thai_don': 'PENDING (Đang chờ Saga hoàn tất)',
              },
            },
            saga_orchestrator: {
              status: 'processing',
              memoryData: {
                'buoc_hien_tai': 'BƯỚC_1_GIỮ_CHỖ_TỒN_KHO',
                'nhat_ky_su_kien': '["ĐƠN_HÀNG_ĐÃ_KHỞI_TẠO"]',
              },
            },
          },
          inspector: {
            title: 'Khởi tạo Bộ điều phối Saga (Saga Coordinator)',
            protocol: 'Saga Event Envelope (Mô hình Orchestration)',
            direction: 'Order Service -> Saga Coordinator',
            rawWireFrame: `{\n  "sagaId": "saga_ord_9012",\n  "correlationId": "corr_8884",\n  "action": "START_ORDER_FLOW",\n  "timestamp": 1742081290\n}`,
            decodedView: `Máy trạng thái (State Machine): ORDER_WORKFLOW\nTrạng thái ban đầu: PENDING\nKế hoạch Bù trừ (Compensating Plan): Đã đăng ký hook rollback cho (Thanh toán, Tồn kho, Đơn hàng).`,
            keyArchitecturalInsight: 'Trong mô hình Orchestration Saga, các dịch vụ không gọi chéo trực tiếp lẫn nhau. Bộ điều phối trung tâm nắm giữ máy trạng thái và kiểm soát nghiêm ngặt thứ tự từng bước.',
          },
        },
        {
          stepNumber: 2,
          title: 'Bước 2: Thực thi Bước 1 - Khóa giữ chỗ tồn kho (Reserve Stock)',
          description: 'Điều phối viên gọi Dịch vụ Tồn kho để giữ 1 sản phẩm. Tồn kho đánh dấu khóa 1 chiếc và COMMIT cục bộ ngay trong database PostgreSQL của mình.',
          activeNodes: ['saga_orchestrator', 'inventory_service'],
          activeConnections: ['conn_orch_inv'],
          packets: [
            {
              id: 'pkt_orch_inv',
              from: 'saga_orchestrator',
              to: 'inventory_service',
              label: 'Lệnh: ReserveStock(MBP_M4, 1)',
              payload: '{"command":"RESERVE_STOCK","sku":"MBP_M4","qty":1}',
              type: 'request',
              color: '#06b6d4',
            },
            {
              id: 'pkt_inv_ack',
              from: 'inventory_service',
              to: 'saga_orchestrator',
              label: 'Phản hồi: Đã khóa hàng (Mã giữ #LK-44)',
              payload: '{"status":"SUCCESS","reservationId":"LK-44"}',
              type: 'response',
              color: '#10b981',
            },
          ],
          nodeUpdates: {
            inventory_service: {
              status: 'success',
              memoryData: {
                'so_luong_khoa': '1 chiếc đã khóa (Mã giữ #LK-44)',
                'trang_thai': 'HÀNG_ĐÃ_GIỮ_CHỖ',
              },
            },
            saga_orchestrator: {
              status: 'processing',
              memoryData: {
                'buoc_hien_tai': 'BƯỚC_2_XỬ_LÝ_THANH_TOÁN',
                'nhat_ky_su_kien': '["ĐƠN_HÀNG_KHỞI_TẠO", "TỒN_KHO_ĐÃ_GIỮ: LK-44"]',
              },
            },
          },
          inspector: {
            title: 'Commit Giao dịch Cục bộ tại Dịch vụ Tồn kho',
            protocol: 'Mô hình Lệnh / Phản hồi qua gRPC',
            direction: 'Coordinator <-> Inventory Service',
            rawWireFrame: `ReserveStockResponse { status: SUCCESS, reservation_id: "LK-44" }`,
            decodedView: `Trạng thái Bước 1: ĐÃ COMMIT CỤC BỘ (COMMITTED LOCALLY)\nLưu ý: Dịch vụ Tồn kho đã commit lệnh giữ hàng vào DB riêng của nó.\nNếu các bước sau bị lỗi, BẮT BUỘC phải chạy một giao dịch bù trừ (Compensating Transaction) để giải phóng mã LK-44!`,
            keyArchitecturalInsight: 'Khác với giao thức Two-Phase Commit (2PC), Saga KHÔNG GIỮ khóa phân tán trên toàn cụm. Từng microservice commit dữ liệu cục bộ ngay lập tức, giúp bảo toàn tính khả dụng (High Availability) của hệ thống.',
          },
        },
        {
          stepNumber: 3,
          title: 'Bước 3: Thực thi Bước 2 - Trừ tiền thẻ ngân hàng (Charge Payment)',
          description: 'Điều phối viên gửi yêu cầu thanh toán kèm mã Idempotency Token tới Dịch vụ Thanh toán. Thẻ tín dụng được trừ tiền thành công.',
          activeNodes: ['saga_orchestrator', 'payment_service'],
          activeConnections: ['conn_orch_pay'],
          packets: [
            {
              id: 'pkt_orch_pay',
              from: 'saga_orchestrator',
              to: 'payment_service',
              label: 'Lệnh: ChargeCard($350, IdempotencyKey)',
              payload: '{"command":"CHARGE","amount":35000,"idempotencyKey":"idem_ord_9012"}',
              type: 'request',
              color: '#06b6d4',
            },
            {
              id: 'pkt_pay_ack',
              from: 'payment_service',
              to: 'saga_orchestrator',
              label: 'Thanh toán Thành công: tx_stripe_9921',
              payload: '{"status":"PAID","chargeId":"ch_9921"}',
              type: 'response',
              color: '#10b981',
            },
          ],
          nodeUpdates: {
            payment_service: {
              status: 'success',
              memoryData: {
                'idempotency_key': 'idem_ord_9012 (Đã lưu)',
                'trang_thai_tien': 'ĐÃ TRỪ TIỀN: 8.750.000 đ',
              },
            },
            saga_orchestrator: {
              status: 'processing',
              memoryData: {
                'buoc_hien_tai': 'BƯỚC_3_XÁC_NHẬN_ĐƠN_HÀNG',
                'nhat_ky_su_kien': '["ĐƠN_HÀNG_KHỞI_TẠO", "TỒN_KHO_ĐÃ_GIỮ", "THANH_TOÁN_THÀNH_CÔNG"]',
              },
            },
          },
          inspector: {
            title: 'Bước Bản lề (Pivot Step) Thành công',
            protocol: 'Xử lý Thanh toán kèm Khóa Idempotency',
            direction: 'Coordinator <-> Payment Service',
            rawWireFrame: `PaymentResponse { status: PAID, charge_id: "ch_9921", tx_ref: "tx_stripe_9921" }`,
            decodedView: `Bước Bản lề (Pivot Step): THÀNH CÔNG!\nĐiểm không thể quay đầu: Một khi tiền đã trừ thành công, Saga cam kết sẽ tiến tới (Commit Forward) đến cùng.`,
            keyArchitecturalInsight: 'Khóa Idempotency Key bảo đảm rằng dù mạng bị ngắt và lệnh trừ tiền bị gửi lại 3 lần, tài khoản người dùng cũng chỉ bị trừ tiền duy nhất 1 lần.',
          },
        },
        {
          stepNumber: 4,
          title: 'Bước 4: Xác nhận Đơn hàng & Hoàn tất Saga',
          description: 'Điều phối viên thông báo cho Dịch vụ Đơn hàng chuyển trạng thái sang CONFIRMED. Toàn bộ chuỗi giao dịch hoàn tất thành công mỹ mãn.',
          activeNodes: ['saga_orchestrator', 'order_service'],
          activeConnections: ['conn_order_orch'],
          packets: [
            {
              id: 'pkt_order_confirm',
              from: 'saga_orchestrator',
              to: 'order_service',
              label: 'ConfirmOrder: ORD-9012 (Thành công)',
              payload: '{"status":"CONFIRMED","orderId":"ORD-9012"}',
              type: 'response',
              color: '#10b981',
            },
          ],
          nodeUpdates: {
            order_service: {
              status: 'success',
              memoryData: {
                'trang_thai_don': 'CONFIRMED (Thành công trọn vẹn)',
              },
            },
            saga_orchestrator: {
              status: 'idle',
              memoryData: {
                'buoc_hien_tai': 'COMPLETED',
                'nhat_ky_su_kien': '["HOÀN_TẤT_TRỌN_VẸN"]',
              },
            },
          },
          inspector: {
            title: 'Giao dịch Phân tán Hoàn tất Thành công',
            protocol: 'Saga Terminal State (COMPLETED)',
            direction: 'Coordinator -> Order Service',
            rawWireFrame: `SagaResult { state: COMPLETED, durationMs: 412, compensationsNeeded: false }`,
            decodedView: `Trạng thái cuối cùng của hệ thống:\n- Đơn hàng: CONFIRMED\n- Tồn kho: Đã trừ 1 sản phẩm chính thức\n- Thanh toán: Đã hạch toán thành công\nKết quả: Đạt tính nhất quán 100% giữa 3 database riêng biệt!`,
            keyArchitecturalInsight: 'Bằng cách xâu chuỗi các commit cục bộ độc lập, hệ thống đạt tốc độ xử lý hàng chục ngàn đơn/giây mà không bao giờ bị khóa chết bảng dữ liệu (Deadlock).',
          },
        },
      ],
    },
    {
      id: 'saga_compensation_flow',
      name: 'Luồng Xử lý Lỗi & Kích hoạt Bù trừ (Failure & Compensation Rollback)',
      badge: 'Bù trừ lỗi (Rollback)',
      difficulty: 'Tình huống Senior',
      description: 'Chứng kiến điều xảy ra khi bước Thanh toán bị từ chối: Điều phối viên tự động kích hoạt giao dịch bù trừ (Compensating Transaction) giải phóng tồn kho theo thứ tự ngược lại.',
      steps: [
        {
          stepNumber: 1,
          title: 'Bước 1: Tồn kho đã giữ thành công (Bước T1 Commit)',
          description: 'Hàng đã được giữ thành công trong kho (Mã LK-99). Dịch vụ Tồn kho đã ghi nhận vào DB của mình.',
          activeNodes: ['saga_orchestrator', 'inventory_service'],
          activeConnections: ['conn_orch_inv'],
          packets: [
            {
              id: 'pkt_fail_inv_hold',
              from: 'inventory_service',
              to: 'saga_orchestrator',
              label: 'Stock Reserved: LK-99',
              payload: '{"status":"SUCCESS","reservationId":"LK-99"}',
              type: 'response',
              color: '#10b981',
            },
          ],
          nodeUpdates: {
            inventory_service: {
              status: 'success',
              memoryData: {
                'so_luong_khoa': '1 chiếc đã khóa (Mã giữ #LK-99)',
              },
            },
          },
          inspector: {
            title: 'Bước T1 Đã Commit vào Database Tồn kho',
            protocol: 'Commit cục bộ',
            direction: 'Inventory Service -> Coordinator',
            rawWireFrame: `ReservationConfirmed { ref: "LK-99", expires: "+15m" }`,
            decodedView: `Lưu ý nghiệp vụ: Hàng đã bị khóa giữ chỗ trong kho. Nếu quy trình dừng ở đây, hàng sẽ bị giam oan uổng.`,
            keyArchitecturalInsight: 'Vì T1 đã commit, nếu bước tiếp theo gặp sự cố thì hệ thống KHÔNG THỂ dùng lệnh ROLLBACK của database. Bắt buộc phải có một hàm đảo ngược nghiệp vụ tương ứng.',
          },
        },
        {
          stepNumber: 2,
          title: 'Bước 2: Bước T2 - Thẻ thanh toán bị Ngân hàng TỪ CHỐI (402)',
          description: 'Cổng thanh toán báo lỗi: Số dư không đủ hoặc thẻ bị khóa. Bước T2 thất bại nghiêm trọng!',
          activeNodes: ['saga_orchestrator', 'payment_service'],
          activeConnections: ['conn_orch_pay'],
          packets: [
            {
              id: 'pkt_fail_charge',
              from: 'payment_service',
              to: 'saga_orchestrator',
              label: 'Thanh toán Thất bại: CARD_DECLINED (Mã lỗi 402)',
              payload: '{"status":"FAILED","error":"CARD_DECLINED","code":402}',
              type: 'error',
              color: '#ef4444',
            },
          ],
          nodeUpdates: {
            payment_service: {
              status: 'failed',
              memoryData: {
                'trang_thai_tien': 'THẤT BẠI: Thẻ bị từ chối (402)',
              },
            },
            saga_orchestrator: {
              status: 'invalidated',
              memoryData: {
                'buoc_hien_tai': 'KÍCH_HOẠT_BÙ_TRỪ_ROLLBACK',
                'nhat_ky_su_kien': '["TỒN_KHO_ĐÃ_GIỮ", "THANH_TOÁN_THẤT_BẠI_402"]',
              },
            },
          },
          inspector: {
            title: 'Bước T2 Thất bại & Kích hoạt Cơ chế Bù trừ',
            protocol: 'Sự cố Giao dịch Phân tán (Transaction Abort)',
            direction: 'Payment Service -> Coordinator',
            rawWireFrame: `PaymentResult { error: "CARD_DECLINED", code: 402 }`,
            decodedView: `Thời khắc quyết định kiến trúc:\n- Thanh toán đã thất bại.\n- NHƯNG kho đã lỡ khóa 1 chiếc máy tính!\n- Giải pháp: Điều phối viên lập tức kích hoạt Giao dịch Bù trừ C1 (Compensating Transaction) theo thứ tự ngược lại.`,
            keyArchitecturalInsight: 'Một chuỗi Saga không thể hủy ngang bằng rollback đơn giản. Nó phải thực thi các bước bù trừ nghiệp vụ (C_n-1, C_n-2, ... C_1) tiến về phía trước theo thứ tự ngược lại.',
          },
        },
        {
          stepNumber: 3,
          title: 'Bước 3: Điều phối viên kích hoạt Giao dịch Bù trừ (C1)',
          description: 'Điều phối viên gọi sang Dịch vụ Tồn kho: "Giải phóng mã hàng LK-99". Dịch vụ Tồn kho cộng lại 1 chiếc vào kho sẵn bán.',
          activeNodes: ['saga_orchestrator', 'inventory_service'],
          activeConnections: ['conn_orch_inv'],
          packets: [
            {
              id: 'pkt_compensate',
              from: 'saga_orchestrator',
              to: 'inventory_service',
              label: 'BÙ TRỪ (C1): Giải phóng tồn kho LK-99',
              payload: '{"command":"RELEASE_STOCK","reservationId":"LK-99"}',
              type: 'compensate',
              color: '#f59e0b',
            },
          ],
          nodeUpdates: {
            inventory_service: {
              status: 'invalidated',
              memoryData: {
                'so_luong_khoa': '0 (Đã mở khóa LK-99)',
                'trang_thai': 'ĐÃ HOÀN LẠI TỒN KHO BAN ĐẦU',
              },
            },
            saga_orchestrator: {
              status: 'processing',
              memoryData: {
                'buoc_hien_tai': 'HOÀN_TẤT_BÙ_TRỪ',
                'nhat_ky_su_kien': '["THANH_TOÁN_LỖI", "BÙ_TRỪ_TỒN_KHO_THÀNH_CÔNG"]',
              },
            },
          },
          inspector: {
            title: 'Thực thi Giao dịch Bù trừ (Compensating Transaction C1)',
            protocol: 'Saga Compensating Hook',
            direction: 'Coordinator -> Inventory Service',
            rawWireFrame: `CompensateCommand { action: "RELEASE_RESERVATION", ref: "LK-99" }`,
            decodedView: `Hành động Bù trừ hoàn tất:\n- Mã giữ chỗ LK-99 đã được giải phóng.\n- Số lượng tồn kho sẵn bán đã quay về trạng thái ban đầu.\n- Dữ liệu trong database sạch sẽ, không bị treo hàng.`,
            keyArchitecturalInsight: 'Quy tắc vàng: Giao dịch bù trừ TUYỆT ĐỐI KHÔNG ĐƯỢC PHÉP THẤT BẠI. Nếu gặp lỗi mạng tạm thời, điều phối viên sẽ retry liên tục có dãn cách cho đến khi thành công hoặc phát cảnh báo trực ban khẩn cấp.',
          },
        },
        {
          stepNumber: 4,
          title: 'Bước 4: Đánh dấu Đơn hàng ĐÃ HỦY (Đạt Tính nhất quán cuối cùng)',
          description: 'Điều phối viên thông báo cho Dịch vụ Đơn hàng biết giao dịch đã hủy. Trạng thái đơn đổi sang CANCELLED_PAYMENT_DECLINED.',
          activeNodes: ['saga_orchestrator', 'order_service'],
          activeConnections: ['conn_order_orch'],
          packets: [
            {
              id: 'pkt_order_cancel',
              from: 'saga_orchestrator',
              to: 'order_service',
              label: 'SagaAborted: CANCELLED_PAYMENT_DECLINED',
              payload: '{"status":"ABORTED","orderStatus":"CANCELLED_PAYMENT_DECLINED"}',
              type: 'error',
              color: '#ef4444',
            },
          ],
          nodeUpdates: {
            order_service: {
              status: 'failed',
              memoryData: {
                'trang_thai_don': 'CANCELLED (Thẻ thanh toán bị từ chối)',
              },
            },
            saga_orchestrator: {
              status: 'idle',
              memoryData: {
                'ket_luan_cuoi': 'BÙ TRỪ HOÀN TẤT - HỆ THỐNG NHẤT QUÁN',
              },
            },
          },
          inspector: {
            title: 'Hủy bỏ Saga Thành công & Khôi phục Tính nhất quán',
            protocol: 'Saga Terminal State (ABORTED)',
            direction: 'Coordinator -> Order Service',
            rawWireFrame: `SagaResult { state: ABORTED, compensations: ["C_INVENTORY_RELEASED"] }`,
            decodedView: `Trạng thái phân tán cuối cùng:\n- Đơn hàng: ĐÃ HỦY (CANCELLED)\n- Tiền người dùng: Không bị trừ (0 đ)\n- Tồn kho: Đã khôi phục nguyên vẹn\nKết quả: Nhất quán 100% mà không cần đến khóa phân tán 2PC!`,
            keyArchitecturalInsight: 'Hệ thống bảo toàn tính nhất quán nghiệp vụ giữa các database độc lập mà không cần bất kỳ khóa ACID phân tán nặng nề nào.',
          },
        },
      ],
    },
  ],

  evolution: {
    coreProblemStatement: 'Trong kiến trúc microservices phân tách, mỗi dịch vụ sở hữu cơ sở dữ liệu riêng biệt. Một nghiệp vụ trọn vẹn (như Đặt hàng + Trừ tiền + Giảm tồn kho) không thể dùng lệnh SQL BEGIN / COMMIT truyền thống để bao bọc nhiều database mà không gây ra thảm họa khóa phân tán kéo dài và làm tê liệt hệ thống.',
    historicalPainPoints: [
      {
        era: '1985 - 2005',
        technology: 'Giao dịch ACID trên Database Đơn khối (Monolithic Database)',
        criticalLimitation: 'Mọi dữ liệu nằm chung trong 1 máy chủ Oracle hoặc PostgreSQL. Cơ chế ACID bảo đảm tuyệt đối tính Nguyên tử, Nhất quán, Cô lập và Bền vững, nhưng cả công ty bị trói chặt vào một cụm database duy nhất không thể mở rộng quy mô.',
      },
      {
        era: '2000 - 2012',
        technology: 'Giao thức Two-Phase Commit (2PC / XA Protocol)',
        criticalLimitation: 'Bộ điều phối gửi yêu cầu "Chuẩn bị" (Prepare), các bên khóa dòng dữ liệu, điều phối viên gửi "Commit". Nếu điều phối viên bị sập hoặc mạng bị chập chờn ở pha 2, toàn bộ bảng dữ liệu của các bên sẽ bị khóa cứng vô thời hạn (blocking protocol), làm tê liệt toàn bộ hệ thống.',
      },
      {
        era: '2012 - 2018',
        technology: 'Choreography Saga tự do (Spaghetti Events)',
        criticalLimitation: 'Các dịch vụ tự do bắn sự kiện Kafka chéo cho nhau. Rất khó truy vết xem ai gọi ai, dễ tạo thành bão sự kiện lặp vòng (cyclic event storms); khi một bước bị lỗi, không có ai đứng ra theo dõi và kích hoạt các bước bù trừ tương ứng.',
      },
      {
        era: '2018 - Nay',
        technology: 'Mô hình Saga Orchestration kết hợp Transactional Outbox',
        criticalLimitation: 'Chuẩn mực hiện đại: Mỗi dịch vụ commit dữ liệu cục bộ ngay lập tức (không chặn). Một Workflow Engine chuyên dụng (như Temporal/Cadence) quản lý máy trạng thái và tự động gọi các giao dịch bù trừ theo thứ tự ngược lại nếu có lỗi.',
      },
    ],
    whyItMattersNow: 'Cho phép xử lý thanh toán thương mại điện tử, chuyển tiền ngân hàng và đặt xe công nghệ trên các database hoàn toàn độc lập với tính sẵn sàng cực cao và không bao giờ bị Deadlock.',
    comparisonMatrix: {
      dimensions: [
        'Mức độ Cô lập (Isolation)',
        'Tính sẵn sàng của hệ thống',
        'Hiệu năng & Thông lượng',
        'Khả năng phục hồi sự cố',
        'Độ phức tạp triển khai',
      ],
      solutions: [
        {
          name: 'ACID trên 1 Database',
          values: ['ACID toàn phần (Cô lập tuyệt đối)', 'Thấp (Điểm chết duy nhất - SPoF)', 'Bị giới hạn trong 1 server', 'Tự động ROLLBACK', 'Rất đơn giản'],
          verdict: 'Rất tốt cho các dự án Monolith nhỏ gọn, bất khả thi cho microservices phân tán.',
        },
        {
          name: 'Two-Phase Commit (2PC)',
          values: ['Cô lập phân tán nghiêm ngặt', 'Cực kỳ mong manh (Dễ nghẽn do khóa)', 'Rất kém (Chờ đợi khóa phân tán)', 'Phụ thuộc hoàn toàn vào Coordinator', 'Rất cao'],
          verdict: 'Đã bị loại bỏ trong hầu hết các hệ thống cloud quy mô lớn do nguy cơ sập dây chuyền.',
        },
        {
          name: 'Choreography Saga (Sự kiện tự do)',
          values: ['ACD (Không cô lập, Nhất quán cuối)', 'Cao (Phân tán qua Kafka)', 'Rất cao', 'Chuỗi sự kiện rollback phức tạp', 'Cao (Khó debug truy vết)'],
          verdict: 'Phù hợp cho quy trình ngắn 2-3 bước; dễ thoái hóa thành "mạng nhện" với luồng phức tạp.',
        },
        {
          name: 'Orchestration Saga (Điều phối trung tâm)',
          isRecommended: true,
          values: ['ACD (Không cô lập, Nhất quán cuối)', 'Cao (Commit cục bộ không chặn)', 'Thông lượng cực lớn', 'Bù trừ tự động theo State Machine', 'Vừa phải (Dễ kiểm toán, giám sát)'],
          verdict: 'Tiêu chuẩn ngành cho các quy trình nghiệp vụ giao dịch phân tán phức tạp nhiều bước.',
        },
      ],
    },
  },

  caseStudies: [
    {
      id: 'grab_ride_checkout',
      title: 'Grab / Uber: Đặt xe, Tạm giữ tiền cước & Hoàn tiền khi hủy chuyến',
      companyOrDomain: 'Gọi xe công nghệ & Logistics thời gian thực',
      scaleMetric: '25.000 lượt đặt xe đồng thời mỗi phút trên 8 microservices',
      problem: 'Quy trình đặt một cuốc xe liên quan tới 4 dịch vụ: Hành khách (tạo cuốc), Ví điện tử (tạm giữ tiền cước), Điều phối tài xế (khóa tài xế) và Khuyến mãi (áp mã giảm giá). Tình trạng khách hủy chuyến hoặc tài xế từ chối cuốc thường xuyên xảy ra, dẫn đến sai lệch số dư tiền khi chỉ dùng hàng đợi tin nhắn thông thường.',
      architecturalSolution: 'Triển khai mô hình Orchestration Saga sử dụng Temporal. Khi khách bấm đặt xe, bộ điều phối thực hiện Bước 1 (Tạm giữ tiền cước). Nếu sau 45 giây không tìm được tài xế (thất bại), bộ điều phối tự động kích hoạt Giao dịch Bù trừ C1 ("Hủy tạm giữ cước") và C0 ("Hủy đơn đặt xe").',
      beforeAfterMetrics: [
        { metric: 'Khiếu nại sai lệch tiền ví của khách hàng', before: '1.420 vụ / tháng', after: '3 vụ / tháng (-99.8%)' },
        { metric: 'Độ trễ P99 giải quyết trạng thái cuốc xe', before: '14.000ms', after: '620ms (-95.5%)' },
        { metric: 'Tỷ lệ tài xế bị kẹt khóa ảo (Orphaned Locks)', before: '4.2%', after: '0.00% (Bù trừ triệt để)' },
      ],
      keyLessonsLearned: [
        'Sử dụng Khóa Ngữ nghĩa (Semantic Locking): Tiền trong ví hành khách chỉ chuyển sang trạng thái "TẠM GIỮ" chứ chưa trừ hẳn, giúp việc hoàn trả diễn ra ngay lập tức mà không tốn phí cổng thanh toán.',
        'Mọi giao dịch bù trừ phải có tính Idempotent; việc gọi lệnh Hủy tạm giữ nhiều lần không bao giờ được phép cộng tiền thừa cho khách.',
      ],
    },
    {
      id: 'travel_aggregator_bundle',
      title: 'Booking.com / Expedia: Đặt gói Combo Vé máy bay + Khách sạn + Thuê xe',
      companyOrDomain: 'Tổng hợp Du lịch & Khách sạn trực tuyến',
      scaleMetric: 'Tích hợp API bất đồng bộ với hàng trăm đối tác hàng không & khách sạn bên ngoài',
      problem: 'Khách hàng đặt gói combo Vé máy bay + Khách sạn. API của khách sạn phản hồi xác nhận sau 300ms, nhưng hệ thống vé máy bay của hãng hàng không mất tới 12 giây rồi mới báo "HẾT VÉ". Lúc này phòng khách sạn đã lỡ đặt và chính sách ghi rõ không được hoàn tiền.',
      architecturalSolution: 'Thiết kế Saga với Bước Bản lề (Pivot Step). Đặt phòng khách sạn được xếp là Bước có thể Bù trừ (kèm điều kiện hủy phòng miễn phí). Đặt vé máy bay được chỉ định là "Bước Bản lề" (điểm không thể quay đầu). Nếu bước bản lề thất bại, Saga sẽ tự động gọi API khách sạn để hủy phòng mà không mất phí.',
      beforeAfterMetrics: [
        { metric: 'Số ca sự cố phải chuyển cho nhân viên xử lý thủ công', before: '8.4% tổng số đơn', after: '0.15% (-98.2%)' },
        { metric: 'Khoản tiền đền bù đối tác do đặt lệch gói', before: '$120.000 / quý', after: '$1.200 / quý (-99%)' },
        { metric: 'Tỷ lệ hệ thống tự động phục hồi lỗi thành công', before: '32%', after: '99.4%' },
      ],
      keyLessonsLearned: [
        'Xác định rõ Bước Bản lề (Pivot Step): Bước nào khó đảo ngược nhất hoặc tốn kém nhất thì đặt làm Pivot Step; mọi bước đứng trước nó bắt buộc phải có hàm bù trừ hủy bỏ.',
        'Luôn thiết kế cơ chế chuyển giao cho con người (Human-in-the-loop): Nếu một API bên thứ ba bị lỗi bù trừ quá 5 lần, tự động bắn cảnh báo lên màn hình ban vận hành can thiệp thủ công.',
      ],
    },
  ],

  glossary: [
    {
      id: 'saga_pattern_def',
      term: 'Mẫu thiết kế Saga (Saga Pattern)',
      category: 'Pattern',
      shortDefinition: 'Mẫu kiến trúc quản lý các giao dịch phân tán dưới dạng một chuỗi các giao dịch cục bộ độc lập trên từng database.',
      deepExplanation: 'Được đề xuất lần đầu vào năm 1987 bởi Hector Garcia-Molina, Saga chia nhỏ một giao dịch kéo dài thành các bước T1, T2, ... Tn. Mỗi bước commit dữ liệu tại database của mình. Nếu bước Tk thất bại, các giao dịch bù trừ Ck-1, ... C1 sẽ được kích hoạt theo thứ tự ngược lại để xóa bỏ tác động nghiệp vụ.',
      commonPitfall: 'Lầm tưởng Saga mang lại tính Cô lập (Isolation) của chuẩn ACID. Các trạng thái trung gian HOÀN TOÀN có thể bị nhìn thấy bởi các câu truy vấn từ người dùng khác (có thể xảy ra hiện tượng Đọc bẩn - Dirty Reads).',
      codeSnippet: `T1 (Khóa tồn kho) -> T2 (Trừ tiền thẻ) -> Lỗi! -> C1 (Giải phóng tồn kho)`,
    },
    {
      id: 'compensating_tx',
      term: 'Giao dịch Bù trừ (Compensating Transaction - C_i)',
      category: 'Pattern',
      shortDefinition: 'Một giao dịch commit mới tiến về phía trước nhằm đảo ngược kết quả nghiệp vụ của một giao dịch đã commit trước đó.',
      deepExplanation: 'Vì bước T_i đã commit thành công vào database riêng của nó, việc chạy lệnh SQL ROLLBACK là hoàn toàn bất khả thi. Giao dịch bù trừ sẽ thực hiện một lệnh commit MỚI (ví dụ: tạo bản ghi hoàn tiền REFUND hoặc nhả số ghế đã khóa) để cân bằng sổ cái nghiệp vụ.',
      commonPitfall: 'Dùng lệnh SQL DELETE bản ghi để làm giao dịch bù trừ; việc này sẽ xóa sạch vết lịch sử kiểm toán (Audit Trail) và làm gãy liên kết khóa ngoại của các dịch vụ khác.',
    },
    {
      id: 'pivot_step',
      term: 'Bước Bản lề (Pivot Step)',
      category: 'Pattern',
      shortDefinition: 'Điểm nút không thể quay đầu trong một chuỗi Saga. Nếu bước này thành công, Saga bắt buộc phải chạy tiếp tới cùng; nếu thất bại, Saga sẽ rollback ngược lại.',
      deepExplanation: 'Mọi bước diễn ra trước Pivot Step bắt buộc phải là bước có thể bù trừ (Compensable). Bản thân Pivot Step không thể bù trừ được. Mọi bước diễn ra sau Pivot Step bắt buộc phải là bước có thể thử lại (Retriable) cho đến khi thành công.',
      commonPitfall: 'Đặt một thao tác không thể đảo ngược (như gửi thư chuyển phát bưu điện thực tế hoặc chuyển khoản tiền quốc tế một chiều) vào vị trí đứng trước Pivot Step.',
    },
    {
      id: 'transactional_outbox',
      term: 'Mô hình Transactional Outbox',
      category: 'Pattern',
      shortDefinition: 'Mẫu thiết kế bảo đảm việc ghi dữ liệu vào database và phát tán sự kiện (event) lên Kafka diễn ra đồng thời một cách nguyên tử.',
      deepExplanation: 'Thay vì vừa ghi DB vừa gọi Kafka trong code ứng dụng (rất dễ mất tin nếu server sập giữa 2 dòng code), sự kiện được ghi vào bảng "outbox" trong CÙNG một transaction SQL với dữ liệu chính. Một tiến trình riêng (như Debezium đọc WAL log) sẽ đảm nhận việc đẩy tin từ bảng outbox sang Kafka.',
      commonPitfall: 'Ghi DB xong rồi mới gọi lệnh bắn Kafka ở dòng tiếp theo: nếu ứng dụng bị crash hoặc mất mạng đúng lúc ở giữa, sự kiện bị mất vĩnh viễn và các dịch vụ khác không bao giờ nhận được tin.',
    },
    {
      id: 'semantic_lock',
      term: 'Khóa Ngữ nghĩa (Semantic Lock)',
      category: 'Pattern',
      shortDefinition: 'Một cờ trạng thái ở tầng nghiệp vụ ứng dụng cho biết bản ghi đang nằm trong một chuỗi giao dịch Saga chưa hoàn tất.',
      deepExplanation: 'Vì Saga không có khóa ở tầng database, người dùng khác có thể đọc hoặc sửa đè lên bản ghi. Khóa ngữ nghĩa đặt cờ ví dụ status="PENDING_PAYMENT" để các giao dịch song song khác biết đường từ chối hoặc chờ cho đến khi giao dịch hiện tại dàn xếp xong.',
      commonPitfall: 'Quên cài đặt thời gian sống (TTL) cho Khóa ngữ nghĩa: nếu bộ điều phối bị sập, bản ghi có thể bị treo vĩnh viễn ở trạng thái PENDING.',
    },
  ],

  roadmap: [
    {
      levelNumber: 1,
      levelName: 'Level 1: Nền tảng - Tính nhất quán Phân tán & Khóa Idempotency',
      targetRole: 'Junior / Mid-Level Backend Engineer',
      badge: 'Level 1',
      objectives: [
        'Hiểu rõ lý do tại sao một giao dịch ACID đơn lẻ không thể bao bọc nhiều database của các microservice.',
        'Cài đặt Khóa Idempotency Key để ngăn chặn việc xử lý trùng lặp dữ liệu khi mạng bị retry.',
        'Phân biệt rạch ròi giữa Nhất quán Cuối cùng (Eventual Consistency) và Nhất quán Mạnh (Strong Consistency).',
      ],
      interviewChallenge: {
        question: 'Tại sao mọi giao dịch bù trừ (Compensating Transaction) trong một chuỗi Saga bắt buộc phải có tính Idempotent tuyệt đối?',
        seniorAnswerKey: 'Vì sự cố chập chờn mạng hoặc việc restart lại bộ điều phối có thể khiến lệnh bù trừ (ví dụ: "Nhả hàng giữ chỗ" hoặc "Hoàn tiền") bị gửi lặp lại nhiều lần. Nếu không có tính Idempotent, hệ thống có thể hoàn tiền 2 lần hoặc nhả kho thừa số lượng, gây thất thoát tài chính trực tiếp.',
      },
    },
    {
      levelNumber: 2,
      levelName: 'Level 2: Thực chiến Production - So sánh Choreography vs. Orchestration',
      targetRole: 'Senior Backend Engineer',
      badge: 'Level 2',
      objectives: [
        'Xây dựng luồng Choreography Saga thông qua mô hình Pub/Sub sự kiện trên Kafka / RabbitMQ.',
        'Xây dựng luồng Orchestration Saga sử dụng máy trạng thái (Temporal, Cadence hoặc AWS Step Functions).',
        'Xử lý việc phát hiện timeout và cơ chế thử lại có dãn cách số mũ (Exponential Backoff).',
      ],
      interviewChallenge: {
        question: 'Trong trường hợp nào bạn nên chọn mô hình Orchestration thay vì Choreography cho một chuỗi Saga?',
        seniorAnswerKey: 'Nên chọn Orchestration khi quy trình nghiệp vụ có từ 3-4 bước trở lên, đòi hỏi khả năng kiểm toán chặt chẽ, có nhiều nhánh rẽ khi xảy ra lỗi, hoặc khi đội ngũ vận hành cần quan sát trực quan tiến trình trên UI. Choreography chỉ thực sự phù hợp với các quy trình cực kỳ ngắn (2 bước) nơi tính độc lập lỏng lẻo quan trọng hơn khả năng quan sát.',
      },
    },
    {
      levelNumber: 3,
      levelName: 'Level 3: Chịu tải cao - Pivot Steps & Transactional Outbox Pattern',
      targetRole: 'Lead / Staff Architect',
      badge: 'Level 3',
      objectives: [
        'Thiết kế quy trình có sự phân định rành mạch giữa Bước Bản lề (Pivot Step) và các bước có thể thử lại.',
        'Triệt tiêu hoàn toàn lỗi ghi kép (Dual-Write Hazard) bằng mô hình Transactional Outbox kết hợp Debezium CDC.',
        'Áp dụng Khóa Ngữ nghĩa (Semantic Locks) để hóa giải vấn đề Đọc bẩn (Dirty Reads) trong lúc Saga đang chạy.',
      ],
      interviewChallenge: {
        question: 'Mô hình Transactional Outbox Pattern giải quyết bài toán "Lỗi ghi kép" (Dual-Write Problem) như thế nào?',
        seniorAnswerKey: 'Nếu ứng dụng ghi vào PostgreSQL rồi mới gọi API bắn tin sang Kafka, nếu bị crash ở giữa thì hệ thống sẽ bị lệch pha vĩnh viễn. Mô hình Outbox giải quyết việc này bằng cách lưu sự kiện vào một bảng outbox trong CÙNG một transaction SQL của database. Một tiến trình đọc log ghi trước (Write-Ahead Log) độc lập sẽ quét bảng này và bắn sang Kafka với cam kết phân phát ít nhất một lần (At-least-once).',
      },
    },
    {
      levelNumber: 4,
      levelName: 'Level 4: Kiến trúc sư Principal - Khôi phục Thảm họa & Đối soát DLQ',
      targetRole: 'Principal Systems Architect',
      badge: 'Level 4',
      objectives: [
        'Thiết kế các tác vụ đối soát dữ liệu tự động (Reconciliation Jobs) và đường ống tự động phát lại hàng đợi chết (DLQ Replay).',
        'Kiểm toán các dị thường cô lập (Dirty Reads, Non-Repeatable Reads, Lost Updates) trong các hệ thống Saga lưu lượng cao.',
        'Xây dựng quy trình xử lý ngoại lệ có sự tham gia của con người (Human-in-the-loop) khi xảy ra sự cố bù trừ không thể tự khắc phục.',
      ],
      interviewChallenge: {
        question: 'Điều gì xảy ra nếu một Giao dịch Bù trừ (Compensating Transaction) gặp lỗi nghiêm trọng (Fatal Bug) và văng ngoại lệ không thể xử lý?',
        seniorAnswerKey: 'Giao dịch bù trừ tuyệt đối không được phép thất bại vĩnh viễn. Bộ điều phối phải tiếp tục retry có dãn cách số mũ. Nếu đã cạn kiệt số lần retry (do lỗi bug trong mã nguồn), Saga sẽ chuyển sang trạng thái FAILED_CRITICAL, tạm dừng quy trình, đóng băng toàn bộ nhật ký trạng thái và kích hoạt chuông cảnh báo PagerDuty khẩn cấp để kỹ sư can thiệp sửa đổi dữ liệu.',
      },
    },
  ],

  codeLab: [
    {
      id: 'ts_saga_coordinator',
      title: 'Máy trạng thái Điều phối Saga bằng TypeScript (Orchestration Engine)',
      language: 'typescript',
      filename: 'saga-orchestrator.ts',
      description: 'Bộ điều phối tổng quát thực thi các bước tiến về phía trước và tự động kích hoạt bù trừ theo thứ tự ngược lại khi gặp lỗi.',
      code: `export interface SagaStep<TContext> {
  name: string;
  execute: (ctx: TContext) => Promise<void>;
  compensate: (ctx: TContext) => Promise<void>;
}

export class SagaOrchestrator<TContext> {
  private executedSteps: SagaStep<TContext>[] = [];

  constructor(private steps: SagaStep<TContext>[]) {}

  async run(ctx: TContext): Promise<{ success: boolean; error?: string }> {
    this.executedSteps = [];

    for (const step of this.steps) {
      try {
        console.log(\`[Saga] Đang thực thi bước: \${step.name}\`);
        await step.execute(ctx);
        this.executedSteps.push(step);
      } catch (err: any) {
        console.error(\`[Saga] Bước thất bại: \${step.name}. Lỗi: \${err.message}\`);
        await this.rollback(ctx);
        return { success: false, error: err.message };
      }
    }

    console.log('[Saga] Toàn bộ các bước đã commit thành công.');
    return { success: true };
  }

  private async rollback(ctx: TContext): Promise<void> {
    console.warn('[Saga] Bắt đầu kích hoạt các Giao dịch Bù trừ theo thứ tự ngược lại...');
    // Đảo ngược thứ tự: C_n, C_n-1, ... C_1
    const rollbacks = [...this.executedSteps].reverse();

    for (const step of rollbacks) {
      try {
        console.log(\`[Saga Bù trừ] Đang hoàn tác: \${step.name}\`);
        await step.compensate(ctx);
      } catch (compensationError) {
        // Cực kỳ nguy cấp: Lệnh bù trừ phải được retry hoặc báo động cho người vận hành
        console.error(\`[NGUY CẤP] Bù trừ thất bại cho bước \${step.name}\`, compensationError);
      }
    }
    console.log('[Saga] Quá trình bù trừ hoàn tất. Tính nhất quán được bảo toàn.');
  }
}`,
    },
    {
      id: 'outbox_sql_pattern',
      title: 'Mẫu Transactional Outbox trên PostgreSQL & SQL Transaction',
      language: 'sql',
      filename: 'outbox_schema.sql',
      description: 'Tạo đơn hàng và lưu sự kiện vào bảng Outbox một cách nguyên tử trong cùng 1 transaction PostgreSQL.',
      code: `-- 1. Cấu trúc bảng cho Transactional Outbox
CREATE TABLE orders (
    id UUID PRIMARY KEY,
    customer_id VARCHAR(64) NOT NULL,
    amount_cents BIGINT NOT NULL,
    status VARCHAR(32) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE outbox_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aggregate_type VARCHAR(64) NOT NULL,
    aggregate_id VARCHAR(64) NOT NULL,
    event_type VARCHAR(64) NOT NULL,
    payload JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Tạo đơn hàng và ghi Outbox đồng thời trong CÙNG 1 Transaction
BEGIN;

INSERT INTO orders (id, customer_id, amount_cents, status)
VALUES ('9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d', 'cust_42', 35000, 'PENDING');

-- Sự kiện được ghi vào Outbox trong cùng 1 ACID transaction!
INSERT INTO outbox_events (aggregate_type, aggregate_id, event_type, payload)
VALUES (
    'Order',
    '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
    'OrderCreated',
    '{"orderId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d", "amount": 35000, "sku": "MBP_M4"}'
);

COMMIT;
-- Kết quả: Triệt tiêu 100% rủi ro tạo đơn mà không phát được sự kiện ra ngoài!`,
    },
  ],

  quizzes: [
    {
      id: 'quiz_saga_1',
      question: 'Sự khác biệt căn bản nhất giữa một Giao dịch Bù trừ (Compensating Transaction) trong Saga và câu lệnh SQL ROLLBACK là gì?',
      scenarioContext: 'Một kỹ sư thắc mắc tại sao không thể đơn giản gọi hàm DB.Rollback() khi cuộc gọi API trừ tiền sang Stripe bị thất bại.',
      options: [
        {
          id: 'opt_1',
          text: 'Lệnh SQL ROLLBACK hủy bỏ một transaction chưa commit trong 1 database duy nhất; còn giao dịch bù trừ Saga là một lệnh COMMIT MỚI tiến về phía trước nhằm đảo ngược kết quả của một transaction ĐÃ COMMIT từ trước ở một database khác.',
          isCorrect: true,
          explanation: 'Chính xác! Trong mô hình Saga, mỗi microservice commit transaction của mình ngay lập tức để tránh giữ khóa phân tán. Vì dữ liệu đã được ghi vĩnh viễn vào database, bạn không thể ROLLBACK được nữa. Bắt buộc phải thực thi một giao dịch nghiệp vụ mới (ví dụ: tạo bản ghi hoàn tiền hoặc nhả hàng đã giữ) để đưa trạng thái hệ thống trở về cân bằng.',
        },
        {
          id: 'opt_2',
          text: 'Giao dịch bù trừ chỉ hoạt động được nếu toàn bộ các microservice đều chạy trên cơ sở dữ liệu SQLite.',
          isCorrect: false,
          explanation: 'Sai. Saga hoàn toàn độc lập với loại database và hoạt động tốt trên PostgreSQL, Oracle, MongoDB, MySQL, v.v.',
        },
        {
          id: 'opt_3',
          text: 'Lệnh SQL ROLLBACK bắt buộc phải có kết nối WebSockets thì mới hoạt động được.',
          isCorrect: false,
          explanation: 'Sai. SQL ROLLBACK là câu lệnh quản trị transaction tiêu chuẩn của các hệ quản trị cơ sở dữ liệu quan hệ.',
        },
      ],
    },
    {
      id: 'quiz_saga_2',
      question: 'Tại sao mẫu thiết kế Saga KHÔNG bảo đảm được chữ "I" (Tính Cô lập - Isolation) trong chuẩn ACID, và các hệ thống thực tế khắc phục điều này như thế nào?',
      scenarioContext: 'Trong lúc một chuỗi Order Saga đang chạy ở trạng thái PENDING, một người dùng khác thực hiện truy vấn xem số lượng tồn kho của sản phẩm.',
      options: [
        {
          id: 'opt_1',
          text: 'Vì các bước trung gian được commit cục bộ ngay lập tức, các transaction khác có thể nhìn thấy dữ liệu "chưa hoàn tất". Thực tế khắc phục bằng Khóa Ngữ nghĩa (ví dụ: đánh dấu trạng thái "PENDING_PAYMENT").',
          isCorrect: true,
          explanation: 'Chính xác! Khác với 2PC khóa cứng dòng dữ liệu cho đến khi cả cụm đồng thuận, Saga commit từng bước một. Người dùng khác có thể nhìn thấy trạng thái trung gian (Đọc bẩn - Dirty Read). Để an toàn, hệ thống thực tế dùng Khóa Ngữ nghĩa (Semantic Locks, gán cờ PENDING hoặc RESERVED) để các tác vụ khác biết đường né tránh.',
        },
        {
          id: 'opt_2',
          text: 'Tính cô lập được bảo đảm trọn vẹn 100% nhờ vào cơ chế phân vùng thứ tự của Kafka.',
          isCorrect: false,
          explanation: 'Sai. Thứ tự phân vùng Kafka không ngăn cản được việc đọc bẩn bên trong database riêng của từng microservice.',
        },
        {
          id: 'opt_3',
          text: 'Tính cô lập là điều không bao giờ cần thiết trong các phần mềm tài chính.',
          isCorrect: false,
          explanation: 'Sai. Phần mềm tài chính là nơi đòi hỏi tính nhất quán và cô lập khắt khe nhất.',
        },
      ],
    },
    {
      id: 'quiz_saga_3',
      question: 'Trong một chuỗi Saga gồm 4 bước (T1: Đặt phòng khách sạn, T2: Khóa xe thuê, T3: Mua vé máy bay không hoàn hủy, T4: Gửi email), bước nào là Bước Bản lề (Pivot Step)?',
      scenarioContext: 'Phân tích quy trình đặt gói du lịch tổng hợp trong đó vé máy bay có chính sách mua đứt từ hãng hàng không, không thể hủy hay hoàn tiền.',
      options: [
        {
          id: 'opt_1',
          text: 'T3 (Mua vé máy bay), vì đây là bước không thể hoàn hủy và không thể bù trừ được. Các bước trước nó (T1, T2) có thể rollback; bước sau nó (T4) bắt buộc phải thử lại cho đến khi thành công.',
          isCorrect: true,
          explanation: 'Chính xác! Bước Bản lề (Pivot Step) là điểm không thể quay đầu. Các bước đứng trước nó (đặt phòng, thuê xe) đều có thể hủy và bù trừ được. Một khi vé máy bay đã mua đứt, giao dịch không thể đảo ngược nữa; các bước tiếp theo bắt buộc phải retry đến cùng.',
        },
        {
          id: 'opt_2',
          text: 'T4 (Gửi email) vì một khi email đã gửi đi thì không thể thu hồi lại từ hộp thư người nhận.',
          isCorrect: false,
          explanation: 'Sai! Gửi email là bước thông báo có thể thử lại (Retriable step), không phải là bước bản lề mang tính quyết định giao dịch.',
        },
        {
          id: 'opt_3',
          text: 'T1 (Đặt phòng khách sạn) vì nó là bước đầu tiên xuất hiện trong code.',
          isCorrect: false,
          explanation: 'Sai. Bước đầu tiên chỉ là bước khởi tạo, không phải điểm mấu chốt quyết định chiều hướng của Saga.',
        },
      ],
    },
  ],

  mentalModel: {
    id: 'saga_pattern_mental_model',
    topicTitle: 'Giao dịch Phân tán Saga: Choreography vs. Orchestration',
    mattPocockPrinciple: 'Trong Saga, bạn chấp nhận đánh đổi Tính Cô lập (chữ "I" trong ACID) để đổi lấy Khả năng Mở rộng Quy mô Vô hạn',
    oneSentenceTruth: 'Saga là một chuỗi các giao dịch cục bộ độc lập trong đó mỗi bước commit ngay lập tức, và việc xử lý sự cố không dựa vào rollback của database mà dựa vào việc thực thi các giao dịch bù trừ nghiệp vụ theo thứ tự ngược lại.',
    invariants: [
      'Quy tắc 1: Giao dịch Bù trừ là một lệnh COMMIT MỚI tiến về phía trước nhằm đảo ngược kết quả nghiệp vụ của bước trước (ví dụ: tạo bản ghi hoàn tiền thay vì xóa bản ghi trừ tiền).',
      'Quy tắc 2: Mọi dịch vụ tham gia Saga BẮT BUỘC phải có tính Idempotent; việc nhận sự kiện trùng lặp do mạng retry không bao giờ được phép thực hiện hiệu ứng nghiệp vụ 2 lần.',
      'Quy tắc 3: Trạng thái trung gian có thể bị người dùng khác nhìn thấy (Đọc bẩn). Phải khắc phục bằng Khóa Ngữ nghĩa (ví dụ: gán cờ trạng thái "PENDING_PAYMENT").',
    ],
    typeSnippet: {
      filename: 'saga-state-machine-contract.ts',
      code: `// Chuẩn Matt Pocock: Định nghĩa Máy trạng thái Saga
export type SagaStep<TPayload, TResult> = {
  readonly stepName: string;
  readonly execute: (payload: TPayload) => Promise<TResult>;
  readonly compensate: (result: TResult) => Promise<void>;
};

export type SagaState = 
  | { status: 'PENDING'; currentStepIndex: number }
  | { status: 'COMPENSATING'; failedAtStep: string; pendingRollbacks: string[] }
  | { status: 'COMPLETED'; results: Record<string, unknown> }
  | { status: 'FAILED_ROLLED_BACK'; error: string };

// Hợp đồng Máy trạng thái Điều phối trung tâm
export interface ISagaCoordinator {
  executeSaga<T>(steps: readonly SagaStep<any, any>[], initialInput: T): Promise<SagaState>;
}`,
    },
    seniorTradeOffs: {
      pros: [
        'Thông lượng xử lý cực cao: Không giữ các ổ khóa phân tán trên database như Two-Phase Commit (2PC).',
        'Cách ly sự cố: Một dịch vụ chạy chậm không làm đóng băng kết nối database của tất cả các dịch vụ khác.',
        'Khả năng kiểm toán minh bạch: Bộ điều phối duy trì nhật ký sự kiện bất biến ghi nhận từng bước đi và từng hành động bù trừ.',
      ],
      cons: [
        'Mất tính Cô lập (Lack of Isolation): Các transaction đồng thời có thể nhìn thấy dữ liệu trung gian chưa hoàn tất (đòi hỏi phải áp dụng khóa ngữ nghĩa).',
        'Độ phức tạp lập trình: Các hàm giao dịch bù trừ phải được tự tay viết code và kiểm thử kỹ lưỡng cho mọi nhánh rẽ lỗi.',
        'Mô hình Choreography rất dễ thoái hóa thành "mạng nhện sự kiện" mất kiểm soát nếu thiếu sự phối hợp chặt chẽ.',
      ],
      whenToUse: 'Thanh toán đơn hàng đa dịch vụ trong thương mại điện tử, giao dịch chuyển tiền tài chính ngân hàng, đặt combo du lịch nhiều chặng và các quy trình nghiệp vụ kéo dài qua nhiều microservices.',
    },
  },
};
