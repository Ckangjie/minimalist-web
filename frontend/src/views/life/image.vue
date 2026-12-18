<template>
  <div class="page-container life-layout flex-1 flex flex-col">
    <div class="life-wrapper flex-1 w-full max-w-900px mx-auto px-4 md:px-8 py-6 flex flex-col gap-5">
      <section class="flex flex-col gap-1">
        <router-link to="/life" class="back-link text-xs">← 生活工具</router-link>
        <h1 class="life-title text-xl sm:text-2xl font-bold m-0">🖼️ 图片压缩</h1>
        <p class="life-subtitle text-xs sm:text-sm m-0">本地压缩不上传，证件照、报名图超大小时救急用</p>
      </section>

      <section class="tool-card p-5 rounded-2xl border flex flex-col gap-5">
        <div
          class="drop-zone p-8 rounded-xl border border-dashed flex flex-col items-center gap-2 cursor-pointer text-center"
          @click="fileInput?.click()"
          @dragover.prevent
          @drop.prevent="handleDrop"
        >
          <span class="text-3xl">📁</span>
          <span class="text-sm font-semibold">点击选择图片，或拖拽到这里</span>
          <span class="text-xs text-muted">支持 JPG / PNG / WebP，图片不会离开你的浏览器</span>
          <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="handleSelect" />
        </div>

        <template v-if="originalUrl">
          <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
            <label class="flex flex-col gap-1.5 text-xs text-muted">
              输出格式
              <el-select v-model="format" class="w-full">
                <el-option label="JPEG" value="image/jpeg" />
                <el-option label="WebP" value="image/webp" />
                <el-option label="PNG" value="image/png" />
              </el-select>
            </label>
            <label class="flex flex-col gap-1.5 text-xs text-muted">
              质量 {{ quality }}%
              <el-slider v-model="quality" :min="10" :max="100" />
            </label>
            <label class="flex flex-col gap-1.5 text-xs text-muted">
              最大宽度（像素，0 不限制）
              <el-input-number v-model="maxWidth" :min="0" :step="100" controls-position="right" class="w-full" />
            </label>
            <div class="flex items-end">
              <el-button type="primary" round class="w-full" :disabled="!compressedUrl" @click="download">
                下载压缩图
              </el-button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <figure class="preview-box m-0 flex flex-col gap-2">
              <img :src="originalUrl" alt="原图" class="preview-image rounded-xl border" />
              <figcaption class="text-xs text-muted text-center">
                原图 {{ originalInfo.width }}×{{ originalInfo.height }} · {{ formatSize(originalInfo.size) }}
              </figcaption>
            </figure>
            <figure class="preview-box m-0 flex flex-col gap-2">
              <img v-if="compressedUrl" :src="compressedUrl" alt="压缩后" class="preview-image rounded-xl border" />
              <figcaption class="text-xs text-muted text-center">
                压缩后 {{ compressedInfo.width }}×{{ compressedInfo.height }} · {{ formatSize(compressedInfo.size) }}
                <span v-if="savedPercent > 0" class="saved-text">（省 {{ savedPercent }}%）</span>
              </figcaption>
            </figure>
          </div>
        </template>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { ElMessage } from "element-plus";

const fileInput = ref(null);
const originalUrl = ref("");
const compressedUrl = ref("");
const originalInfo = ref({ width: 0, height: 0, size: 0, name: "" });
const compressedInfo = ref({ width: 0, height: 0, size: 0 });
const format = ref("image/jpeg");
const quality = ref(80);
const maxWidth = ref(1920);

let sourceImage = null;
let compressedBlob = null;

const savedPercent = computed(() => {
  if (!originalInfo.value.size || !compressedInfo.value.size) return 0;
  return Math.max(0, Math.round((1 - compressedInfo.value.size / originalInfo.value.size) * 100));
});

function formatSize(bytes) {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function handleSelect(event) {
  const file = event.target.files?.[0];
  if (file) loadFile(file);
  event.target.value = "";
}

function handleDrop(event) {
  const file = event.dataTransfer.files?.[0];
  if (file) loadFile(file);
}

function loadFile(file) {
  if (!file.type.startsWith("image/")) {
    ElMessage.warning("请选择图片文件");
    return;
  }
  if (originalUrl.value) URL.revokeObjectURL(originalUrl.value);
  originalUrl.value = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    sourceImage = img;
    originalInfo.value = { width: img.naturalWidth, height: img.naturalHeight, size: file.size, name: file.name };
    compress();
  };
  img.onerror = () => ElMessage.error("图片读取失败");
  img.src = originalUrl.value;
}

function compress() {
  if (!sourceImage) return;
  const scale = maxWidth.value > 0 && sourceImage.naturalWidth > maxWidth.value
    ? maxWidth.value / sourceImage.naturalWidth
    : 1;
  const width = Math.round(sourceImage.naturalWidth * scale);
  const height = Math.round(sourceImage.naturalHeight * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (format.value === "image/jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(sourceImage, 0, 0, width, height);
  canvas.toBlob(
    (blob) => {
      if (!blob) return;
      if (compressedUrl.value) URL.revokeObjectURL(compressedUrl.value);
      compressedBlob = blob;
      compressedUrl.value = URL.createObjectURL(blob);
      compressedInfo.value = { width, height, size: blob.size };
    },
    format.value,
    quality.value / 100
  );
}

watch([format, quality, maxWidth], compress);

function download() {
  if (!compressedBlob) return;
  const ext = format.value.split("/")[1].replace("jpeg", "jpg");
  const baseName = (originalInfo.value.name || "image").replace(/\.[^.]+$/, "");
  const link = document.createElement("a");
  link.download = `${baseName}-compressed.${ext}`;
  link.href = compressedUrl.value;
  link.click();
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

.drop-zone {
  border-color: var(--border-color);
  background-color: var(--bg-surface-soft);
  transition: border-color 0.16s ease;

  &:hover {
    border-color: var(--primary-color);
  }
}

.preview-image {
  width: 100%;
  max-height: 320px;
  object-fit: contain;
  background-color: var(--bg-surface-soft);
  border-color: var(--border-color);
}

.saved-text {
  color: #059669;
  font-weight: 600;
}

@media (prefers-reduced-motion: reduce) {
  .tool-card {
    animation: none !important;
  }
}
</style>
