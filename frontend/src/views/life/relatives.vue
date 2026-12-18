<template>
  <div class="page-container life-layout flex-1 flex flex-col">
    <div class="life-wrapper flex-1 w-full max-w-900px mx-auto px-4 md:px-8 py-6 flex flex-col gap-5">
      <section class="flex flex-col gap-1">
        <router-link to="/life" class="back-link text-xs">← 生活工具</router-link>
        <h1 class="life-title text-xl sm:text-2xl font-bold m-0">👨‍👩‍👧 亲戚称呼</h1>
        <p class="life-subtitle text-xs sm:text-sm m-0">过年走亲戚不叫错人：点选关系链，看看该怎么称呼</p>
      </section>

      <section class="tool-card p-5 rounded-2xl border flex flex-col gap-5">
        <div class="flex flex-wrap items-center gap-2">
          <span class="chain-node is-me">我</span>
          <template v-for="(step, index) in chain" :key="index">
            <span class="chain-arrow">的</span>
            <span class="chain-node">
              {{ step.label }}
              <button type="button" class="chain-remove" title="移除这一步及之后" @click="removeFrom(index)">×</button>
            </span>
          </template>
        </div>

        <div class="result-box p-4 rounded-xl border flex flex-col gap-1">
          <span class="text-xs text-muted">应该称呼</span>
          <span class="result-title font-bold">{{ resultTitle }}</span>
          <span v-if="resultNote" class="text-xs text-muted">{{ resultNote }}</span>
        </div>

        <div class="flex flex-col gap-2">
          <span class="text-xs text-muted">继续添加关系（{{ currentName }}的…）</span>
          <div class="flex flex-wrap gap-2">
            <el-button v-for="option in RELATIONS" :key="option.key" round size="small" @click="addStep(option)">
              {{ option.label }}
            </el-button>
          </div>
        </div>

        <div class="flex gap-2">
          <el-button round size="small" @click="chain = []">重新开始</el-button>
          <el-button round size="small" :disabled="chain.length === 0" @click="chain.pop()">退一步</el-button>
        </div>

        <p class="text-[11px] text-muted m-0">
          称呼以北方通用叫法为主，各地习俗略有差异；涉及长幼排序（伯/叔、姑/姨等）时给出常见叫法，拿不准就跟着家里长辈叫。
        </p>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";

// 关系步：key 用于拼链查表
const RELATIONS = [
  { key: "father", label: "爸爸" },
  { key: "mother", label: "妈妈" },
  { key: "husband", label: "丈夫" },
  { key: "wife", label: "妻子" },
  { key: "elderBrother", label: "哥哥" },
  { key: "youngerBrother", label: "弟弟" },
  { key: "elderSister", label: "姐姐" },
  { key: "youngerSister", label: "妹妹" },
  { key: "son", label: "儿子" },
  { key: "daughter", label: "女儿" }
];

const chain = ref([]);

function addStep(option) {
  if (chain.value.length >= 4) return;
  chain.value.push(option);
}

function removeFrom(index) {
  chain.value.splice(index);
}

const currentName = computed(() => {
  if (chain.value.length === 0) return "我";
  return TITLE_MAP[chainKey.value]?.title ?? chain.value[chain.value.length - 1].label;
});

const chainKey = computed(() => chain.value.map((step) => step.key).join("."));

