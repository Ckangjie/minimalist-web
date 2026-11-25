<template>
  <div class="min-h-screen grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] bg-[#eef2f6] lg:bg-[#f8fafc] box-border">
    <!-- 左侧品牌展示区（桌面端显示，延续后台深蓝视觉体系） -->
    <aside class="brand-panel relative hidden lg:flex flex-col p-[clamp(32px,4vw,56px)] text-[#f8fafc] overflow-hidden box-border">
      <div class="brand-grid absolute inset-0 pointer-events-none" aria-hidden="true"></div>
      <div class="brand-glow brand-glow--top absolute rounded-full pointer-events-none" aria-hidden="true"></div>
      <div class="brand-glow brand-glow--bottom absolute rounded-full pointer-events-none" aria-hidden="true"></div>

      <div class="relative z-1 flex flex-col justify-between h-full w-full max-w-560px mx-auto">
        <header class="flex items-center gap-3.5">
          <div class="flex items-center justify-center w-11 h-11 rounded-xl bg-white/8 border border-white/14 backdrop-blur-sm flex-shrink-0">
            <img src="/logo.svg" alt="Jie Hub Logo" class="w-7 h-7 block" />
          </div>
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="text-lg font-bold tracking-wide text-white">{{ appTitle }}</span>
            <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wider text-[#7dd3fc] bg-[#38bdf8]/15 border border-[#38bdf8]/25">
              ADMIN CONSOLE
            </span>
          </div>
        </header>

        <section class="my-10">
          <p class="m-0 mb-3 text-[13px] font-semibold tracking-widest text-[#38bdf8]">全站运营与内容管理平台</p>
          <h1 class="m-0 mb-4 text-[clamp(28px,2.8vw,38px)] font-bold leading-tight tracking-tight text-white">
            全站内容运营与
            <br />
            安全审核中枢
          </h1>
          <p class="m-0 mb-8 text-sm leading-relaxed text-[#cbd5e1] max-w-460px">
            统一管理站点留言审核、导航资源编排、友情链接治理与实时访客洞察，保持轻量与高效的边缘管理体验。
          </p>

          <div class="flex flex-col gap-3">
            <div
              v-for="item in features"
              :key="item.title"
              class="feature-item flex items-center gap-3.5 px-4 py-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm box-border hover:translate-x-1 hover:bg-white/8 hover:border-[#7dd3fc]/30"
            >
              <div class="flex items-center justify-center w-38px h-38px rounded-[10px] bg-[#409eff]/16 text-[#7dd3fc] text-lg flex-shrink-0">
                <el-icon><component :is="item.icon" /></el-icon>
              </div>
              <div class="min-w-0">
                <div class="text-sm font-semibold text-[#f1f5f9] mb-0.5">{{ item.title }}</div>
                <div class="text-xs text-[#94a3b8]">{{ item.desc }}</div>
              </div>
            </div>
          </div>
        </section>

        <footer class="flex items-center gap-2 text-xs text-[#94a3b8]">
          <span class="status-dot w-2 h-2 rounded-full bg-[#34d399] flex-shrink-0" aria-hidden="true"></span>
          <span>Cloudflare Workers &amp; Pages 边缘架构运行中</span>
        </footer>
      </div>
    </aside>

    <!-- 右侧登录表单区 -->
    <main class="flex items-center justify-center p-[clamp(24px,4vw,48px)] box-border">
      <div class="w-full max-w-408px">
        <!-- 移动端顶部品牌标识 -->
        <div class="flex lg:hidden items-center justify-center gap-2.5 mb-6">
          <img src="/logo.svg" alt="Jie Hub Logo" class="w-8 h-8 block" />
          <span class="text-lg font-bold text-[#1e293b]">{{ appTitle }}</span>
        </div>

        <div class="login-card px-5.5 pt-7 pb-6 sm:px-8 sm:pt-9 sm:pb-8 rounded-2xl bg-white border border-[#e2e8f0] box-border">
          <div class="mb-7">
            <h2 class="m-0 mb-1.5 text-2xl font-bold tracking-tight text-[#0f172a]">欢迎登录</h2>
            <p class="m-0 text-[13px] text-[#64748b]">请输入管理员账号与验证码以进入控制台</p>
          </div>

          <el-form
            ref="loginFormRef"
            :model="loginForm"
            :rules="loginRules"
            class="login-form"
            @submit.prevent="handleLogin"
          >
            <div class="mb-1">
              <label class="block mb-1.5 text-[13px] font-medium text-[#334155]">管理员账号</label>
              <el-form-item prop="username">
                <el-input
                  v-model.trim="loginForm.username"
                  size="large"
                  placeholder="请输入账号"
                  autocomplete="username"
                  clearable
                >
                  <template #prefix>
                    <el-icon><User /></el-icon>
                  </template>
                </el-input>
              </el-form-item>
            </div>

            <div class="mb-1">
              <label class="block mb-1.5 text-[13px] font-medium text-[#334155]">登录密码</label>
              <el-form-item prop="password">
                <el-input
                  v-model.trim="loginForm.password"
                  size="large"
                  type="password"
                  placeholder="请输入密码"
                  autocomplete="current-password"
                  show-password
                >
                  <template #prefix>
                    <el-icon><Lock /></el-icon>
                  </template>
                </el-input>
              </el-form-item>
            </div>

            <div class="mb-1">
              <label class="block mb-1.5 text-[13px] font-medium text-[#334155]">安全验证码</label>
              <el-form-item prop="code">
                <div class="flex items-center gap-2.5 w-full">
                  <el-input
                    ref="codeInputRef"
                    v-model.trim="loginForm.code"
                    size="large"
                    placeholder="请输入验证码"
                    class="flex-1 min-w-0"
                    clearable
                  >
                    <template #prefix>
                      <el-icon><Key /></el-icon>
                    </template>
                  </el-input>
                  <button
                    type="button"
                    :disabled="isCaptchaLoading"
                    class="captcha-box flex items-center justify-center w-[clamp(104px,28vw,124px)] h-44px px-1 py-0.5 rounded-[10px] border border-solid border-[#e2e8f0] bg-white overflow-hidden select-none flex-shrink-0 box-border outline-none focus-visible:border-[#409eff]"
                    :class="isCaptchaLoading ? 'cursor-wait opacity-60' : 'cursor-pointer hover:border-[#94a3b8] hover:opacity-90'"
                    title="点击刷新验证码"
                    @click="refreshCaptcha(true)"
                  >
                    <img
                      v-if="captchaImg"
                      :src="captchaImg"
                      alt="验证码"
                      class="w-full h-full object-contain block"
                    />
                    <span v-else class="text-xs text-[#94a3b8]">加载中...</span>
                  </button>
                </div>
              </el-form-item>
            </div>

            <div class="flex items-center justify-between flex-wrap gap-2 mb-5.5">
              <el-checkbox v-model="isRememberMe" label="记住密码" />
              <span class="inline-flex items-center gap-1 text-xs text-[#64748b]">
                <el-icon><CircleCheck /></el-icon>
                <span>系统已内置安全防护</span>
              </span>
            </div>

            <el-button
              type="primary"
              native-type="submit"
              class="submit-btn w-full !h-44px !rounded-[10px] !text-[15px] !font-semibold tracking-wider !border-none"
              :loading="isLoading"
            >
              {{ isLoading ? "登 录 中..." : "登 录" }}
            </el-button>
          </el-form>
        </div>

        <p class="mt-5 mb-0 text-center text-xs text-[#94a3b8]">
          © {{ currentYear }} {{ appTitle }} · Unified Management System
        </p>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { getCodeImg, login } from "@/api/auth";
import {
  ChatDotRound,
  CircleCheck,
  Compass,
  DataAnalysis,
  Key,
  Lock,
  User
} from "@element-plus/icons-vue";
import { ElMessage, type FormInstance, type FormRules, type InputInstance } from "element-plus";
import { onMounted, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

const router = useRouter();
const route = useRoute();

const appTitle = (import.meta.env.VITE_APP_TITLE as string);
const currentYear = new Date().getFullYear();

const features = [
  {
    icon: ChatDotRound,
    title: "留言与内容审核",
    desc: "敏感词过滤与人工复核一体化处置"
  },
  {
    icon: Compass,
    title: "导航与友链编排",
    desc: "全站分类导航与合作伙伴链接统一维护"
  },
  {
    icon: DataAnalysis,
    title: "访客与趋势洞察",
    desc: "实时掌握站点访问分布与运营健康度"
  }
];

const loginFormRef = ref<FormInstance>();
const codeInputRef = ref<InputInstance>();
const isLoading = ref(false);
const isCaptchaLoading = ref(false);
const isRememberMe = ref(true);
const captchaImg = ref("");
const REMEMBER_KEY = "admin_remembered_username";
const CAPTCHA_COOLDOWN_MS = 1000;
let lastCaptchaRequestAt = 0;

const loginForm = reactive({
  username: "admin",
  password: "",
  code: "",
  uuid: ""
});

const loginRules: FormRules = {
  username: [{ required: true, message: "请输入登录账号", trigger: "blur" }],
  password: [{ required: true, message: "请输入登录密码", trigger: "blur" }],
  code: [{ required: true, message: "请输入验证码", trigger: "blur" }]
};

const refreshCaptcha = async (shouldFocusCode = false, isForce = false) => {
  if (isCaptchaLoading.value) return;
  const now = Date.now();
  if (!isForce && now - lastCaptchaRequestAt < CAPTCHA_COOLDOWN_MS) {
    return;
  }

  isCaptchaLoading.value = true;
  lastCaptchaRequestAt = now;
  try {
    const res = await getCodeImg();
    captchaImg.value = res.img;
    loginForm.uuid = res.uuid;
    loginForm.code = "";
    if (shouldFocusCode) {
      codeInputRef.value?.focus();
    }
  } catch {
    lastCaptchaRequestAt = 0;
  } finally {
    isCaptchaLoading.value = false;
  }
};

const handleLogin = async () => {
  if (isLoading.value || !loginFormRef.value) return;

  try {
    await loginFormRef.value.validate();
  } catch {
    return;
  }

  isLoading.value = true;
  try {
    const res = await login({
      username: loginForm.username,
      password: loginForm.password,
      code: loginForm.code,
      uuid: loginForm.uuid
    });

    localStorage.setItem("admin_token", res.token);
    localStorage.setItem("admin_user", JSON.stringify(res.user));
    if (isRememberMe.value) {
      localStorage.setItem(REMEMBER_KEY, loginForm.username);
    } else {
      localStorage.removeItem(REMEMBER_KEY);
    }
    ElMessage.success("登录成功，欢迎回来！");

    const redirect = (route.query.redirect as string) || "/dashboard";
    router.replace(redirect);
  } catch {
    refreshCaptcha(false, true);
  } finally {
    isLoading.value = false;
  }
};

onMounted(() => {
  const token = localStorage.getItem("admin_token");
  if (token) {
    router.replace("/dashboard");
    return;
  }
  const remembered = localStorage.getItem(REMEMBER_KEY);
  if (remembered) {
    loginForm.username = remembered;
    isRememberMe.value = true;
  }
  refreshCaptcha(false, true);
});
</script>

<style lang="scss" scoped>
.brand-panel {
  background: linear-gradient(145deg, #16222f 0%, #223244 52%, #304156 100%);
}

.brand-grid {
  background-image:
    linear-gradient(to right, rgba(255, 255, 255, 0.04) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(255, 255, 255, 0.04) 1px, transparent 1px);
  background-size: 40px 40px;
  mask-image: radial-gradient(circle at 35% 45%, rgba(0, 0, 0, 0.9) 0%, transparent 80%);
}

.brand-glow {
  filter: blur(80px);
  opacity: 0.35;

  &--top {
    top: -120px;
    left: -80px;
    width: 360px;
    height: 360px;
    background: #38bdf8;
  }

  &--bottom {
    right: -100px;
    bottom: -120px;
    width: 380px;
    height: 380px;
    background: #6366f1;
  }
}

.feature-item {
  transition: transform 0.2s ease, background-color 0.2s ease, border-color 0.2s ease;
}

.status-dot {
  box-shadow: 0 0 0 4px rgba(52, 211, 153, 0.18);
}

.login-card {
  box-shadow: 0 12px 36px -12px rgba(15, 23, 42, 0.08);
}

.login-form :deep(.el-form-item) {
  margin-bottom: 18px;
}

.login-form :deep(.el-input__wrapper) {
  height: 44px;
  box-sizing: border-box;
  border-radius: 10px;
  background-color: #f8fafc;
  box-shadow: 0 0 0 1px #e2e8f0 inset;
  transition: background-color 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    box-shadow: 0 0 0 1px #cbd5e1 inset;
  }

  &.is-focus {
    background-color: #ffffff;
    box-shadow: 0 0 0 1.5px #409eff inset, 0 0 0 4px rgba(64, 158, 255, 0.12);
  }
}

.captcha-box {
  transition: border-color 0.2s ease, opacity 0.2s ease;
}

.submit-btn {
  background: linear-gradient(135deg, #409eff 0%, #2563eb 100%);
  box-shadow: 0 8px 20px -6px rgba(37, 99, 235, 0.45);
  transition: transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 10px 24px -6px rgba(37, 99, 235, 0.55);
  }

  &:active:not(:disabled) {
    transform: translateY(0);
  }
}
</style>
