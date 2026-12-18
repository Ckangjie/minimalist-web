<template>
  <div class="page-container moyu-layout flex-1 flex flex-col">
    <div class="moyu-wrapper flex-1 w-full max-w-1440px mx-auto px-4 md:px-8 py-6 flex flex-col gap-5">
      <!-- 页头 -->
      <section class="moyu-hero flex flex-wrap items-end justify-between gap-3">
        <div class="flex flex-col gap-1">
          <h1 class="moyu-title text-2xl sm:text-3xl font-bold m-0">🐟 摸鱼仪表盘</h1>
          <p class="moyu-subtitle text-xs sm:text-sm m-0">
            {{ todayText }} · {{ greeting }}，摸鱼有道，生活有料
          </p>
        </div>
        <div class="hero-chips flex flex-wrap gap-2">
          <span class="hero-chip">摸鱼指数 {{ "🐟".repeat(huangli.fishIndex) }}</span>
          <span class="hero-chip">宜 {{ huangli.good[0] }}</span>
          <span class="hero-chip">忌 {{ huangli.bad[0] }}</span>
        </div>
      </section>

      <div class="moyu-grid grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <!-- 工资倒计时 -->
        <section class="moyu-card lg:col-span-2 p-5 rounded-2xl border flex flex-col gap-4">
          <div class="flex items-center justify-between gap-2">
            <h2 class="card-title text-base font-bold m-0">💰 工资倒计时</h2>
            <button type="button" class="text-btn text-xs cursor-pointer" @click="showSalaryForm = !showSalaryForm">
              {{ showSalaryForm ? "收起设置" : "设置我的工资" }}
            </button>
          </div>

          <div class="flex flex-col gap-1">
            <span class="text-xs text-muted">本月已赚（实时跳动中）</span>
            <span class="salary-amount font-bold">¥{{ formatMoney(earnedThisMonth) }}</span>
            <span class="text-xs text-muted">
              今日已赚 ¥{{ formatMoney(earnedToday) }} · 时薪 ¥{{ formatMoney(hourlyRate) }} · 每秒 ¥{{ perSecondRate.toFixed(4) }}
            </span>
          </div>

          <el-progress :percentage="monthProgress" :stroke-width="10" :show-text="false" />
          <div class="flex items-center justify-between text-xs text-muted">
            <span>本月进度 {{ monthProgress }}%</span>
            <span>距离发薪日（每月 {{ salaryConfig.payday }} 号）还有 {{ daysToPayday }} 天</span>
          </div>

          <div v-if="showSalaryForm" class="salary-form grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
            <label class="flex flex-col gap-1 text-xs text-muted">
              月薪（元）
              <el-input-number v-model="salaryConfig.monthly" :min="0" :step="500" controls-position="right" class="w-full" />
            </label>
            <label class="flex flex-col gap-1 text-xs text-muted">
              发薪日（号）
              <el-input-number v-model="salaryConfig.payday" :min="1" :max="31" controls-position="right" class="w-full" />
            </label>
            <label class="flex flex-col gap-1 text-xs text-muted">
              上班时间
              <el-time-select v-model="salaryConfig.startTime" start="00:00" step="00:30" end="23:30" class="w-full" />
            </label>
            <label class="flex flex-col gap-1 text-xs text-muted">
              下班时间
              <el-time-select v-model="salaryConfig.endTime" start="00:00" step="00:30" end="23:30" class="w-full" />
            </label>
            <p class="col-span-2 md:col-span-4 text-[11px] text-muted m-0">
              数据仅保存在你的浏览器本地，不会上传。每月工作天数按当月工作日自动计算（已扣除法定节假日、计入调休补班）。
            </p>
          </div>

          <div class="flex items-center gap-3">
            <el-button type="primary" round size="small" @click="shareSalary">生成分享图</el-button>
            <el-button round size="small" @click="checkInGuestbook">🐟 摸鱼打卡</el-button>
            <span class="text-[11px] text-muted">{{ salaryHint }}</span>
          </div>
        </section>

        <!-- 程序员黄历 -->
        <section class="moyu-card p-5 rounded-2xl border flex flex-col gap-4">
          <div class="flex items-center justify-between gap-2">
            <h2 class="card-title text-base font-bold m-0">📅 程序员黄历</h2>
            <span class="text-xs text-muted">{{ todayShort }}</span>
          </div>

          <div class="flex flex-col gap-2 text-sm">
            <p class="m-0"><span class="huangli-good font-bold">宜</span> {{ huangli.good.join("、") }}</p>
            <p class="m-0"><span class="huangli-bad font-bold">忌</span> {{ huangli.bad.join("、") }}</p>
          </div>

          <div class="flex items-center justify-between text-xs text-muted">
            <span>摸鱼指数 {{ "🐟".repeat(huangli.fishIndex) }}{{ "·".repeat(5 - huangli.fishIndex) }}</span>
            <span class="flex items-center gap-1.5">
              幸运色
              <span class="lucky-color-dot" :style="{ background: huangli.luckyColor.value }"></span>
              {{ huangli.luckyColor.name }}
            </span>
          </div>

          <p class="huangli-quote text-xs m-0">「{{ huangli.quote }}」</p>

          <div>
            <el-button round size="small" @click="shareHuangli">生成黄历分享图</el-button>
          </div>
        </section>
      </div>

      <!-- 时间倒计时组 -->
      <section class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div v-for="item in countdowns" :key="item.label" class="moyu-card p-4 rounded-2xl border flex flex-col gap-1">
          <span class="text-xs text-muted">{{ item.icon }} {{ item.label }}</span>
          <span class="countdown-value font-bold">{{ item.value }}</span>
          <span class="text-[11px] text-muted">{{ item.hint }}</span>
        </div>
      </section>

      <!-- 今日热搜 -->
      <section class="moyu-card p-5 rounded-2xl border flex flex-col gap-4">
        <div class="flex items-center justify-between gap-2">
          <h2 class="card-title text-base font-bold m-0">🔥 今日热搜</h2>
          <span class="text-xs text-muted">{{ hotUpdatedText }}</span>
        </div>
        <div v-if="hotLoading" class="text-xs text-muted py-4 text-center">热搜加载中...</div>
        <div v-else-if="hotSources.length === 0" class="text-xs text-muted py-4 text-center">
          热搜暂时获取失败，稍后再来看看
        </div>
        <template v-else>
          <!-- 移动端 Tab 切换 -->
          <div ref="hotTabsRef" class="hot-tabs flex gap-2 pb-1">
            <button
              v-for="source in hotSources"
              :key="source.key"
              type="button"
              class="hot-tab-btn"
              :class="{ 'is-active': activeHotSource === source.key }"
              @click="selectHotSource(source.key, $event)"
            >
              {{ source.name }}
            </button>
          </div>
          <div class="grid grid-cols-1 gap-5">
          <div
            v-for="source in hotSources"
            :key="source.key"
            class="flex-col gap-2"
            :class="activeHotSource === source.key ? 'flex' : 'hidden'"
          >
            <h3 class="hot-source-name text-sm font-bold m-0 hidden">{{ source.name }}</h3>
            <ol class="hot-list m-0 p-0 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1.5">
              <li v-for="(item, index) in source.items" :key="item.url + index" class="flex items-baseline gap-2">
                <span class="hot-rank text-xs font-bold" :class="{ 'is-top': index < 3 }">{{ index + 1 }}</span>
                <a :href="item.url" target="_blank" rel="noopener noreferrer" class="hot-link text-[13px]">
                  {{ item.title }}
                </a>
              </li>
            </ol>
          </div>
          </div>
        </template>
      </section>

      <!-- 每日资讯 -->
      <section>
        <!-- 历史上的今天 -->
        <div class="moyu-card p-5 rounded-2xl border flex flex-col gap-3">
          <h2 class="card-title text-base font-bold m-0">📜 历史上的今天</h2>
          <ul v-if="historyList.length > 0" class="history-list m-0 p-0 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1.5">
            <li v-for="(item, index) in historyList.slice(0, 8)" :key="index" class="text-[13px]">{{ item }}</li>
          </ul>
          <p v-else class="text-xs text-muted m-0">{{ historyError || "加载中..." }}</p>
        </div>
      </section>

      <!-- 扎心三件套 -->
      <section class="moyu-card p-5 rounded-2xl border flex flex-col gap-4">
        <h2 class="card-title text-base font-bold m-0">💔 扎心三件套</h2>
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- 退休倒计时 -->
        <div class="flex flex-col gap-3">
          <div class="flex items-center justify-between gap-2">
            <button type="button" class="text-btn text-xs cursor-pointer" @click="showRetireForm = !showRetireForm">
              {{ showRetireForm ? "收起" : "设置" }}
            </button>
          </div>
          <div class="flex flex-col gap-1">
            <span class="text-xs text-muted">距离退休（{{ retireAge }} 岁）还有</span>
            <span class="big-number font-bold">{{ retireDays.toLocaleString() }} 天</span>
            <span class="text-xs text-muted">约 {{ retireYears }} 年 · 还要上约 {{ retireWorkdays.toLocaleString() }} 个工作日，挺住</span>
          </div>
          <div v-if="showRetireForm" class="grid grid-cols-2 gap-3">
            <label class="flex flex-col gap-1 text-xs text-muted">
              出生年份
              <el-input-number v-model="retireConfig.birthYear" :min="1950" :max="2010" controls-position="right" class="w-full" />
            </label>
            <label class="flex flex-col gap-1 text-xs text-muted">
              退休年龄
              <el-input-number v-model="retireConfig.retireAge" :min="40" :max="70" controls-position="right" class="w-full" />
            </label>
          </div>
        </div>

        <!-- 辞职基金 -->
        <div class="flex flex-col gap-3">
          <div class="flex items-center justify-between gap-2">
            <button type="button" class="text-btn text-xs cursor-pointer" @click="showQuitForm = !showQuitForm">
              {{ showQuitForm ? "收起" : "设置" }}
            </button>
          </div>
          <div class="flex flex-col gap-1">
            <span class="text-xs text-muted">已攒 ¥{{ formatMoney(quitConfig.saved) }} / 目标 ¥{{ formatMoney(quitConfig.target) }}</span>
            <span class="big-number font-bold">{{ quitProgress }}%</span>
            <span class="text-xs text-muted">{{ quitHint }}</span>
          </div>
          <el-progress :percentage="quitProgress" :stroke-width="10" :show-text="false" />
          <div v-if="showQuitForm" class="grid grid-cols-3 gap-3">
            <label class="flex flex-col gap-1 text-xs text-muted">
              目标（元）
              <el-input-number v-model="quitConfig.target" :min="0" :step="10000" controls-position="right" class="w-full" />
            </label>
            <label class="flex flex-col gap-1 text-xs text-muted">
              已攒（元）
              <el-input-number v-model="quitConfig.saved" :min="0" :step="1000" controls-position="right" class="w-full" />
            </label>
            <label class="flex flex-col gap-1 text-xs text-muted">
              每月存（元）
              <el-input-number v-model="quitConfig.monthly" :min="0" :step="500" controls-position="right" class="w-full" />
            </label>
          </div>
        </div>

        <!-- 打工人进度条 -->
        <div class="flex flex-col gap-3">
          <div v-for="bar in timeProgress" :key="bar.label" class="flex flex-col gap-1.5">
            <div class="flex items-center justify-between text-xs">
              <span class="text-muted">{{ bar.label }}</span>
              <span class="font-semibold">{{ bar.percent }}%</span>
            </div>
            <el-progress :percentage="bar.percent" :stroke-width="8" :show-text="false" />
          </div>
          <p class="text-[11px] text-muted m-0">时间不等人，摸鱼要趁早。</p>
        </div>
        </div>
      </section>

      <!-- 节假日列表 -->
      <section class="moyu-card p-5 rounded-2xl border flex flex-col gap-3">
        <div class="flex items-center justify-between gap-2">
          <h2 class="card-title text-base font-bold m-0">🏖️ 法定节假日</h2>
          <span v-if="nextMakeupDay" class="text-xs makeup-hint">
            ⚠️ {{ nextMakeupDay }} 要补班，挺住
          </span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div
            v-for="holiday in upcomingHolidays"
            :key="holiday.name + holiday.start"
            class="holiday-item p-3 rounded-xl border flex flex-col gap-1"
          >
            <span class="text-sm font-semibold">{{ holiday.name }}</span>
            <span class="text-xs text-muted">{{ holiday.start }} ~ {{ holiday.end }} · 共 {{ holiday.days }} 天</span>
            <span class="text-xs holiday-countdown">还有 {{ holiday.daysLeft }} 天</span>
          </div>
        </div>
        <p class="text-[11px] text-muted m-0">数据来源：国务院办公厅节假日安排通知（{{ holidaySource }}），具体以所在单位通知为准。</p>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, watch } from "vue";
