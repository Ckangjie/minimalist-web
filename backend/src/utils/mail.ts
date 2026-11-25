/**
 * 邮件服务配置（对齐 D:\demo\web\push-admin-web\push-web\serve\config\index.js）
 */
export const emailConfig = {
  service: "QQ",
  host: "smtp.qq.com",
  port: 465,
  secure: true,
  auth: {
    user: "1040822172@qq.com",
    pass: "rpcytlfiinrnbaic"
  },
  from: {
    name: "Jie Hub 留言板",
    address: "1040822172@qq.com"
  }
};

let cachedTransporter: any = null;
const mailCooldownMemory = new Map<string, number>();

const getTransporter = () => {
  if (cachedTransporter) return cachedTransporter;
  try {
    const bunRequire = (import.meta as any).require;
    if (!bunRequire) return null;
    const nodemailer = bunRequire("nodemailer");
    if (!nodemailer || typeof nodemailer.createTransport !== "function") return null;

    cachedTransporter = nodemailer.createTransport({
      host: emailConfig.host,
      port: emailConfig.port,
      secure: emailConfig.secure,
      auth: {
        user: emailConfig.auth.user,
        pass: emailConfig.auth.pass
      }
    });
    return cachedTransporter;
  } catch {
    return null;
  }
};

/**
 * 发送邮件通知（用于有人回复留言时提醒原留言人）
 */
export const sendNotificationEmail = async (to: string, subject: string, html: string) => {
  if (!to || !to.includes("@")) return;

  try {
    const transporter = getTransporter();
    if (!transporter) return;

    await transporter.sendMail({
      from: `"${emailConfig.from.name}" <${emailConfig.from.address}>`,
      to,
      subject,
      html
    });
  } catch (error) {
    console.error("邮件发送异常:", error);
  }
};

/**
 * 带冷却限制的站长通知邮件（同一场景默认 60 秒内最多发送 1 封，防止被刷时邮件轰炸）
 */
export const sendAdminNotificationWithCooldown = async (
  kv: KVNamespace | undefined,
  scene: string,
  to: string,
  subject: string,
  html: string,
  cooldownSeconds = 60
) => {
  const key = `mail_cd:${scene}`;
  const now = Date.now();

  if (kv) {
    try {
      const active = await kv.get(key);
      if (active) return;
      await kv.put(key, "1", { expirationTtl: Math.max(60, cooldownSeconds) });
    } catch {
      // KV 异常时继续走本地冷却兜底
    }
  } else {
    const until = mailCooldownMemory.get(key) ?? 0;
    if (until > now) return;
    mailCooldownMemory.set(key, now + cooldownSeconds * 1000);
  }

  await sendNotificationEmail(to, subject, html);
};
