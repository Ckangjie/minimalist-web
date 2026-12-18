<template>
  <div class="page-container life-layout flex-1 flex flex-col">
    <div class="life-wrapper flex-1 w-full max-w-900px mx-auto px-4 md:px-8 py-6 flex flex-col gap-5">
      <section class="flex flex-col gap-1">
        <router-link to="/life" class="back-link text-xs">← 生活工具</router-link>
        <h1 class="life-title text-xl sm:text-2xl font-bold m-0">⚖️ 单位换算</h1>
        <p class="life-subtitle text-xs sm:text-sm m-0">长度、重量、面积、温度、数据大小，常用单位互换</p>
      </section>

      <section class="tool-card p-5 rounded-2xl border flex flex-col gap-5">
        <el-tabs v-model="categoryKey">
          <el-tab-pane v-for="category in CATEGORIES" :key="category.key" :label="category.name" :name="category.key" />
        </el-tabs>

        <div class="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-end">
          <label class="flex flex-col gap-1.5 text-xs text-muted">
            从
            <el-select v-model="fromUnit" class="w-full">
              <el-option v-for="unit in currentUnits" :key="unit.key" :label="`${unit.name}（${unit.symbol}）`" :value="unit.key" />
            </el-select>
            <el-input-number v-model="amount" controls-position="right" class="w-full" />
          </label>

          <button type="button" class="swap-btn" title="交换单位" @click="swapUnits">⇄</button>

          <label class="flex flex-col gap-1.5 text-xs text-muted">
            到
            <el-select v-model="toUnit" class="w-full">
              <el-option v-for="unit in currentUnits" :key="unit.key" :label="`${unit.name}（${unit.symbol}）`" :value="unit.key" />
            </el-select>
            <el-input :model-value="resultText" readonly class="w-full result-input" />
          </label>
        </div>

        <p class="text-sm m-0">
          {{ amount }} {{ fromSymbol }} = <b>{{ resultText }} {{ toSymbol }}</b>
        </p>

        <div class="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div v-for="unit in currentUnits" :key="unit.key" class="overview-item p-3 rounded-xl border flex flex-col gap-1">
            <span class="text-sm font-semibold">{{ unit.name }}（{{ unit.symbol }}）</span>
            <span class="text-xs text-muted">{{ convertTo(unit.key) }}</span>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";

// factor：换算到基准单位的倍率（温度单独处理）
const CATEGORIES = [
  {
    key: "length",
    name: "长度",
    units: [
      { key: "mm", name: "毫米", symbol: "mm", factor: 0.001 },
      { key: "cm", name: "厘米", symbol: "cm", factor: 0.01 },
      { key: "m", name: "米", symbol: "m", factor: 1 },
      { key: "km", name: "千米", symbol: "km", factor: 1000 },
      { key: "li", name: "里", symbol: "里", factor: 500 },
      { key: "chi", name: "尺", symbol: "尺", factor: 1 / 3 },
      { key: "cun", name: "寸", symbol: "寸", factor: 1 / 30 },
      { key: "inch", name: "英寸", symbol: "in", factor: 0.0254 },
      { key: "ft", name: "英尺", symbol: "ft", factor: 0.3048 },
      { key: "mile", name: "英里", symbol: "mi", factor: 1609.344 }
    ]
  },
  {
    key: "weight",
    name: "重量",
    units: [
      { key: "g", name: "克", symbol: "g", factor: 0.001 },
      { key: "kg", name: "千克", symbol: "kg", factor: 1 },
      { key: "jin", name: "斤", symbol: "斤", factor: 0.5 },
      { key: "liang", name: "两", symbol: "两", factor: 0.05 },
      { key: "t", name: "吨", symbol: "t", factor: 1000 },
      { key: "lb", name: "磅", symbol: "lb", factor: 0.45359237 },
      { key: "oz", name: "盎司", symbol: "oz", factor: 0.028349523125 }
    ]
  },
  {
    key: "area",
    name: "面积",
    units: [
      { key: "cm2", name: "平方厘米", symbol: "cm²", factor: 0.0001 },
      { key: "m2", name: "平方米", symbol: "m²", factor: 1 },
      { key: "mu", name: "亩", symbol: "亩", factor: 2000 / 3 },
      { key: "ha", name: "公顷", symbol: "ha", factor: 10000 },
      { key: "km2", name: "平方千米", symbol: "km²", factor: 1000000 },
      { key: "ft2", name: "平方英尺", symbol: "ft²", factor: 0.09290304 }
    ]
  },
  {
    key: "temperature",
    name: "温度",
    units: [
      { key: "c", name: "摄氏度", symbol: "°C" },
      { key: "f", name: "华氏度", symbol: "°F" },
      { key: "k", name: "开尔文", symbol: "K" }
    ]
  },
  {
    key: "data",
    name: "数据",
    units: [
      { key: "b", name: "字节", symbol: "B", factor: 1 },
      { key: "kb", name: "千字节", symbol: "KB", factor: 1024 },
      { key: "mb", name: "兆字节", symbol: "MB", factor: 1024 ** 2 },
      { key: "gb", name: "吉字节", symbol: "GB", factor: 1024 ** 3 },
      { key: "tb", name: "太字节", symbol: "TB", factor: 1024 ** 4 }
    ]
  }
];