import { useRouter } from "vue-router";

const router = useRouter();

// ---------- 节假日数据 ----------
// 内置兜底数据（国务院办公厅通知），启动后自动从后端 /api/holidays 拉取当年+下一年最新数据覆盖
const FALLBACK_HOLIDAYS = [
  { name: "元旦", start: "2026-01-01", end: "2026-01-03" },
  { name: "春节", start: "2026-02-15", end: "2026-02-23" },
  { name: "清明节", start: "2026-04-04", end: "2026-04-06" },
  { name: "劳动节", start: "2026-05-01", end: "2026-05-05" },
  { name: "端午节", start: "2026-06-19", end: "2026-06-21" },
  { name: "中秋节", start: "2026-09-25", end: "2026-09-27" },
  { name: "国庆节", start: "2026-10-01", end: "2026-10-07" },
  { name: "元旦", start: "2027-01-01", end: "2027-01-03" },
  { name: "春节", start: "2027-02-05", end: "2027-02-13" },
  { name: "清明节", start: "2027-04-03", end: "2027-04-05" },
  { name: "劳动节", start: "2027-05-01", end: "2027-05-05" },
  { name: "端午节", start: "2027-06-09", end: "2027-06-09" },
  { name: "中秋节", start: "2027-09-15", end: "2027-09-15" },
  { name: "国庆节", start: "2027-10-01", end: "2027-10-07" }
];

