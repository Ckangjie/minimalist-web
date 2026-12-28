import { Hono } from "hono";
import type { Bindings } from "../db";
import { getDb, schema } from "../db";
import { success } from "../utils/response";
import { requireAdminAuth, type AuthVariables } from "../middlewares/auth";
import { createRateLimit } from "../middlewares/rateLimit";
import * as guestbookController from "../controllers/guestbookController";
import * as authController from "../controllers/authController";
import * as visitorController from "../controllers/visitorController";
import * as friendLinkController from "../controllers/friendLinkController";
import * as navController from "../controllers/navController";
import * as holidayController from "../controllers/holidayController";
import * as hotController from "../controllers/hotController";
import * as miscController from "../controllers/miscController";
import * as articleController from "../controllers/articleController";

const apiRouter = new Hono<{ Bindings: Bindings; Variables: AuthVariables }>();

// 高频/写接口限流规则
const captchaLimit = createRateLimit({
  prefix: "captcha",
  windowSeconds: 60,
  max: 20,
  message: "验证码获取过于频繁，请稍后再试"
});

const loginLimit = createRateLimit({
  prefix: "login",
  windowSeconds: 60,
  max: 10,
  message: "登录请求过于频繁，请 1 分钟后再试"
});

const visitorSyncLimit = createRateLimit({
  prefix: "visitor_sync",
  windowSeconds: 60,
  max: 10,
  message: "访客同步过于频繁，请稍后再试"
});

const guestbookSubmitLimit = createRateLimit([
  {
    prefix: "gb_short",
    windowSeconds: 10,
    max: 1,
    message: "提交过于频繁，请 10 秒后再试"
  },
  {
    prefix: "gb_hour",
    windowSeconds: 3600,
    max: 20,
    message: "当前小时留言次数已达上限，请稍后再试"
  }
]);

const friendLinkApplyLimit = createRateLimit({
  prefix: "flink_apply",
  windowSeconds: 3600,
  max: 3,
  message: "友链申请过于频繁，请 1 小时后再试"
});

// 后台管理接口统一鉴权拦截
apiRouter.use("/getInfo", requireAdminAuth);
apiRouter.use("/admin/*", requireAdminAuth);
apiRouter.use("/guestbook/manage/*", requireAdminAuth);

// 鉴权与管理员登录接口
apiRouter.get("/captchaImage", captchaLimit, authController.getCaptchaImage);
apiRouter.post("/login", loginLimit, authController.login);
apiRouter.get("/getInfo", authController.getUserInfo);
apiRouter.post("/logout", authController.logout);

// 从 Cloudflare D1 数据库读取用户信息
apiRouter.get("/user", async (c) => {
  try {
    const d1 = c.env?.DB ?? c.env?.minimalist_db;
    if (d1) {
      const db = getDb(d1);
      const userList = await db.select().from(schema.users).limit(1);
      const targetUser = userList?.[0];
      if (targetUser?.username) {
        return success(c, {
          name: targetUser.username
        });
      }
    }
  } catch (error) {
    console.error("读取 D1 数据库异常:", error);
  }

  // 本地未绑定 D1 或无数据时默认返回 'kj22'
  return success(c, {
    name: "kj22"
  });
});

// 前台公开接口（游客免登录）
apiRouter.get("/stats/online", visitorController.getOnlineStats);
apiRouter.post("/guestbook/visitor/sync", visitorSyncLimit, visitorController.syncVisitor);
apiRouter.get("/guestbook/list", guestbookController.getOpenList);
apiRouter.post("/guestbook", guestbookSubmitLimit, guestbookController.submitOpen);
apiRouter.post("/guestbook/submit", guestbookSubmitLimit, guestbookController.submitOpen);

// 后台访客用户管理接口
apiRouter.get("/admin/visitor/list", visitorController.getVisitorList);
apiRouter.delete("/admin/visitor/:id", visitorController.removeVisitor);
apiRouter.post("/admin/visitor/batch-delete", visitorController.batchRemoveVisitors);

// 后台管理接口（供管理端使用）
apiRouter.get("/guestbook/manage/list", guestbookController.getManageList);
apiRouter.get("/guestbook/manage/:id", guestbookController.getManageDetail);
apiRouter.put("/guestbook/manage/:id/status", guestbookController.changeStatus);
apiRouter.delete("/guestbook/manage/:id", guestbookController.removeComment);
apiRouter.post("/guestbook/manage/batch-delete", guestbookController.batchRemoveComments);
apiRouter.post("/guestbook/manage/reply", guestbookController.replyComment);
apiRouter.put("/guestbook/manage/reply/:id", guestbookController.editReply);
apiRouter.get("/guestbook/manage/audit-logs/:id", guestbookController.getAuditLogs);

// 友情链接（探索好站）接口
apiRouter.get("/friend-links", friendLinkController.getOpenList);
apiRouter.post("/friend-links/apply", friendLinkApplyLimit, friendLinkController.apply);
apiRouter.get("/admin/friend-links", friendLinkController.getManageList);
apiRouter.post("/admin/friend-links", friendLinkController.createLink);
apiRouter.put("/admin/friend-links/:id/status", friendLinkController.changeStatus);
apiRouter.put("/admin/friend-links/:id", friendLinkController.updateInfo);
apiRouter.delete("/admin/friend-links/:id", friendLinkController.remove);

// 文章模块（纯文章，本地练习 Agent 用；新增走后台鉴权）
apiRouter.get("/articles", articleController.getList);
apiRouter.get("/articles/:id", articleController.getDetail);
apiRouter.get("/admin/articles", articleController.getManageList);
apiRouter.post("/admin/articles", articleController.create);
apiRouter.put("/admin/articles/:id", articleController.update);
apiRouter.delete("/admin/articles/:id", articleController.remove);

// 导航工具接口
apiRouter.get("/nav/tools", navController.getPublicTools);

// 法定节假日接口（自动更新，KV 缓存）
apiRouter.get("/holidays", holidayController.getHolidays);

// 热搜聚合接口（KV 缓存 30 分钟）
apiRouter.get("/hot", hotController.getHotList);

// 历史上的今天（KV 按日缓存）
apiRouter.get("/history-today", miscController.getHistoryToday);
apiRouter.get("/admin/nav/categories", navController.getManageCategoryList);
apiRouter.post("/admin/nav/categories", navController.createCategory);
apiRouter.put("/admin/nav/categories/:id", navController.updateCategory);
apiRouter.delete("/admin/nav/categories/:id", navController.deleteCategory);
apiRouter.get("/admin/nav/categories/:id/items", navController.getCategoryItems);
apiRouter.post("/admin/nav/items", navController.createItem);
apiRouter.put("/admin/nav/items/:id", navController.updateItem);
apiRouter.delete("/admin/nav/items/:id", navController.deleteItem);
apiRouter.post("/admin/nav/items/batch-delete", navController.batchDeleteItems);
apiRouter.post("/admin/nav/items/batch-update-category", navController.batchUpdateItemCategory);
apiRouter.post("/admin/nav/batch-import", navController.batchImport);

export default apiRouter;
