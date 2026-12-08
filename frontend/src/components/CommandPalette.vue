<template>
  <Teleport to="body">
    <Transition name="palette-fade">
      <div
        v-if="isPaletteOpen"
        class="palette-overlay fixed inset-0 z-1200 flex items-start justify-center px-3 pt-[10vh] sm:pt-[12vh]"
        role="dialog"
        aria-modal="true"
        aria-label="全局快捷搜索"
        @click.self="closePalette"
      >
        <div class="palette-panel w-full max-w-640px rounded-2xl border overflow-hidden flex flex-col">
          <!-- 顶部搜索输入行 -->
          <div class="palette-header flex items-center gap-2.5 px-4 py-3 border-b">
            <svg class="w-4.5 h-4.5 flex-shrink-0 text-[var(--text-muted)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" stroke-linecap="round" />
            </svg>
            <input
              ref="inputRef"
              v-model="keyword"
              type="text"
              class="palette-input flex-1 min-w-0 bg-transparent border-none outline-none text-sm"
              placeholder="搜索全站导航、书签、工具，或按 Tab 切换外搜..."
              @keydown="handleInputKeydown"
            />
            <button
              v-if="hasKeyword"
              type="button"
              class="palette-clear-btn w-5.5 h-5.5 rounded-full flex items-center justify-center text-xs cursor-pointer flex-shrink-0"
              aria-label="清空输入"
              @click="keyword = ''"
            >
              ✕
            </button>
            <button
              v-if="hasKeyword"
              type="button"
              class="palette-mode-pill px-2 py-0.5 rounded-md text-[11px] font-medium cursor-pointer flex-shrink-0"
              :class="{ 'is-external': isExternalOnly }"
              title="按 Tab 切换仅外搜/站内聚合"
              @click="toggleExternalMode"
            >
              {{ isExternalOnly ? "外搜模式" : "全站聚合" }}
            </button>
            <kbd class="palette-kbd hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[11px] flex-shrink-0">
              Esc
            </kbd>
          </div>

          <!-- 结果列表 -->
          <div ref="listRef" class="palette-body max-h-[56vh] overflow-y-auto p-2 flex flex-col gap-1 custom-scrollbar">
            <!-- 空输入：常用直达推荐 -->
            <template v-if="!hasKeyword">
              <div v-if="flatDisplayList.length > 0" class="palette-section-title px-2.5 py-1 text-[11px] font-semibold">
                常用直达（置顶与最近访问）
              </div>
              <div v-else class="palette-empty py-10 px-4 text-center flex flex-col items-center gap-2">
                <p class="text-xs m-0">输入关键词可跨「系统导航 / 个人书签 / 导航工具」聚合检索</p>
                <p class="text-[11px] opacity-75 m-0">在任意卡片点击星标置顶，或访问过的站点会自动出现在这里</p>
              </div>
            </template>

            <!-- 有输入且无站内匹配时的提示 -->
            <div
              v-else-if="siteMatchList.length === 0 && !isExternalOnly"
              class="palette-section-title px-2.5 py-1 text-[11px]"
            >
              未找到匹配的站内导航，回车可直接使用外部搜索引擎：
            </div>

            <!-- 统一可键盘选择的结果行 -->
            <button
              v-for="(entry, idx) in flatDisplayList"
              :key="entry.key"
              :data-palette-idx="idx"
              type="button"
              class="palette-item w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl border border-transparent cursor-pointer transition-colors"
              :class="{ 'is-active': activeIndex === idx }"
              @mouseenter="activeIndex = idx"
              @click="handleSelectEntry(entry)"
            >
              <!-- 左侧图标 -->
              <span class="palette-item-icon w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-sm">
                <svg
                  v-if="entry.kind === 'external'"
                  class="w-3.5 h-3.5 text-[var(--text-muted)]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" stroke-linecap="round" />
                </svg>
                <template v-else>
                  {{ (entry.item.title?.trim()?.[0] ?? "J").toUpperCase() }}
                </template>
              </span>

              <!-- 中间标题与描述 -->
              <div class="flex-1 min-w-0 flex flex-col gap-0.5">
                <div class="flex items-center gap-1.5 min-w-0">
                  <span class="palette-item-title text-sm font-medium truncate">
                    <template v-if="entry.kind === 'external'">
                      在 {{ entry.engine.name }} 中搜索「{{ keyword.trim() }}」
                    </template>
                    <template v-else>
                      <template
                        v-for="(seg, sIdx) in splitHighlightSegments(entry.item.title, keyword)"
                        :key="sIdx"
                      >
                        <mark v-if="seg.isMatch" class="palette-highlight">{{ seg.text }}</mark>
                        <template v-else>{{ seg.text }}</template>
                      </template>
                    </template>
                  </span>
                  <span
                    v-if="entry.kind === 'site' && entry.badge"
                    class="palette-source-badge text-[10px] px-1.5 py-0.2 rounded flex-shrink-0"
                    :class="{ 'is-pinned': entry.isPinned }"
                  >
                    {{ entry.badge }}
                  </span>
                </div>
                <p v-if="entry.subtitle" class="palette-item-desc text-[11px] truncate m-0">
                  <template v-if="entry.kind === 'site' && hasKeyword">
                    <template
                      v-for="(seg, sIdx) in splitHighlightSegments(entry.subtitle, keyword)"
                      :key="sIdx"
                    >
                      <mark v-if="seg.isMatch" class="palette-highlight">{{ seg.text }}</mark>
                      <template v-else>{{ seg.text }}</template>
                    </template>
                  </template>
                  <template v-else>{{ entry.subtitle }}</template>
                </p>
              </div>

              <!-- 右侧回车提示 -->
              <span v-if="activeIndex === idx" class="palette-enter-hint text-[11px] flex-shrink-0">
                ↵
              </span>
            </button>
          </div>

          <!-- 底部快捷键指引 -->
          <div class="palette-footer hidden sm:flex items-center justify-between px-4 py-2 border-t text-[11px]">
            <div class="flex items-center gap-3">
              <span class="flex items-center gap-1"><kbd class="palette-kbd px-1 py-0.2 rounded">↑↓</kbd> 选择</span>
              <span class="flex items-center gap-1"><kbd class="palette-kbd px-1 py-0.2 rounded">↵</kbd> 打开</span>
              <span class="flex items-center gap-1"><kbd class="palette-kbd px-1 py-0.2 rounded">Tab</kbd> 切换外搜</span>
            </div>
            <span>跨系统 / 书签 / 工具聚合检索</span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { useBookmarks } from "@/composables/useBookmarks";
