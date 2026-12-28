import { createRouter, createWebHistory } from "vue-router";

const routes = [
  {
    path: "/",
    component: () => import("@/layout/index.vue"),
    children: [
      {
        path: "",
        name: "Home",
        component: () => import("@/views/moyu/index.vue"),
        meta: { title: "摸鱼仪表盘", description: "工资倒计时、程序员黄历、节假日倒计时与今日热搜，上班打开就不想关的摸鱼仪表盘。" }
      },
      {
        path: "life",
        name: "LifeTools",
        component: () => import("@/views/life/index.vue"),
        meta: { title: "生活工具", description: "汇率换算、个税、房贷、日期计算等实用生活工具，不注册、打开就能用。" }
      },
      {
        path: "life/exchange",
        name: "LifeExchange",
        component: () => import("@/views/life/exchange.vue"),
        meta: { title: "汇率换算", description: "人民币与美元、港币、英镑等常用货币实时汇率换算。" }
      },
      {
        path: "life/tax",
        name: "LifeTax",
        component: () => import("@/views/life/tax.vue"),
        meta: { title: "个税计算器", description: "按累计预扣法估算全年工资个税与年终奖个税，附每月预扣明细。" }
      },
      {
        path: "life/loan",
        name: "LifeLoan",
        component: () => import("@/views/life/loan.vue"),
        meta: { title: "房贷计算器", description: "等额本息与等额本金对比，提前还款省息测算。" }
      },
      {
        path: "life/date",
        name: "LifeDate",
        component: () => import("@/views/life/date.vue"),
        meta: { title: "日期计算", description: "日期差、工作日计算、N 天后是哪天。" }
      },
      {
        path: "life/relatives",
        name: "LifeRelatives",
        component: () => import("@/views/life/relatives.vue"),
        meta: { title: "亲戚称呼", description: "点选关系链查亲戚称呼，过年走亲戚不叫错人。" }
      },
      {
        path: "life/qrcode",
        name: "LifeQrcode",
        component: () => import("@/views/life/qrcode.vue"),
        meta: { title: "二维码生成", description: "文本、链接、WiFi 一键转二维码，本地生成不上传。" }
      },
      {
        path: "life/image",
        name: "LifeImage",
        component: () => import("@/views/life/image.vue"),
        meta: { title: "图片压缩", description: "本地压缩图片不上传，证件照、报名图超大小救急。" }
      },
      {
        path: "life/unit",
        name: "LifeUnit",
        component: () => import("@/views/life/unit.vue"),
        meta: { title: "单位换算", description: "长度、重量、面积、温度、数据大小常用单位互换。" }
      },
      {
        path: "tools",
        name: "Tools",
        component: () => import("@/views/index/index.vue"),
        meta: { navMode: "tools", title: "导航工具", description: "不注册、用完即走的隐私工具箱与开源小工具。" }
      },
      {
        // 旧系统导航 / 收藏导航链接统一跳到导航工具
        path: "system",
        redirect: "/tools"
      },
      {
        path: "bookmarks",
        redirect: "/tools"
      },
      {
        path: "guestbook",
        name: "Guestbook",
        component: () => import("@/views/guestbook/index.vue"),
        meta: { title: "留言板", description: "来 Jie Hub 留个言，摸鱼打卡、许愿、吐槽都可以。" }
      },
      {
        path: "explore",
        name: "Explore",
        component: () => import("@/views/explore/index.vue"),
        meta: { title: "探索好站", description: "精选好站推荐与友情链接。" }
      },
      {
        path: "articles",
        name: "Articles",
        component: () => import("@/views/article/index.vue"),
        meta: { title: "文章", description: "学习笔记与记录。" }
      },
      {
        path: "articles/:id",
        name: "ArticleDetail",
        component: () => import("@/views/article/detail.vue"),
        meta: { title: "文章详情", description: "学习笔记与记录。" }
      },
      {
        path: "agent",
        name: "AgentChat",
        component: () => import("@/views/agent/index.vue"),
        meta: { title: "数据助手", description: "RAG 问答 + Agent 调工具（本地练习）。" }
      }
    ]
  },
  {
    path: "/404",
    name: "NotFound",
    component: () => import("@/views/error/404.vue")
  },
  {
    path: "/:pathMatch(.*)*",
    redirect: "/404"
  }
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
});

// 每页独立 title / description（SEO）
const DEFAULT_DESCRIPTION =
  "Jie Hub：摸鱼仪表盘与生活工具箱。工资倒计时、程序员黄历、节假日倒计时、汇率换算等实用小工具，不注册、打开就能用。";

router.afterEach((to) => {
  const title = to.meta?.title;
  document.title = title ? `${title} - Jie Hub` : "Jie Hub - 摸鱼有道，生活有料";
  const description = to.meta?.description || DEFAULT_DESCRIPTION;
  let meta = document.querySelector('meta[name="description"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.setAttribute("name", "description");
    document.head.appendChild(meta);
  }
  meta.setAttribute("content", description);
});

export default router;