// 调休补班日（兜底）
const FALLBACK_MAKEUP_DAYS = [
  "2026-01-04", "2026-02-14", "2026-02-28", "2026-05-09", "2026-09-20", "2026-10-10",
  "2027-01-31", "2027-02-14", "2027-05-08", "2027-09-26", "2027-10-09"
];

const holidays = ref([...FALLBACK_HOLIDAYS]);
const makeupDays = ref([...FALLBACK_MAKEUP_DAYS]);
const holidaySource = ref("内置数据");

const holidaySet = computed(() => {
  const set = new Set();
  for (const h of holidays.value) {
    const d = new Date(`${h.start}T00:00:00`);
    const end = new Date(`${h.end}T00:00:00`);
    while (d <= end) {
      set.add(formatDateKey(d));
      d.setDate(d.getDate() + 1);
    }
  }
  return set;
});
const makeupSet = computed(() => new Set(makeupDays.value));

// 从后端拉取节假日（当年 + 下一年），失败则保留内置兜底
async function fetchHolidays() {
  const currentYear = new Date().getFullYear();
  const years = [currentYear, currentYear + 1];
  const allHolidays = [];
  const allMakeup = [];
  let successCount = 0;

  for (const year of years) {
    try {
      const response = await fetch(`/api/holidays?year=${year}`);
      const payload = await response.json();
      const days = payload?.data?.days;
      if (!Array.isArray(days) || days.length === 0) continue;
      successCount++;

      // 按名称分组，休息日合并为区间，补班日单独收集
      const groups = new Map();
      for (const day of days) {
        if (day.isOffDay) {
          if (!groups.has(day.name)) groups.set(day.name, []);
          groups.get(day.name).push(day.date);
        } else {
          allMakeup.push(day.date);
        }
      }
      for (const [name, dates] of groups) {
        dates.sort();
        allHolidays.push({ name, start: dates[0], end: dates[dates.length - 1] });
      }
    } catch {
      // 单年失败不影响其他年份
    }
  }

  if (successCount > 0 && allHolidays.length > 0) {
    allHolidays.sort((a, b) => a.start.localeCompare(b.start));
    holidays.value = allHolidays;
    makeupDays.value = [...new Set(allMakeup)].sort();
    holidaySource.value = "自动更新";
  }
}

