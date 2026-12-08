<template>
  <div class="page-container hub-layout flex-1 flex flex-col">
    <div class="hub-wrapper flex-1 w-full max-w-1440px mx-auto px-4 md:px-8 py-6 flex gap-8 items-start relative">
      <!-- PC 端左侧固定粘性侧边栏 (Sidebar)：展示当前大类对应的子分类（移动端彻底不渲染） -->
      <aside
        v-if="currentNavMode !== 'tools' && !isMobile"
        class="hub-sidebar hidden md:flex flex-col w-56 flex-shrink-0 sticky top-[76px] max-h-[calc(100vh-96px)] p-3 rounded-2xl border"
      >
        <div class="sidebar-header pb-2 mb-2 border-b flex items-center justify-between">
          <span class="text-xs font-bold text-muted uppercase tracking-wider">
            {{ currentNavMode === 'system' ? '系统分类' : (currentNavMode === 'tools' ? '工具分类' : '收藏目录') }}
          </span>
          <span class="text-xs px-2 py-0.5 rounded-full bg-[var(--primary-light)] text-[var(--primary-color)] font-medium">
            {{ displayCategories.length }}
          </span>
        </div>

        <!-- 侧栏分类滚动锚点列表 -->
        <nav class="sidebar-nav flex-1 overflow-y-auto flex flex-col gap-1 pr-1 custom-scrollbar">
          <a
            v-for="cat in displayCategories"
            :key="cat.id"
            :href="`#category-${cat.id}`"
            class="sidebar-item flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer"
            :class="{ 'is-active': activeSection === cat.id }"
            @click.prevent="scrollToCategory(cat.id)"
          >
            <span class="truncate flex-1 min-w-0 pr-1">{{ cat.name }}</span>
            <span class="sidebar-item-count text-[11px] opacity-60 flex-shrink-0">
              {{ cat.items.length }}
            </span>
          </a>
        </nav>
      </aside>

      <!-- 右侧主内容区 (Main Content) -->
      <main class="hub-main flex-1 min-w-0 flex flex-col gap-6">
        <!-- 聚合搜索区与轻量书签工具栏（导航工具模式下不展示） -->
        <section v-if="currentNavMode !== 'tools'" class="search-section w-full flex flex-col gap-2">
          <SearchBar v-model="searchKeyword" />

          <!-- 工具栏：仅在 PC 端展示 -->
          <div class="bookmark-toolbar hidden md:flex items-center justify-between px-1 text-xs">
            <span class="text-muted text-[11px]">
              {{ currentNavMode === 'bookmarks' ? `已载入 ${customCount} 个个人本地书签` : (currentNavMode === 'tools' ? `已收录 ${toolsCount} 个自研工具及开源项目` : '') }}
            </span>
            <div v-if="currentNavMode === 'bookmarks'" class="flex items-center gap-3">
              <el-tooltip
                content="快捷键：Ctrl+Shift+O 打开浏览器书签 ➔ 导出书签为 html ➔ 点击此处即可一键导入。"
                placement="top"
                :show-after="200"
              >
                <button
                  type="button"
                  class="toolbar-btn cursor-pointer flex items-center gap-1"
                  @click="triggerImport"
                >
                  <span>导入浏览器收藏夹</span>
                  <span class="help-tip-icon text-[11px] opacity-70">ⓘ</span>
                </button>
              </el-tooltip>

              <template v-if="currentNavMode === 'bookmarks' && customCount > 0">
                <span class="text-muted opacity-40">|</span>
                <button
                  type="button"
                  class="toolbar-btn text-red-400 hover:text-red-500 cursor-pointer"
                  @click="clearCustomBookmarks"
                >
                  清空收藏
                </button>
              </template>
            </div>
          </div>
        </section>

        <!-- 常用直达区块（仅系统导航下展示，置顶优先 + 最近访问，无数据或搜索中自动隐藏） -->
        <section
          v-if="currentNavMode === 'system' && !hasActiveSearch && hasQuickAccess"
          class="quick-access-section flex flex-col gap-3"
        >
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <h2 class="category-title text-base sm:text-lg font-bold m-0">常用直达</h2>
              <el-tag size="small" type="info" round class="category-tag">
                {{ displayQuickAccessItems.length }}
              </el-tag>
            </div>
            <button
              v-if="hasRecent"
              type="button"
              class="quick-clear-btn text-xs cursor-pointer"
              @click="clearRecent"
            >
              清空最近
            </button>
          </div>
          <div class="cards-grid grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
            <NavCard
              v-for="item in displayQuickAccessItems"
              :key="`qa-${item.id || item.url}`"
              :item="item"
            />
          </div>
        </section>

        <!-- 搜索状态与实时统计反馈 -->
        <section v-if="hasActiveSearch && currentNavMode !== 'tools'" class="search-feedback-section p-3 rounded-lg border">
          <div class="search-feedback-header flex items-center justify-between text-sm">
            <span>
              在当前导航中搜索 "<b>{{ searchKeyword }}</b>" 共有 <b>{{ totalMatchCount }}</b> 个匹配项
            </span>
            <el-button
              type="primary"
              link
              size="small"
              class="clear-search-btn"
              @click="clearSearch"
            >
              清空筛选
            </el-button>
          </div>
        </section>

        <!-- 导航卡片矩阵列表 -->
        <div
          v-if="hasResults"
          class="categories-container flex flex-col gap-10"
          :class="{ 'is-entering': isEntering }"
        >
          <section
            v-for="(cat, idx) in displayCategories"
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

            <!-- UnoCSS 响应式网格切块：全端统一双列及以上自适应（移动端两个一行） -->
            <div class="cards-grid grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
              <NavCard
                v-for="item in cat.items"
                :key="item.id"
                :item="item"
                :highlight-keyword="searchKeyword"
              />
            </div>
          </section>
        </div>

        <!-- 数据加载中占位（保持与友链、留言模块一致的轻量风格） -->
        <div
          v-else-if="isNavLoading && !hasResults"
          class="py-16 flex flex-col items-center justify-center gap-2.5 text-[var(--text-muted)]"
        >
          <el-icon class="is-loading" :size="20" color="var(--primary-color)">
            <Loading />
          </el-icon>
          <span class="text-xs tracking-wide">导航数据载入中...</span>
        </div>

        <!-- 收藏导航为空时的专属引导空状态（仅桌面端展示） -->
        <section
          v-else-if="currentNavMode === 'bookmarks' && !hasActiveSearch && !isMobile"
          class="empty-state flex flex-col items-center justify-center py-16 px-4 rounded-2xl border border-dashed gap-4 text-center"
        >
          <div class="text-5xl">📂</div>
          <h3 class="text-base font-semibold m-0">暂无收藏导航数据</h3>
          <p class="empty-text text-xs max-w-400px m-0">
            按快捷键 <kbd class="px-1.5 py-0.5 rounded bg-[var(--bg-surface-soft)] border border-[var(--border-color)]">Ctrl+Shift+O</kbd> 导出浏览器书签 HTML 文件，然后点击下方按钮一键导入！
          </p>
          <el-button type="primary" round @click="triggerImport">
            立即导入浏览器书签
          </el-button>
        </section>

        <!-- 搜索无结果提示 -->
        <section v-else class="empty-state flex flex-col items-center justify-center py-16 px-4 rounded-2xl border border-dashed gap-4">
          <div class="text-4xl">🔎</div>
          <p class="empty-text text-sm m-0">未找到与 "{{ searchKeyword }}" 相关的导航站点</p>
          <el-button type="primary" @click="clearSearch">
            重置并查看全部
          </el-button>
        </section>
      </main>
    </div>

    <!-- 隐藏的本地文件输入器 -->
    <input
      ref="fileInputRef"
      type="file"
      accept=".html,.htm"
      style="display: none"
      @change="handleFileSelected"
    />
  </div>