import { useQuickAccess } from "@/composables/useQuickAccess";
import {
  EXTERNAL_SEARCH_ENGINES,
  openExternalSearch,
  splitHighlightSegments
} from "@/utils/search";
import { appendSiteRef } from "@/utils/url";
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";

const MAX_SITE_RESULTS = 20;

const { systemCategories, customCategories, toolCategories } = useBookmarks();
const {
  quickAccessItems,
  isPaletteOpen,
  openPalette,
  closePalette,
  togglePalette,
  recordVisit
} = useQuickAccess();

const keyword = ref("");
const activeIndex = ref(0);
const isExternalOnly = ref(false);
const inputRef = ref(null);
const listRef = ref(null);

const hasKeyword = computed(() => keyword.value.trim().length > 0);

// 合并系统导航、个人书签与导航工具的扁平索引
const allIndexedItems = computed(() => {
  const result = [];
  const seenKeys = new Set();

  const appendCategories = (categories, sourceLabel) => {
    for (const cat of categories ?? []) {
      for (const item of cat.items ?? []) {
        const target = item.repoUrl || item.url || "";
        const dedupeKey = (target || item.id || item.title || "").trim().toLowerCase();
        if (!dedupeKey || seenKeys.has(dedupeKey)) continue;
        seenKeys.add(dedupeKey);
        result.push({
          ...item,
          categoryName: cat.name ?? "",
          sourceLabel
        });
      }
    }
  };

  appendCategories(systemCategories.value, "系统");
  appendCategories(customCategories.value, "收藏");
  appendCategories(toolCategories.value, "工具");

  return result;
});

// 站内聚合匹配列表（标题命中权重优先）
const siteMatchList = computed(() => {
  const query = keyword.value.trim().toLowerCase();
  if (!query) return [];

  const matched = [];
  for (const item of allIndexedItems.value) {
    const title = (item.title ?? "").toLowerCase();
    const desc = (item.desc ?? "").toLowerCase();
    const tag = (item.tag ?? "").toLowerCase();
    const url = (item.url ?? "").toLowerCase();
    const catName = (item.categoryName ?? "").toLowerCase();

    let score = 0;
    if (title === query) score = 100;
    else if (title.startsWith(query)) score = 80;
    else if (title.includes(query)) score = 60;
    else if (tag.includes(query) || catName.includes(query)) score = 40;
    else if (desc.includes(query)) score = 25;
    else if (url.includes(query)) score = 15;

    if (score > 0) {
      matched.push({ item, score });
    }
  }

  matched.sort((a, b) => b.score - a.score);
  return matched.slice(0, MAX_SITE_RESULTS).map((entry) => entry.item);
});

