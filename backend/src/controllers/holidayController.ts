import type { Context } from "hono";
import { success, fail } from "../utils/response";
import * as holidayService from "../services/holidayService";

/**
 * 前台：获取法定节假日（支持 ?year=2027，不传默认当年）
 */
export const getHolidays = async (c: Context) => {
  try {
    const yearParam = Number(c.req.query("year"));
    const year =
      Number.isInteger(yearParam) && yearParam >= 2000 && yearParam <= 2100
        ? yearParam
        : new Date().getFullYear();
    const kv = c.env?.KV ?? c.env?.minimalist_kv;
    const data = await holidayService.getHolidayYear(kv, year);
    return success(c, data, "查询成功");
  } catch (error: any) {
    return fail(c, error?.message ?? "获取节假日数据失败");
  }
};
