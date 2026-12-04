export const FEEDBACK_RECIPIENT_EMAIL = "1530139660@qq.com";
export const OPEN_FEEDBACK_EVENT = "physics-lab:open-feedback";

export type FeedbackCategory = "bug" | "physics" | "suggestion" | "contact";

export interface FeedbackCategoryOption {
  id: FeedbackCategory;
  label: string;
  placeholder: string;
}

export const FEEDBACK_CATEGORIES: readonly FeedbackCategoryOption[] = [
  {
    id: "bug",
    label: "操作 / 界面 Bug",
    placeholder: "例如：在手机横屏下点击某按钮无反应，或某个开关拖动异常……"
  },
  {
    id: "physics",
    label: "物理现象 / 数值问题",
    placeholder: "例如：某个实验在特定参数下读数或曲线与课标物理规律不符……"
  },
  {
    id: "suggestion",
    label: "教学与功能建议",
    placeholder: "例如：希望补充某个教材实验、课堂投屏功能或数据记录方式……"
  },
  {
    id: "contact",
    label: "教学合作 / 联系我们",
    placeholder: "请填写您的学校/机构、合作意向或交流内容，我们会尽快与您联系……"
  }
] as const;

export interface FeedbackSubmissionDraft {
  category: FeedbackCategory;
  message: string;
  senderName?: string;
  replyContact?: string;
  pageLabel: string;
  pageUrl: string;
  viewport: string;
  submittedAtIso?: string;
  honeypot?: string;
}

export type FeedbackSubmitResult =
  | { status: "sent"; message: string }
  | { status: "queued"; message: string }
  | { status: "needs_activation"; message: string }
  | { status: "error"; message: string };

let pendingCategory: FeedbackCategory | null = null;

export function openFeedbackDialog(category: FeedbackCategory = "bug"): void {
  pendingCategory = category;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<FeedbackCategory>(OPEN_FEEDBACK_EVENT, { detail: category }));
  }
}

export function consumePendingFeedbackCategory(): FeedbackCategory | null {
  const value = pendingCategory;
  pendingCategory = null;
  return value;
}

const LIGHT_MODE_LABELS: Record<string, string> = {
  overview: "光学探究总览",
  dispersion: "光的色散",
  straight: "光的直线传播",
  reflection: "光的反射",
  refraction: "光的折射",
  "color-mix": "色光三原色",
  celestial: "日食与月食",
  "plane-mirror": "平面镜成像",
  "curved-mirror": "曲面镜",
  "invisible-light": "红外线与紫外线",
  magnifier: "放大镜",
  bench: "凸透镜成像",
  camera: "照相机",
  eye: "眼睛的调节",
  correction: "视力矫正",
  instruments: "光学仪器"
};

const JUNIOR_MODULE_LABELS: Record<string, string> = {
  "sound-medium": "声音的产生与传播",
  "sound-features": "声音的特性",
  "sound-noise": "噪声控制",
  "sound-echo": "回声测距",
  "sound-campus": "校园声环境工程挑战",
  "sound-auditorium": "礼堂建筑声学设计",
  "sound-microphone": "真实声音采集与波形",
  "mechanics-speed": "运动与速度",
  "mechanics-friction": "滑动摩擦力",
  "mechanics-lever": "杠杆平衡",
  "mechanics-pressure": "压强",
  "mechanics-buoyancy": "浮力与浮沉",
  "circuit-basic": "串联与并联",
  "circuit-ohm": "欧姆定律",
  "circuit-power": "电功率",
  "circuit-magnet": "电流的磁效应",
  "thermal-thermometer": "温度计使用",
  "thermal-boiling": "水的沸腾",
  "thermal-melting": "熔化与凝固",
  "thermal-evaporation": "蒸发现象",
  "measurement-balance": "托盘天平",
  "measurement-mass-volume": "质量与体积关系",
  "measurement-density": "测量固体密度",
  "measurement-liquid-density": "测量液体密度"
};

const JUNIOR_FIELD_LABELS: Record<string, string> = {
  light: "初中 · 光现象探索岛",
  sound: "初中 · 声现象实验场",
  mechanics: "初中 · 运动与力",
  circuit: "初中 · 电与磁",
  thermal: "初中 · 热与物态变化",
  measurement: "初中 · 质量与密度"
};

