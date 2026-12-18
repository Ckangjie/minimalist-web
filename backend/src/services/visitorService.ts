import { eq, desc, like, or, inArray, sql, and } from "drizzle-orm";
import { guestbookVisitor } from "../db/schema";
import { consumeRateQuota } from "../middlewares/rateLimit";

const formatDateTime = (date: Date = new Date()) => {
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

const MAX_ACTIVE_SESSIONS = 5000;
const SESSION_TTL_MS = 5 * 60 * 1000;
const UUID_PATTERN = /^[a-zA-Z0-9_-]{8,64}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 内存中维护近 5 分钟活跃会话（UUID -> timestamp）
const activeSessions = new Map<string, number>();

export const recordActiveSession = (uuid: string) => {
  if (!uuid || !UUID_PATTERN.test(uuid)) return;
  const now = Date.now();
  if (activeSessions.size >= MAX_ACTIVE_SESSIONS) {
    const expireBefore = now - SESSION_TTL_MS;
    for (const [id, time] of activeSessions.entries()) {
      if (time < expireBefore) {
        activeSessions.delete(id);
      }
    }
    if (activeSessions.size >= MAX_ACTIVE_SESSIONS) {
      const oldestKey = activeSessions.keys().next().value;
      if (oldestKey) activeSessions.delete(oldestKey);
    }
  }
  activeSessions.set(uuid, now);
};

export const getOnlineCount = () => {
  const now = Date.now();
  const fiveMinutesAgo = now - SESSION_TTL_MS;
  for (const [id, time] of activeSessions.entries()) {
    if (time < fiveMinutesAgo) {
      activeSessions.delete(id);
    }
  }
  return Math.max(1, activeSessions.size);
};

export const getOnlineStatsData = async (db: any, currentUuid?: string, kv?: KVNamespace) => {
  let onlineCount: number;
  if (kv) {
    // Workers 多实例内存不共享，在线会话存 KV（TTL 5 分钟心跳过期）
    try {
      if (currentUuid && UUID_PATTERN.test(currentUuid)) {
        await kv.put(`online:${currentUuid}`, String(Date.now()), {
          expirationTtl: SESSION_TTL_MS / 1000
        });
      }
      const listed = await kv.list({ prefix: "online:", limit: 1000 });
      onlineCount = Math.max(1, listed.keys.length);
    } catch {
      if (currentUuid) recordActiveSession(currentUuid);
      onlineCount = getOnlineCount();
    }
  } else {
    // 本地 Bun 单进程，内存统计即可
    if (currentUuid) {
      recordActiveSession(currentUuid);
    }
    onlineCount = getOnlineCount();
  }

  const totalRes = await db
    .select({ count: sql<number>`count(*)` })
    .from(guestbookVisitor);
  const totalVisitors = Number(totalRes?.[0]?.count ?? 0);

  return {
    onlineCount,
    totalVisitors
  };
};

// DiceBear 在线头像风格池：覆盖卡通、插画、真实人物肖像、抽象、几何等风格
export const DICEBEAR_STYLES = [
  // 卡通
  "adventurer", "bottts", "fun-emoji",
  // 插画
  "lorelei", "notionists", "open-peeps", "avataaars",
  // 真实人物/肖像
  "personas", "micah",
  // 抽象
  "shapes", "glass",
  // 几何
  "identicon", "rings"
];

export const generateDiceBearAvatar = (seed?: string) => {
  const style = DICEBEAR_STYLES[Math.floor(Math.random() * DICEBEAR_STYLES.length)];
  const safeSeed = encodeURIComponent(seed || Math.random().toString(36).slice(2));
  return `https://api.dicebear.com/9.x/${style}/svg?seed=${safeSeed}`;
};

const sanitizeAvatarUrl = (rawAvatar: unknown): string | null => {
  if (typeof rawAvatar !== "string") return null;
  const trimmed = rawAvatar.trim();
  return trimmed || null;
};

/**
 * 前台：同步或注册浏览器唯一访客用户（固定昵称与专属 DiceBear 头像，不可随意篡改）
 */
export const syncVisitorUser = async (
  db: any,
  body: { uuid: string; defaultNickname?: string; email?: string; avatar?: string },
  clientIp = "",
  userAgent = "",
  kv?: KVNamespace
) => {
  const uuid = (body.uuid ?? "").toString().trim();
  if (!uuid || !UUID_PATTERN.test(uuid)) {
    throw new Error("无效的访客标识");
  }

  const safeEmail = typeof body.email === "string" ? body.email.trim() : null;
  if (safeEmail && (safeEmail.length > 100 || !EMAIL_PATTERN.test(safeEmail))) {
    throw new Error("请输入合法的邮箱地址");
  }

  const validatedAvatar = sanitizeAvatarUrl(body.avatar);

  recordActiveSession(uuid);

  // 1. 先查询数据库中该 uuid 是否已存在
  const existing = await db
    .select()
    .from(guestbookVisitor)
    .where(eq(guestbookVisitor.uuid, uuid))
    .limit(1);

  const nowStr = formatDateTime();

  if (existing && existing.length > 0) {
    const user = existing[0];
    const updates: Record<string, any> = {};

    // 如果用户提交了新邮箱，则更新邮箱
    if (safeEmail !== null && safeEmail !== user.email) {
      updates.email = safeEmail || null;
      user.email = safeEmail || null;
    }

    // 若老用户数据库中无头像，自动分配或使用传入的头像
    if (!user.avatar) {
      const assignedAvatar = validatedAvatar || generateDiceBearAvatar(user.uuid);
      updates.avatar = assignedAvatar;
      user.avatar = assignedAvatar;
    }

    if (Object.keys(updates).length > 0) {
      updates.updatedAt = nowStr;
      await db
        .update(guestbookVisitor)
        .set(updates)
        .where(eq(guestbookVisitor.id, user.id));
    }

    return {
      uuid: user.uuid,
      nickname: user.nickname,
      email: user.email || "",
      avatar: user.avatar
    };
  }

  // 2. 限制单 IP 每日新注册访客次数，防止恶意生成随机 UUID 灌爆用户表
  if (clientIp) {
    const regQuota = await consumeRateQuota(kv, `visitor_reg:${clientIp}`, 86400, 10);
    if (!regQuota.isAllowed) {
      throw new Error("今日新访客注册数量已达上限，请明天再试");
    }
  }

  // 3. 数据库中不存在，初次生成用户信息并持久化存入数据表
  let nickname = (body.defaultNickname ?? "").toString().trim();
  if (nickname.length < 2 || nickname.length > 20) {
    nickname = `极客漫游者_${Math.floor(1000 + Math.random() * 9000)}`;
  }

  const avatar = validatedAvatar || generateDiceBearAvatar(uuid);

  const insertData = {
    uuid,
    nickname,
    avatar,
    email: safeEmail || null,
    clientIp: clientIp.slice(0, 64),
    userAgent: userAgent.slice(0, 256),
    status: "active",
    createdAt: nowStr,
    updatedAt: nowStr
  };

  await db.insert(guestbookVisitor).values(insertData);

  return {
    uuid,
    nickname,
    email: safeEmail || "",
    avatar
  };
};

/**
 * 后台：分页查询访客用户列表
 */
export const getAdminVisitorList = async (
  db: any,
  query: { pageNum?: number; pageSize?: number; keyword?: string; status?: string }
) => {
  const pageNum = Math.max(1, Number(query.pageNum) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 10));
  const offset = (pageNum - 1) * pageSize;
  const keyword = (query.keyword ?? "").trim();

  const conditions: any[] = [];

  if (keyword) {
    conditions.push(
      or(
        like(guestbookVisitor.nickname, `%${keyword}%`),
        like(guestbookVisitor.uuid, `%${keyword}%`),
        like(guestbookVisitor.email, `%${keyword}%`)
      )
    );
  }

  if (query.status) {
    conditions.push(eq(guestbookVisitor.status, query.status));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(guestbookVisitor)
    .where(whereClause);

  const total = Number(countResult?.[0]?.count ?? 0);

  const list = await db
    .select()
    .from(guestbookVisitor)
    .where(whereClause)
    .orderBy(desc(guestbookVisitor.createdAt), desc(guestbookVisitor.id))
    .limit(pageSize)
    .offset(offset);

  return {
    list,
    total,
    pageNum,
    pageSize,
    pages: Math.ceil(total / pageSize)
  };
};

/**
 * 后台：删除单个访客用户
 */
export const deleteVisitorUser = async (db: any, id: number) => {
  await db.delete(guestbookVisitor).where(eq(guestbookVisitor.id, id));
  return { message: "用户已删除" };
};

/**
 * 后台：批量删除访客用户
 */
export const batchDeleteVisitorUsers = async (db: any, ids: number[]) => {
  if (!ids || ids.length === 0) {
    throw new Error("请选择要删除的用户");
  }
  await db.delete(guestbookVisitor).where(inArray(guestbookVisitor.id, ids));
  return { message: `已成功删除 ${ids.length} 名用户` };
};
