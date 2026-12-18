<template>
  <div class="page-container life-layout flex-1 flex flex-col">
    <div class="life-wrapper flex-1 w-full max-w-900px mx-auto px-4 md:px-8 py-6 flex flex-col gap-5">
      <section class="flex flex-col gap-1">
        <router-link to="/life" class="back-link text-xs">← 生活工具</router-link>
        <h1 class="life-title text-xl sm:text-2xl font-bold m-0">🧾 个税计算器</h1>
        <p class="life-subtitle text-xs sm:text-sm m-0">按累计预扣法估算全年工资个税与年终奖个税，数据只在你的浏览器里算</p>
      </section>

      <section class="tool-card p-5 rounded-2xl border flex flex-col gap-5">
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <label class="flex flex-col gap-1.5 text-xs text-muted">
            税前月薪（元）
            <el-input-number v-model="monthlySalary" :min="0" :step="500" controls-position="right" class="w-full" />
          </label>
          <label class="flex flex-col gap-1.5 text-xs text-muted">
            五险一金个人部分（元/月）
            <el-input-number v-model="insurance" :min="0" :step="100" controls-position="right" class="w-full" />
          </label>
          <label class="flex flex-col gap-1.5 text-xs text-muted">
            专项附加扣除（元/月）
            <el-input-number v-model="specialDeduction" :min="0" :step="100" controls-position="right" class="w-full" />
          </label>
          <label class="flex flex-col gap-1.5 text-xs text-muted">
            年终奖（元）
            <el-input-number v-model="annualBonus" :min="0" :step="1000" controls-position="right" class="w-full" />
          </label>
        </div>

        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div class="result-item p-3 rounded-xl border flex flex-col gap-1">
            <span class="text-xs text-muted">全年工资个税</span>
            <span class="result-value font-bold">¥{{ formatMoney(salaryTax) }}</span>
          </div>
          <div class="result-item p-3 rounded-xl border flex flex-col gap-1">
            <span class="text-xs text-muted">年终奖个税（单独计税）</span>
            <span class="result-value font-bold">¥{{ formatMoney(bonusTax) }}</span>
          </div>
          <div class="result-item p-3 rounded-xl border flex flex-col gap-1">
            <span class="text-xs text-muted">全年到手</span>
            <span class="result-value is-primary font-bold">¥{{ formatMoney(takeHome) }}</span>
          </div>
          <div class="result-item p-3 rounded-xl border flex flex-col gap-1">
            <span class="text-xs text-muted">平均每月到手</span>
            <span class="result-value font-bold">¥{{ formatMoney(takeHome / 12) }}</span>
          </div>
        </div>

        <div class="flex flex-col gap-1 text-sm">
          <p class="m-0">应纳税所得额（全年）¥{{ formatMoney(taxableIncome) }}，适用税率 {{ salaryRate }}%，速算扣除数 ¥{{ formatMoney(salaryQuickDeduction) }}</p>
          <p class="m-0 text-xs text-muted">年终奖按「奖金 ÷ 12」找税率单独计税；若并入综合所得更划算，汇算清缴时可二选一。</p>
        </div>
      </section>

      <section class="tool-card p-5 rounded-2xl border flex flex-col gap-3">
        <h2 class="card-title text-base font-bold m-0">每月预扣明细（累计预扣法）</h2>
        <div class="overflow-x-auto">
          <table class="tax-table w-full text-sm">
            <thead>
              <tr>
                <th>月份</th>
                <th>累计应纳税所得额</th>
                <th>当月预扣个税</th>
                <th>当月到手</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in monthlyRows" :key="row.month">
                <td>{{ row.month }} 月</td>
                <td>¥{{ formatMoney(row.cumulativeTaxable) }}</td>
                <td>¥{{ formatMoney(row.tax) }}</td>
                <td>¥{{ formatMoney(row.takeHome) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="text-[11px] text-muted m-0">按现行综合所得税率表估算（起征点 5000 元/月），未考虑免税收入、捐赠等特殊情形，结果仅供参考。</p>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";

const monthlySalary = ref(15000);
const insurance = ref(2000);
const specialDeduction = ref(1500);
const annualBonus = ref(30000);

// 综合所得年税率表：[上限, 税率%, 速算扣除数]
const ANNUAL_BRACKETS = [
  [36000, 3, 0],
  [144000, 10, 2520],
  [300000, 20, 16920],
  [420000, 25, 31920],
  [660000, 30, 52920],
  [960000, 35, 85920],
  [Infinity, 45, 181920]
];

// 年终奖月度税率表：[月均上限, 税率%, 速算扣除数]
const BONUS_BRACKETS = [
  [3000, 3, 0],
  [12000, 10, 210],
  [25000, 20, 1410],
  [35000, 25, 2660],
  [55000, 30, 4410],
  [80000, 35, 7160],
  [Infinity, 45, 15160]
];

function findBracket(brackets, amount) {
  return brackets.find(([limit]) => amount <= limit) ?? brackets[brackets.length - 1];
}

const monthlyTaxable = computed(() =>
  Math.max(0, monthlySalary.value - 5000 - insurance.value - specialDeduction.value)
);

const taxableIncome = computed(() => monthlyTaxable.value * 12);

const salaryBracket = computed(() => findBracket(ANNUAL_BRACKETS, taxableIncome.value));
const salaryRate = computed(() => salaryBracket.value[1]);
const salaryQuickDeduction = computed(() => salaryBracket.value[2]);

const salaryTax = computed(() =>
  Math.max(0, taxableIncome.value * (salaryRate.value / 100) - salaryQuickDeduction.value)
);

const bonusTax = computed(() => {
  if (!annualBonus.value) return 0;
  const [, rate, quick] = findBracket(BONUS_BRACKETS, annualBonus.value / 12);
  return Math.max(0, annualBonus.value * (rate / 100) - quick);
});

const takeHome = computed(
  () => monthlySalary.value * 12 - insurance.value * 12 - salaryTax.value + annualBonus.value - bonusTax.value
);

const monthlyRows = computed(() => {
  const rows = [];
  let paidTax = 0;
  for (let month = 1; month <= 12; month++) {
    const cumulativeTaxable = monthlyTaxable.value * month;
    const [, rate, quick] = findBracket(ANNUAL_BRACKETS, cumulativeTaxable);
    const cumulativeTax = Math.max(0, cumulativeTaxable * (rate / 100) - quick);
    const tax = Math.max(0, cumulativeTax - paidTax);
    paidTax += tax;
    rows.push({
      month,
      cumulativeTaxable,
      tax,
      takeHome: monthlySalary.value - insurance.value - tax
    });
  }
  return rows;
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

.tax-table {
  border-collapse: collapse;
  font-variant-numeric: tabular-nums;

  th,
  td {
    padding: 8px 10px;
    text-align: right;
    border-bottom: 1px solid var(--border-color);
    white-space: nowrap;
  }

  th:first-child,
  td:first-child {
    text-align: left;
  }

  th {
    color: var(--text-muted);
    font-weight: 600;
  }
}

@media (prefers-reduced-motion: reduce) {
  .tool-card {
    animation: none !important;
  }
}
</style>