// 统一渲染列表（支持键盘上下选择）
const flatDisplayList = computed(() => {
  if (!hasKeyword.value) {
    return quickAccessItems.value.slice(0, 12).map((item) => ({
      key: `qa-${item.id || item.url}`,
      kind: "site",
      item,
      isPinned: Boolean(item.isPinned),
      badge: item.isPinned ? "置顶" : "最近",
      subtitle: item.desc || item.url || ""
    }));
  }

  const externalEntries = EXTERNAL_SEARCH_ENGINES.map((engine) => ({
    key: `ext-${engine.id}`,
    kind: "external",
    engine,
    subtitle: `使用 ${engine.name} 在新标签页检索`
  }));

  if (isExternalOnly.value) {
    return externalEntries;
  }

  const siteEntries = siteMatchList.value.map((item) => ({
    key: `site-${item.sourceLabel}-${item.id || item.url}`,
    kind: "site",
    item,
    isPinned: false,
    badge: item.categoryName ? `${item.sourceLabel} · ${item.categoryName}` : item.sourceLabel,
    subtitle: item.desc || item.url || ""
  }));

  return [...siteEntries, ...externalEntries];
});

watch(flatDisplayList, () => {
  activeIndex.value = 0;
});

watch(keyword, (val) => {
  if (!val.trim()) {
    isExternalOnly.value = false;
  }
});

watch(isPaletteOpen, (open) => {
  document.body.style.overflow = open ? "hidden" : "";
  if (open) {
    keyword.value = "";
    isExternalOnly.value = false;
    activeIndex.value = 0;
    nextTick(() => {
      if (listRef.value) {
        listRef.value.scrollTop = 0;
      }
      inputRef.value?.focus();
    });
  }
});

const toggleExternalMode = () => {
  isExternalOnly.value = !isExternalOnly.value;
  activeIndex.value = 0;
  inputRef.value?.focus();
};

const scrollActiveIntoView = () => {
  nextTick(() => {
    const el = listRef.value?.querySelector(`[data-palette-idx="${activeIndex.value}"]`);
    el?.scrollIntoView?.({ block: "nearest" });
  });
};

const handleSelectEntry = (entry) => {
  if (!entry) return;

  if (entry.kind === "external") {
    openExternalSearch(entry.engine, keyword.value);
    closePalette();
    return;
  }

  const target = entry.item?.repoUrl || entry.item?.url || "";
  if (target) {
    recordVisit(entry.item);
    window.open(appendSiteRef(target), "_blank", "noopener,noreferrer");
  }
  closePalette();
};

const handleInputKeydown = (event) => {
  const total = flatDisplayList.value.length;

  if (event.key === "Escape") {
    event.preventDefault();
    closePalette();
    return;
  }

  if (event.key === "Tab" && hasKeyword.value) {
    event.preventDefault();
    toggleExternalMode();
    return;
  }

  if (event.key === "ArrowDown" && total > 0) {
    event.preventDefault();
    activeIndex.value = (activeIndex.value + 1) % total;
    scrollActiveIntoView();
    return;
  }

  if (event.key === "ArrowUp" && total > 0) {
    event.preventDefault();
    activeIndex.value = (activeIndex.value - 1 + total) % total;
    scrollActiveIntoView();
    return;
  }

  if (event.key === "Enter" && total > 0) {
    event.preventDefault();
    handleSelectEntry(flatDisplayList.value[activeIndex.value]);
  }
};

const isEditableElement = (target) => {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tagName = target.tagName;
  return (
    tagName === "INPUT" ||
    tagName === "TEXTAREA" ||
    tagName === "SELECT" ||
    target.isContentEditable
  );
};

