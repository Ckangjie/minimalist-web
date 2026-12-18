<template>
  <div class="page-container hub-layout flex-1 flex flex-col">
    <div class="hub-wrapper flex-1 w-full max-w-1440px mx-auto px-4 md:px-8 py-6 flex gap-8 items-start relative">
      <main class="hub-main flex-1 min-w-0 flex flex-col gap-6">
        <!-- 导航工具卡片矩阵列表 -->
        <div
          v-if="hasResults"
          class="categories-container flex flex-col gap-10"
          :class="{ 'is-entering': isEntering }"
        >
          <section
            v-for="(cat, idx) in toolCategories"
            :id="`category-${cat.id}`"
            :key="`${cat.id}-${cat.items.length}`"
            class="category-group flex flex-col gap-4 scroll-mt-20"
            :style="isEntering ? { '--enter-delay': `${Math.min(idx * 45, 180)}ms` } : undefined"
          >
            <div class="category-header flex flex-col gap-1">
              <div class="category-info flex items-center gap-2">
                <h2 class="category-title text-base sm:text-lg font-bold m-0">{{ cat.name }}</h2>
                <el-tag size="small" type="info" round class="category-tag">
                  {{ cat.items.length }}
                </el-tag>
              </div>
              <p v-if="cat.description" class="category-desc text-xs m-0">{{ cat.description }}</p>
            </div>

            <div class="cards-grid grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
              <NavCard
                v-for="item in cat.items"
                :key="item.id"
                :item="item"
              />
            </div>
          </section>
        </div>

        <!-- 数据加载中占位 -->
        <div
          v-else-if="isToolNavLoading"
          class="py-16 flex flex-col items-center justify-center gap-2.5 text-[var(--text-muted)]"
        >
          <el-icon class="is-loading" :size="20" color="var(--primary-color)">
            <Loading />
          </el-icon>
          <span class="text-xs tracking-wide">导航工具载入中...</span>
        </div>

        <!-- 空状态 -->
        <section v-else class="empty-state flex flex-col items-center justify-center py-16 px-4 rounded-2xl border border-dashed gap-4">
          <div class="text-4xl">🧰</div>
          <p class="empty-text text-sm m-0">暂无导航工具</p>
        </section>
      </main>
    </div>
  </div>
</template>

<script setup>
import NavCard from "@/components/NavCard.vue";
import { useTools } from "@/composables/useTools";
import { Loading } from "@element-plus/icons-vue";
import { computed, onUnmounted, ref, watch } from "vue";

const { toolCategories, isToolNavLoading } = useTools();

const isEntering = ref(false);
let hasPlayedEntrance = false;
let enterTimer = null;

const hasResults = computed(() => {
  return toolCategories.value.some((cat) => (cat.items?.length || 0) > 0);
});

watch(
  () => hasResults.value,
  (hasData) => {
    // 仅在首次有数据呈现时触发轻量错峰进场
    if (hasData && !hasPlayedEntrance) {
      hasPlayedEntrance = true;
      isEntering.value = true;
      enterTimer = setTimeout(() => {
        isEntering.value = false;
      }, 480);
    }
  },
  { immediate: true }
);

onUnmounted(() => {
  if (enterTimer) {
    clearTimeout(enterTimer);
  }
});
</script>

<style lang="scss" scoped>
.hub-layout {
  background-color: transparent;
}

.categories-container.is-entering .category-group {
  animation: hubFadeUp 0.28s cubic-bezier(0.2, 0, 0, 1) var(--enter-delay, 0ms) both;
}

@media (prefers-reduced-motion: reduce) {
  .categories-container.is-entering .category-group {
    animation: none !important;
  }
}

.category-title {
  color: var(--text-primary);
}

.category-desc {
  color: var(--text-muted);
}

.empty-state {
  background-color: var(--bg-surface);
  border-color: var(--border-color);

  .empty-text {
    color: var(--text-muted);
  }
}
</style>