</template>

<script setup>
import NavCard from "@/components/NavCard.vue";
import SearchBar from "@/components/SearchBar.vue";
import { useBookmarks } from "@/composables/useBookmarks";
import { useQuickAccess } from "@/composables/useQuickAccess";
import { Loading } from "@element-plus/icons-vue";
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

const route = useRoute();
const router = useRouter();

const {
  currentNavMode,
  activeCategories,
  systemCategories,
  customCount,
  toolsCount,
  isSystemNavLoading,
  isToolNavLoading,
  fetchSystemNav,
  switchNavMode,
  importFromFile,
  clearCustomBookmarks
} = useBookmarks();

const {
  quickAccessItems,
  hasQuickAccess,
  hasRecent,
  clearRecent
} = useQuickAccess();

const displayQuickAccessItems = computed(() => {
  return quickAccessItems.value.slice(0, 8);
});

// 是否处于云端 API 加载中
const isNavLoading = computed(() => {
  return currentNavMode.value === "tools" ? isToolNavLoading.value : isSystemNavLoading.value;
});

watch(
  () => route.path,
  (path) => {
    if (path === "/bookmarks") {
      switchNavMode("bookmarks");
    } else if (path === "/tools") {
      switchNavMode("tools");
    } else if (path === "/" || path === "/system") {
      switchNavMode("system");
    }
  },
  { immediate: true }
);

