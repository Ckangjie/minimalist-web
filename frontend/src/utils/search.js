/**
 * 搜索引擎通道定义（供 SearchBar 与 CommandPalette 共享）
 */
export const SEARCH_ENGINES = [
  { id: "site", name: "站内直搜", icon: "🔍", placeholder: "输入关键词实时过滤导航书签..." },
  { id: "google", name: "Google", icon: "🌐", url: "https://www.google.com/search?q=" },
  { id: "github", name: "GitHub", icon: "🐙", url: "https://github.com/search?q=" },
  { id: "baidu", name: "百度", icon: "🐾", url: "https://www.baidu.com/s?wd=" },
  { id: "bing", name: "Bing", icon: "⚡", url: "https://www.bing.com/search?q=" }
];

/**
 * 外部搜索引擎列表
 */
export const EXTERNAL_SEARCH_ENGINES = SEARCH_ENGINES.filter((item) => item.id !== "site");

/**
 * 将文本按关键词安全拆分为高亮片段（大小写不敏感，避免使用 v-html）
 * @param {string} text 原始文本
 * @param {string} keyword 搜索关键词
 * @returns {Array<{ text: string, isMatch: boolean }>}
 */
export const splitHighlightSegments = (text, keyword) => {
  const source = String(text ?? "");
  const query = String(keyword ?? "").trim();

  if (!source || !query) {
    return source ? [{ text: source, isMatch: false }] : [];
  }

  const lowerSource = source.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const queryLen = lowerQuery.length;
  const segments = [];
  let cursor = 0;

  while (cursor < source.length) {
    const matchIndex = lowerSource.indexOf(lowerQuery, cursor);
    if (matchIndex === -1) {
      segments.push({ text: source.slice(cursor), isMatch: false });
      break;
    }

    if (matchIndex > cursor) {
      segments.push({ text: source.slice(cursor, matchIndex), isMatch: false });
    }

    segments.push({
      text: source.slice(matchIndex, matchIndex + queryLen),
      isMatch: true
    });

    cursor = matchIndex + queryLen;
  }

  return segments;
};

/**
 * 在新标签页执行外部搜索引擎查询
 * @param {object} engine 搜索引擎配置
 * @param {string} query 查询关键词
 */
export const openExternalSearch = (engine, query) => {
  const trimmed = String(query ?? "").trim();
  if (!engine?.url || !trimmed) return;
  const targetUrl = `${engine.url}${encodeURIComponent(trimmed)}`;
  window.open(targetUrl, "_blank", "noopener,noreferrer");
};
