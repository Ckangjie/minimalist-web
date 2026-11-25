<template>
  <div class="login-page">
    <!-- 左侧品牌展示区（桌面端显示，延续后台深蓝视觉体系） -->
    <aside class="brand-panel">
      <div class="brand-grid" aria-hidden="true"></div>
      <div class="brand-glow brand-glow--top" aria-hidden="true"></div>
      <div class="brand-glow brand-glow--bottom" aria-hidden="true"></div>

      <div class="brand-content">
        <header class="brand-top">
          <div class="brand-logo-wrap">
            <img src="/logo.svg" alt="Jie Hub Logo" class="brand-logo" />
          </div>
          <div class="brand-title-group">
            <span class="brand-name">{{ appTitle }}</span>
            <span class="brand-badge">ADMIN CONSOLE</span>
          </div>
        </header>

        <section class="brand-hero">
          <p class="brand-eyebrow">全站运营与内容管理平台</p>
          <h1 class="brand-headline">
            全站内容运营与
            <br />
            安全审核中枢
          </h1>
          <p class="brand-desc">
            统一管理站点留言审核、导航资源编排、友情链接治理与实时访客洞察，保持轻量与高效的边缘管理体验。
          </p>

          <div class="feature-list">
            <div v-for="item in features" :key="item.title" class="feature-item">
              <div class="feature-icon">
                <el-icon><component :is="item.icon" /></el-icon>
              </div>
              <div class="feature-text">
                <div class="feature-title">{{ item.title }}</div>
                <div class="feature-sub">{{ item.desc }}</div>
              </div>
            </div>
          </div>
        </section>

        <footer class="brand-footer">
          <span class="status-dot" aria-hidden="true"></span>
          <span>Cloudflare Workers &amp; Pages 边缘架构运行中</span>
        </footer>
      </div>
    </aside>

    <!-- 右侧登录表单区 -->
    <main class="form-panel">
      <div class="form-wrapper">
        <!-- 移动端顶部品牌标识 -->
        <div class="mobile-brand">
          <img src="/logo.svg" alt="Jie Hub Logo" class="mobile-logo" />
          <span class="mobile-title">{{ appTitle }}</span>
        </div>

        <div class="login-card">
          <div class="card-header">
            <h2 class="card-title">欢迎登录</h2>
            <p class="card-subtitle">请输入管理员账号与验证码以进入控制台</p>
          </div>

          <el-form
            ref="loginFormRef"
            :model="loginForm"
            :rules="loginRules"
            class="login-form"
            @keyup.enter="handleLogin"
          >
            <div class="field-group">
              <label class="field-label">管理员账号</label>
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

            <div class="field-group">
              <label class="field-label">登录密码</label>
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

            <div class="field-group">
              <label class="field-label">安全验证码</label>
              <el-form-item prop="code">
                <div class="captcha-row">
                  <el-input
                    v-model.trim="loginForm.code"
                    size="large"
                    placeholder="请输入验证码"
                    class="captcha-input"
                    clearable
                  >
                    <template #prefix>
                      <el-icon><Key /></el-icon>
                    </template>
                  </el-input>
                  <button
                    type="button"
                    class="captcha-box"
                    title="点击刷新验证码"
                    @click="refreshCaptcha"
                  >
                    <img
                      v-if="captchaImg"
                      :src="captchaImg"
                      alt="验证码"
                      class="captcha-img"
                    />
                    <span v-else class="captcha-loading">加载中...</span>
                  </button>
                </div>
              </el-form-item>
            </div>

            <div class="form-options">
              <el-checkbox v-model="isRememberMe" label="记住密码" />
              <span class="security-tip">
                <el-icon><CircleCheck /></el-icon>
                <span>系统已内置安全防护</span>
              </span>
            </div>

            <el-button
              type="primary"
              class="submit-btn"
              :loading="isLoading"
              @click="handleLogin"
            >
              {{ isLoading ? "登 录 中..." : "登 录 控 制 台" }}
            </el-button>
          </el-form>
        </div>

        <p class="copyright">© {{ currentYear }} {{ appTitle }} · Unified Management System</p>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from "vue";
import { useRouter, useRoute } from "vue-router";
import { ElMessage, type FormInstance, type FormRules } from "element-plus";
import {
  User,
  Lock,
  Key,
  CircleCheck,
  ChatDotRound,
  Compass,
  DataAnalysis
} from "@element-plus/icons-vue";
import { login, getCodeImg } from "@/api/auth";

const router = useRouter();
const route = useRoute();

const appTitle = (import.meta.env.VITE_APP_TITLE as string) || "Jie Hub 管理后台";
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
const isLoading = ref(false);
const isRememberMe = ref(true);
const captchaImg = ref("");
const REMEMBER_KEY = "admin_remembered_username";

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

const refreshCaptcha = async () => {
  try {
    const res = await getCodeImg();
    captchaImg.value = res.img;
    loginForm.uuid = res.uuid;
    loginForm.code = "";
  } catch {
    return;
  }
};

const handleLogin = async () => {
  if (!loginFormRef.value) return;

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
    refreshCaptcha();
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
  refreshCaptcha();
});
</script>

<style lang="scss" scoped>
.login-page {
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  min-height: 100vh;
  background-color: #f8fafc;
  box-sizing: border-box;
}

