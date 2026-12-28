<template>
  <div class="agent-page">
    <div class="agent-head">
      <h1>数据助手</h1>
      <p>问用户、评论、文章——工具查精确数据，RAG 查文章正文（本地练习）</p>
    </div>

    <div ref="listRef" class="chat-list">
      <div v-if="!messages.length" class="empty">
        <p>试试这些问题：</p>
        <div class="chips">
          <button v-for="q in examples" :key="q" @click="ask(q)">{{ q }}</button>
        </div>
      </div>

      <div
        v-for="(m, i) in messages"
        :key="i"
        class="msg-row"
        :class="m.role"
      >
        <div class="bubble">
          <div v-if="m.trace?.length" class="trace">
            <span v-for="(t, j) in m.trace" :key="j" class="trace-item">
              🔧 {{ t.tool }}
            </span>
          </div>
          <div class="text">{{ m.content }}</div>
        </div>
      </div>

      <div v-if="loading && !messages[messages.length - 1]?.content" class="msg-row assistant">
        <div class="bubble"><div class="text thinking">倒腾中…</div></div>
      </div>
    </div>

    <form class="chat-input" @submit.prevent="submit">
      <input
        v-model="input"
        placeholder="问点什么，如：最近 30 天新增了多少用户？"
        :disabled="loading"
      />
      <button type="submit" :disabled="loading || !input.trim()">发送</button>
    </form>
  </div>
</template>

<script setup>
import { nextTick, ref } from "vue";

const AGENT_BASE = "http://127.0.0.1:8000";

const examples = [
  "最近 30 天新增了多少用户？",
  "评论最多的人是谁？",
  "文章里说嵌入模型为什么不能中途换？",
  "一共有几篇文章，阅读量最高的是哪篇？"
];

const messages = ref([]);
const input = ref("");
const loading = ref(false);
const listRef = ref(null);

async function scrollBottom() {
  await nextTick();
  if (listRef.value) listRef.value.scrollTop = listRef.value.scrollHeight;
}

async function ask(question) {
  if (loading.value) return;
  const history = messages.value.map((m) => ({
    role: m.role,
    content: m.content
  }));
  messages.value.push({ role: "user", content: question });
  messages.value.push({ role: "assistant", content: "", trace: [] });
  // 必须取响应式代理再改，改原始对象页面不刷新
  const reply = messages.value[messages.value.length - 1];
  loading.value = true;
  scrollBottom();
  try {
    const res = await fetch(`${AGENT_BASE}/api/agent/chat/stream`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, history })
    });
    if (!res.ok || !res.body) throw new Error("bad response");

    // SSE 解析：逐块读，data: {...} 一行一个事件
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const event = JSON.parse(line.slice(5).trim());
        if (event.type === "tool") {
          reply.trace.push({ tool: event.tool });
        } else if (event.type === "delta") {
          reply.content += event.text; // 打字机：逐字拼
        }
        scrollBottom();
      }
    }
    if (!reply.content) reply.content = "（无回答）";
  } catch (e) {
    reply.content =
      "连不上 Agent 服务（127.0.0.1:8000），先启动 FastAPI 后端再试。";
  } finally {
    loading.value = false;
    scrollBottom();
  }
}

function submit() {
  const q = input.value.trim();
  if (!q) return;
  input.value = "";
  ask(q);
}
</script>

<style scoped lang="scss">
.agent-page {
  max-width: 760px;
  margin: 0 auto;
  padding: 24px 16px 32px;
  display: flex;
  flex-direction: column;
  height: calc(100dvh - 120px);
}

.agent-head {
  h1 {
    font-size: 24px;
    margin: 0 0 6px;
  }
  p {
    margin: 0 0 16px;
    color: var(--text-muted, #888);
    font-size: 14px;
  }
}

.chat-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 4px 2px;
}

.empty {
  color: var(--text-muted, #888);
  font-size: 14px;

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 10px;

    button {
      border: 1px solid var(--border-color, #ddd);
      background: var(--bg-surface, #fff);
      color: inherit;
      border-radius: 999px;
      padding: 7px 14px;
      cursor: pointer;
      font-size: 13px;

      &:hover {
        border-color: var(--primary-color, #409eff);
        color: var(--primary-color, #409eff);
      }
    }
  }
}

.msg-row {
  display: flex;

  &.user {
    justify-content: flex-end;

    .bubble {
      background: var(--primary-color, #409eff);
      color: #fff;
      border-radius: 14px 14px 4px 14px;
    }
  }

  &.assistant .bubble {
    background: var(--bg-surface, #f5f6f8);
    border: 1px solid var(--border-color, #e5e7eb);
    border-radius: 14px 14px 14px 4px;
  }
}

.bubble {
  max-width: 82%;
  padding: 10px 14px;

  .trace {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 6px;

    .trace-item {
      font-size: 12px;
      padding: 2px 8px;
      border-radius: 999px;
      background: rgba(64, 158, 255, 0.12);
      color: var(--primary-color, #409eff);
    }
  }

  .text {
    white-space: pre-wrap;
    word-break: break-word;
    line-height: 1.65;
    font-size: 15px;

    &.thinking {
      color: var(--text-muted, #888);
    }
  }
}

.chat-input {
  display: flex;
  gap: 10px;
  margin-top: 14px;

  input {
    flex: 1;
    border: 1px solid var(--border-color, #ddd);
    border-radius: 10px;
    padding: 11px 14px;
    font-size: 15px;
    background: var(--bg-surface, #fff);
    color: inherit;
    outline: none;

    &:focus {
      border-color: var(--primary-color, #409eff);
    }
  }

  button {
    border: none;
    border-radius: 10px;
    padding: 0 22px;
    background: var(--primary-color, #409eff);
    color: #fff;
    font-size: 15px;
    cursor: pointer;

    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  }
}
</style>
