import type { Context } from "hono";
import { success, fail } from "../utils/response";

/**
 * 前台：历史上的今天（代理开源接口，KV 按日期缓存一天）
 */
export const getHistoryToday = async (c: Context) => {
  try {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const cacheKey = `history:${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const kv = c.env?.KV ?? c.env?.minimalist_kv;

    if (kv) {
      try {
        const cached = await kv.get(cacheKey, "json");
        if (cached) {
          return success(c, cached, "查询成功");
        }
      } catch {
        // 缓存读取失败不影响主流程
      }
    }

    const response = await fetch("https://v2.xxapi.cn/api/history", {
      headers: { "User-Agent": "JieHub/1.0" }
    });
    if (!response.ok) {
      throw new Error(`数据源响应 ${response.status}`);
    }
    const payload: any = await response.json();
    const list: string[] = Array.isArray(payload?.data) ? payload.data.slice(0, 8) : [];
    if (list.length === 0) {
      throw new Error("数据源数据为空");
    }
    const data = { date: cacheKey.slice(8), list };

    if (kv) {
      try {
        await kv.put(cacheKey, JSON.stringify(data), { expirationTtl: 24 * 3600 });
      } catch {
        // 缓存写入失败不影响主流程
      }
    }

    return success(c, data, "查询成功");
  } catch (error: any) {
    return fail(c, error?.message ?? "获取历史数据失败");
  }
};
