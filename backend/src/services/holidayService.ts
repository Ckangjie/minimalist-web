/**
 * 法定节假日数据服务
 * 数据源：开源项目 holiday-cn（按国务院办公厅通知整理，每年更新）
 * 策略：KV 缓存 7 天 -> jsDelivr CDN -> GitHub Raw 兜底
 */

export interface HolidayDay {
  name: string;
  date: string;
  isOffDay: boolean;
}

export interface HolidayYear {
  year: number;
  papers: string[];
  days: HolidayDay[];
}

const CACHE_TTL_SECONDS = 7 * 24 * 3600;

const sourceUrls = (year: number) => [
  `https://cdn.jsdelivr.net/gh/NateScarlet/holiday-cn@master/${year}.json`,
  `https://raw.githubusercontent.com/NateScarlet/holiday-cn/master/${year}.json`
];

const fetchHolidayYear = async (year: number): Promise<HolidayYear> => {
  let lastError: Error | null = null;
  for (const url of sourceUrls(year)) {
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": "JieHub/1.0" }
      });
      if (!response.ok) {
        throw new Error(`数据源响应 ${response.status}`);
      }
      const data = (await response.json()) as HolidayYear;
      if (!Array.isArray(data?.days) || data.days.length === 0) {
        throw new Error("数据源数据为空");
      }
      return data;
    } catch (error: any) {
      lastError = error;
    }
  }
  throw lastError ?? new Error("节假日数据获取失败");
};

/**
 * 获取指定年份节假日（带 KV 缓存，本地 Bun 运行时无 KV 则直连数据源）
 */
export const getHolidayYear = async (kv: KVNamespace | undefined, year: number): Promise<HolidayYear> => {
  const cacheKey = `holidays:${year}`;

  if (kv) {
    try {
      const cached = await kv.get(cacheKey, "json");
      if (cached) {
        return cached as HolidayYear;
      }
    } catch {
      // 缓存读取失败不影响主流程
    }
  }

  const data = await fetchHolidayYear(year);

  if (kv) {
    try {
      await kv.put(cacheKey, JSON.stringify(data), {
        expirationTtl: CACHE_TTL_SECONDS
      });
    } catch {
      // 缓存写入失败不影响主流程
    }
  }

  return data;
};
