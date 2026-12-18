<template>
  <div class="page-container life-layout flex-1 flex flex-col">
    <div class="life-wrapper flex-1 w-full max-w-1440px mx-auto px-4 md:px-8 py-6 flex flex-col gap-5">
      <section class="flex flex-col gap-1">
        <h1 class="life-title text-xl sm:text-2xl font-bold m-0">生活工具</h1>
        <p class="life-subtitle text-xs sm:text-sm m-0">不注册、打开就能用的小工具，数据只在你的浏览器里算</p>
      </section>

      <section class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        <router-link
          v-for="tool in tools"
          :key="tool.path"
          :to="tool.path"
          class="tool-card p-4 rounded-2xl border flex flex-col gap-2"
        >
          <span class="text-2xl">{{ tool.icon }}</span>
          <span class="tool-name text-sm font-bold">{{ tool.name }}</span>
          <span class="tool-desc text-xs">{{ tool.desc }}</span>
        </router-link>

        <div
          v-for="tool in comingSoon"
          :key="tool.name"
          class="tool-card is-coming p-4 rounded-2xl border border-dashed flex flex-col gap-2"
        >
          <span class="text-2xl">{{ tool.icon }}</span>
          <span class="tool-name text-sm font-bold">{{ tool.name }}</span>
          <span class="tool-desc text-xs">{{ tool.desc }} · 即将上线</span>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
const tools = [
  {
    icon: "💱",
    name: "汇率换算",
    desc: "人民币与美元、港币、英镑等常用货币实时互换",
    path: "/life/exchange"
  },
  {
    icon: "🧾",
    name: "个税计算器",
    desc: "月薪与年终奖税后收入，每月预扣明细",
    path: "/life/tax"
  },
  {
    icon: "🏠",
    name: "房贷计算器",
    desc: "等额本息 / 等额本金对比，提前还款测算",
    path: "/life/loan"
  },
  {
    icon: "📆",
    name: "日期计算",
    desc: "日期差、工作日、N 天后是哪天",
    path: "/life/date"
  },
  {
    icon: "👨‍👩‍👧",
    name: "亲戚称呼",
    desc: "过年走亲戚不叫错人",
    path: "/life/relatives"
  },
  {
    icon: "🔳",
    name: "二维码生成",
    desc: "文本链接、WiFi 一键转二维码",
    path: "/life/qrcode"
  },
  {
    icon: "🖼️",
    name: "图片压缩",
    desc: "本地压缩不上传，证件照救急",
    path: "/life/image"
  },
  {
    icon: "⚖️",
    name: "单位换算",
    desc: "长度重量面积温度数据大小",
    path: "/life/unit"
  }
];

const comingSoon = [];
</script>

<style lang="scss" scoped>
.life-layout {
  background-color: transparent;
}

.life-title {
  color: var(--text-primary);
}

.life-subtitle {
  color: var(--text-muted);
}

.tool-card {
  background-color: var(--bg-surface);
  border-color: var(--border-color);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
  text-decoration: none;
  transition: transform 0.16s ease, border-color 0.16s ease;
  animation: hubFadeUp 0.26s cubic-bezier(0.2, 0, 0, 1) both;

  &:hover {
    transform: translateY(-2px);
    border-color: var(--primary-color);
  }

  &.is-coming {
    opacity: 0.55;
    box-shadow: none;

    &:hover {
      transform: none;
      border-color: var(--border-color);
    }
  }
}

.tool-name {
  color: var(--text-primary);
}

.tool-desc {
  color: var(--text-muted);
}

@media (prefers-reduced-motion: reduce) {
  .tool-card {
    animation: none !important;
  }
}
</style>
