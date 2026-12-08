<template>
  <div class="search-container w-full max-w-760px mx-auto flex flex-col gap-2">
    <!-- 一体化现代化搜索框：告别生硬的表格输入框，采用精致聚合中枢设计 -->
    <div class="search-bar-unified flex items-center w-full px-3 py-1.5 rounded-xl border transition-all duration-200">
      <!-- 前置查询通道选择（基于 Element Plus Dropdown 定制的高端微交互） -->
      <el-dropdown
        trigger="click"
        placement="bottom-start"
        popper-class="channel-dropdown-popper"
        @command="handleEngineSelect"
      >
        <button
          type="button"
          class="channel-trigger flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg cursor-pointer select-none transition-colors duration-200"
          aria-label="切换搜索引擎通道"
        >
          <span class="channel-name text-sm font-medium">{{ currentEngine.name }}</span>
          <svg class="chevron-icon w-3.5 h-3.5 transition-transform duration-200" viewBox="0 0 12 12" fill="none">
            <path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>

        <template #dropdown>
          <el-dropdown-menu class="channel-menu">
            <el-dropdown-item
              v-for="engine in SEARCH_ENGINES"
              :key="engine.id"
              :command="engine.id"
              class="channel-menu-item flex items-center"
              :class="{ 'is-active': activeEngineId === engine.id }"
            >
              <span class="text-sm font-medium">{{ engine.name }}</span>
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>

      <!-- 竖向微细分割线 -->
      <div class="channel-divider h-5 w-1px mx-2 flex-shrink-0"></div>

      <!-- 输入框主体 -->
      <div class="search-input-field flex-1 flex items-center gap-1.5 min-w-0 pr-1 pl-1">
        <input
          ref="inputRef"
          v-model="internalKeyword"
          type="text"
          class="main-search-input flex-1 min-w-0 bg-transparent border-none outline-none text-sm"
          :placeholder="currentPlaceholder"
          @keydown.enter="handleSearch"
        />
        <button
          v-if="hasKeyword"
          type="button"
          class="clear-input-btn w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-xs cursor-pointer transition-colors duration-200"
          aria-label="清空输入"
          @click="handleClear"
        >
          ✕
        </button>
        <button
          v-if="!isSiteSearch"
          type="button"
          class="external-search-btn px-3 py-1 rounded-lg text-xs font-medium cursor-pointer flex-shrink-0 transition-colors duration-200"
          @click="handleSearch"
        >
          搜索
        </button>
        <button
          v-else-if="!hasKeyword"
          type="button"
          class="shortcut-trigger-btn hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium cursor-pointer flex-shrink-0 transition-colors duration-200"
          title="打开全局快捷搜索面板"
          @click="openPalette"
        >
          <kbd class="shortcut-kbd">{{ shortcutLabel }}</kbd>
        </button>
      </div>
    </div>

    <!-- 实时过滤状态提示（仅在站内筛选且有输入时展示） -->
    <div v-if="isSiteSearch && hasKeyword" class="search-tips px-2 text-xs">
      <span class="tip-active font-medium">
        ✨ 正在实时过滤站内导航
      </span>
    </div>
  </div>
</template>

<script setup>
import { useQuickAccess } from "@/composables/useQuickAccess";
import { openExternalSearch, SEARCH_ENGINES } from "@/utils/search";
import { computed, nextTick, ref, watch } from "vue";

const ENGINE_STORAGE_KEY = "jie_hub_search_engine";

const loadInitialEngine = () => {
  try {
    const saved = localStorage.getItem(ENGINE_STORAGE_KEY);
    if (saved && SEARCH_ENGINES.some((item) => item.id === saved)) {
      return saved;
    }
  } catch {
    // 忽略读取异常
  }
  return "site";
};

const props = defineProps({
  modelValue: {
    type: String,
    default: ""
  }
});

const emit = defineEmits(["update:modelValue"]);

const { openPalette } = useQuickAccess();

const activeEngineId = ref(loadInitialEngine());
const internalKeyword = ref(props.modelValue);
const inputRef = ref(null);

const isMacPlatform =
  typeof navigator !== "undefined" && /mac/i.test(navigator.platform || navigator.userAgent || "");
const shortcutLabel = isMacPlatform ? "⌘ K" : "Ctrl K";

watch(
  () => props.modelValue,
  (newVal) => {
    if (newVal !== internalKeyword.value) {
      internalKeyword.value = newVal;
    }
  }
);