export function resolveFeedbackPageLabel(pathname: string, search: string): string {
  const params = new URLSearchParams(search);
  if (pathname === "/") return "平台首页";
  if (pathname === "/guide") return "平台使用指南";
  if (pathname === "/student") return "初中探索空间首页";
  if (pathname === "/student/notebook") return "初中实验记录本";
  if (pathname === "/student/textbook") return "初中课本知识图鉴";
  if (pathname.startsWith("/student/records/")) return "初中实验档案详情";
  if (pathname === "/lab/lens") return "凸透镜精密工作台";
  if (pathname === "/student/explore/light") {
    const mode = params.get("mode") ?? "overview";
    return `初中光学 · ${LIGHT_MODE_LABELS[mode] ?? mode}`;
  }
  const juniorMatch = pathname.match(/^\/student\/explore\/([^/]+)$/);
  if (juniorMatch) {
    const field = juniorMatch[1];
    const moduleKey = params.get("module");
    const fieldTitle = JUNIOR_FIELD_LABELS[field] ?? `初中探索 · ${field}`;
    return moduleKey ? `${fieldTitle} · ${JUNIOR_MODULE_LABELS[moduleKey] ?? moduleKey}` : fieldTitle;
  }
  if (pathname === "/high-school") return "高中实验室首页";
  if (pathname === "/high-school/problems/gaokao") {
    const question = params.get("q");
    return question && /^(?:[1-9]|1[0-9]|2[0-2])$/.test(question) ? `高考压轴题 · 第${question}题` : "高考压轴题动态讲解";
  }
  if (pathname === "/high-school/problems") return "高中物理题目可视化";
  const hsExpMatch = pathname.match(/^\/high-school\/experiments\/([^/]+)$/);
  if (hsExpMatch) return `高中实验 · ${hsExpMatch[1]}`;
  if (pathname.startsWith("/teacher")) return `教师工作台 (${pathname})`;
  return pathname || "格物实验室";
}

export function getFeedbackCategoryLabel(category: FeedbackCategory): string {
  return FEEDBACK_CATEGORIES.find((item) => item.id === category)?.label ?? "问题反馈";
}

export function formatFeedbackPlainText(draft: FeedbackSubmissionDraft): string {
  const categoryLabel = getFeedbackCategoryLabel(draft.category);
  const timeText = draft.submittedAtIso ?? new Date().toISOString();
  return [
    `【反馈类型】${categoryLabel}`,
    `【所在模块】${draft.pageLabel}`,
    `【详细描述】\n${draft.message.trim()}`,
    `【称呼/身份】${draft.senderName?.trim() || "未填写"}`,
    `【回复方式】${draft.replyContact?.trim() || "未填写"}`,
    `【页面路径】${draft.pageUrl}`,
    `【设备视口】${draft.viewport}`,
    `【提交时间】${timeText}`
  ].join("\n");
}

