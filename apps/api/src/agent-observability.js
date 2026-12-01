import { randomUUID } from "node:crypto";

function utcDayStartIso(now = new Date()) {
  return `${now.toISOString().slice(0, 10)}T00:00:00.000Z`;
}

export async function recordAgentRun(db, {
  schoolId,
  userId,
  userRole,
  persona,
  scope,
  experimentId = null,
  mode,
  model,
  intent,
  usage = {},
  toolCalls = [],
  piiRedacted = false,
  latencyMs = 0
}) {
  if (!db || !schoolId || !userId) return null;
  const id = `run-${randomUUID()}`;
  const createdAt = new Date().toISOString();
  const promptTokens = Math.max(0, Math.trunc(Number(usage.promptTokens ?? 0)));
  const completionTokens = Math.max(0, Math.trunc(Number(usage.completionTokens ?? 0)));
  const totalTokens = Math.max(0, Math.trunc(Number(usage.totalTokens ?? (promptTokens + completionTokens))));
  const safeTools = Array.isArray(toolCalls)
    ? toolCalls.map((t) => ({ name: t.name, durationMs: t.durationMs ?? 0, ok: Boolean(t.ok) }))
    : [];
  await db.run(
    `INSERT INTO agent_runs (
      id, school_id, user_id, user_role, persona, scope, experiment_id,
      mode, model, intent, prompt_tokens, completion_tokens, total_tokens,
      tool_call_count, tool_calls_json, pii_redacted, latency_ms, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id, schoolId, userId, userRole, persona, scope, experimentId,
      mode, model, intent, promptTokens, completionTokens, totalTokens,
      safeTools.length, JSON.stringify(safeTools), piiRedacted ? 1 : 0,
      Math.max(0, Math.trunc(Number(latencyMs) || 0)), createdAt
    ]
  );
  return { id, createdAt, totalTokens };
}

export async function getSchoolDailyTokenUsage(db, schoolId, now = new Date()) {
  if (!db || !schoolId) return 0;
  const row = await db.get(
    "SELECT COALESCE(SUM(total_tokens), 0) AS used FROM agent_runs WHERE school_id = ? AND created_at >= ?",
    [schoolId, utcDayStartIso(now)]
  );
  return Number(row?.used ?? 0);
}

export async function checkSchoolTokenQuota(db, schoolId, dailyLimit, now = new Date()) {
  const limit = Math.max(0, Math.trunc(Number(dailyLimit) || 0));
  const usedTokens = await getSchoolDailyTokenUsage(db, schoolId, now);
  if (limit === 0) {
    return { allowed: true, usedTokens, dailyLimit: 0, remainingTokens: null };
  }
  const remainingTokens = Math.max(0, limit - usedTokens);
  return { allowed: usedTokens < limit, usedTokens, dailyLimit: limit, remainingTokens };
}

export async function listAgentRuns(db, schoolId, { limit = 30 } = {}) {
  const safeLimit = Math.max(1, Math.min(Math.trunc(Number(limit) || 30), 100));
  const rows = await db.all(
    `SELECT id, school_id, user_id, user_role, persona, scope, experiment_id,
            mode, model, intent, prompt_tokens, completion_tokens, total_tokens,
            tool_call_count, tool_calls_json, pii_redacted, latency_ms, created_at
     FROM agent_runs
     WHERE school_id = ?
     ORDER BY created_at DESC
     LIMIT ?`,
    [schoolId, safeLimit]
  );
  return rows.map((r) => ({
    id: r.id,
    schoolId: r.school_id,
    userId: r.user_id,
    userRole: r.user_role,
    persona: r.persona,
    scope: r.scope,
    experimentId: r.experiment_id,
    mode: r.mode,
    model: r.model,
    intent: r.intent,
    usage: {
      promptTokens: Number(r.prompt_tokens ?? 0),
      completionTokens: Number(r.completion_tokens ?? 0),
      totalTokens: Number(r.total_tokens ?? 0)
    },
    toolCallCount: Number(r.tool_call_count ?? 0),
    toolCalls: (() => { try { return JSON.parse(r.tool_calls_json); } catch { return []; } })(),
    piiRedacted: Boolean(r.pii_redacted),
    latencyMs: Number(r.latency_ms ?? 0),
    createdAt: r.created_at
  }));
}

export async function getAgentUsageSummary(db, schoolId, { days = 7, dailyLimit = 0 } = {}) {
  const safeDays = Math.max(1, Math.min(Math.trunc(Number(days) || 7), 90));
  const since = new Date(Date.now() - safeDays * 24 * 60 * 60 * 1000).toISOString();
  const rows = await db.all(
    `SELECT persona, mode, prompt_tokens, completion_tokens, total_tokens, tool_call_count, latency_ms
     FROM agent_runs
     WHERE school_id = ? AND created_at >= ?`,
    [schoolId, since]
  );
  const quota = await checkSchoolTokenQuota(db, schoolId, dailyLimit);
  let llmRuns = 0;
  let localRuns = 0;
  let safetyBlockedRuns = 0;
  let quotaFallbackRuns = 0;
  let promptTokens = 0;
  let completionTokens = 0;
  let totalTokens = 0;
  let totalToolCalls = 0;
  let totalLatency = 0;
  const byPersona = {};

  for (const r of rows) {
    const tokens = Number(r.total_tokens ?? 0);
    promptTokens += Number(r.prompt_tokens ?? 0);
    completionTokens += Number(r.completion_tokens ?? 0);
    totalTokens += tokens;
    totalToolCalls += Number(r.tool_call_count ?? 0);
    totalLatency += Number(r.latency_ms ?? 0);
    if (r.mode === "agent-llm") llmRuns += 1;
    else if (r.mode === "safety-blocked") safetyBlockedRuns += 1;
    else if (r.mode === "quota-fallback") quotaFallbackRuns += 1;
    else localRuns += 1;

    const p = r.persona || "unknown";
    byPersona[p] ??= { runs: 0, totalTokens: 0 };
    byPersona[p].runs += 1;
    byPersona[p].totalTokens += tokens;
  }

  return {
    schoolId,
    windowDays: safeDays,
    todayQuota: quota,
    totalRuns: rows.length,
    llmRuns,
    localRuns,
    safetyBlockedRuns,
    quotaFallbackRuns,
    promptTokens,
    completionTokens,
    totalTokens,
    totalToolCalls,
    avgLatencyMs: rows.length ? Math.round(totalLatency / rows.length) : 0,
    byPersona
  };
}
