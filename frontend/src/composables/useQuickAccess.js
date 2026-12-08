import { ElMessage } from "element-plus";
import { computed, ref } from "vue";

const PINNED_STORAGE_KEY = "jie_hub_pinned_items";
const RECENT_STORAGE_KEY = "jie_hub_recent_items";
const MAX_PINNED = 12;
const MAX_RECENT = 8;

const normalizeItemKey = (itemOrUrl) => {
  if (!itemOrUrl) return "";
  const raw =
    typeof itemOrUrl === "string"
      ? itemOrUrl
      : (itemOrUrl.url || itemOrUrl.repoUrl || itemOrUrl.id || "");
  return String(raw).trim().replace(/\/+$/, "").toLowerCase();
};

const toStoredItem = (item) => ({
  id: item.id ?? normalizeItemKey(item),
  title: item.title ?? "",
  url: item.url ?? "",
  repoUrl: item.repoUrl ?? "",
  downloadUrl: item.downloadUrl ?? "",
  downloadName: item.downloadName ?? "",
  isZip: item.isZip ?? false,
  type: item.type ?? "",
  desc: item.desc ?? "",
  tag: item.tag ?? "",
  icon: item.icon ?? ""
});

const loadList = (storageKey) => {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item) => item && item.title) : [];
  } catch {
    return [];
  }
};

const saveList = (storageKey, list) => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(list));
  } catch {
    // 忽略隐私模式或配额超限异常
  }
};

// 复用全局单例状态，避免开发期 HMR 后不同组件持有不同 ref 实例
const globalState =
  globalThis.__JIE_HUB_QUICK_ACCESS_STATE__ ??
  (globalThis.__JIE_HUB_QUICK_ACCESS_STATE__ = {
    pinnedItems: ref(loadList(PINNED_STORAGE_KEY)),
    recentItems: ref(loadList(RECENT_STORAGE_KEY)),
    isPaletteOpen: ref(false)
  });

const { pinnedItems, recentItems, isPaletteOpen } = globalState;

export function useQuickAccess() {
  const pinnedKeySet = computed(() => {
    return new Set(pinnedItems.value.map((item) => normalizeItemKey(item)).filter(Boolean));
  });

  // 合并置顶与最近访问（置顶优先，最近访问自动排除已置顶项）
  const quickAccessItems = computed(() => {
    const pinned = pinnedItems.value.map((item) => ({
      ...item,
      isPinned: true
    }));
    const recent = recentItems.value
      .filter((item) => !pinnedKeySet.value.has(normalizeItemKey(item)))
      .map((item) => ({
        ...item,
        isPinned: false
      }));
    return [...pinned, ...recent];
  });

  const hasQuickAccess = computed(() => quickAccessItems.value.length > 0);
  const hasRecent = computed(() => {
    return recentItems.value.some((item) => !pinnedKeySet.value.has(normalizeItemKey(item)));
  });

  const isPinned = (itemOrUrl) => {
    const key = normalizeItemKey(itemOrUrl);
    return Boolean(key && pinnedKeySet.value.has(key));
  };

  const togglePin = (item) => {
    const key = normalizeItemKey(item);
    if (!key) return false;

    const hasExisting = pinnedItems.value.some((entry) => normalizeItemKey(entry) === key);
    if (hasExisting) {
      pinnedItems.value = pinnedItems.value.filter((entry) => normalizeItemKey(entry) !== key);
      saveList(PINNED_STORAGE_KEY, pinnedItems.value);
      return false;
    }

    if (pinnedItems.value.length >= MAX_PINNED) {
      ElMessage.warning(`最多可置顶 ${MAX_PINNED} 个常用站点`);
      return false;
    }

    pinnedItems.value = [toStoredItem(item), ...pinnedItems.value];
    saveList(PINNED_STORAGE_KEY, pinnedItems.value);
    return true;
  };

  const recordVisit = (item) => {
    const key = normalizeItemKey(item);
    if (!key || !item?.title) return;

    const filtered = recentItems.value.filter((entry) => normalizeItemKey(entry) !== key);
    recentItems.value = [toStoredItem(item), ...filtered].slice(0, MAX_RECENT);
    saveList(RECENT_STORAGE_KEY, recentItems.value);
  };

  const clearRecent = () => {
    recentItems.value = [];
    try {
      localStorage.removeItem(RECENT_STORAGE_KEY);
    } catch {
      // 忽略异常
    }
    ElMessage.success("已清空最近访问记录");
  };

  const openPalette = () => {
    isPaletteOpen.value = true;
  };

  const closePalette = () => {
    isPaletteOpen.value = false;
  };

  const togglePalette = () => {
    isPaletteOpen.value = !isPaletteOpen.value;
  };

  return {
    pinnedItems,
    recentItems,
    quickAccessItems,
    hasQuickAccess,
    hasRecent,
    isPaletteOpen,
    isPinned,
    togglePin,
    recordVisit,
    clearRecent,
    openPalette,
    closePalette,
    togglePalette
  };
}
