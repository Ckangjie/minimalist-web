<template>
  <div class="page-container life-layout flex-1 flex flex-col">
    <div class="life-wrapper flex-1 w-full max-w-900px mx-auto px-4 md:px-8 py-6 flex flex-col gap-5">
      <section class="flex flex-col gap-1">
        <router-link to="/life" class="back-link text-xs">← 生活工具</router-link>
        <h1 class="life-title text-xl sm:text-2xl font-bold m-0">📆 日期计算</h1>
        <p class="life-subtitle text-xs sm:text-sm m-0">日期差、工作日、N 天后是哪天，一次算清</p>
      </section>

      <section class="tool-card p-5 rounded-2xl border flex flex-col gap-5">
        <h2 class="card-title text-base font-bold m-0">两个日期之间</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label class="flex flex-col gap-1.5 text-xs text-muted">
            开始日期
            <el-date-picker v-model="startDate" type="date" value-format="YYYY-MM-DD" class="w-full" />
          </label>
          <label class="flex flex-col gap-1.5 text-xs text-muted">
            结束日期
            <el-date-picker v-model="endDate" type="date" value-format="YYYY-MM-DD" class="w-full" />
          </label>
        </div>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div class="result-item p-3 rounded-xl border flex flex-col gap-1">
            <span class="text-xs text-muted">相差天数</span>
            <span class="result-value is-primary font-bold">{{ diffDays }} 天</span>
          </div>
          <div class="result-item p-3 rounded-xl border flex flex-col gap-1">
            <span class="text-xs text-muted">约合</span>
            <span class="result-value font-bold">{{ diffText }}</span>
          </div>
          <div class="result-item p-3 rounded-xl border flex flex-col gap-1">
            <span class="text-xs text-muted">工作日（周一至周五）</span>
            <span class="result-value font-bold">{{ workdays }} 天</span>
          </div>
          <div class="result-item p-3 rounded-xl border flex flex-col gap-1">
            <span class="text-xs text-muted">周末</span>
            <span class="result-value font-bold">{{ weekendDays }} 天</span>
          </div>
        </div>
        <p class="text-[11px] text-muted m-0">工作日按周一至周五估算，未扣除法定节假日与调休。</p>
      </section>

      <section class="tool-card p-5 rounded-2xl border flex flex-col gap-5">
        <h2 class="card-title text-base font-bold m-0">推算日期</h2>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label class="flex flex-col gap-1.5 text-xs text-muted">
            基准日期
            <el-date-picker v-model="baseDate" type="date" value-format="YYYY-MM-DD" class="w-full" />
          </label>
          <label class="flex flex-col gap-1.5 text-xs text-muted">
            天数（负数表示往前）
            <el-input-number v-model="offsetDays" :step="1" controls-position="right" class="w-full" />
          </label>
          <div class="result-item p-3 rounded-xl border flex flex-col gap-1">
            <span class="text-xs text-muted">结果日期</span>
            <span class="result-value is-primary font-bold">{{ offsetResult }}</span>
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <el-button v-for="quick in [7, 30, 100, 365]" :key="quick" round size="small" @click="offsetDays = quick">
            {{ quick }} 天后
          </el-button>
          <el-button round size="small" @click="baseDate = todayKey">基准设为今天</el-button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

function toKey(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const todayKey = toKey(new Date());
const startDate = ref(todayKey);
const endDate = ref(toKey(new Date(Date.now() + 30 * 86400000)));
const baseDate = ref(todayKey);
const offsetDays = ref(100);

function parseDate(key) {
  return key ? new Date(`${key}T00:00:00`) : null;
}

const diffDays = computed(() => {
  const start = parseDate(startDate.value);
  const end = parseDate(endDate.value);
  if (!start || !end) return 0;
  return Math.abs(Math.round((end - start) / 86400000));
});

const diffText = computed(() => {
  const days = diffDays.value;
  if (days < 30) return `${days} 天`;
  const months = Math.floor(days / 30);
  const rest = days % 30;
  if (months < 12) return rest ? `${months} 个月 ${rest} 天` : `${months} 个月`;
  const years = Math.floor(months / 12);
  const restMonths = months % 12;
  return restMonths ? `${years} 年 ${restMonths} 个月` : `${years} 年`;
});

const workdays = computed(() => {
  const start = parseDate(startDate.value);
  const end = parseDate(endDate.value);
  if (!start || !end) return 0;
  const [from, to] = start <= end ? [start, end] : [end, start];
  let count = 0;
  const cursor = new Date(from);
  while (cursor < to) {
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) count++;
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
});

const weekendDays = computed(() => Math.max(0, diffDays.value - workdays.value));

const offsetResult = computed(() => {
  const base = parseDate(baseDate.value);
  if (!base) return "—";
  const result = new Date(base);
  result.setDate(result.getDate() + (offsetDays.value || 0));
  return `${toKey(result)} 星期${WEEKDAYS[result.getDay()]}`;
});
</script>

<style lang="scss" scoped>
.life-layout {
  background-color: transparent;
}

.life-title,
.card-title {
  color: var(--text-primary);
}

.life-subtitle,
.text-muted {
  color: var(--text-muted);
}

.back-link {
  color: var(--text-muted);
  text-decoration: none;

  &:hover {
    color: var(--primary-color);
  }
}

.tool-card {
  background-color: var(--bg-surface);
  border-color: var(--border-color);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
  animation: hubFadeUp 0.26s cubic-bezier(0.2, 0, 0, 1) both;
  color: var(--text-primary);
}

.result-item {
  background-color: var(--bg-surface-soft);
  border-color: var(--border-color);
}

.result-value {
  font-size: 18px;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;

  &.is-primary {
    color: var(--primary-color);
  }
}

@media (prefers-reduced-motion: reduce) {
  .tool-card {
    animation: none !important;
  }
}
</style>