// 常见关系链称呼表
const TITLE_MAP = {
  father: { title: "爸爸" },
  mother: { title: "妈妈" },
  husband: { title: "丈夫" },
  wife: { title: "妻子" },
  elderBrother: { title: "哥哥" },
  youngerBrother: { title: "弟弟" },
  elderSister: { title: "姐姐" },
  youngerSister: { title: "妹妹" },
  son: { title: "儿子" },
  daughter: { title: "女儿" },

  "father.father": { title: "爷爷" },
  "father.mother": { title: "奶奶" },
  "mother.father": { title: "外公（姥爷）" },
  "mother.mother": { title: "外婆（姥姥）" },
  "father.elderBrother": { title: "伯伯（大伯）", note: "爸爸的哥哥叫伯伯，爸爸的弟弟叫叔叔" },
  "father.youngerBrother": { title: "叔叔", note: "爸爸的弟弟叫叔叔，爸爸的哥哥叫伯伯" },
  "father.elderSister": { title: "姑妈（大姑）", note: "爸爸的姐妹统称姑姑" },
  "father.youngerSister": { title: "姑姑", note: "爸爸的姐妹统称姑姑" },
  "mother.elderBrother": { title: "舅舅（大舅）", note: "妈妈的兄弟统称舅舅" },
  "mother.youngerBrother": { title: "舅舅", note: "妈妈的兄弟统称舅舅" },
  "mother.elderSister": { title: "姨妈（大姨）", note: "妈妈的姐妹统称姨" },
  "mother.youngerSister": { title: "小姨", note: "妈妈的姐妹统称姨" },
  "father.wife": { title: "妈妈" },
  "mother.husband": { title: "爸爸" },

  "elderBrother.wife": { title: "嫂子" },
  "youngerBrother.wife": { title: "弟妹" },
  "elderSister.husband": { title: "姐夫" },
  "youngerSister.husband": { title: "妹夫" },
  "husband.father": { title: "公公" },
  "husband.mother": { title: "婆婆" },
  "wife.father": { title: "岳父" },
  "wife.mother": { title: "岳母" },
  "husband.elderBrother": { title: "大伯子", note: "当面可随丈夫叫哥哥" },
  "husband.youngerBrother": { title: "小叔子", note: "当面可随丈夫叫弟弟" },
  "husband.elderSister": { title: "大姑子", note: "当面可随丈夫叫姐姐" },
  "husband.youngerSister": { title: "小姑子", note: "当面可随丈夫叫妹妹" },
  "wife.elderBrother": { title: "大舅子", note: "当面可随妻子叫哥哥" },
  "wife.youngerBrother": { title: "小舅子", note: "当面可随妻子叫弟弟" },
  "wife.elderSister": { title: "大姨子", note: "当面可随妻子叫姐姐" },
  "wife.youngerSister": { title: "小姨子", note: "当面可随妻子叫妹妹" },

  "son.wife": { title: "儿媳妇" },
  "daughter.husband": { title: "女婿" },
  "son.son": { title: "孙子" },
  "son.daughter": { title: "孙女" },
  "daughter.son": { title: "外孙" },
  "daughter.daughter": { title: "外孙女" },
  "elderBrother.son": { title: "侄子" },
  "elderBrother.daughter": { title: "侄女" },
  "youngerBrother.son": { title: "侄子" },
  "youngerBrother.daughter": { title: "侄女" },
  "elderSister.son": { title: "外甥" },
  "elderSister.daughter": { title: "外甥女" },
  "youngerSister.son": { title: "外甥" },
  "youngerSister.daughter": { title: "外甥女" },

  "father.father.father": { title: "曾祖父（太爷爷）" },
  "father.father.mother": { title: "曾祖母（太奶奶）" },
  "father.elderBrother.wife": { title: "伯母" },
  "father.youngerBrother.wife": { title: "婶婶" },
  "father.elderSister.husband": { title: "姑父" },
  "father.youngerSister.husband": { title: "姑父" },
  "mother.elderBrother.wife": { title: "舅妈" },
  "mother.youngerBrother.wife": { title: "舅妈" },
  "mother.elderSister.husband": { title: "姨父" },
  "mother.youngerSister.husband": { title: "姨父" },
  "father.elderBrother.son": { title: "堂哥 / 堂弟", note: "比你大叫堂哥，比你小叫堂弟" },
  "father.youngerBrother.son": { title: "堂哥 / 堂弟", note: "比你大叫堂哥，比你小叫堂弟" },
  "father.elderBrother.daughter": { title: "堂姐 / 堂妹", note: "比你大叫堂姐，比你小叫堂妹" },
  "father.youngerBrother.daughter": { title: "堂姐 / 堂妹", note: "比你大叫堂姐，比你小叫堂妹" },
  "father.elderSister.son": { title: "表哥 / 表弟", note: "姑姑的孩子是表亲" },
  "father.youngerSister.son": { title: "表哥 / 表弟", note: "姑姑的孩子是表亲" },
  "father.elderSister.daughter": { title: "表姐 / 表妹", note: "姑姑的孩子是表亲" },
  "father.youngerSister.daughter": { title: "表姐 / 表妹", note: "姑姑的孩子是表亲" },
  "mother.elderBrother.son": { title: "表哥 / 表弟", note: "舅舅的孩子是表亲" },
  "mother.youngerBrother.son": { title: "表哥 / 表弟", note: "舅舅的孩子是表亲" },
  "mother.elderBrother.daughter": { title: "表姐 / 表妹", note: "舅舅的孩子是表亲" },
  "mother.youngerBrother.daughter": { title: "表姐 / 表妹", note: "舅舅的孩子是表亲" },
  "mother.elderSister.son": { title: "表哥 / 表弟", note: "姨的孩子是表亲" },
  "mother.youngerSister.son": { title: "表哥 / 表弟", note: "姨的孩子是表亲" },
  "mother.elderSister.daughter": { title: "表姐 / 表妹", note: "姨的孩子是表亲" },
  "mother.youngerSister.daughter": { title: "表姐 / 表妹", note: "姨的孩子是表亲" }
};

const result = computed(() => {
  if (chain.value.length === 0) return { title: "我", note: "点选下方关系开始" };
  return (
    TITLE_MAP[chainKey.value] ?? {
      title: "关系有点绕",
      note: "这个组合没有通用称呼，当面跟着家里长辈叫最稳妥"
    }
  );
});

const resultTitle = computed(() => result.value.title);
const resultNote = computed(() => result.value.note ?? "");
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

.chain-node {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border-radius: 9999px;
  background-color: var(--primary-light);
  color: var(--primary-color);
  font-size: 14px;
  font-weight: 600;

  &.is-me {
    background-color: var(--primary-color);
    color: #fff;
  }
}

.chain-arrow {
  color: var(--text-muted);
  font-size: 13px;
}

.chain-remove {
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
  padding: 0 2px;
  font-size: 14px;
  line-height: 1;
}

.result-box {
  background-color: var(--bg-surface-soft);
  border-color: var(--border-color);
}

.result-title {
  font-size: 28px;
  color: var(--primary-color);
}

@media (prefers-reduced-motion: reduce) {
  .tool-card {
    animation: none !important;
  }
}
</style>
