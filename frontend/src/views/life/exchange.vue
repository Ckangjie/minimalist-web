<template>
  <div class="page-container life-layout flex-1 flex flex-col">
    <div class="life-wrapper flex-1 w-full max-w-900px mx-auto px-4 md:px-8 py-6 flex flex-col gap-5">
      <section class="flex flex-col gap-1">
        <router-link to="/life" class="back-link text-xs">← 生活工具</router-link>
        <h1 class="life-title text-xl sm:text-2xl font-bold m-0">💱 汇率换算</h1>
        <p class="life-subtitle text-xs sm:text-sm m-0">
          人民币与常用外币实时互换，汇率数据来自欧洲央行（Frankfurter），{{ rateDate ? `更新于 ${rateDate}` : "正在获取最新汇率..." }}
        </p>
      </section>

      <section class="exchange-card p-5 rounded-2xl border flex flex-col gap-5">
        <div class="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-end">
          <label class="flex flex-col gap-1.5 text-xs text-muted">
            从
            <el-select v-model="fromCurrency" class="w-full">
              <el-option v-for="c in CURRENCIES" :key="c.code" :label="`${c.flag} ${c.name} ${c.code}`" :value="c.code" />
            </el-select>
            <el-input-number v-model="amount" :min="0" :precision="2" controls-position="right" class="w-full" />
          </label>

          <button type="button" class="swap-btn" title="交换币种" @click="swapCurrencies">⇄</button>

          <label class="flex flex-col gap-1.5 text-xs text-muted">
            到
            <el-select v-model="toCurrency" class="w-full">
              <el-option v-for="c in CURRENCIES" :key="c.code" :label="`${c.flag} ${c.name} ${c.code}`" :value="c.code" />
            </el-select>
            <el-input :model-value="resultText" readonly class="w-full result-input" />
          </label>
        </div>

        <div class="flex flex-col gap-1 text-sm">
          <p class="m-0 result-line">
            {{ formatAmount(amount) }} {{ fromCurrency }} = <b>{{ resultText }} {{ toCurrency }}</b>
          </p>
          <p class="m-0 text-xs text-muted">
            1 {{ fromCurrency }} = {{ unitRateText }} {{ toCurrency }} · 1 {{ toCurrency }} = {{ reverseRateText }} {{ fromCurrency }}
          </p>
          <p v-if="isFallback" class="m-0 text-xs fallback-hint">
            ⚠️ 实时汇率获取失败，当前使用参考汇率，结果仅供估算
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <el-button v-for="quick in QUICK_AMOUNTS" :key="quick" round size="small" @click="amount = quick">
            {{ quick.toLocaleString() }}
          </el-button>
        </div>
      </section>

      <!-- 常用汇率速览 -->
      <section class="exchange-card p-5 rounded-2xl border flex flex-col gap-3">
        <h2 class="card-title text-base font-bold m-0">常用汇率速览（对人民币）</h2>
        <div class="grid grid-cols-2 md:grid-cols-3 gap-3">
          <button
            v-for="c in overviewCurrencies"
            :key="c.code"
            type="button"
            class="overview-item p-3 rounded-xl border flex flex-col gap-1 text-left cursor-pointer"
            @click="pickOverview(c.code)"
          >
            <span class="text-sm font-semibold">{{ c.flag }} {{ c.name }} {{ c.code }}</span>
            <span class="text-xs text-muted">1 {{ c.code }} = {{ cnyRateText(c.code) }} CNY</span>
            <span class="text-xs text-muted">100 CNY = {{ fromCnyText(c.code) }} {{ c.code }}</span>
          </button>
        </div>
        <p class="text-[11px] text-muted m-0">汇率仅供参考，实际兑换以银行或支付机构牌价为准。</p>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";

