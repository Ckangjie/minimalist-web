import type { MiddlewareHandler } from "hono";
import type { Bindings } from "../db";
import { getAuthSecret, verifyAdminToken, type AdminTokenPayload } from "../utils/auth";

export type AuthVariables = {
  adminUser: AdminTokenPayload;
};

/**
 * 管理端接口统一鉴权中间件
 */
export const requireAdminAuth: MiddlewareHandler<{
  Bindings: Bindings;
  Variables: AuthVariables;
}> = async (c, next) => {
  const authHeader = c.req.header("Authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return c.json(
      {
        code: 401,
        message: "未登录或登录已过期，请重新登录",
        data: null
      },
      401
    );
  }

  const payload = await verifyAdminToken(token, getAuthSecret(c.env));
  if (!payload) {
    return c.json(
      {
        code: 401,
        message: "登录凭证无效或已过期，请重新登录",
        data: null
      },
      401
    );
  }

  c.set("adminUser", payload);
  await next();
  return;
};
