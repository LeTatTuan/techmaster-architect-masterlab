/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LabItem } from '../../../types/architecture';

export const cachingLab2: LabItem = {
  id: 'lab2_bcast_prefix',
  title: 'Lab 2: Chế Độ BCAST Mode (Prefix Tracking) Cho Không Gian Key Lớn',
  difficulty: 'Nâng cao',
  badge: 'Lab 02',
  estimatedTime: '20 phút',
  overview: 'Khi scale lên hơn 10 triệu keys, việc theo dõi từng key riêng lẻ sẽ làm bảng Tracking Table của Redis cạn kiệt RAM server. Nắm vững chế độ Broadcast Mode (BCAST) sử dụng cây tiền tố (Prefix Trie) như "catalog:" và "users:" để giới hạn tối đa dung lượng bộ nhớ.',
  objectives: [
    'Bật chế độ Broadcast bằng lệnh "CLIENT TRACKING on BCAST PREFIX <prefix>".',
    'Chứng minh chi phí bộ nhớ trên Redis server duy trì ở mức O(1) bất kể hàng triệu key được truy vấn.',
    'Hiện thực cơ chế khớp tiền tố ở client-side để lọc và loại bỏ nhanh các frame Invalidation không liên quan.',
  ],
  files: [
    {
      filename: 'bcast_cache.ts',
      language: 'typescript',
      annotations: [
        { line: 14, note: 'Chế độ BCAST theo dõi mẫu tiền tố (Prefix Trie) thay vì lưu con trỏ của từng key riêng lẻ.' },
        { line: 25, note: 'Redis phát sóng (broadcast) thông báo Invalidation cho BẤT KỲ key nào khớp với prefix đã đăng ký.' },
      ],
      code: `import { createClient } from 'redis';

export class PrefixBcastCache {
  private localStore = new Map<string, string>();
  private redis: ReturnType<typeof createClient>;
  private trackedPrefixes: string[];

  constructor(redisUrl: string, prefixes: string[]) {
    this.redis = createClient({ url: redisUrl, RESP: 3 });
    this.trackedPrefixes = prefixes;
  }

  async initialize() {
    await this.redis.connect();

    // Kích hoạt chế độ Broadcast cho từng tiền tố khóa
    for (const prefix of this.trackedPrefixes) {
      await this.redis.sendCommand([
        'CLIENT', 'TRACKING', 'on',
        'BCAST',
        'PREFIX', prefix,
      ]);
      console.log(\`[BCAST] Đã đăng ký lắng nghe prefix trie: \${prefix}\`);
    }

    this.redis.on('push', (type: string, data: any) => {
      if (type === 'invalidate') {
        const [keys] = data;
        for (const k of keys) {
          if (this.localStore.has(k)) {
            this.localStore.delete(k);
            console.log(\`[BCAST Invalidation] Đã xóa key cục bộ khớp tiền tố: \${k}\`);
          }
        }
      }
    });
  }
}`,
    },
  ],
  executionSteps: [
    {
      command: 'bcastCache.initialize(["catalog:", "pricing:"])',
      output: `[BCAST] Đã đăng ký lắng nghe prefix trie: catalog:\n[BCAST] Đã đăng ký lắng nghe prefix trie: pricing:\n[Server Memory] Dung lượng bộ nhớ tracking: 128 bytes (Chi phí cố định O(1)!)`,
      explanation: 'Redis chỉ cấp phát đúng 1 node trên cây Trie cho mỗi prefix thay vì hàng triệu bản ghi theo key.',
    },
    {
      command: 'redis.set("catalog:item_9912", "{price: 99}")',
      output: `[Mutation] Key catalog:item_9912 được cập nhật.\n[Server Action] Khớp tiền tố "catalog:". Đã phát sóng PUSH Invalidation đến tất cả subscriber.`,
      explanation: 'Tất cả các worker pod nhận ngay bản tin Invalidation trên socket của mình.',
    },
  ],
  architecturalTakeaway: 'Chế độ BCAST là bắt buộc đối với hệ thống có hàng triệu key, nơi bảng theo dõi mặc định sẽ gây quá tải RAM Redis.',
};

