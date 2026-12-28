import type { Context } from "hono";
import type { Bindings } from "../db";
import { getDb } from "../db";
import { success, fail } from "../utils/response";
import * as articleService from "../services/articleService";

const getDatabase = (c: Context<{ Bindings: Bindings }>) => {
  const d1 = c.env?.DB ?? c.env?.minimalist_db;
  return getDb(d1);
};

/**
 * 前台：文章列表（纯文章，本地练习 Agent 用）
 */
export const getList = async (c: Context) => {
  try {
    const db = getDatabase(c);
    const list = await articleService.getArticleList(db);
    return success(c, list, "查询成功");
  } catch (error: any) {
    return fail(c, error?.message ?? "获取文章列表失败");
  }
};

/**
 * 前台：文章详情
 */
export const getDetail = async (c: Context) => {
  try {
    const db = getDatabase(c);
    const id = Number(c.req.param("id"));
    if (!Number.isInteger(id) || id <= 0) {
      return fail(c, "文章不存在");
    }
    const detail = await articleService.getArticleDetail(db, id);
    return success(c, detail, "查询成功");
  } catch (error: any) {
    return fail(c, error?.message ?? "获取文章详情失败");
  }
};

/**
 * 后台：文章管理列表
 */
export const getManageList = async (c: Context) => {
  try {
    const db = getDatabase(c);
    const list = await articleService.getManageArticleList(db);
    return success(c, list, "查询成功");
  } catch (error: any) {
    return fail(c, error?.message ?? "获取文章管理列表失败");
  }
};

/**
 * 后台：新增文章
 */
export const create = async (c: Context) => {
  try {
    const db = getDatabase(c);
    const body = await c.req.json();
    const result = await articleService.createArticle(db, body);
    return success(c, result, "文章创建成功");
  } catch (error: any) {
    return fail(c, error?.message ?? "创建文章失败");
  }
};

/**
 * 后台：编辑文章
 */
export const update = async (c: Context) => {
  try {
    const db = getDatabase(c);
    const id = Number(c.req.param("id"));
    const body = await c.req.json();
    const result = await articleService.updateArticle(db, id, body);
    return success(c, result, "文章更新成功");
  } catch (error: any) {
    return fail(c, error?.message ?? "更新文章失败");
  }
};

/**
 * 后台：删除文章
 */
export const remove = async (c: Context) => {
  try {
    const db = getDatabase(c);
    const id = Number(c.req.param("id"));
    const result = await articleService.deleteArticle(db, id);
    return success(c, result, "文章删除成功");
  } catch (error: any) {
    return fail(c, error?.message ?? "删除文章失败");
  }
};
