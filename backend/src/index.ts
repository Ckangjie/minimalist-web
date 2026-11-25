import { Hono } from "hono";
import { cors } from "hono/cors";
import { bodyLimit } from "hono/body-limit";
import apiRouter from "./routes";
import type { Bindings } from "./db";
import type { AuthVariables } from "./middlewares/auth";

const app = new Hono<{ Bindings: Bindings; Variables: AuthVariables }>();

const isAllowedOrigin = (origin: string, allowedExtra?: string): boolean => {
  if (!origin) return false;

  const extraList = (allowedExtra ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  if (extraList.includes(origin)) return true;

  try {
    const url = new URL(origin);
    const { protocol, hostname } = url;

    if (
      (protocol === "http:" || protocol === "https:") &&
      (hostname === "localhost" || hostname === "127.0.0.1")
    ) {
      return true;
    }

    if (protocol !== "https:") return false;

    if (hostname === "ccwu.cc" || hostname.endsWith(".ccwu.cc")) return true;
    if (
      hostname === "minimalist-web-admin.pages.dev" ||
      hostname.endsWith(".minimalist-web-admin.pages.dev") ||
      hostname === "minimalist-web-frontend.pages.dev" ||
      hostname.endsWith(".minimalist-web-frontend.pages.dev")
    ) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
};

// 跨域白名单控制
app.use(
  "/api/*",
  cors({
    origin: (origin, c) => {
      if (!origin) return undefined;
      return isAllowedOrigin(origin, c.env?.ALLOWED_ORIGINS) ? origin : undefined;
    },
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
  })
);

// 批量导入允许 1MB 请求体，其余接口限制 64KB 防止恶意大包攻击
app.use(
  "/api/admin/nav/batch-import",
  bodyLimit({
    maxSize: 1024 * 1024,
    onError: (c) =>
      c.json({ code: 413, message: "导入数据过大，单次请勿超过 1MB", data: null }, 413)
  })
);

app.use("/api/*", async (c, next) => {
  if (c.req.path === "/api/admin/nav/batch-import") {
    await next();
    return;
  }
  return bodyLimit({
    maxSize: 64 * 1024,
    onError: (ctx) =>
      ctx.json({ code: 413, message: "请求体过大，请精简后重试", data: null }, 413)
  })(c, next);
});

// 挂载 API 子路由
app.route("/api", apiRouter);

// 404 处理
app.notFound((c) => {
  return c.json(
    {
      code: 404,
      message: "接口不存在",
      data: null
    },
    404
  );
});

// 兼容 Bun 本地直接运行与 Cloudflare Workers 边缘计算
export default {
  port: Number(process.env.PORT || 3000),
  fetch: app.fetch
};
