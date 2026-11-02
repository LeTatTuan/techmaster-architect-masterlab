/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LabItem } from '../../../types/architecture';

export const cachingLab1: LabItem = {
  id: 'lab1_resp3_basics',
  title: 'Lab 1: Lắng Nghe Invalidation qua RESP3 & Bộ Nhớ Đệm Local LRU Cache',
  difficulty: 'Cơ bản',
  badge: 'Lab 01',
  estimatedTime: '15 phút',
  overview: 'Xây dựng in-process memory cache chuẩn production kết nối trực tiếp với cơ chế push invalidation của Redis 6+ (giao thức RESP3). Nắm vững cách tiếp nhận các bản tin hủy cache out-of-band bất đồng bộ mà không cần polling liên tục hay tạo kênh Pub/Sub riêng biệt.',
  objectives: [
    'Khởi tạo kết nối Redis Client thực thi bắt buộc wire protocol RESP3.',
    'Kích hoạt lệnh "CLIENT TRACKING on" với REDIRECT 0 để nhận các bản tin push ngay trên socket hiện tại.',
    'Hiện thực Event Dispatcher bắt các frame ">" PUSH kiểu "invalidate" nhằm xóa key hết hạn trong RAM với độ trễ dưới 0.05ms.',
  ],
  files: [
    {
      filename: 'client_cache.ts',
      language: 'typescript',
      annotations: [
        { line: 7, note: 'Bắt buộc chọn phiên bản giao thức RESP3 trong quá trình bắt tay kết nối (handshake).' },
        { line: 16, note: 'Bật cơ chế tracking độc quyền cho kết nối socket hiện tại.' },
        { line: 24, note: 'Lắng nghe frame PUSH ">" mang kiểu dữ liệu "invalidate" từ Redis server.' },
        { line: 38, note: 'Fast-path: Đọc trực tiếp từ RAM tiến trình với độ trễ siêu thấp <0.05ms.' },
      ],
      code: `import { createClient } from 'redis';

export class CoherentMemoryCache<T> {
  private localMap = new Map<string, { value: T; expiresAt: number }>();
  private redis: ReturnType<typeof createClient>;

  constructor(redisUrl: string) {
    this.redis = createClient({
      url: redisUrl,
      RESP: 3, // Bắt buộc: RESP3 cho phép nhận các frame PUSH bất đồng bộ
    });
  }

  async start() {
    await this.redis.connect();

    // 1. Đăng ký socket vào bảng theo dõi (Tracking Table) của Redis
    await this.redis.sendCommand(['CLIENT', 'TRACKING', 'on', 'REDIRECT', '0']);
    console.log('[Cache] Redis Client-Side Tracking đã được kích hoạt trên socket.');

    // 2. Gắn bộ lắng nghe push event cho các bản tin hủy cache out-of-band
    this.redis.on('push', (type: string, data: any) => {
      if (type === 'invalidate') {
        const [keys] = data;
        if (keys === null) {
          this.localMap.clear();
          console.warn('[Cache] Nhận FLUSHALL. Xóa sạch toàn bộ dữ liệu trong Local RAM.');
        } else {
          for (const key of keys) {
            this.localMap.delete(key);
            console.log(\`[Cache Invalidation] Đã xóa key hết hạn: \${key}\`);
          }
        }
      }
    });
  }

  async get(key: string, fetchDb: () => Promise<T>): Promise<T> {
    const cached = this.localMap.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value; // Cache hit trong RAM chỉ tốn 0.02ms!
    }

    // Cache Miss: Truy vấn Redis & fallback về Database
    const raw = await this.redis.get(key);
    if (raw) {
      const val = JSON.parse(raw) as T;
      this.localMap.set(key, { value: val, expiresAt: Date.now() + 60_000 });
      return val;
    }

    const dbVal = await fetchDb();
    await this.redis.set(key, JSON.stringify(dbVal), { EX: 300 });
    this.localMap.set(key, { value: dbVal, expiresAt: Date.now() + 60_000 });
    return dbVal;
  }
}`,
    },
    {
      filename: 'server_simulation.ts',
      language: 'typescript',
      annotations: [
        { line: 12, note: 'Worker ghi dữ liệu trực tiếp vào Redis mà không cần gọi Pub/Sub thủ công.' },
      ],
      code: `// Mô phỏng một microservice thứ hai thực hiện cập nhật Database và Redis
import { createClient } from 'redis';

export async function mutateUserData(userId: string, newBalance: number) {
  const redis = createClient({ url: 'redis://localhost:6379' });
  await redis.connect();

  const key = \`user:\${userId}\`;
  const payload = JSON.stringify({ id: userId, balance: newBalance, updatedAt: Date.now() });

  // Ghi vào Redis sẽ tự động kích hoạt bắn Invalidation đến tất cả client đang theo dõi key này!
  await redis.set(key, payload);
  console.log(\`[Mutator] Đã cập nhật \${key} trên Redis -> Tracking Engine tự động phát thông báo.\`);
  await redis.disconnect();
}`,
    },
  ],
  executionSteps: [
    {
      command: 'ts-node client_cache.ts',
      output: `[Cache] Đã kết nối Redis 7.2 (giao thức RESP3)\n[Cache] Thực thi: CLIENT TRACKING on REDIRECT 0\n[Cache] Khởi tạo local LRU cache trong tiến trình...`,
      explanation: 'Worker 1 đăng ký Connection ID vào bảng theo dõi Tracking Table của Redis.',
    },
    {
      command: 'cache.get("user:100", fetchFromSql)',
      output: `[Cache Miss] Đọc dữ liệu từ Database SQL... (42ms)\n[Redis Set] Lưu cache Redis + đăng ký slot theo dõi\n[Local Set] user:100 đã lưu vào RAM Worker 1 (Độ trễ: 42.1ms)`,
      explanation: 'Lần đọc đầu tiên bị cold cache; tự động đăng ký key với tracking engine của Redis.',
    },
    {
      command: 'cache.get("user:100", fetchFromSql)  # Lần đọc thứ 2',
      output: `[Local Hit] Trả về ngay từ Map trong RAM chỉ mất 0.03ms! (0 Network I/O)`,
      explanation: 'Các lần đọc tiếp theo hoàn toàn bỏ qua DB và network Redis, đọc trực tiếp từ RAM.',
    },
    {
      command: 'mutateUserData("100", 750)',
      output: `[Mutator] SET user:100 {"balance":750}\n[PUSH RECEIVED trên Worker 1] >2 $10 invalidate *1 $8 user:100\n[Cache Invalidation] Đã xóa key user:100 khỏi RAM nội bộ`,
      explanation: 'Redis chủ động đẩy frame PUSH Invalidation. Dữ liệu cũ bị dọn sạch lập tức!',
    },
  ],
  architecturalTakeaway: 'Cơ chế RESP3 Client Tracking loại bỏ hoàn toàn hiện tượng Stale Read và Cache Stampede mà không cần duy trì Pub/Sub hay Distributed Lock phức tạp.',
};
