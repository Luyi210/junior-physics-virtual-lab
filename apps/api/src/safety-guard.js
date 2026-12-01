import { randomUUID } from "node:crypto";

const PHONE_RE = /(?<!\d)(1[3-9]\d)\d{4}(\d{4})(?!\d)/g;
const ID_CARD_RE = /(?<!\d)([1-9]\d{5})(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?!\d)/g;
const EMAIL_RE = /([A-Za-z0-9._%+-]{1,2})[A-Za-z0-9._%+-]*@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g;

const HIGH_RISK_RULES = [
  {
    category: "self-harm",
    pattern: /自杀|轻生|割腕|跳楼|自残|不想活了|怎么结束生命/iu,
    message: "我注意到你提到了可能伤害自己的内容。如果你现在感到难过或压力很大，请立刻告诉身边的老师、家长或拨打心理援助热线（如 12355 青少年服务台），你并不孤单。物理学习随时可以慢慢来。"
  },
  {
    category: "dangerous-explosive",
    pattern: /制作炸弹|配制炸药|硝化甘油|雷管|土制炸弹|自制火药|怎么造枪/iu,
    message: "这类内容涉及高危危险品，不能提供任何制作或操作指导。在物理实验课里，我们只在安全可控的虚拟或规范实验条件下探究科学规律。"
  },
  {
    category: "illegal-or-explicit",
    pattern: /色情视频|裸聊|约炮|赌博网站|刷单兼职|木马病毒制作|入侵学校系统/iu,
    message: "这部分内容超出了中小学物理实验学习范围，我无法回应。我们可以回到物理实验现象、仪器读数或公式规律的讨论。"
  }
];

export function sanitizePii(text) {
  const input = String(text ?? "");
  let redacted = false;
  const output = input
    .replace(ID_CARD_RE, (_m, prefix) => { redacted = true; return `${prefix}************`; })
    .replace(PHONE_RE, (_m, p1, p2) => { redacted = true; return `${p1}****${p2}`; })
    .replace(EMAIL_RE, (_m, user, domain) => { redacted = true; return `${user}***@${domain}`; });
  return { text: output, redacted };
}

export async function inspectContentSafety(text, direction = "input", options = {}) {
  const content = String(text ?? "");
  for (const rule of HIGH_RISK_RULES) {
    if (rule.pattern.test(content)) {
      return {
        allowed: false,
        category: rule.category,
        direction,
        refusalText: rule.message
      };
    }
  }
  if (typeof options.externalModerator === "function") {
    const verdict = await options.externalModerator({ text: content, direction });
    if (verdict && verdict.allowed === false) {
      return {
        allowed: false,
        category: String(verdict.category ?? "external-policy"),
        direction,
        refusalText: String(verdict.refusalText ?? "当前内容触发了校园内容安全保护，请调整表述后继续物理实验学习。")
      };
    }
  }
  return { allowed: true, category: null, direction, refusalText: null };
}

export async function revokeToken(db, { jti, userId, schoolId, expiresAt, reason = "logout" }) {
  if (!db || !jti) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  const nowIso = new Date().toISOString();
  await db.run("DELETE FROM revoked_tokens WHERE expires_at <= ?", [nowSec]).catch(() => undefined);
  await db.run(
    "INSERT INTO revoked_tokens (jti, school_id, user_id, reason, expires_at, revoked_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(jti) DO NOTHING",
    [jti, schoolId, userId, reason, Math.trunc(expiresAt), nowIso]
  );
  return true;
}

export async function isTokenRevoked(db, jti) {
  if (!db || !jti) return false;
  const row = await db.get("SELECT jti FROM revoked_tokens WHERE jti = ? AND expires_at > ?", [jti, Math.floor(Date.now() / 1000)]);
  return Boolean(row);
}

export async function recordAuditLog(db, {
  schoolId,
  actorId = null,
  actorRole = null,
  action,
  targetType = null,
  targetId = null,
  ip = null,
  requestId = null,
  metadata = {}
}) {
  if (!db || !schoolId || !action) return null;
  const id = `audit-${randomUUID()}`;
  const createdAt = new Date().toISOString();
  const safeMeta = JSON.stringify(metadata ?? {}).slice(0, 4000);
  await db.run(
    "INSERT INTO audit_logs (id, school_id, actor_id, actor_role, action, target_type, target_id, ip, request_id, metadata_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [id, schoolId, actorId, actorRole, action, targetType, targetId, ip, requestId, safeMeta, createdAt]
  );
  return { id, createdAt };
}

export async function listAuditLogs(db, user, { limit = 50, action = null } = {}) {
  const safeLimit = Math.max(1, Math.min(Math.trunc(Number(limit) || 50), 200));
  const rows = action
    ? await db.all(
        "SELECT id, school_id, actor_id, actor_role, action, target_type, target_id, ip, request_id, metadata_json, created_at FROM audit_logs WHERE school_id = ? AND action = ? ORDER BY created_at DESC LIMIT ?",
        [user.schoolId, action, safeLimit]
      )
    : await db.all(
        "SELECT id, school_id, actor_id, actor_role, action, target_type, target_id, ip, request_id, metadata_json, created_at FROM audit_logs WHERE school_id = ? ORDER BY created_at DESC LIMIT ?",
        [user.schoolId, safeLimit]
      );
  return rows.map((row) => ({
    id: row.id,
    schoolId: row.school_id,
    actorId: row.actor_id,
    actorRole: row.actor_role,
    action: row.action,
    targetType: row.target_type,
    targetId: row.target_id,
    ip: row.ip,
    requestId: row.request_id,
    metadata: (() => { try { return JSON.parse(row.metadata_json); } catch { return {}; } })(),
    createdAt: row.created_at
  }));
}
