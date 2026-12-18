<template>
  <div class="page-container life-layout flex-1 flex flex-col">
    <div class="life-wrapper flex-1 w-full max-w-900px mx-auto px-4 md:px-8 py-6 flex flex-col gap-5">
      <section class="flex flex-col gap-1">
        <router-link to="/life" class="back-link text-xs">← 生活工具</router-link>
        <h1 class="life-title text-xl sm:text-2xl font-bold m-0">🏠 房贷计算器</h1>
        <p class="life-subtitle text-xs sm:text-sm m-0">等额本息与等额本金对比，提前还款能省多少一目了然</p>
      </section>

      <section class="tool-card p-5 rounded-2xl border flex flex-col gap-5">
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <label class="flex flex-col gap-1.5 text-xs text-muted">
            贷款金额（万元）
            <el-input-number v-model="loanWan" :min="1" :step="10" controls-position="right" class="w-full" />
          </label>
          <label class="flex flex-col gap-1.5 text-xs text-muted">
            贷款年限
            <el-select v-model="years" class="w-full">
              <el-option v-for="y in [5, 10, 15, 20, 25, 30]" :key="y" :label="`${y} 年`" :value="y" />
            </el-select>
          </label>
          <label class="flex flex-col gap-1.5 text-xs text-muted">
            年利率（%）
            <el-input-number v-model="annualRate" :min="0" :step="0.05" :precision="2" controls-position="right" class="w-full" />
          </label>
          <label class="flex flex-col gap-1.5 text-xs text-muted">
            还款方式
            <el-select v-model="method" class="w-full">
              <el-option label="等额本息" value="annuity" />
              <el-option label="等额本金" value="principal" />
            </el-select>
          </label>
        </div>

        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div class="result-item p-3 rounded-xl border flex flex-col gap-1">
            <span class="text-xs text-muted">{{ method === "annuity" ? "每月还款" : "首月还款" }}</span>
            <span class="result-value is-primary font-bold">¥{{ formatMoney(firstPayment) }}</span>
          </div>
          <div class="result-item p-3 rounded-xl border flex flex-col gap-1">
            <span class="text-xs text-muted">{{ method === "annuity" ? "还款总额" : "末月还款" }}</span>
            <span class="result-value font-bold">
              ¥{{ formatMoney(method === "annuity" ? totalPayment : lastPayment) }}
            </span>
          </div>
          <div class="result-item p-3 rounded-xl border flex flex-col gap-1">
            <span class="text-xs text-muted">利息总额</span>
            <span class="result-value font-bold">¥{{ formatMoney(totalInterest) }}</span>
          </div>
          <div class="result-item p-3 rounded-xl border flex flex-col gap-1">
            <span class="text-xs text-muted">另一种方式利息</span>
            <span class="result-value font-bold">¥{{ formatMoney(otherInterest) }}</span>
          </div>
        </div>

        <p class="text-sm m-0">
          {{ comparisonText }}
        </p>
      </section>

      <section class="tool-card p-5 rounded-2xl border flex flex-col gap-4">
        <h2 class="card-title text-base font-bold m-0">提前还款测算</h2>
        <div class="grid grid-cols-2 md:grid-cols-3 gap-3">
          <label class="flex flex-col gap-1.5 text-xs text-muted">
            已还月数
            <el-input-number v-model="paidMonths" :min="0" :max="totalMonths - 1" controls-position="right" class="w-full" />
          </label>
          <label class="flex flex-col gap-1.5 text-xs text-muted">
            提前还款金额（万元）
            <el-input-number v-model="prepayWan" :min="0" :step="5" controls-position="right" class="w-full" />
          </label>
          <div class="result-item p-3 rounded-xl border flex flex-col gap-1">
            <span class="text-xs text-muted">当前剩余本金</span>
            <span class="result-value font-bold">¥{{ formatMoney(remainingPrincipal) }}</span>
          </div>
        </div>
        <p class="text-sm m-0">{{ prepayText }}</p>
        <p class="text-[11px] text-muted m-0">按「缩短期限、月供不变」估算，未考虑违约金与利率调整，结果仅供参考。</p>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";

