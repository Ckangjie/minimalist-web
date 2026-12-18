<template>
  <div class="layout">
    <AppHeader class="header" />

    <main class="layout-main main">
      <RouterView v-slot="{ Component }">
        <Transition name="hub-route" mode="out-in" appear>
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <AppFooter class="footer" />

    <!-- 移动端底部 Tab 栏 -->
    <MobileTabBar />

    <!-- 全局全站回到顶部组件（统一全局挂载一次，各路由通用） -->
    <BackToTop />

    <!-- PC 端全站拟物悬挂吊灯开关（全站各页面通用） -->
    <HangingBulb />

    <!-- 全局快捷搜索面板（Ctrl+K / Cmd+K / / 呼出） -->
    <CommandPalette />
  </div>
</template>

<script setup>
import { RouterView } from "vue-router";
import AppFooter from "./AppFooter.vue";
import AppHeader from "./AppHeader.vue";
import MobileTabBar from "./MobileTabBar.vue";
import BackToTop from "@/components/BackToTop.vue";
import CommandPalette from "@/components/CommandPalette.vue";
import HangingBulb from "@/components/HangingBulb.vue";
</script>

<style lang="scss" scoped>
.layout {
  position: relative;
  z-index: 1;
  flex: 1;
  min-height: 100%;
  display: flex;
  flex-direction: column;

  .header {
    position: sticky;
    top: 0;
    z-index: 100;
    flex-shrink: 0;
  }

  .footer {
    flex-shrink: 0;
  }

  .main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }

  // 移动端为底部 Tab 栏预留空间
  @media (max-width: 767px) {
    padding-bottom: calc(60px + env(safe-area-inset-bottom));
  }
}
</style>
