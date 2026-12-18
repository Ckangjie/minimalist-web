<template>
  <!-- 移动端底部 Tab 栏 -->
  <nav class="mobile-tabbar" aria-label="主导航">
    <router-link
      v-for="tab in TABS"
      :key="tab.path"
      :to="tab.path"
      class="tab-item"
      :class="{ 'is-active': isActive(tab) }"
    >
      <span class="tab-icon">{{ tab.icon }}</span>
      <span class="tab-label">{{ tab.label }}</span>
    </router-link>
  </nav>
</template>

<script setup>
import { useRoute } from "vue-router";

const route = useRoute();

const TABS = [
  { path: "/", label: "摸鱼", icon: "🐟", match: (path) => path === "/" },
  { path: "/life", label: "生活工具", icon: "🧰", match: (path) => path.startsWith("/life") },
  { path: "/tools", label: "导航工具", icon: "🔧", match: (path) => path === "/tools" },
  { path: "/guestbook", label: "留言板", icon: "💬", match: (path) => path === "/guestbook" },
  { path: "/explore", label: "探索好站", icon: "🧭", match: (path) => path === "/explore" }
];

function isActive(tab) {
  return tab.match(route.path);
}
</script>

<style lang="scss" scoped>
.mobile-tabbar {
  // 仅移动端显示，桌面端硬隐藏（不依赖工具类顺序）
  @media (min-width: 768px) {
    display: none !important;
  }

  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 200;
  display: flex;
  background-color: var(--bg-surface);
  border-top: 1px solid var(--border-color);
  padding-bottom: env(safe-area-inset-bottom);
  box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.06);
}

.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 8px 0 6px;
  text-decoration: none;
  color: var(--text-muted);
  transition: color 0.16s ease;

  &.is-active {
    color: var(--primary-color);
  }
}

.tab-icon {
  font-size: 20px;
  line-height: 1.2;
}

.tab-label {
  font-size: 11px;
  font-weight: 600;
}
</style>