const handleGlobalKeydown = (event) => {
  const key = event.key?.toLowerCase();

  if ((event.ctrlKey || event.metaKey) && key === "k") {
    event.preventDefault();
    togglePalette();
    return;
  }

  if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey) {
    if (!isPaletteOpen.value && !isEditableElement(event.target)) {
      event.preventDefault();
      openPalette();
    }
    return;
  }

  if (event.key === "Escape" && isPaletteOpen.value) {
    event.preventDefault();
    closePalette();
  }
};

onMounted(() => {
  window.addEventListener("keydown", handleGlobalKeydown);
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleGlobalKeydown);
  document.body.style.overflow = "";
});
</script>

<style lang="scss" scoped>
.palette-overlay {
  background-color: rgba(15, 23, 42, 0.48);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

.palette-panel {
  background-color: var(--bg-surface);
  border-color: var(--border-color);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.22);
}

:global(html.dark) .palette-overlay {
  background-color: rgba(2, 6, 23, 0.74);
}

:global(html.dark) .palette-panel {
  background-color: #172033;
  border-color: rgba(148, 163, 184, 0.28);
  box-shadow:
    0 24px 64px rgba(0, 0, 0, 0.72),
    0 0 0 1px rgba(96, 165, 250, 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

:global(html.dark) .palette-header,
:global(html.dark) .palette-footer {
  border-color: rgba(148, 163, 184, 0.16);
}

:global(html.dark) .palette-input::placeholder,
:global(html.dark) .palette-section-title,
:global(html.dark) .palette-footer {
  color: #94a3b8;
}

:global(html.dark) .palette-kbd {
  background-color: rgba(30, 41, 59, 0.9);
  border-color: rgba(148, 163, 184, 0.26);
  color: #cbd5e1;
}

.palette-header,
.palette-footer {
  border-color: var(--border-color);
}

.palette-input {
  color: var(--text-primary);

  &::placeholder {
    color: var(--text-muted);
  }
}

.palette-clear-btn {
  background-color: var(--bg-surface-soft);
  color: var(--text-muted);
  border: none;

  &:hover {
    background-color: var(--border-color);
    color: var(--text-primary);
  }
}

.palette-mode-pill {
  background-color: var(--bg-surface-soft);
  color: var(--text-muted);
  border: 1px solid var(--border-color);
  transition: color 0.15s ease, background-color 0.15s ease, border-color 0.15s ease;

  &.is-external,
  &:hover {
    background-color: var(--primary-light);
    color: var(--primary-color);
    border-color: var(--primary-color);
  }
}

.palette-kbd {
  background-color: var(--bg-surface-soft);
  border: 1px solid var(--border-color);
  color: var(--text-muted);
  font-family: inherit;
}

.palette-section-title,
.palette-empty,
.palette-footer {
  color: var(--text-muted);
}

.palette-item {
  background: transparent;
  border: 1px solid transparent;
  outline: none;

  &.is-active {
    background-color: var(--primary-light);
    border-color: color-mix(in srgb, var(--primary-color) 24%, transparent);

    .palette-item-icon {
      background-color: var(--primary-color);
      color: #ffffff;

      svg {
        color: #ffffff;
      }
    }

    .palette-item-title,
    .palette-enter-hint {
      color: var(--primary-color);
    }

    .palette-source-badge {
      background-color: var(--bg-surface);
      border-color: transparent;
    }
  }
}

.palette-item-icon {
  background-color: var(--bg-surface-soft);
  color: var(--text-primary);
  font-weight: 700;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.palette-item-title {
  color: var(--text-primary);
}

.palette-item-desc {
  color: var(--text-muted);
}

.palette-source-badge {
  background-color: var(--bg-surface-soft);
  color: var(--text-muted);
  border: 1px solid var(--border-color);

  &.is-pinned {
    background-color: var(--primary-light);
    color: var(--primary-color);
    border-color: transparent;
  }
}

.palette-enter-hint {
  color: var(--text-muted);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: 5px;
  padding: 1px 6px;
  line-height: 1.4;
  font-weight: 600;
}

.palette-highlight {
  background-color: transparent;
  color: var(--primary-color);
  padding: 0;
  font-weight: 700;
}

.palette-fade-enter-active,
.palette-fade-leave-active {
  transition: opacity 0.16s ease;

  .palette-panel {
    transition: transform 0.16s cubic-bezier(0.2, 0, 0, 1);
  }
}

.palette-fade-enter-from,
.palette-fade-leave-to {
  opacity: 0;

  .palette-panel {
    transform: translateY(-8px) scale(0.98);
  }
}
</style>
