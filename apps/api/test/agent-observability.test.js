import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/config.js";
import { openDatabase } from "../src/database.js";
import { createBackendAgentService } from "../src/agent-engine.js";
import { getAgentUsageSummary, listAgentRuns } from "../src/agent-observability.js";
import { listAuditLogs } from "../src/safety-guard.js";

const studentA = { id: "user-student-1", schoolId: "school-demo", role: "student", name: "陈一诺" };
const studentB = { id: "user-student-other", schoolId: "school-other", role: "student", name: "张明" };

test("agent runs persist to agent_runs and enforce school daily token quota", async () => {
  let upstreamCalls = 0;
  const mockClient = async () => {
    upstreamCalls += 1;
    return new Response(JSON.stringify({
      choices: [{ message: { role: "assistant", content: "先固定电阻，再逐步增大电源电压并记录电流表示数。" } }],
      usage: { prompt_tokens: 80, completion_tokens: 40, total_tokens: 120 }
    }), { status: 200, headers: { "content-type": "application/json" } });
  };

  const config = loadConfig({
    databasePath: ":memory:",
    seedDemoData: true,
    deepseekApiKey: "unit-mock",
    agentEnabled: true,
    agentSchoolDailyTokenLimit: 100
  });
  const db = await openDatabase(config);
  const agent = createBackendAgentService(config, { fetchImpl: mockClient });

  try {
    // 1st run succeeds via LLM and consumes 120 tokens (> 100 daily limit)
    const first = await agent.run({
      db,
      user: studentA,
      scope: "junior",
      experimentId: "circuit-ohm",
      question: "保持电阻不变增大电压，电流怎么变？"
    });
    assert.equal(first.mode, "agent-llm");
    assert.equal(upstreamCalls, 1);

    // 2nd run for same school hits daily quota and falls back cleanly without calling LLM
    const events = [];
    const second = await agent.stream({
      db,
      user: studentA,
      scope: "junior",
      experimentId: "circuit-ohm",
      question: "那把电阻加倍呢？"
    }, (event, data) => events.push({ event, data }));
    assert.equal(second.mode, "quota-fallback");
    assert.equal(upstreamCalls, 1);
    assert.ok(events.some((e) => e.event === "agent.quota_exceeded"));

    // Different school is NOT blocked by school-demo's quota
    const other = await agent.run({
      db,
      user: studentB,
      scope: "high-school",
      experimentId: "pendulum",
      question: "单摆摆长加倍周期怎么变？"
    });
    assert.equal(other.mode, "agent-llm");
    assert.equal(upstreamCalls, 2);

    // Verify usage summary & tenant isolation
    const summary = await getAgentUsageSummary(db, "school-demo", { days: 7, dailyLimit: 100 });
    assert.equal(summary.totalRuns, 2);
    assert.equal(summary.llmRuns, 1);
    assert.equal(summary.quotaFallbackRuns, 1);
    assert.equal(summary.totalTokens, 120);
    assert.equal(summary.todayQuota.allowed, false);
    assert.equal(summary.todayQuota.usedTokens, 120);

    const runs = await listAgentRuns(db, "school-demo", { limit: 10 });
    assert.equal(runs.length, 2);
    assert.ok(runs.every((r) => r.schoolId === "school-demo"));

    const audit = await listAuditLogs(db, studentA, { action: "agent.quota_exceeded" });
    assert.equal(audit.length, 1);
  } finally {
    db.close();
  }
});
