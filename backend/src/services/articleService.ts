import { desc, eq, sql } from "drizzle-orm";
import { article } from "../db/schema";

/**
 * 文章列表（公开，只返回已发布；不带正文，减小体积）
 */
export const getArticleList = async (db: any) => {
  const rows = await db
    .select({
      id: article.id,
      title: article.title,
      summary: article.summary,
      tags: article.tags,
      viewCount: article.viewCount,
      createdAt: article.createdAt,
      updatedAt: article.updatedAt
    })
    .from(article)
    .where(eq(article.status, "published"))
    .orderBy(desc(article.createdAt), desc(article.id));
  return rows;
};

/**
 * 文章详情（公开，只返回已发布；浏览量 +1）
 */
export const getArticleDetail = async (db: any, id: number) => {
  const rows = await db
    .select()
    .from(article)
    .where(eq(article.id, id))
    .limit(1);
  const row = rows?.[0];
  if (!row || row.status !== "published") {
    throw new Error("文章不存在");
  }
  await db
    .update(article)
    .set({ viewCount: sql`${article.viewCount} + 1` })
    .where(eq(article.id, id));
  return { ...row, viewCount: (row.viewCount ?? 0) + 1 };
};

/**
 * 后台：文章管理列表（全部状态，含正文）
 */
export const getManageArticleList = async (db: any) => {
  return db.select().from(article).orderBy(desc(article.createdAt), desc(article.id));
};

/**
 * 后台：编辑文章
 */
export const updateArticle = async (db: any, id: number, body: any) => {
  const title = String(body?.title ?? "").trim();
  const content = String(body?.content ?? "").trim();
  if (!title || !content) {
    throw new Error("标题和正文不能为空");
  }
  const status = ["draft", "published", "hidden"].includes(body?.status) ? body.status : "published";
  const updated = await db
    .update(article)
    .set({
      title,
      summary: body?.summary ? String(body.summary).trim() : null,
      content,
      tags: body?.tags ? String(body.tags).trim() : null,
      status,
      updatedAt: sql`(datetime('now'))`
    })
    .where(eq(article.id, id))
    .returning();
  if (!updated?.[0]) {
    throw new Error("文章不存在");
  }
  return updated[0];
};

/**
 * 后台：删除文章
 */
export const deleteArticle = async (db: any, id: number) => {
  const deleted = await db.delete(article).where(eq(article.id, id)).returning();
  if (!deleted?.[0]) {
    throw new Error("文章不存在");
  }
  return deleted[0];
};

/**
 * 新增文章（后台/本地练习用）
 */
export const createArticle = async (db: any, body: any) => {
  const title = String(body?.title ?? "").trim();
  const content = String(body?.content ?? "").trim();
  if (!title || !content) {
    throw new Error("标题和正文不能为空");
  }
  const inserted = await db
    .insert(article)
    .values({
      title,
      summary: body?.summary ? String(body.summary).trim() : null,
      content,
      tags: body?.tags ? String(body.tags).trim() : null,
      status: body?.status === "draft" ? "draft" : "published"
    })
    .returning();
  return inserted?.[0];
};