function formatDateKey(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function isWorkday(date) {
  const key = formatDateKey(date);
  if (makeupSet.value.has(key)) return true;
  if (holidaySet.value.has(key)) return false;
  const day = date.getDay();
  return day !== 0 && day !== 6;
}

// ---------- 时钟 ----------
const now = ref(new Date());
let timer = null;
onMounted(() => {
  fetchHolidays();
  fetchHotList();
  initWeather();
  fetchHistoryToday();
  timer = setInterval(() => {
    now.value = new Date();
  }, 1000);
});
onUnmounted(() => {
  if (timer) clearInterval(timer);
});

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];
const todayText = computed(() => {
  const d = now.value;
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日 星期${WEEKDAYS[d.getDay()]}`;
});
const todayShort = computed(() => formatDateKey(now.value));
const greeting = computed(() => {
  const hour = now.value.getHours();
  if (hour < 6) return "夜深了";
  if (hour < 9) return "早上好";
  if (hour < 12) return "上午好";
  if (hour < 14) return "中午好";
  if (hour < 18) return "下午好";
  return "晚上好";
});

// ---------- 工资倒计时 ----------
const SALARY_STORAGE_KEY = "jie_hub_salary_config";
const defaultSalaryConfig = { monthly: 10000, payday: 10, startTime: "09:00", endTime: "18:00" };

function loadSalaryConfig() {
  try {
    const raw = localStorage.getItem(SALARY_STORAGE_KEY);
    if (raw) return { ...defaultSalaryConfig, ...JSON.parse(raw) };
  } catch {
    // 忽略
  }
  return { ...defaultSalaryConfig };
}

const salaryConfig = reactive(loadSalaryConfig());
const showSalaryForm = ref(false);

watch(
  salaryConfig,
  (val) => {
    try {
      localStorage.setItem(SALARY_STORAGE_KEY, JSON.stringify(val));
    } catch {
      // 忽略
    }
  },
  { deep: true }
);

function parseTimeToMinutes(time) {
  const [h, m] = String(time || "00:00").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

const workMinutesPerDay = computed(() => {
  const diff = parseTimeToMinutes(salaryConfig.endTime) - parseTimeToMinutes(salaryConfig.startTime);
  return diff > 0 ? diff : 8 * 60;
});

const workdaysThisMonth = computed(() => {
  const d = now.value;
  const year = d.getFullYear();
  const month = d.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  let count = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    if (isWorkday(new Date(year, month, day))) count++;
  }
  return count || 21;
});

const dailyRate = computed(() => (salaryConfig.monthly || 0) / workdaysThisMonth.value);
const hourlyRate = computed(() => dailyRate.value / (workMinutesPerDay.value / 60));
const perSecondRate = computed(() => hourlyRate.value / 3600);

// 今日已工作秒数（工作日且在上班时段内累计，下班后封顶）
const workedSecondsToday = computed(() => {
  const d = now.value;
  if (!isWorkday(d)) return 0;
  const start = parseTimeToMinutes(salaryConfig.startTime) * 60;
  const end = parseTimeToMinutes(salaryConfig.endTime) * 60;
  const current = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
  if (current <= start) return 0;
  return Math.min(current, end) - start;
});

const earnedToday = computed(() => workedSecondsToday.value * perSecondRate.value);

const earnedThisMonth = computed(() => {
  const d = now.value;
  let fullDays = 0;
  for (let day = 1; day < d.getDate(); day++) {
    if (isWorkday(new Date(d.getFullYear(), d.getMonth(), day))) fullDays++;
  }
  return fullDays * dailyRate.value + earnedToday.value;
});

const monthProgress = computed(() => {
  if (!salaryConfig.monthly) return 0;
  return Math.min(100, Math.round((earnedThisMonth.value / salaryConfig.monthly) * 100));
});

const daysToPayday = computed(() => {
  const d = now.value;
  const payday = Math.min(salaryConfig.payday || 10, 28);
  const today = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  let target = new Date(d.getFullYear(), d.getMonth(), payday);
  if (target <= today) {
    target = new Date(d.getFullYear(), d.getMonth() + 1, payday);
  }
  return Math.round((target - today) / 86400000);
});

const salaryHint = computed(() => {
  const d = now.value;
  if (!isWorkday(d)) return "今天休息，工资照发，安心摸鱼";
  const start = parseTimeToMinutes(salaryConfig.startTime);
  const end = parseTimeToMinutes(salaryConfig.endTime);
  const current = d.getHours() * 60 + d.getMinutes();
  if (current < start) return "还没到上班时间，先来杯咖啡";
  if (current >= end) return "今日份工资已到账，下班快乐";
  return "每一秒都在赚钱，摸鱼也是带薪的";
});

function formatMoney(value) {
  return Number(value || 0).toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

// ---------- 时间倒计时组 ----------
function formatDuration(ms) {
  if (ms <= 0) return "已到达";
  const totalMinutes = Math.floor(ms / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days} 天 ${hours} 小时`;
  if (hours > 0) return `${hours} 小时 ${minutes} 分`;
  return `${minutes} 分钟`;
}

const countdowns = computed(() => {
  const d = now.value;
  const endMinutes = parseTimeToMinutes(salaryConfig.endTime);
  const offWorkToday = new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(endMinutes / 60), endMinutes % 60);
  const isTodayWorkday = isWorkday(d);

  // 距离周末（周六 0 点）
  const daysToSaturday = (6 - d.getDay() + 7) % 7;
  const saturday = new Date(d.getFullYear(), d.getMonth(), d.getDate() + daysToSaturday);

  // 距离下一个节假日
  const nextHoliday = holidays.value.find((h) => new Date(`${h.end}T23:59:59`) >= d);
  const nextHolidayStart = nextHoliday ? new Date(`${nextHoliday.start}T00:00:00`) : null;

  // 距离春节（下一个春节假期开始）
  const springFestival = holidays.value.find((h) => h.name === "春节" && new Date(`${h.end}T23:59:59`) >= d);
  const springStart = springFestival ? new Date(`${springFestival.start}T00:00:00`) : null;

  return [
    {
      icon: "🕕",
      label: "距离下班",
      value: isTodayWorkday && offWorkToday > d ? formatDuration(offWorkToday - d) : "已下班",
      hint: isTodayWorkday ? `下班时间 ${salaryConfig.endTime}` : "今天不用上班"
    },
    {
      icon: "🎉",
      label: "距离周末",
      value: daysToSaturday === 0 ? "就是今天" : formatDuration(saturday - d),
      hint: daysToSaturday === 0 ? "周末快乐" : "坚持就是胜利"
    },
    {
      icon: "🏖️",
      label: nextHoliday ? `距离${nextHoliday.name}` : "距离节假日",
      value: nextHolidayStart ? (nextHolidayStart <= d ? "假期中" : formatDuration(nextHolidayStart - d)) : "—",
      hint: nextHoliday ? `${nextHoliday.start} 开始` : ""
    },
    {
      icon: "🧨",
      label: "距离春节",
      value: springStart ? (springStart <= d ? "假期中" : formatDuration(springStart - d)) : "—",
      hint: springFestival ? `${springFestival.start} 开始放假` : ""
    }
  ];
});

