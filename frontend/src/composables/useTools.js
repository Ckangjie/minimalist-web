import { getPublicTools } from "@/api/nav";
import { computed, ref } from "vue";

/**
 * 顶部「导航工具」专属分类数据（接口异常时的预设兜底）
 */
const TOOL_NAV_CATEGORIES = [
  {
    id: "nav-tools",
    name: "导航工具",
    icon: "🧰",
    description: "自研工具资源包与开源项目集合，支持离线包直接下载与 GitHub 仓库直达",
    items: [
      {
        id: "tool-uni-offline-pack",
        title: "UniOfflinePack",
        url: "https://github.com/Ckangjie/uni-packer",
        repoUrl: "https://github.com/Ckangjie/uni-packer",
        desc: "零 Android Studio 依赖的 uni-app 本地离线打包工作台，支持环境一键自愈、证书自动嗅探与极速 APK 编译交付",
        tag: "开源工具",
        icon: "📦"
      },
      {
        id: "tool-bookmark-desk",
        title: "BookmarkDesk",
        url: "https://github.com/Ckangjie/bookmark-desk",
        downloadUrl: "/resources/BookmarkDesk.zip",
        downloadName: "BookmarkDesk.zip",
        repoUrl: "https://github.com/Ckangjie/bookmark-desk",
        desc: "书签管家 BookmarkDesk 是一个本地书签工作台。打开扩展即可在独立标签页里查看、搜索和整理导入的浏览器书签",
        tag: "ZIP",
        isZip: true,
        icon: "📑"
      }
    ]
  }
];

const TOOL_CACHE_KEY = "jie_hub_tool_nav_cache";
const NAV_CACHE_TTL = 5 * 60 * 1000; // 5分钟缓存

// 导航工具：优先读取缓存，无缓存回退至预设结构，异步从 API 实时加载
const toolCategories = ref(loadToolNavCache() ?? TOOL_NAV_CATEGORIES);
const isToolNavLoading = ref(false);

function loadToolNavCache() {
  try {
    const raw = sessionStorage.getItem(TOOL_CACHE_KEY);
    if (!raw) return null;
    const { data, ts } = JSON.parse(raw);
    if (Date.now() - ts < NAV_CACHE_TTL && Array.isArray(data) && data.length > 0) {
      return data;
    }
  } catch {
    // 忽略
  }
  return null;
}

function saveToolNavCache(data) {
  try {
    sessionStorage.setItem(TOOL_CACHE_KEY, JSON.stringify({ data, ts: Date.now() }));
  } catch {
    // 忽略
  }
}

async function fetchToolNav() {
  if (isToolNavLoading.value) return;
  isToolNavLoading.value = true;
  try {
    const data = await getPublicTools();
    if (Array.isArray(data) && data.length > 0) {
      toolCategories.value = data;
      saveToolNavCache(data);
    }
  } catch {
    return;
  } finally {
    isToolNavLoading.value = false;
  }
}

// 应用启动时立即异步拉取
fetchToolNav();

export function useTools() {
  // 导航工具内的资源总数
  const toolsCount = computed(() => {
    return toolCategories.value.reduce((sum, c) => sum + (c.items?.length || 0), 0);
  });

  return {
    toolCategories,
    toolsCount,
    isToolNavLoading,
    fetchToolNav
  };
}
