import type { Context } from "hono";
import type { Bindings } from "../db";

export interface AdminTokenPayload {
  uid: number;
  username: string;
  exp: number;
}

const DEFAULT_SECRET = "jie-hub-default-dev-secret-change-in-prod-2026";

const textEncoder = new TextEncoder();

const toBase64Url = (bytes: Uint8Array): string => {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const fromBase64Url = (input: string): Uint8Array<ArrayBuffer> | null => {
  try {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (input.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(new ArrayBuffer(binary.length));
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
};

const importHmacKey = async (secret: string) => {
  return crypto.subtle.importKey(
    "raw",
    textEncoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
};

/**
 * 获取签名密钥（优先读取 Workers 环境变量）
 */
export const getAuthSecret = (env?: Partial<Bindings>): string => {
  return env?.JWT_SECRET?.trim() || (typeof process !== "undefined" ? process.env?.JWT_SECRET?.trim() : "") || DEFAULT_SECRET;
};

/**
 * 获取管理员密码（优先读取 Workers 环境变量）
 */
export const getAdminPassword = (env?: Partial<Bindings>): string => {
  return env?.ADMIN_PASSWORD?.trim() || (typeof process !== "undefined" ? process.env?.ADMIN_PASSWORD?.trim() : "") || "@Ckj123456";
};

/**
 * 获取可用 KV 实例
 */
export const getKv = (env?: Partial<Bindings>): KVNamespace | undefined => {
  return env?.KV ?? env?.minimalist_kv;
};

/**
 * 获取可信客户端 IP（Cloudflare Workers 优先且可信读取 cf-connecting-ip）
 */
export const getTrustedClientIp = (c: Context): string => {
  const cfIp = c.req.header("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  const xff = c.req.header("x-forwarded-for")?.split(",")[0]?.trim();
  if (xff) return xff;
  const xRealIp = c.req.header("x-real-ip")?.trim();
  if (xRealIp) return xRealIp;
  return "127.0.0.1";
};

/**
 * 签发管理员 HMAC-SHA256 Token
 */
export const signAdminToken = async (
  payload: Omit<AdminTokenPayload, "exp">,
  secret: string,
  ttlSeconds = 24 * 60 * 60
): Promise<string> => {
  const fullPayload: AdminTokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds
  };
  const payloadB64 = toBase64Url(textEncoder.encode(JSON.stringify(fullPayload)));
  const key = await importHmacKey(secret);
  const sigBuf = await crypto.subtle.sign("HMAC", key, textEncoder.encode(payloadB64));
  const sigB64 = toBase64Url(new Uint8Array(sigBuf));
  return `${payloadB64}.${sigB64}`;
};

/**
 * 校验管理员 Token 签名与有效期
 */
export const verifyAdminToken = async (
  token: string,
  secret: string
): Promise<AdminTokenPayload | null> => {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const sigBytes = fromBase64Url(sigB64);
  if (!sigBytes) return null;

  try {
    const key = await importHmacKey(secret);
    const isValid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes,
      textEncoder.encode(payloadB64)
    );
    if (!isValid) return null;

    const payloadBytes = fromBase64Url(payloadB64);
    if (!payloadBytes) return null;

    const parsed = JSON.parse(new TextDecoder().decode(payloadBytes)) as AdminTokenPayload;
    if (!parsed || typeof parsed.exp !== "number" || typeof parsed.username !== "string") {
      return null;
    }
    if (Math.floor(Date.now() / 1000) > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};