/* 左侧品牌区 */
.brand-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: clamp(32px, 4vw, 56px);
  background: linear-gradient(145deg, #16222f 0%, #223244 52%, #304156 100%);
  color: #f8fafc;
  overflow: hidden;
  box-sizing: border-box;
}

.brand-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, rgba(255, 255, 255, 0.04) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(255, 255, 255, 0.04) 1px, transparent 1px);
  background-size: 40px 40px;
  mask-image: radial-gradient(circle at 35% 45%, rgba(0, 0, 0, 0.9) 0%, transparent 80%);
  pointer-events: none;
}

.brand-glow {
  position: absolute;
  border-radius: 9999px;
  filter: blur(80px);
  pointer-events: none;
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

.brand-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  max-width: 560px;
  margin: 0 auto;
  width: 100%;
}

.brand-top {
  display: flex;
  align-items: center;
  gap: 14px;
}

.brand-logo-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(8px);
  flex-shrink: 0;
}

.brand-logo {
  width: 28px;
  height: 28px;
  display: block;
}

.brand-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.brand-name {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: #ffffff;
}

.brand-badge {
  padding: 2px 8px;
  border-radius: 9999px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: #7dd3fc;
  background: rgba(56, 189, 248, 0.14);
  border: 1px solid rgba(56, 189, 248, 0.25);
}

.brand-hero {
  margin: 40px 0;
}

.brand-eyebrow {
  margin: 0 0 12px;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: #38bdf8;
}

.brand-headline {
  margin: 0 0 16px;
  font-size: clamp(28px, 2.8vw, 38px);
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.01em;
  color: #ffffff;
}

.brand-desc {
  margin: 0 0 32px;
  font-size: 14px;
  line-height: 1.7;
  color: #cbd5e1;
  max-width: 460px;
}

.feature-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(6px);
  box-sizing: border-box;
  transition: transform 0.2s ease, background-color 0.2s ease, border-color 0.2s ease;

  &:hover {
    transform: translateX(4px);
    background: rgba(255, 255, 255, 0.08);
    border-color: rgba(125, 211, 252, 0.28);
  }
}

.feature-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: rgba(64, 158, 255, 0.16);
  color: #7dd3fc;
  font-size: 18px;
  flex-shrink: 0;
}

.feature-text {
  min-width: 0;
}

.feature-title {
  font-size: 14px;
  font-weight: 600;
  color: #f1f5f9;
  margin-bottom: 2px;
}

.feature-sub {
  font-size: 12px;
  color: #94a3b8;
}

.brand-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #94a3b8;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 9999px;
  background-color: #34d399;
  box-shadow: 0 0 0 4px rgba(52, 211, 153, 0.18);
  flex-shrink: 0;
}

/* 右侧登录区 */
.form-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(24px, 4vw, 48px);
  background-color: #f8fafc;
  box-sizing: border-box;
}

.form-wrapper {
  width: 100%;
  max-width: 408px;
}

.mobile-brand {
  display: none;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-bottom: 24px;
}

.mobile-logo {
  width: 32px;
  height: 32px;
  display: block;
}

.mobile-title {
  font-size: 18px;
  font-weight: 700;
  color: #1e293b;
}

.login-card {
  padding: 36px 32px 32px;
  border-radius: 16px;
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  box-shadow: 0 12px 36px -12px rgba(15, 23, 42, 0.08);
  box-sizing: border-box;
}

.card-header {
  margin-bottom: 28px;
}

.card-title {
  margin: 0 0 6px;
  font-size: 24px;
  font-weight: 700;
  color: #0f172a;
  letter-spacing: -0.01em;
}

.card-subtitle {
  margin: 0;
  font-size: 13px;
  color: #64748b;
}

.field-group {
  margin-bottom: 4px;
}

.field-label {
  display: block;
  margin-bottom: 6px;
  font-size: 13px;
  font-weight: 500;
  color: #334155;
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

.captcha-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
}

.captcha-input {
  flex: 1;
  min-width: 0;
}

.captcha-box {
  display: flex;
  align-items: center;
  justify-content: center;
  width: clamp(104px, 28vw, 124px);
  height: 44px;
  padding: 2px 4px;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  background-color: #ffffff;
  overflow: hidden;
  cursor: pointer;
  user-select: none;
  flex-shrink: 0;
  box-sizing: border-box;
  transition: border-color 0.2s ease, opacity 0.2s ease, transform 0.2s ease;

  &:hover {
    border-color: #94a3b8;
    opacity: 0.92;
  }

  &:active {
    transform: scale(0.98);
  }
}

.captcha-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}

.captcha-loading {
  font-size: 12px;
  color: #94a3b8;
}

.form-options {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 22px;
}

.security-tip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #64748b;
}

.submit-btn {
  width: 100%;
  height: 44px;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.04em;
  border: none;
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

.copyright {
  margin: 20px 0 0;
  text-align: center;
  font-size: 12px;
  color: #94a3b8;
}

/* 响应式：小屏折叠为居中单卡 */
@media (max-width: 1023px) {
  .login-page {
    grid-template-columns: 1fr;
    background: linear-gradient(160deg, #f1f5f9 0%, #e2e8f0 100%);
  }

  .brand-panel {
    display: none;
  }

  .form-panel {
    background-color: transparent;
  }

  .mobile-brand {
    display: flex;
  }

  .login-card {
    padding: 28px 22px 24px;
  }
}
</style>