const searchKeyword = ref("");
const fileInputRef = ref(null);
const activeSection = ref("");
const isMobile = ref(false);
const isEntering = ref(false);
let hasPlayedEntrance = false;
let enterTimer = null;

const updateIsMobile = () => {
  if (typeof window !== "undefined") {
    isMobile.value = window.innerWidth < 768;
    // 移动端不展示收藏导航，若当前处于收藏模式则自动切回系统导航
    if (isMobile.value && (currentNavMode.value === "bookmarks" || route.path === "/bookmarks")) {
      switchNavMode("system");
      if (route.path === "/bookmarks") {
        router.replace("/");
      }
    }
  }
};

// 派生搜索过滤后的分类展示数据（导航工具模式下直接展示全量工具）
const displayCategories = computed(() => {
  if (currentNavMode.value === "tools") {
    return activeCategories.value;
  }
  const query = searchKeyword.value.trim().toLowerCase();
  const base = activeCategories.value;
  if (!query) {
    return base;
  }

  return base
    .map((cat) => {
      const filtered = cat.items.filter((item) => {
        return (
          item.title?.toLowerCase().includes(query) ||
          item.desc?.toLowerCase().includes(query) ||
          item.tag?.toLowerCase().includes(query) ||
          item.url?.toLowerCase().includes(query)
        );
      });
      return {
        ...cat,
        items: filtered
      };
    })
    .filter((cat) => cat.items.length > 0);
});

// 是否处于搜索中状态
const hasActiveSearch = computed(() => {
  return searchKeyword.value.trim().length > 0;
});

// 匹配的总数
const totalMatchCount = computed(() => {
  return displayCategories.value.reduce((total, cat) => total + cat.items.length, 0);
});

// 是否有展示结果
const hasResults = computed(() => {
  return totalMatchCount.value > 0;
});

// 清空搜索
const clearSearch = () => {
  searchKeyword.value = "";
};

const triggerImport = () => {
  if (fileInputRef.value) {
    fileInputRef.value.value = "";
    fileInputRef.value.click();
  }
};

const handleFileSelected = (event) => {
  const file = event.target.files?.[0];
  if (file) {
    importFromFile(file);
  }
};

// 侧边栏平滑锚点跳转
let isManualScrolling = false;
let manualScrollTimer = null;

const scrollToCategory = (id) => {
  activeSection.value = id;
  isManualScrolling = true;

  if (manualScrollTimer) {
    clearTimeout(manualScrollTimer);
  }

  const target = document.getElementById(`category-${id}`);
  if (target) {
    const headerOffset = 80;
    const elementPosition = target.getBoundingClientRect().top;
    const offsetPosition = elementPosition + (window.scrollY ?? window.pageYOffset) - headerOffset;
    window.scrollTo({
      top: offsetPosition,
      behavior: "smooth"
    });
  }

  const unlock = () => {
    isManualScrolling = false;
    window.removeEventListener("scrollend", unlock);
  };

  if ("onscrollend" in window) {
    window.addEventListener("scrollend", unlock, { once: true });
  }
  manualScrollTimer = setTimeout(unlock, 800);
};

