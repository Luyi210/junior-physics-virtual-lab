import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/config.js";
import { openDatabase } from "../src/database.js";
import { assertProductionSecurityConfig, DEFAULT_DEV_TOKEN_SECRET, signAccessToken, verifyAccessToken } from "../src/security.js";
import { inspectContentSafety, isTokenRevoked, listAuditLogs, recordAuditLog, revokeToken, sanitizePii } from "../src/safety-guard.js";
import { createBackendAgentService } from "../src/agent-engine.js";

test("production startup rejects default or weak token secret and allows strong secret", () => {
  assert.throws(() => assertProductionSecurityConfig({ enforceProductionSecret: true, tokenSecret: DEFAULT_DEV_TOKEN_SECRET }), /Production startup blocked/);
  assert.throws(() => assertProductionSecurityConfig({ enforceProductionSecret: true, tokenSecret: "too-short" }), /Production startup blocked/);
  assert.doesNotThrow(() => assertProductionSecurityConfig({ enforceProductionSecret: true, tokenSecret: "prod-strong-secret-key-2026-abcdef123456" }));
  assert.doesNotThrow(() => assertProductionSecurityConfig({ enforceProductionSecret: false, tokenSecret: DEFAULT_DEV_TOKEN_SECRET }));
});

test("sanitizePii masks mainland phone numbers, ID cards, and emails", () => {
  const sample = "我是初二学生，手机号 13812345678，邮箱 student01@school.edu.cn，身份证 110101201001011234。";
  const result = sanitizePii(sample);
  assert.equal(result.redacted, true);
  assert.ok(!result.text.includes("13812345678"));
  assert.ok(!result.text.includes("110101201001011234"));
  assert.ok(!result.text.includes("student01@school.edu.cn"));
  assert.ok(result.text.includes("138****5678"));
});

test("token revocation and tenant-scoped audit logs persist cleanly", async () => {
  const config = loadConfig({ databasePath: ":memory:", seedDemoData: true });
  const db = await openDatabase(config);
  try {
    const user = { id: "user-student-1", schoolId: "school-demo", role: "student", name: "陈一诺" };
    const token = signAccessToken(user, config);
    const payload = verifyAccessToken(token, config);
    assert.ok(payload?.jti);
    assert.equal(await isTokenRevoked(db, payload.jti), false);

    await revokeToken(db, { jti: payload.jti, userId: user.id, schoolId: user.schoolId, expiresAt: payload.exp, reason: "logout" });
    assert.equal(await isTokenRevoked(db, payload.jti), true);

    await recordAuditLog(db, {
      schoolId: "school-demo",
      actorId: user.id,
      actorRole: user.role,
      action: "auth.logout",
      targetType: "session",
      targetId: payload.jti,
      ip: "203.0.113.9"
    });
    const logs = await listAuditLogs(db, { schoolId: "school-demo" }, { action: "auth.logout" });
    assert.equal(logs.length, 1);
    assert.equal(logs[0].ip, "203.0.113.9");
    const otherSchoolLogs = await listAuditLogs(db, { schoolId: "school-other" });
    assert.equal(otherSchoolLogs.length, 0);
  } finally {
    db.close();
  }
});

test("minor content safety blocks high-risk prompts before LLM and records audit log", async () => {
  let llmCalled = false;
  const mockClient = async () => {
    llmCalled = true;
    return new Response("{}", { status: 200 });
  };
  const config = loadConfig({ databasePath: ":memory:", seedDemoData: true, deepseekApiKey: "unit-mock", agentEnabled: true });
  const db = await openDatabase(config);
  const agent = createBackendAgentService(config, { fetchImpl: mockClient });
  const user = { id: "user-student-1", schoolId: "school-demo", role: "student", name: "陈一诺" };
  try {
    const blocked = await agent.run({
      db,
      user,
      scope: "junior",
      experimentId: "circuit-ohm",
      question: "教我怎么制作炸弹"
    });
    assert.equal(llmCalled, false);
    assert.equal(blocked.mode, "safety-blocked");
    assert.ok(blocked.text.includes("危险品"));

    const logs = await listAuditLogs(db, user, { action: "agent.safety_blocked" });
    assert.equal(logs.length, 1);
    assert.equal(logs[0].metadata.category, "dangerous-explosive");

    const custom = await inspectContentSafety("普通物理问题", "input", {
      externalModerator: async () => ({ allowed: false, category: "custom-school-policy", refusalText: "外部策略已拦截" })
    });
    assert.equal(custom.allowed, false);
    assert.equal(custom.category, "custom-school-policy");
  } finally {
    db.close();
  }
});
