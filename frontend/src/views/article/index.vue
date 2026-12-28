<template>
  <div class="article-page">
    <header class="article-head">
      <h1>文章</h1>
      <p>学习笔记与记录，纯文章模块（本地练习 Agent 用）。</p>
    </header>

    <div v-if="loading" class="article-state">加载中…</div>
    <div v-else-if="!list.length" class="article-state">还没有文章。</div>
    <div v-else class="article-list">
      <router-link
        v-for="item in list"
        :key="item.id"
        :to="`/articles/${item.id}`"
        class="article-card"
      >
        <h2>{{ item.title }}</h2>
        <p v-if="item.summary" class="article-summary">{{ item.summary }}</p>
        <div class="article-meta">
          <span>{{ formatDate(item.createdAt) }}</span>
          <span>阅读 {{ item.viewCount ?? 0 }}</span>
          <span v-for="tag in parseTags(item.tags)" :key="tag" class="article-tag">{{ tag }}</span>
        </div>
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";
import request from "@/utils/request";

const loading = ref(true);
const list = ref([]);

function parseTags(tags) {
  return String(tags ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

function formatDate(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

onMounted(async () => {
  try {
    list.value = (await request("/api/articles")) ?? [];
  } catch {
    list.value = [];
  } finally {
    loading.value = false;
  }
});
</script>

<style lang="scss" scoped>
.article-page {
  max-width: 860px;
  margin: 0 auto;
  padding: 24px 16px 48px;
}

.article-head {
  margin-bottom: 20px;

  h1 {
    font-size: 26px;
    margin: 0 0 6px;
  }

  p {
    margin: 0;
    color: var(--text-muted);
    font-size: 14px;
  }
}

.article-state {
  padding: 48px 0;
  text-align: center;
  color: var(--text-muted);
}

.article-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.article-card {
  display: block;
  padding: 18px 20px;
  border: 1px solid var(--border-color);
  border-radius: 14px;
  background: var(--bg-surface);
  text-decoration: none;
  color: inherit;
  transition: border-color 0.16s ease, transform 0.16s ease;

  &:hover {
    border-color: var(--primary-color);
    transform: translateY(-1px);
  }

  h2 {
    font-size: 18px;
    margin: 0 0 8px;
  }
}

.article-summary {
  margin: 0 0 12px;
  color: var(--text-muted);
  font-size: 14px;
  line-height: 1.6;
}

.article-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: var(--text-muted);
}

.article-tag {
  padding: 2px 8px;
  border: 1px solid var(--border-color);
  border-radius: 999px;
}
</style>