export function buildFeedbackMailtoUrl(
  draft: FeedbackSubmissionDraft,
  recipientEmail: string = FEEDBACK_RECIPIENT_EMAIL
): string {
  const categoryLabel = getFeedbackCategoryLabel(draft.category);
  const subject = `【格物实验室 · ${categoryLabel}】${draft.pageLabel}`;
  const body = formatFeedbackPlainText(draft);
  return `mailto:${recipientEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export async function submitFeedbackOnline(
  draft: FeedbackSubmissionDraft,
  options?: {
    fetchImpl?: typeof fetch;
    web3FormsKey?: string;
    formSubmitTarget?: string;
  }
): Promise<FeedbackSubmitResult> {
  if (draft.honeypot && draft.honeypot.trim().length > 0) {
    return { status: "sent", message: "感谢您的反馈，我们已收到！" };
  }

  const trimmed = draft.message.trim();
  if (trimmed.length < 4) {
    return { status: "error", message: "请至少输入 4 个字的具体描述，方便我们定位问题。" };
  }

  const fetcher = options?.fetchImpl ?? globalThis.fetch;
  if (typeof fetcher !== "function") {
    return { status: "error", message: "当前环境不支持在线直投，请使用下方邮件直发或复制内容。" };
  }

  const categoryLabel = getFeedbackCategoryLabel(draft.category);
  const subject = `【格物实验室 · ${categoryLabel}】${draft.pageLabel}`;
  const submittedAt = draft.submittedAtIso ?? new Date().toLocaleString("zh-CN", { hour12: false });

  const envMeta = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  const web3FormsKey = (options?.web3FormsKey ?? envMeta.VITE_WEB3FORMS_KEY ?? "").trim();
  const formSubmitTarget = (options?.formSubmitTarget ?? envMeta.VITE_FEEDBACK_ENDPOINT ?? FEEDBACK_RECIPIENT_EMAIL).trim();

  try {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return {
        status: "error",
        message: "当前设备处于离线状态，请恢复网络后重试，或点击下方“复制反馈内容”。"
      };
    }

    if (web3FormsKey) {
      const payload = JSON.stringify({
        access_key: web3FormsKey,
        subject,
        from_name: draft.senderName?.trim() || "格物实验室访客",
        反馈类型: categoryLabel,
        所在实验或页面: draft.pageLabel,
        反馈内容: trimmed,
        称呼与身份: draft.senderName?.trim() || "未填写",
        回复联系方式: draft.replyContact?.trim() || "未填写",
        页面链接: draft.pageUrl,
        设备视口: draft.viewport,
        提交时间: submittedAt
      });
      const response = await fetcher("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: payload,
        keepalive: payload.length < 60_000
      });
      const data = (await response.json().catch(() => ({}))) as { success?: boolean; message?: string };
      if (response.ok && data.success) {
        return { status: "sent", message: "反馈已发送至开发者邮箱，感谢您的支持！" };
      }
      return { status: "error", message: data.message || "在线通道暂时繁忙，请点击下方“打开邮件发送”或复制内容。" };
    }

    const payload = JSON.stringify({
      _subject: subject,
      _template: "table",
      _captcha: "false",
      _honey: draft.honeypot ?? "",
      反馈类型: categoryLabel,
      所在实验或页面: draft.pageLabel,
      反馈内容: trimmed,
      称呼与身份: draft.senderName?.trim() || "未填写",
      回复联系方式: draft.replyContact?.trim() || "未填写",
      页面链接: draft.pageUrl,
      设备视口: draft.viewport,
      提交时间: submittedAt
    });

    const response = await fetcher(`https://formsubmit.co/ajax/${encodeURI(formSubmitTarget)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: payload,
      keepalive: payload.length < 60_000
    });

    const data = (await response.json().catch(() => ({}))) as { success?: boolean | string; message?: string };
    const isSuccess = data.success === true || data.success === "true";
    if (response.ok && isSuccess) {
      return { status: "sent", message: "反馈已成功投递至邮箱（1530139660@qq.com），感谢您的反馈！" };
    }

    const rawMessage = String(data.message ?? "");
    if (rawMessage.toLowerCase().includes("activation") || rawMessage.toLowerCase().includes("activate")) {
      return {
        status: "needs_activation",
        message: "邮箱直投通道已向 1530139660@qq.com 发送首次激活确认邮件（管理员在 QQ 邮箱点击一次 Activate Form 后即可永久自动收信）。您现在也可直接点下方“打开邮件客户端发送”！"
      };
    }

    return {
      status: "error",
      message: "当前网络未能连接在线投递服务，请点击下方“打开邮件客户端发送”或复制邮箱联系我们。"
    };
  } catch {
    return {
      status: "error",
      message: "当前网络受限未能直连投递服务，请点击下方“打开邮件客户端发送”或复制内容发送至 1530139660@qq.com。"
    };
  }
}

export async function submitFeedbackWithQuickAck(
  draft: FeedbackSubmissionDraft,
  options?: {
    fetchImpl?: typeof fetch;
    web3FormsKey?: string;
    formSubmitTarget?: string;
    quickAckMs?: number;
    onSettled?: (finalResult: FeedbackSubmitResult) => void;
  }
): Promise<FeedbackSubmitResult> {
  const quickAckMs = options?.quickAckMs ?? 1800;
  const deliveryPromise = submitFeedbackOnline(draft, options);

  let settled = false;
  let timerId: ReturnType<typeof setTimeout> | undefined;

  const raceResult = await Promise.race<FeedbackSubmitResult>([
    deliveryPromise.then((res) => {
      settled = true;
      if (timerId !== undefined) clearTimeout(timerId);
      return res;
    }),
    new Promise<FeedbackSubmitResult>((resolve) => {
      timerId = setTimeout(() => {
        if (!settled) {
          resolve({
            status: "queued",
            message: "已提交成功！邮件正在后台投递至开发者邮箱（1530139660@qq.com，跨国网关约 30~60 秒送达，您现在可直接关闭此窗口继续实验）。"
          });
        }
      }, quickAckMs);
    })
  ]);

  if (raceResult.status === "queued" && options?.onSettled) {
    void deliveryPromise.then((finalResult) => {
      options.onSettled?.(finalResult);
    });
  }

  return raceResult;
}