const upcomingHolidays = computed(() => {
  const d = now.value;
  return holidays.value.filter((h) => new Date(`${h.end}T23:59:59`) >= d)
    .slice(0, 8)
    .map((h) => {
      const start = new Date(`${h.start}T00:00:00`);
      const end = new Date(`${h.end}T00:00:00`);
      const today = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      return {
        ...h,
        days: Math.round((end - start) / 86400000) + 1,
        daysLeft: Math.max(0, Math.round((start - today) / 86400000))
      };
    });
});

const nextMakeupDay = computed(() => {
  const todayKey = formatDateKey(now.value);
  return makeupDays.value.find((day) => day >= todayKey) || "";
});


// ---------- 今日热搜 ----------
const hotSources = ref([]);
const activeHotSource = ref("");
const FUN_TABS = [
  { key: "muyu", label: "🪵 电子木鱼" },
  { key: "lunch", label: "🍱 午饭选择器" },
  { key: "decision", label: "🎲 随机决定器" },
  { key: "quote", label: "💬 今日一言" }
];
const activeFunTab = ref("muyu");
const hotTabsRef = ref(null);

// 点击 Tab 后自动滚动到父容器中心（像组件库 Tabs）
function selectHotSource(key, event) {
  activeHotSource.value = key;
  const btn = event?.currentTarget;
  const container = hotTabsRef.value;
  if (!btn || !container) return;
  const targetLeft = btn.offsetLeft - (container.clientWidth - btn.clientWidth) / 2;
  container.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
}
const hotLoading = ref(true);
const hotUpdatedAt = ref("");

const hotUpdatedText = computed(() => {
  if (!hotUpdatedAt.value) return "每 30 分钟更新";
  const d = new Date(hotUpdatedAt.value);
  const pad = (n) => String(n).padStart(2, "0");
  return `更新于 ${pad(d.getHours())}:${pad(d.getMinutes())} · 每 30 分钟更新`;
});

async function fetchHotList() {
  try {
    const response = await fetch("/api/hot");
    const payload = await response.json();
    const sources = payload?.data?.sources ?? [];
    hotSources.value = sources.filter((source) => source.items?.length > 0);
    if (!hotSources.value.some((source) => source.key === activeHotSource.value)) {
      activeHotSource.value = hotSources.value[0]?.key ?? "";
    }
    hotUpdatedAt.value = payload?.data?.updatedAt ?? "";
  } catch {
    hotSources.value = [];
  } finally {
    hotLoading.value = false;
  }
}

// ---------- 程序员黄历（日期种子，全站当天一致） ----------
const GOOD_POOL = ["重构代码", "写注释", "摸鱼", "带薪拉屎", "删无用代码", "补单元测试", "整理文档", "学新框架", "优化性能", "提前下班", "喝奶茶", "给同事点赞"];
const BAD_POOL = ["上线", "改需求", "开会", "周五发版", "动祖传代码", "接新需求", "改 Bug", "部署生产", "回复所有人邮件", "在群里 @ 所有人"];
const QUOTE_POOL = [
  "工资是老板的，摸鱼是自己的",
  "只要我摸得够快，KPI 就追不上我",
  "上班的意义，是为了下班",
  "带薪摸鱼，是对工时制度的合理利用",
  "代码能跑就不要动它",
  "需求改了又改，摸鱼的心不变",
  "今天的班就上到这里，剩下的明天再说",
  "摸鱼一时爽，一直摸鱼一直爽"
];
const LUCKY_COLORS = [
  { name: "摸鱼蓝", value: "#3b82f6" },
  { name: "原谅绿", value: "#10b981" },
  { name: "奶茶棕", value: "#b45309" },
  { name: "晚霞橙", value: "#f59e0b" },
  { name: "葡萄紫", value: "#8b5cf6" },
  { name: "樱花粉", value: "#ec4899" }
];

function seededRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function pickN(pool, count, rand) {
  const copy = [...pool];
  const result = [];
  while (result.length < count && copy.length > 0) {
    const idx = Math.floor(rand() * copy.length);
    result.push(copy.splice(idx, 1)[0]);
  }
  return result;
}

const huangli = computed(() => {
  const d = now.value;
  const seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  const rand = seededRandom(seed);
  return {
    good: pickN(GOOD_POOL, 3, rand),
    bad: pickN(BAD_POOL, 3, rand),
    fishIndex: 1 + Math.floor(rand() * 5),
    luckyColor: LUCKY_COLORS[Math.floor(rand() * LUCKY_COLORS.length)],
    quote: QUOTE_POOL[Math.floor(rand() * QUOTE_POOL.length)]
  };
});


// ---------- 电子木鱼 ----------
const MERIT_KEY = "jie_hub_merit";
const merit = reactive((() => {
  try {
    return JSON.parse(localStorage.getItem(MERIT_KEY) || "{}");
  } catch {
    return {};
  }
})());
if (!merit.total) merit.total = 0;
if (merit.date !== formatDateKey(new Date())) {
  merit.date = formatDateKey(new Date());
  merit.today = 0;
}
const knocking = ref(false);
const meritFloats = ref([]);
let meritFloatId = 0;

const meritToday = computed(() => merit.today || 0);
const meritTotal = computed(() => merit.total || 0);
const meritTitle = computed(() => {
  const total = meritTotal.value;
  if (total >= 10000) return "摸鱼菩萨";
  if (total >= 3000) return "带薪修行者";
  if (total >= 1000) return "功德圆满打工人";
  if (total >= 300) return "初入佛门";
  if (total >= 50) return "敲钟小沙弥";
  return "凡人打工人";
});

function knockMuyu() {
  merit.today = (merit.today || 0) + 1;
  merit.total = (merit.total || 0) + 1;
  try {
    localStorage.setItem(MERIT_KEY, JSON.stringify(merit));
  } catch {}
  knocking.value = true;
  setTimeout(() => {
    knocking.value = false;
  }, 150);
  const id = ++meritFloatId;
  meritFloats.value.push({ id });
  setTimeout(() => {
    meritFloats.value = meritFloats.value.filter((f) => f.id !== id);
  }, 900);
}

