/**
 * 热搜聚合服务
 * 数据源：百度热搜 / 微博热搜 / 抖音热榜 / 今日头条 / B站热搜（各平台公开接口）
 * 策略：KV 缓存 30 分钟；单源失败不影响其他源，失败源返回空列表
 */

export interface HotItem {
  title: string;
  url: string;
  hot?: string;
}

export interface HotSource {
  key: string;
  name: string;
  items: HotItem[];
}

export interface HotData {
  updatedAt: string;
  sources: HotSource[];
}

const CACHE_KEY = "hotlist:all";
const CACHE_TTL_SECONDS = 30 * 60;
const ITEM_LIMIT = 15;

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "zh-CN,zh;q=0.9"
};

const fetchJson = async (url: string, headers: Record<string, string> = {}): Promise<any> => {
  const response = await fetch(url, { headers: { ...BROWSER_HEADERS, ...headers } });
  if (!response.ok) {
    throw new Error(`数据源响应 ${response.status}`);
  }
  return response.json();
};

const fetchBaidu = async (): Promise<HotItem[]> => {
  const data = await fetchJson("https://top.baidu.com/api/board?platform=wise&tab=realtime");
  const list = data?.data?.cards?.[0]?.content?.[0]?.content ?? [];
  return list
    .filter((item: any) => item?.word)
    .slice(0, ITEM_LIMIT)
    .map((item: any) => ({
      title: item.word,
      url: item.url || `https://www.baidu.com/s?wd=${encodeURIComponent(item.word)}`
    }));
};

const fetchBilibili = async (): Promise<HotItem[]> => {
  // 首选热搜词接口（Workers 出口下热门/排行榜接口易被 412 限流，此接口相对宽松）
  try {
    const data = await fetchJson(
      `https://api.bilibili.com/x/web-interface/search/square?limit=${ITEM_LIMIT}`,
      { Referer: "https://search.bilibili.com/", Origin: "https://search.bilibili.com" }
    );
    const list = data?.data?.trending?.list ?? [];
    if (list.length) {
      return list.slice(0, ITEM_LIMIT).map((item: any) => ({
        title: item.show_name || item.keyword,
        url: `https://search.bilibili.com/all?keyword=${encodeURIComponent(item.keyword)}`,
        hot: item.heat_score ? String(item.heat_score) : undefined
      }));
    }
    throw new Error("热搜词接口无数据");
  } catch {
    // 备用：热门视频接口
    const data = await fetchJson(`https://api.bilibili.com/x/web-interface/popular?ps=${ITEM_LIMIT}&pn=1`, {
      Referer: "https://www.bilibili.com/"
    });
    const list = (data?.data?.list ?? []).slice(0, ITEM_LIMIT);
    return list.map((item: any) => ({
      title: item.title,
      url: item.short_link_v2 || `https://www.bilibili.com/video/${item.bvid}`,
      hot: item.stat?.view ? `${(item.stat.view / 10000).toFixed(1)}万播放` : undefined
    }));
  }
};

const fetchWeibo = async (): Promise<HotItem[]> => {
  const data = await fetchJson("https://weibo.com/ajax/side/hotSearch", {
    Referer: "https://weibo.com/"
  });
  const list = data?.data?.realtime ?? [];
  return list
    .filter((item: any) => item?.word)
    .slice(0, ITEM_LIMIT)
    .map((item: any) => ({
      title: item.word,
      url: `https://s.weibo.com/weibo?q=${encodeURIComponent(`#${item.word}#`)}`,
      hot: item.num ? String(item.num) : undefined
    }));
};

const fetchDouyin = async (): Promise<HotItem[]> => {
  const data = await fetchJson(
    "https://www.douyin.com/aweme/v1/web/hot/search/list/?device_platform=webapp&aid=6383&channel=channel_pc_web&detail_list=1",
    { Referer: "https://www.douyin.com/" }
  );
  const list = data?.data?.word_list ?? [];
  return list
    .filter((item: any) => item?.word)
    .slice(0, ITEM_LIMIT)
    .map((item: any) => ({
      title: item.word,
      url: `https://www.douyin.com/search/${encodeURIComponent(item.word)}`,
      hot: item.hot_value ? String(item.hot_value) : undefined
    }));
};

const fetchToutiao = async (): Promise<HotItem[]> => {
  const data = await fetchJson("https://www.toutiao.com/hot-event/hot-board/?origin=toutiao_pc", {
    Referer: "https://www.toutiao.com/"
  });
  const list = data?.data ?? [];
  return list
    .filter((item: any) => item?.Title)
    .slice(0, ITEM_LIMIT)
    .map((item: any) => ({
      title: item.Title,
      url: item.Url || `https://www.toutiao.com/search/?keyword=${encodeURIComponent(item.Title)}`,
      hot: item.HotValue ? String(item.HotValue) : undefined
    }));
};

const SOURCE_FETCHERS: Array<{ key: string; name: string; fetch: () => Promise<HotItem[]> }> = [
  { key: "baidu", name: "百度热搜", fetch: fetchBaidu },
  { key: "weibo", name: "微博热搜", fetch: fetchWeibo },
  { key: "douyin", name: "抖音热榜", fetch: fetchDouyin },
  { key: "toutiao", name: "今日头条", fetch: fetchToutiao },
  { key: "bilibili", name: "B站热搜", fetch: fetchBilibili }
];

/**
 * 获取热搜聚合（带 KV 缓存，本地 Bun 运行时无 KV 则直连数据源）
 */
export const getHotList = async (kv: KVNamespace | undefined): Promise<HotData> => {
  if (kv) {
    try {
      const cached = await kv.get(CACHE_KEY, "json");
      if (cached) {
        return cached as HotData;
      }
    } catch {
      // 缓存读取失败不影响主流程
    }
  }

  const results = await Promise.allSettled(SOURCE_FETCHERS.map((source) => source.fetch()));
  const sources: HotSource[] = SOURCE_FETCHERS.map((source, index) => {
    const result = results[index];
    return {
      key: source.key,
      name: source.name,
      items: result.status === "fulfilled" ? result.value : []
    };
  });

  const data: HotData = {
    updatedAt: new Date().toISOString(),
    sources
  };

  // 至少一个源成功才写缓存，避免把全空结果缓存 30 分钟
  if (kv && sources.some((source) => source.items.length > 0)) {
    try {
      await kv.put(CACHE_KEY, JSON.stringify(data), {
        expirationTtl: CACHE_TTL_SECONDS
      });
    } catch {
      // 缓存写入失败不影响主流程
    }
  }

  return data;
};
