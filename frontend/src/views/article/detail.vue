<template>
  <div class="article-detail-page">
    <router-link to="/articles" class="article-back">‹ 返回文章列表</router-link>

    <div v-if="loading" class="article-state">加载中…</div>
    <div v-else-if="!article" class="article-state">文章不存在。</div>
    <article v-else class="article-detail">
      <h1>{{ article.title }}</h1>
      <div class="article-meta">
        <span>{{ formatDate(article.createdAt) }}</span>
        <span>阅读 {{ article.viewCount ?? 0 }}</span>
        <span v-for="tag in parseTags(article.tags)" :key="tag" class="article-tag">{{ tag }}</span>
      </div>
      <div class="article-content">
        <p v-for="(para, idx) in paragraphs" :key="idx">{{ para }}</p>
      </div>
    </article>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import request from "@/utils/request";

const route = useRoute();
const loading = ref(true);
const article = ref(null);

const paragraphs = computed(() =>
  String(article.value?.content ?? "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
);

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
    article.value = await request(`/api/articles/${route.params.id}`);
  } catch {
    article.value = null;
  } finally {
    loading.value = false;
  }
});
</script>

<style lang="scss" scoped>
.article-detail-page {
  max-width: 860px;
  margin: 0 auto;
  padding: 24px 16px 48px;
}

.article-back {
  display: inline-block;
  margin-bottom: 18px;
  color: var(--text-muted);
  text-decoration: none;
  font-size: 14px;

  &:hover {
    color: var(--primary-color);
  }
}

.article-state {
  padding: 48px 0;
  text-align: center;
  color: var(--text-muted);
}

.article-detail {
  h1 {
    font-size: 28px;
    line-height: 1.35;
    margin: 0 0 12px;
  }
}

.article-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 24px;
}

.article-tag {
  padding: 2px 8px;
  border: 1px solid var(--border-color);
  border-radius: 999px;
}

.article-content {
  font-size: 16px;
  line-height: 1.85;

  p {
    margin: 0 0 16px;
    white-space: pre-wrap;
    word-break: break-word;
  }
}
</style>
