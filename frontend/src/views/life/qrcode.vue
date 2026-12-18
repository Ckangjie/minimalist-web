<template>
  <div class="page-container life-layout flex-1 flex flex-col">
    <div class="life-wrapper flex-1 w-full max-w-900px mx-auto px-4 md:px-8 py-6 flex flex-col gap-5">
      <section class="flex flex-col gap-1">
        <router-link to="/life" class="back-link text-xs">← 生活工具</router-link>
        <h1 class="life-title text-xl sm:text-2xl font-bold m-0">🔳 二维码生成</h1>
        <p class="life-subtitle text-xs sm:text-sm m-0">文本、链接、WiFi 一键转二维码，本地生成不上传</p>
      </section>

      <section class="tool-card p-5 rounded-2xl border flex flex-col gap-5">
        <el-tabs v-model="mode">
          <el-tab-pane label="文本 / 链接" name="text">
            <el-input
              v-model="text"
              type="textarea"
              :rows="3"
              placeholder="输入文本或链接，例如 https://du1.ccwu.cc"
            />
          </el-tab-pane>
          <el-tab-pane label="WiFi" name="wifi">
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label class="flex flex-col gap-1.5 text-xs text-muted">
                WiFi 名称（SSID）
                <el-input v-model="wifiSsid" placeholder="例如 MyHomeWiFi" />
              </label>
              <label class="flex flex-col gap-1.5 text-xs text-muted">
                密码
                <el-input v-model="wifiPassword" placeholder="WiFi 密码" show-password />
              </label>
              <label class="flex flex-col gap-1.5 text-xs text-muted">
                加密方式
                <el-select v-model="wifiEncryption" class="w-full">
                  <el-option label="WPA/WPA2" value="WPA" />
                  <el-option label="WEP" value="WEP" />
                  <el-option label="无密码" value="nopass" />
                </el-select>
              </label>
            </div>
          </el-tab-pane>
        </el-tabs>

        <div class="flex flex-col sm:flex-row items-center gap-5">
          <div class="qr-box p-3 rounded-xl border flex items-center justify-center">
            <img v-if="qrDataUrl" :src="qrDataUrl" alt="二维码" class="qr-image" />
            <span v-else class="text-xs text-muted px-6">{{ qrError || "输入内容后自动生成" }}</span>
          </div>
          <div class="flex flex-col gap-3 w-full">
            <label class="flex flex-col gap-1.5 text-xs text-muted">
              尺寸（像素）
              <el-select v-model="size" class="w-full sm:w-40">
                <el-option v-for="s in [256, 512, 1024]" :key="s" :label="`${s} × ${s}`" :value="s" />
              </el-select>
            </label>
            <div class="flex gap-2">
              <el-button type="primary" round :disabled="!qrDataUrl" @click="download">下载 PNG</el-button>
              <el-button round :disabled="!content" @click="copyContent">复制内容</el-button>
            </div>
            <p class="text-[11px] text-muted m-0">二维码在浏览器本地生成，输入内容不会上传到服务器。</p>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { ElMessage } from "element-plus";

const mode = ref("text");
const text = ref("https://du1.ccwu.cc");
const wifiSsid = ref("");
const wifiPassword = ref("");
const wifiEncryption = ref("WPA");
const size = ref(512);
const qrDataUrl = ref("");
const qrError = ref("");

function escapeWifi(value) {
  return String(value).replace(/([\\;,":])/g, "\\$1");
}

const content = computed(() => {
  if (mode.value === "wifi") {
    if (!wifiSsid.value) return "";
    return `WIFI:T:${wifiEncryption.value};S:${escapeWifi(wifiSsid.value)};P:${escapeWifi(wifiPassword.value)};;`;
  }
  return text.value.trim();
});

let qrLib = null;
async function loadQrLib() {
  if (!qrLib) {
    qrLib = await import(/* @vite-ignore */ "https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm");
  }
  return qrLib;
}

let generateSeq = 0;
async function generate() {
  const seq = ++generateSeq;
  if (!content.value) {
    qrDataUrl.value = "";
    qrError.value = "";
    return;
  }
  try {
    const lib = await loadQrLib();
    const url = await lib.toDataURL(content.value, {
      width: size.value,
      margin: 2,
      errorCorrectionLevel: "M"
    });
    if (seq === generateSeq) {
      qrDataUrl.value = url;
      qrError.value = "";
    }
  } catch {
    if (seq === generateSeq) {
      qrDataUrl.value = "";
      qrError.value = "生成失败，内容可能太长";
    }
  }
}

watch([content, size], generate, { immediate: true });

function download() {
  const link = document.createElement("a");
  link.download = "jie-hub-qrcode.png";
  link.href = qrDataUrl.value;
  link.click();
}

async function copyContent() {
  try {
    await navigator.clipboard.writeText(content.value);
    ElMessage.success("已复制");
  } catch {
    ElMessage.warning("复制失败，请手动复制");
  }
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

.qr-box {
  background-color: #fff;
  border-color: var(--border-color);
  min-width: 232px;
  min-height: 232px;
}

.qr-image {
  width: 208px;
  height: 208px;
}

@media (prefers-reduced-motion: reduce) {
  .tool-card {
    animation: none !important;
  }
}
</style>