// ---------- 午饭选择器 ----------
const DEFAULT_LUNCH_MENU = [
  "黄焖鸡米饭", "兰州拉面", "沙县小吃", "麻辣烫", "螺蛳粉", "猪脚饭",
  "盖浇饭", "饺子", "汉堡薯条", "寿司", "火锅", "轻食沙拉",
  "肠粉", "炒河粉", "酸菜鱼", "冒菜", "拌面", "便当"
];
const LUNCH_KEY = "jie_hub_lunch_menu";
const lunchMenu = ref((() => {
  try {
    const saved = JSON.parse(localStorage.getItem(LUNCH_KEY) || "null");
    return Array.isArray(saved) && saved.length > 0 ? saved : [...DEFAULT_LUNCH_MENU];
  } catch {
    return [...DEFAULT_LUNCH_MENU];
  }
})());
const lunchResult = ref("点下面按钮抽");
const lunchRolling = ref(false);
const showLunchEditor = ref(false);
const lunchMenuText = ref(lunchMenu.value.join("\n"));

function rollLunch() {
  if (lunchRolling.value || lunchMenu.value.length === 0) return;
  lunchRolling.value = true;
  let ticks = 0;
  const timerId = setInterval(() => {
    lunchResult.value = lunchMenu.value[Math.floor(Math.random() * lunchMenu.value.length)];
    ticks++;
    if (ticks >= 16) {
      clearInterval(timerId);
      lunchRolling.value = false;
    }
  }, 80);
}

function saveLunchMenu() {
  const items = lunchMenuText.value.split("\n").map((s) => s.trim()).filter(Boolean);
  if (items.length === 0) return;
  lunchMenu.value = items;
  try {
    localStorage.setItem(LUNCH_KEY, JSON.stringify(items));
  } catch {}
  showLunchEditor.value = false;
}

// ---------- 随机决定器 ----------
const decisionQuestion = ref("");
const decisionResult = ref("?");
const decisionNote = ref("把纠结交给命运");
const DECISION_NOTES = [
  "命运已经替你选了，照做吧",
  "犹豫就会败北",
  "听天由命，也是一种智慧",
  "结果不重要，重要的是不用纠结了",
  "上天自有安排"
];

function makeDecision() {
  decisionResult.value = Math.random() < 0.5 ? "就这么干 ✅" : "算了吧 ❌";
  decisionNote.value = DECISION_NOTES[Math.floor(Math.random() * DECISION_NOTES.length)];
}

// ---------- 退休倒计时 ----------
const RETIRE_KEY = "jie_hub_retire_config";
const retireConfig = reactive((() => {
  const defaults = { birthYear: 1995, retireAge: 60 };
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(RETIRE_KEY) || "{}") };
  } catch {
    return defaults;
  }
})());
const showRetireForm = ref(false);
watch(retireConfig, (val) => {
  try {
    localStorage.setItem(RETIRE_KEY, JSON.stringify(val));
  } catch {}
}, { deep: true });

const retireAge = computed(() => retireConfig.retireAge || 60);
const retireDays = computed(() => {
  const retireDate = new Date(retireConfig.birthYear + retireAge.value, 0, 1);
  const today = new Date(now.value.getFullYear(), now.value.getMonth(), now.value.getDate());
  return Math.max(0, Math.round((retireDate - today) / 86400000));
});
const retireYears = computed(() => (retireDays.value / 365).toFixed(1));
const retireWorkdays = computed(() => Math.round(retireDays.value * (5 / 7)));

// ---------- 辞职基金 ----------
const QUIT_KEY = "jie_hub_quit_fund";
const quitConfig = reactive((() => {
  const defaults = { target: 200000, saved: 50000, monthly: 3000 };
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(QUIT_KEY) || "{}") };
  } catch {
    return defaults;
  }
})());
const showQuitForm = ref(false);
watch(quitConfig, (val) => {
  try {
    localStorage.setItem(QUIT_KEY, JSON.stringify(val));
  } catch {}
}, { deep: true });

const quitProgress = computed(() => {
  if (!quitConfig.target) return 0;
  return Math.min(100, Math.round((quitConfig.saved / quitConfig.target) * 100));
});
const quitHint = computed(() => {
  const remain = quitConfig.target - quitConfig.saved;
  if (remain <= 0) return "基金已攒够，辞职自由到手，恭喜！";
  if (!quitConfig.monthly) return "填上每月能存多少，算算什么时候能裸辞";
  const months = Math.ceil(remain / quitConfig.monthly);
  const date = new Date(now.value.getFullYear(), now.value.getMonth() + months, 1);
  return `还差 ¥${formatMoney(remain)}，按每月存 ¥${formatMoney(quitConfig.monthly)}，约 ${months} 个月后（${date.getFullYear()} 年 ${date.getMonth() + 1} 月）可裸辞`;
});

// ---------- 打工人进度条 ----------
const timeProgress = computed(() => {
  const d = now.value;
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const yearEnd = new Date(d.getFullYear() + 1, 0, 1);
  const monthStart = new Date(d.getFullYear(), d.getMonth(), 1);
  const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  const dayOfWeek = (d.getDay() + 6) % 7;
  const weekPercent = Math.round(((dayOfWeek + d.getHours() / 24) / 7) * 100);
  const startMinutes = parseTimeToMinutes(salaryConfig.startTime);
  const endMinutes = parseTimeToMinutes(salaryConfig.endTime);
  const currentMinutes = d.getHours() * 60 + d.getMinutes();
  const workPercent = Math.max(0, Math.min(100, Math.round(((currentMinutes - startMinutes) / Math.max(1, endMinutes - startMinutes)) * 100)));
  return [
    { label: `${d.getFullYear()} 年已过`, percent: Math.round(((d - yearStart) / (yearEnd - yearStart)) * 100) },
    { label: "本月已过", percent: Math.round(((d - monthStart) / (monthEnd - monthStart)) * 100) },
    { label: "本周已过", percent: weekPercent },
    { label: "今日工时已过", percent: isWorkday(d) ? workPercent : 100 }
  ];
});

