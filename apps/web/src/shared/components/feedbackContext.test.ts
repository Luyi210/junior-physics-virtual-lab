import { describe, expect, it, vi } from "vitest";
import {
  buildFeedbackMailtoUrl,
  FEEDBACK_RECIPIENT_EMAIL,
  formatFeedbackPlainText,
  resolveFeedbackPageLabel,
  submitFeedbackOnline
} from "./feedbackContext";

describe("feedbackContext", () => {
  it("resolves human-readable Chinese labels across junior, senior, and teacher routes", () => {
    expect(resolveFeedbackPageLabel("/", "")).toBe("平台首页");
    expect(resolveFeedbackPageLabel("/guide", "")).toBe("平台使用指南");
    expect(resolveFeedbackPageLabel("/student/explore/light", "?mode=refraction")).toBe("初中光学 · 光的折射");
    expect(resolveFeedbackPageLabel("/student/explore/measurement", "?module=measurement-liquid-density"))
      .toBe("初中 · 质量与密度 · 测量液体密度");
    expect(resolveFeedbackPageLabel("/high-school/experiments/photoelectric-effect", ""))
      .toBe("高中实验 · photoelectric-effect");
    expect(resolveFeedbackPageLabel("/teacher/live", "")).toBe("教师工作台 (/teacher/live)");
  });

  it("formats plain text and mailto fallback targeting 1530139660@qq.com", () => {
    const draft = {
      category: "physics" as const,
      message: "电功率实验中切换 6.6V 时希望观察灯丝阻值变化",
      senderName: "李老师",
      replyContact: "li@example.com",
      pageLabel: "初中 · 电与磁 · 电功率",
      pageUrl: "https://luyi210.github.io/junior-physics-virtual-lab/#/student/explore/circuit?module=circuit-power",
      viewport: "1440×900",
      submittedAtIso: "2026-12-01T22:40:00+08:00"
    };

    const text = formatFeedbackPlainText(draft);
    expect(text).toContain("【反馈类型】物理现象 / 数值问题");
    expect(text).toContain("【所在模块】初中 · 电与磁 · 电功率");
    expect(text).toContain("李老师");

    const mailto = buildFeedbackMailtoUrl(draft);
    expect(mailto.startsWith(`mailto:${FEEDBACK_RECIPIENT_EMAIL}?subject=`)).toBe(true);
    expect(decodeURIComponent(mailto)).toContain("电功率实验中切换 6.6V");
  });

  it("posts JSON to FormSubmit for 1530139660@qq.com and handles sent / activation / offline states", async () => {
    const baseDraft = {
      category: "bug" as const,
      message: "手机竖屏下点击重置按钮位置偏下",
      pageLabel: "初中 · 运动与力 · 浮力与浮沉",
      pageUrl: "https://luyi210.github.io/junior-physics-virtual-lab/",
      viewport: "390×844"
    };

    const shortResult = await submitFeedbackOnline({ ...baseDraft, message: "太短" });
    expect(shortResult.status).toBe("error");

    const mockFetchSent = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: "true" })
    });
    const sent = await submitFeedbackOnline(baseDraft, { fetchImpl: mockFetchSent as unknown as typeof fetch });
    expect(sent.status).toBe("sent");
    expect(mockFetchSent).toHaveBeenCalledTimes(1);
    expect(mockFetchSent.mock.calls[0]?.[0]).toBe("https://formsubmit.co/ajax/1530139660%40qq.com");

    const mockFetchActivation = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: "false", message: "This form needs Activation." })
    });
    const activation = await submitFeedbackOnline(baseDraft, { fetchImpl: mockFetchActivation as unknown as typeof fetch });
    expect(activation.status).toBe("needs_activation");

    const mockFetchOffline = vi.fn().mockRejectedValue(new Error("network down"));
    const offline = await submitFeedbackOnline(baseDraft, { fetchImpl: mockFetchOffline as unknown as typeof fetch });
    expect(offline.status).toBe("error");

    const spamFetch = vi.fn();
    const honeypot = await submitFeedbackOnline({ ...baseDraft, honeypot: "bot-filled" }, { fetchImpl: spamFetch as unknown as typeof fetch });
    expect(honeypot.status).toBe("sent");
    expect(spamFetch).not.toHaveBeenCalled();
  });
});