const CURRENCIES = [
  { code: "CNY", name: "人民币", flag: "🇨🇳" },
  { code: "USD", name: "美元", flag: "🇺🇸" },
  { code: "HKD", name: "港币", flag: "🇭🇰" },
  { code: "GBP", name: "英镑", flag: "🇬🇧" },
  { code: "EUR", name: "欧元", flag: "🇪🇺" },
  { code: "JPY", name: "日元", flag: "🇯🇵" },
  { code: "KRW", name: "韩元", flag: "🇰🇷" },
  { code: "AUD", name: "澳元", flag: "🇦🇺" },
  { code: "CAD", name: "加元", flag: "🇨🇦" },
  { code: "SGD", name: "新加坡元", flag: "🇸🇬" },
  { code: "TWD", name: "新台币", flag: "🇹🇼" },
  { code: "THB", name: "泰铢", flag: "🇹🇭" }
];

const QUICK_AMOUNTS = [100, 500, 1000, 5000, 10000];

// 参考汇率兜底（1 CNY = x 外币），接口失败时使用
const FALLBACK_RATES = {
  CNY: 1, USD: 0.149, HKD: 1.168, GBP: 0.117, EUR: 0.139, JPY: 24.04,
  KRW: 219.5, AUD: 0.228, CAD: 0.207, SGD: 0.192, TWD: 4.68, THB: 4.82
};

const amount = ref(1000);
const fromCurrency = ref("CNY");
const toCurrency = ref("USD");
const rates = ref({ ...FALLBACK_RATES });
const rateDate = ref("");
const isFallback = ref(false);

onMounted(async () => {
  try {
    const symbols = CURRENCIES.map((c) => c.code).filter((code) => code !== "CNY").join(",");
    const response = await fetch(`https://api.frankfurter.app/latest?from=CNY&to=${symbols}`);
    if (!response.ok) throw new Error("rate fetch failed");
    const data = await response.json();
    if (data?.rates) {
      rates.value = { CNY: 1, ...data.rates };
      rateDate.value = data.date || "";
      isFallback.value = false;
    }
  } catch {
    isFallback.value = true;
  }
});

const unitRate = computed(() => {
  const from = rates.value[fromCurrency.value];
  const to = rates.value[toCurrency.value];
  if (!from || !to) return 0;
  return to / from;
});

const result = computed(() => (amount.value || 0) * unitRate.value);

function formatAmount(value) {
  return Number(value || 0).toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

const resultText = computed(() => formatAmount(result.value));
const unitRateText = computed(() => unitRate.value.toFixed(6).replace(/0+$/, "").replace(/\.$/, ""));
const reverseRateText = computed(() => {
  if (!unitRate.value) return "0";
  return (1 / unitRate.value).toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
});

function swapCurrencies() {
  const temp = fromCurrency.value;
  fromCurrency.value = toCurrency.value;
  toCurrency.value = temp;
}

const overviewCurrencies = computed(() => CURRENCIES.filter((c) => c.code !== "CNY"));

function cnyRateText(code) {
  const rate = rates.value[code];
  if (!rate) return "—";
  return (1 / rate).toFixed(4);
}

function fromCnyText(code) {
  const rate = rates.value[code];
  if (!rate) return "—";
  return formatAmount(100 * rate);
}

function pickOverview(code) {
  fromCurrency.value = code;
  toCurrency.value = "CNY";
  window.scrollTo({ top: 0, behavior: "smooth" });
}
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

.exchange-card {
  background-color: var(--bg-surface);
  border-color: var(--border-color);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
  animation: hubFadeUp 0.26s cubic-bezier(0.2, 0, 0, 1) both;
}

.swap-btn {
  width: 40px;
  height: 40px;
  margin: 0 auto;
  border-radius: 9999px;
  border: 1px solid var(--border-color);
  background-color: var(--bg-surface-soft);
  color: var(--primary-color);
  font-size: 18px;
  cursor: pointer;
  transition: transform 0.2s ease, background-color 0.2s ease;

  &:hover {
    transform: rotate(180deg);
    background-color: var(--primary-light);
  }
}

.result-input :deep(.el-input__inner) {
  font-weight: 700;
  color: var(--primary-color);
}

.result-line {
  color: var(--text-primary);
}

.fallback-hint {
  color: #d97706;
}

.overview-item {
  background-color: var(--bg-surface-soft);
  border-color: var(--border-color);
  color: var(--text-primary);
  transition: border-color 0.16s ease, transform 0.16s ease;

  &:hover {
    border-color: var(--primary-color);
    transform: translateY(-1px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .exchange-card {
    animation: none !important;
  }
}
</style>