// ---------- 今日一言 ----------
const DAILY_QUOTES = [
  ...QUOTE_POOL,
  "上班如上坟，下班如出狱",
  "只要我不尴尬，尴尬的就是老板",
  "摸鱼不是偷懒，是战略性休整",
  "工资到位，什么都会；工资翻倍，头都捶碎",
  "今天的班就上到这里，明天的事明天再说",
  "工作使我快乐，快乐得想哭",
  "不怕神一样的对手，就怕猪一样的队友和改需求的产品",
  "人生苦短，我用摸鱼",
  "周一的闹钟，是打工人的丧钟",
  "带薪上厕所，是打工人最后的倔强"
];
const quoteIndex = ref((() => {
  const d = new Date();
  return (d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate()) % DAILY_QUOTES.length;
})());
const dailyQuote = computed(() => DAILY_QUOTES[quoteIndex.value % DAILY_QUOTES.length]);
function nextQuote() {
  quoteIndex.value = (quoteIndex.value + 1 + Math.floor(Math.random() * 3)) % DAILY_QUOTES.length;
}

// ---------- 天气（Open-Meteo 免费接口） ----------
const WEATHER_CODES = {
  0: "晴", 1: "晴间多云", 2: "多云", 3: "阴", 45: "雾", 48: "雾凇",
  51: "毛毛雨", 53: "毛毛雨", 55: "毛毛雨", 61: "小雨", 63: "中雨", 65: "大雨",
  71: "小雪", 73: "中雪", 75: "大雪", 80: "阵雨", 81: "阵雨", 82: "暴雨",
  95: "雷阵雨", 96: "雷阵雨伴冰雹", 99: "雷阵雨伴冰雹"
};
const weather = ref(null);
const weatherCity = ref("");
const weatherCityInput = ref("");
const weatherError = ref("");

const weatherAdvice = computed(() => {
  if (!weather.value) return "";
  const { temp, rain } = weather.value;
  if (rain >= 50) return "☔ 记得带伞，别淋成落汤鸡";
  if (temp >= 30) return "🥵 天热多喝水，空调房里摸鱼最舒服";
  if (temp <= 5) return "🧣 天冷多穿点，暖宝宝安排上";
  if (temp <= 12) return "🧥 有点凉，外套别忘带";
  return "😌 天气不错，适合摸鱼";
});

async function fetchWeather(lat, lon, cityName) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FShanghai&forecast_days=1`;
    const response = await fetch(url);
    const data = await response.json();
    weather.value = {
      temp: Math.round(data.current.temperature_2m),
      desc: WEATHER_CODES[data.current.weather_code] ?? "未知",
      max: Math.round(data.daily.temperature_2m_max[0]),
      min: Math.round(data.daily.temperature_2m_min[0]),
      rain: data.daily.precipitation_probability_max?.[0] ?? 0
    };
    weatherCity.value = cityName;
    weatherError.value = "";
    try {
      localStorage.setItem("jie_hub_weather_city", JSON.stringify({ lat, lon, cityName }));
    } catch {}
  } catch {
    weatherError.value = "天气获取失败，稍后再试";
  }
}

async function searchWeatherCity() {
  const name = weatherCityInput.value.trim();
  if (!name) return;
  try {
    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=zh`
    );
    const data = await response.json();
    const place = data?.results?.[0];
    if (!place) {
      weatherError.value = "没找到这个城市，换个名字试试";
      return;
    }
    await fetchWeather(place.latitude, place.longitude, place.name);
  } catch {
    weatherError.value = "城市查询失败，稍后再试";
  }
}

function initWeather() {
  try {
    const saved = JSON.parse(localStorage.getItem("jie_hub_weather_city") || "null");
    if (saved?.lat) {
      fetchWeather(saved.lat, saved.lon, saved.cityName);
      return;
    }
  } catch {}
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude, "当前位置"),
      () => fetchWeather(39.9042, 116.4074, "北京"),
      { timeout: 5000 }
    );
  } else {
    fetchWeather(39.9042, 116.4074, "北京");
  }
}

// ---------- 历史上的今天 ----------
const historyList = ref([]);
const historyError = ref("");

async function fetchHistoryToday() {
  try {
    const response = await fetch("/api/history-today");
    const payload = await response.json();
    historyList.value = payload?.data?.list ?? [];
    if (historyList.value.length === 0) historyError.value = "暂时获取失败";
  } catch {
    historyError.value = "暂时获取失败";
  }
}

// ---------- 分享图（Canvas 前端生成） ----------
function drawShareImage(lines, filename) {
  const canvas = document.createElement("canvas");
  canvas.width = 750;
  canvas.height = 1000;
  const ctx = canvas.getContext("2d");

  const gradient = ctx.createLinearGradient(0, 0, 750, 1000);
  gradient.addColorStop(0, "#eff6ff");
  gradient.addColorStop(1, "#dbeafe");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 750, 1000);

  ctx.fillStyle = "#1e3a8a";
  ctx.textAlign = "center";
  let y = 180;
  for (const line of lines) {
    ctx.font = `${line.bold ? "bold " : ""}${line.size}px sans-serif`;
    ctx.fillStyle = line.color || "#1e3a8a";
    ctx.fillText(line.text, 375, y);
    y += line.size + 36;
  }

  ctx.font = "28px sans-serif";
  ctx.fillStyle = "#64748b";
  ctx.fillText("Jie Hub · 摸鱼有道，生活有料", 375, 920);
  ctx.fillText("du1.ccwu.cc", 375, 960);

  const link = document.createElement("a");
  link.download = filename;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function shareSalary() {
  drawShareImage(
    [
      { text: "💰 今日已赚", size: 44, bold: true },
      { text: `¥${formatMoney(earnedToday.value)}`, size: 84, bold: true, color: "#2563eb" },
      { text: `本月已赚 ¥${formatMoney(earnedThisMonth.value)}`, size: 36 },
      { text: `距离发薪日还有 ${daysToPayday.value} 天`, size: 36 },
      { text: salaryHint.value, size: 32, color: "#64748b" }
    ],
    "jie-hub-salary.png"
  );
}