// 视口滚动监听与侧边栏高亮联动
let isTicking = false;
const handleScrollSpy = () => {
  if (isManualScrolling) return;

  if (!isTicking) {
    window.requestAnimationFrame(() => {
      if (isManualScrolling) {
        isTicking = false;
        return;
      }

      const cats = displayCategories.value;
      if (!cats.length) {
        isTicking = false;
        return;
      }

      const scrollY = window.scrollY;
      const headerOffset = 90;

      if (window.innerHeight + scrollY >= document.documentElement.scrollHeight - 50) {
        activeSection.value = cats[cats.length - 1].id;
        isTicking = false;
        return;
      }

      for (let i = cats.length - 1; i >= 0; i--) {
        const cat = cats[i];
        const el = document.getElementById(`category-${cat.id}`);
        if (el) {
          const top = el.offsetTop - headerOffset;
          if (scrollY >= top - 20) {
            activeSection.value = cat.id;
            isTicking = false;
            return;
          }
        }
      }

      activeSection.value = cats[0].id;
      isTicking = false;
    });
    isTicking = true;
  }
};

watch(
  () => hasResults.value,
  (hasData) => {
    // 仅在首次有数据呈现时触发轻量错峰进场，避免搜索过滤重排时重复闪烁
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

watch(
  () => displayCategories.value,
  (newVal) => {
    if (newVal.length > 0 && !activeSection.value) {
      activeSection.value = newVal[0].id;
    }
  },
  { immediate: true }
);

onMounted(() => {
  updateIsMobile();
  window.addEventListener("resize", updateIsMobile);
  window.addEventListener("scroll", handleScrollSpy, { passive: true });
  handleScrollSpy();
  fetchSystemNav();
});

onUnmounted(() => {
  window.removeEventListener("resize", updateIsMobile);
  window.removeEventListener("scroll", handleScrollSpy);
  if (manualScrollTimer) {
    clearTimeout(manualScrollTimer);
  }
  if (enterTimer) {
    clearTimeout(enterTimer);
  }
});
</script>

<style lang="scss" scoped>
.hub-layout {
  background-color: transparent;
}

.hub-sidebar {
  animation: hubFadeUp 0.26s cubic-bezier(0.2, 0, 0, 1) both;
}

.search-section {
  animation: hubFadeUp 0.26s cubic-bezier(0.2, 0, 0, 1) 0.04s both;
}

.categories-container.is-entering .category-group {
  animation: hubFadeUp 0.28s cubic-bezier(0.2, 0, 0, 1) var(--enter-delay, 0ms) both;
}

@media (prefers-reduced-motion: reduce) {
  .hub-sidebar,
  .search-section,
  .categories-container.is-entering .category-group {
    animation: none !important;
  }
}

/* 侧边栏样式 */
.hub-sidebar {
  background-color: var(--bg-surface);
  border-color: var(--border-color);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);

  .sidebar-header {
    border-color: var(--border-color);
  }

  .sidebar-item {
    color: var(--text-regular);
    text-decoration: none;

    &:hover {
      background-color: var(--bg-surface-soft);
      color: var(--primary-color);
    }

    &.is-active {
      background-color: var(--primary-light);
      color: var(--primary-color);
      font-weight: 600;

      .sidebar-item-count {
        opacity: 0.9;
        font-weight: 700;
      }
    }
  }
}

.search-feedback-section {
  background-color: var(--primary-light);
  border-color: var(--border-color);
  color: var(--text-primary);
}

.bookmark-toolbar {
  color: var(--text-muted);

  .toolbar-btn {
    background: transparent;
    border: none;
    padding: 2px 4px;
    font-size: 12px;
    color: var(--text-muted);
    transition: color 0.2s ease;

    &:hover {
      color: var(--primary-color);
    }
  }
}

.category-title {
  color: var(--text-primary);
}

.category-desc {
  color: var(--text-muted);
}

.quick-clear-btn {
  background: transparent;
  border: none;
  padding: 2px 4px;
  color: var(--text-muted);
  transition: color 0.16s ease;

  &:hover {
    color: var(--primary-color);
  }
}

.empty-state {
  background-color: var(--bg-surface);
  border-color: var(--border-color);

  .empty-text {
    color: var(--text-muted);
  }
}
</style>