export const cachingLab3: LabItem = {
  id: 'lab3_stale_writeback',
  title: 'Lab 3: Khiên Chắn Race Condition: Invalidation Buffer Guard',
  difficulty: 'Tình huống Senior',
  badge: 'Lab 03',
  estimatedTime: '25 phút',
  overview: 'Giải quyết hiểm họa Stale Writeback kinh điển: Điều gì xảy ra khi một câu truy vấn Database chậm trả kết quả sau khi một bản ghi mới hơn đã được ghi vào Redis? Xây dựng bộ đệm In-Flight Invalidation Buffer để phát hiện và loại bỏ dữ liệu cũ.',
  objectives: [
    'Tái hiện lỗi Race Condition giữa luồng đọc chậm và luồng ghi đồng thời làm nhiễm bẩn bộ nhớ đệm.',
    'Hiện thực In-Flight Request Tracker để chặn và đánh dấu token Invalidation trong suốt vòng lặp round-trip.',
    'Hủy bỏ dữ liệu cũ bị tainted và tự động kích hoạt truy vấn lại (re-fetch) để giữ vững tính nhất quán.',
  ],
  files: [
    {
      filename: 'stale_guard_cache.ts',
      language: 'typescript',
      annotations: [
        { line: 6, note: 'Theo dõi các key đang trong quá trình truy vấn bất đồng bộ từ Database.' },
        { line: 20, note: 'Nếu nhận Invalidation khi truy vấn chưa hoàn thành, đánh dấu key bị TAINTED (nhiễm bẩn)!' },
        { line: 35, note: 'Hủy bỏ dữ liệu trả về nếu bị tainted trong lúc truyền tải, bảo vệ cache không bị sai lệch.' },
      ],
      code: `export class StaleGuardCache<T> {
  private memoryCache = new Map<string, T>();
  private inFlightKeys = new Map<string, { tainted: boolean }>();

  onInvalidationReceived(key: string) {
    this.memoryCache.delete(key);

    // Nếu một truy vấn Database cho key này đang chạy ngầm, đánh dấu TAINTED ngay!
    const inFlight = this.inFlightKeys.get(key);
    if (inFlight) {
      inFlight.tainted = true;
      console.warn(\`[RACE SHIELD] Truy vấn đang bay cho \${key} bị đánh dấu tainted do có lệnh ghi đồng thời!\`);
    }
  }

  async getWithGuard(key: string, slowDbFetch: () => Promise<T>): Promise<T> {
    const cached = this.memoryCache.get(key);
    if (cached) return cached;

    // Đăng ký bộ theo dõi in-flight
    this.inFlightKeys.set(key, { tainted: false });

    const result = await slowDbFetch();
    const status = this.inFlightKeys.get(key);
    this.inFlightKeys.delete(key);

    if (status?.tainted) {
      console.error(\`[RACE PREVENTED] Đã hủy bỏ snapshot cũ của \${key}. Tiến hành đọc lại dữ liệu mới nhất...\`);
      return this.getWithGuard(key, slowDbFetch); // Tự động retry an toàn
    }

    this.memoryCache.set(key, result);
    return result;
  }
}`,
    },
  ],
  executionSteps: [
    {
      command: 'threadA.read("user:100") # Bắt đầu truy vấn SQL chậm (độ trễ 50ms)',
      output: `[Thread A] Đang truy vấn snapshot v1 của user:100 từ PostgreSQL...`,
      explanation: 'Thread A bắt đầu đọc dữ liệu cũ v1.',
    },
    {
      command: 'threadB.update("user:100", v2) # Commit thành công tại mili-giây thứ 20',
      output: `[Thread B] Đã commit bản ghi v2 vào Redis!\n[RACE SHIELD] Key user:100 đang in-flight bị đánh dấu tainted bởi lệnh ghi đồng thời!`,
      explanation: 'Bản tin Invalidation đánh dấu dữ liệu đang bay của Thread A là không an toàn.',
    },
    {
      command: 'threadA.receivesSqlResult() # Hoàn thành tại mili-giây thứ 50',
      output: `[RACE PREVENTED] Đã hủy bỏ snapshot cũ của user:100. Tiến hành đọc lại...\n[Thread A] Lần đọc mới trả về v2 chuẩn xác (Bảo toàn tính nhất quán!)`,
      explanation: 'Snapshot cũ v1 bị từ chối; bộ nhớ đệm được bảo vệ 100% khỏi tình trạng sai lệch.',
    },
  ],
  architecturalTakeaway: 'Luôn tạo buffer cho các token Invalidation khi câu truy vấn đang in-flight. Tuyệt đối không ghi đè kết quả DB vào cache nếu có Invalidation xảy ra trong thời gian chờ.',
};