const categoryKey = ref("length");
const amount = ref(1);
const fromUnit = ref("m");
const toUnit = ref("cm");

const currentCategory = computed(() => CATEGORIES.find((c) => c.key === categoryKey.value));
const currentUnits = computed(() => currentCategory.value.units);

watch(categoryKey, () => {
  fromUnit.value = currentUnits.value[0].key;
  toUnit.value = currentUnits.value[1]?.key ?? currentUnits.value[0].key;
});

function toBase(value, unitKey) {
  if (categoryKey.value === "temperature") {
    if (unitKey === "c") return value;
    if (unitKey === "f") return ((value - 32) * 5) / 9;
    return value - 273.15;
  }
  const unit = currentUnits.value.find((u) => u.key === unitKey);
  return value * (unit?.factor ?? 1);
}

function fromBase(value, unitKey) {
  if (categoryKey.value === "temperature") {
    if (unitKey === "c") return value;
    if (unitKey === "f") return (value * 9) / 5 + 32;
    return value + 273.15;
  }
  const unit = currentUnits.value.find((u) => u.key === unitKey);
  return value / (unit?.factor ?? 1);
}

function convert(value, from, to) {
  return fromBase(toBase(value, from), to);
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return "—";
  if (value !== 0 && (Math.abs(value) >= 1e12 || Math.abs(value) < 1e-6)) {
    return value.toExponential(4);
  }
  return Number(value.toFixed(6)).toLocaleString("zh-CN", { maximumFractionDigits: 6 });
}

const resultText = computed(() => formatNumber(convert(amount.value || 0, fromUnit.value, toUnit.value)));
const fromSymbol = computed(() => currentUnits.value.find((u) => u.key === fromUnit.value)?.symbol ?? "");
const toSymbol = computed(() => currentUnits.value.find((u) => u.key === toUnit.value)?.symbol ?? "");

function convertTo(unitKey) {
  return `${formatNumber(convert(amount.value || 0, fromUnit.value, unitKey))} ${currentUnits.value.find((u) => u.key === unitKey)?.symbol}`;
}

function swapUnits() {
  const temp = fromUnit.value;
  fromUnit.value = toUnit.value;
  toUnit.value = temp;
}
</script>

<style lang="scss" scoped>
.life-layout {
  background-color: transparent;
}

.life-title {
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

.overview-item {
  background-color: var(--bg-surface-soft);
  border-color: var(--border-color);
}

@media (prefers-reduced-motion: reduce) {
  .tool-card {
    animation: none !important;
  }
}
</style>
