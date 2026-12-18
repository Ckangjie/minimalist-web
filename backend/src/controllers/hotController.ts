import type { Context } from "hono";
import { success, fail } from "../utils/response";
import * as hotService from "../services/hotService";

/**
 * 前台：热搜聚合（百度 / 微博 / 知乎 / B站，KV 缓存 30 分钟）
 */
export const getHotList = async (c: Context) => {
  try {
    const kv = c.env?.KV ?? c.env?.minimalist_kv;
    const data = await hotService.getHotList(kv);
    return success(c, data, "查询成功");
  } catch (error: any) {
    return fail(c, error?.message ?? "获取热搜数据失败");
  }
};