watch(internalKeyword, (val) => {
  if (activeEngineId.value === "site") {
    emit("update:modelValue", val);
  }
});

const hasKeyword = computed(() => {
  return (internalKeyword.value ?? "").trim().length > 0;
});

const isSiteSearch = computed(() => {
  return activeEngineId.value === "site";
});

const currentEngine = computed(() => {
  return SEARCH_ENGINES.find((e) => e.id === activeEngineId.value) ?? SEARCH_ENGINES[0];
});

const currentPlaceholder = computed(() => {
  if (isSiteSearch.value) {
    return currentEngine.value?.placeholder ?? "输入关键词实时过滤导航书签...";
  }
  return `在 ${currentEngine.value.name} 中搜索...`;
});

const handleEngineSelect = (id) => {
  activeEngineId.value = id;
  try {
    localStorage.setItem(ENGINE_STORAGE_KEY, id);
  } catch {
    // 忽略持久化异常
  }
  if (id === "site") {
    emit("update:modelValue", internalKeyword.value);
  } else if (props.modelValue) {
    emit("update:modelValue", "");
  }
  nextTick(() => {
    inputRef.value?.focus();
  });
};

const handleClear = () => {
  internalKeyword.value = "";
  emit("update:modelValue", "");
  inputRef.value?.focus();
};

const handleSearch = () => {
  const query = (internalKeyword.value ?? "").trim();
  if (!query) {
    inputRef.value?.focus();
    return;
  }

  if (isSiteSearch.value) {
    emit("update:modelValue", query);
  } else if (currentEngine.value?.url) {
    openExternalSearch(currentEngine.value, query);
  }
};
</script>

<style lang="scss" scoped>
.search-bar-unified {
  height: 50px;
  background-color: var(--bg-surface);
  border-color: var(--border-color);
  box-shadow: var(--card-shadow);

  &:hover {
    border-color: var(--primary-color);
  }

  &:focus-within {
    border-color: var(--primary-color);
    box-shadow: 0 0 0 3px var(--primary-light), 0 4px 16px rgba(59, 130, 246, 0.12);
  }
}

.channel-trigger {
  background: transparent;
  border: none;
  color: var(--text-primary);

  &:hover {
    background-color: var(--bg-surface-soft);
    color: var(--primary-color);
  }

  .chevron-icon {
    color: var(--text-muted);
  }
}

.channel-divider {
  background-color: var(--border-color);
}

.main-search-input {
  color: var(--text-primary);
  font-size: 15px;

  &::placeholder {
    color: var(--text-muted);
  }
}

.clear-input-btn {
  background-color: var(--bg-surface-soft);
  color: var(--text-muted);
  border: none;

  &:hover {
    background-color: var(--border-color);
    color: var(--text-primary);
  }
}

.external-search-btn {
  background-color: var(--primary-color);
  color: #ffffff;
  border: none;

  &:hover {
    opacity: 0.9;
  }
}

.shortcut-trigger-btn {
  background-color: var(--bg-surface-soft);
  border: 1px solid var(--border-color);
  color: var(--text-muted);

  &:hover {
    border-color: var(--primary-color);
    color: var(--primary-color);
    background-color: var(--primary-light);
  }

  .shortcut-kbd {
    font-family: inherit;
    font-size: 11px;
    line-height: 1.4;
  }
}

.text-muted {
  color: var(--text-muted);
}

.tip-active {
  color: var(--primary-color);
}
</style>

<style lang="scss">
/* 全局覆盖通道下拉弹层样式，适配亮/暗主题 */
.channel-dropdown-popper {
  border-radius: 12px !important;
  background-color: var(--bg-surface) !important;
  border: 1px solid var(--border-color) !important;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.15) !important;
  padding: 4px !important;

  .el-dropdown-menu {
    background-color: transparent !important;
    padding: 0 !important;
  }

  .channel-menu-item {
    border-radius: 8px !important;
    padding: 9px 14px !important;
    margin: 2px 0 !important;
    color: var(--text-regular) !important;
    transition: all 0.15s ease !important;

    &:hover,
    &:focus {
      background-color: var(--primary-light) !important;
      color: var(--primary-color) !important;
    }

    &.is-active {
      background-color: var(--primary-light) !important;
      color: var(--primary-color) !important;
      font-weight: 600 !important;
    }
  }

  .el-popper__arrow::before {
    background-color: var(--bg-surface) !important;
    border-color: var(--border-color) !important;
  }
}
</style>