// 摸鱼打卡：预填文案跳留言板
function checkInGuestbook() {
  const text = `🐟 摸鱼打卡 ${todayShort.value}：今日已赚 ¥${formatMoney(earnedToday.value)}，摸鱼指数 ${"🐟".repeat(huangli.value.fishIndex)}，宜${huangli.value.good.join("、")}，忌${huangli.value.bad.join("、")}。${salaryHint.value}`;
  try {
    sessionStorage.setItem("jie_hub_guestbook_prefill", text.slice(0, 200));
  } catch {}
  router.push("/guestbook");
}

function shareHuangli() {
  drawShareImage(
    [
      { text: "📅 程序员黄历", size: 48, bold: true },
      { text: todayText.value, size: 32, color: "#64748b" },
      { text: `宜：${huangli.value.good.join("、")}`, size: 38, color: "#059669" },
      { text: `忌：${huangli.value.bad.join("、")}`, size: 38, color: "#dc2626" },
      { text: `摸鱼指数 ${"🐟".repeat(huangli.value.fishIndex)}`, size: 36 },
      { text: `「${huangli.value.quote}」`, size: 32, color: "#64748b" }
    ],
    "jie-hub-huangli.png"
  );
}
</script>

<style lang="scss" scoped>
.moyu-layout {
  background-color: transparent;
}

.hero-chip {
  padding: 4px 12px;
  border-radius: 9999px;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 600;
}

.moyu-title {
  color: var(--text-primary);
}

.moyu-subtitle,
.text-muted {
  color: var(--text-muted);
}

.moyu-card {
  min-width: 0;
  background-color: var(--bg-surface);
  border-color: var(--border-color);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
  animation: hubFadeUp 0.26s cubic-bezier(0.2, 0, 0, 1) both;
}

.card-title {
  color: var(--text-primary);
}

.salary-amount {
  font-size: clamp(32px, 6vw, 48px);
  line-height: 1.1;
  color: var(--primary-color);
  font-variant-numeric: tabular-nums;
}

.text-btn {
  background: transparent;
  border: none;
  padding: 2px 4px;
  color: var(--text-muted);
  transition: color 0.16s ease;

  &:hover {
    color: var(--primary-color);
  }
}

.huangli-good {
  color: #059669;
}

.huangli-bad {
  color: #dc2626;
}

.huangli-quote {
  color: var(--text-muted);
}

.lucky-color-dot {
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 9999px;
  border: 1px solid var(--border-color);
}

.countdown-value {
  font-size: 20px;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.holiday-item {
  background-color: var(--bg-surface-soft);
  border-color: var(--border-color);
  color: var(--text-primary);
}

.holiday-countdown {
  color: var(--primary-color);
  font-weight: 600;
}

.hot-tabs {
  // 像组件库 Tabs 一样：超出宽度横向滚动，不撑破卡片
  max-width: 100%;
  min-width: 0;
  flex-wrap: nowrap;
  overflow-x: auto;
  overflow-y: hidden;
  -webkit-overflow-scrolling: touch;
  scroll-snap-type: x proximity;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  .hot-tab-btn {
    scroll-snap-align: start;
  }
}

.hot-tab-btn {
  flex: none;
  padding: 6px 14px;
  border-radius: 9999px;
  border: 1px solid var(--border-color);
  background-color: var(--bg-surface-soft);
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.16s ease;

  &.is-active {
    background-color: var(--primary-color);
    border-color: var(--primary-color);
    color: #fff;
  }
}

.hot-source-name {
  color: var(--text-primary);
}

.hot-list {
  list-style: none;
}

.hot-rank {
  flex: none;
  width: 16px;
  text-align: center;
  color: var(--text-muted);

  &.is-top {
    color: #ef4444;
  }
}

.hot-link {
  color: var(--text-secondary, var(--text-primary));
  text-decoration: none;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;

  &:hover {
    color: var(--primary-color);
  }
}

.makeup-hint {
  color: #d97706;
}


.muyu-btn {
  position: relative;
  width: 120px;
  height: 120px;
  border-radius: 9999px;
  border: 1px solid var(--border-color);
  background-color: var(--bg-surface-soft);
  cursor: pointer;
  transition: transform 0.15s ease;

  &:active {
    transform: scale(0.94);
  }

  &.is-knocking .muyu-emoji {
    transform: scale(0.9) rotate(-6deg);
  }
}

.muyu-emoji {
  font-size: 56px;
  display: inline-block;
  transition: transform 0.15s ease;
}

.merit-float {
  position: absolute;
  left: 50%;
  top: 8px;
  transform: translateX(-50%);
  font-size: 13px;
  font-weight: 700;
  color: #d97706;
  white-space: nowrap;
  pointer-events: none;
  animation: meritFloatUp 0.9s ease-out forwards;
}

@keyframes meritFloatUp {
  from {
    opacity: 1;
    transform: translate(-50%, 0);
  }
  to {
    opacity: 0;
    transform: translate(-50%, -36px);
  }
}

.merit-count {
  color: #d97706;
  font-size: 16px;
}

.lunch-display {
  background-color: var(--bg-surface-soft);
  border-radius: 12px;
}

.lunch-result {
  font-size: 24px;
  color: var(--primary-color);

  &.is-rolling {
    opacity: 0.6;
  }
}

.decision-result {
  font-size: 24px;
  color: var(--text-primary);
}

.big-number {
  font-size: 28px;
  line-height: 1.15;
  color: var(--primary-color);
  font-variant-numeric: tabular-nums;
}

.daily-quote {
  font-size: 16px;
  line-height: 1.7;
  color: var(--text-primary);
}

.history-list {
  list-style: none;
  color: var(--text-secondary, var(--text-primary));
  line-height: 1.6;
}

@media (prefers-reduced-motion: reduce) {
  .merit-float {
    animation: none !important;
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .moyu-card {
    animation: none !important;
  }
}
</style>