const loanWan = ref(100);
const years = ref(30);
const annualRate = ref(3.1);
const method = ref("annuity");
const paidMonths = ref(36);
const prepayWan = ref(20);

const principal = computed(() => loanWan.value * 10000);
const totalMonths = computed(() => years.value * 12);
const monthlyRate = computed(() => annualRate.value / 100 / 12);

function annuityPayment(p, r, n) {
  if (r === 0) return p / n;
  const factor = Math.pow(1 + r, n);
  return (p * r * factor) / (factor - 1);
}

function totalInterestOf(m) {
  const p = principal.value;
  const r = monthlyRate.value;
  const n = totalMonths.value;
  if (m === "annuity") {
    return annuityPayment(p, r, n) * n - p;
  }
  const monthlyPrincipal = p / n;
  let interest = 0;
  for (let i = 0; i < n; i++) {
    interest += (p - monthlyPrincipal * i) * r;
  }
  return interest;
}

const firstPayment = computed(() => {
  if (method.value === "annuity") {
    return annuityPayment(principal.value, monthlyRate.value, totalMonths.value);
  }
  return principal.value / totalMonths.value + principal.value * monthlyRate.value;
});

const lastPayment = computed(() => {
  const monthlyPrincipal = principal.value / totalMonths.value;
  return monthlyPrincipal + monthlyPrincipal * monthlyRate.value;
});

const totalInterest = computed(() => totalInterestOf(method.value));
const otherInterest = computed(() => totalInterestOf(method.value === "annuity" ? "principal" : "annuity"));
const totalPayment = computed(() => principal.value + totalInterest.value);

const comparisonText = computed(() => {
  const diff = Math.abs(totalInterest.value - otherInterest.value);
  if (method.value === "annuity") {
    return `等额本息每月还款固定、压力均匀；换成等额本金总利息少 ¥${formatMoney(diff)}，但前期月供更高。`;
  }
  return `等额本金总利息更少、越还越轻松；换成等额本息总利息多 ¥${formatMoney(diff)}，但月供固定好规划。`;
});

// 剩余本金（按当前还款方式）
const remainingPrincipal = computed(() => {
  const p = principal.value;
  const r = monthlyRate.value;
  const n = totalMonths.value;
  const paid = Math.min(paidMonths.value, n);
  if (method.value === "principal") {
    return Math.max(0, p - (p / n) * paid);
  }
  const payment = annuityPayment(p, r, n);
  let balance = p;
  for (let i = 0; i < paid; i++) {
    balance = balance * (1 + r) - payment;
  }
  return Math.max(0, balance);
});

const prepayText = computed(() => {
  const prepay = prepayWan.value * 10000;
  if (prepay <= 0) return "填入提前还款金额，看看能省多少利息。";
  if (prepay >= remainingPrincipal.value) {
    return "提前还款金额已覆盖全部剩余本金，可以直接结清了，记得确认是否有违约金。";
  }
  // 缩短期限：月供不变，求剩余期数
  const r = monthlyRate.value;
  const balanceAfter = remainingPrincipal.value - prepay;
  const payment = annuityPayment(principal.value, r, totalMonths.value);
  const remainingBefore = totalMonths.value - paidMonths.value;
  let monthsAfter;
  if (r === 0) {
    monthsAfter = Math.ceil(balanceAfter / payment);
  } else {
    monthsAfter = Math.ceil(Math.log(payment / (payment - balanceAfter * r)) / Math.log(1 + r));
  }
  const savedMonths = Math.max(0, remainingBefore - monthsAfter);
  const interestBefore = payment * remainingBefore - remainingPrincipal.value;
  const interestAfter = payment * monthsAfter - balanceAfter;
  const savedInterest = Math.max(0, interestBefore - interestAfter);
  return `提前还 ¥${formatMoney(prepay)} 后，贷款可提前 ${savedMonths} 个月还清，约省利息 ¥${formatMoney(savedInterest)}。`;
});

function formatMoney(value) {
  return Number(value || 0).toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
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
