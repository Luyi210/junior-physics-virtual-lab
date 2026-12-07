import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/config.js";
import { openDatabase } from "../src/database.js";
import { createBackendAgentService } from "../src/agent-engine.js";

const demoUser = { id: "user-student-1", schoolId: "school-demo", role: "student", name: "陈一诺" };

function sseResponse(chunks) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(`data: ${typeof chunk === "string" ? chunk : JSON.stringify(chunk)}\n\n`));
      }
      controller.close();
    }
  });
  return new Response(stream, { status: 200, headers: { "content-type": "text/event-stream; charset=utf-8" } });
}

test("backend agent runs local deterministic fallback when disabled", async () => {
  const config = loadConfig({ databasePath: ":memory:", seedDemoData: true, agentEnabled: false });
  const db = await openDatabase(config);
  const agent = createBackendAgentService(config);
  try {
    const res = await agent.run({
      db,
      user: demoUser,
      scope: "junior",
      experimentId: "lens",
      question: "题目：焦距 10cm 的凸透镜前 25cm 处放一个物体，成什么像？"
    });
    assert.equal(res.mode, "agent-local");
    assert.equal(res.persona, "guangguang");
    assert.equal(res.intent, "problem-to-lab");
    assert.ok(res.text.includes("凸透镜"));
    assert.ok(Array.isArray(res.actions) && res.actions.length >= 1);
  } finally {
    db.close();
  }
});

test("backend agent streams true upstream SSE tool calls and live text deltas", async () => {
  let turn = 0;
  const mockClient = async () => {
    turn += 1;
    if (turn === 1) {
      return sseResponse([
        { choices: [{ delta: { tool_calls: [{ index: 0, id: "tc_1", type: "function", function: { name: "map_problem_to_experiment", arguments: "{\"question\":\"单摆摆长" } }] } }] },
        { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: "从 0.5m 变到 2.0m\"}" } }] } }] },
        { choices: [], usage: { prompt_tokens: 110, completion_tokens: 30, total_tokens: 140 } },
        "[DONE]"
      ]);
    }
    return sseResponse([
      { choices: [{ delta: { content: "先把摆长设为 0.5 m 测一次周期，" } }] },
      { choices: [{ delta: { content: "再调到 2.0 m 对比读数。" } }] },
      { choices: [], usage: { prompt_tokens: 180, completion_tokens: 40, total_tokens: 220 } },
      "[DONE]"
    ]);
  };

  const config = loadConfig({ databasePath: ":memory:", seedDemoData: true, deepseekApiKey: "unit-mock", agentEnabled: true });
  const db = await openDatabase(config);
  const agent = createBackendAgentService(config, { fetchImpl: mockClient });
  try {
    const events = [];
    const res = await agent.stream({
      db,
      user: demoUser,
      scope: "high-school",
      experimentId: "pendulum",
      experimentName: "单摆测重力加速度",
      question: "单摆摆长从 0.5m 变到 2.0m 周期怎么变？"
    }, (event, data) => events.push({ event, data }));

    assert.equal(res.mode, "agent-llm");
    assert.equal(res.persona, "lili");
    assert.equal(res.toolCalls.length, 1);
    assert.equal(res.toolCalls[0].name, "map_problem_to_experiment");
    assert.equal(res.usage.totalTokens, 360);
    const deltas = events.filter((e) => e.event === "agent.delta").map((e) => e.data.text);
    assert.deepEqual(deltas, ["先把摆长设为 0.5 m 测一次周期，", "再调到 2.0 m 对比读数。"]);
  } finally {
    db.close();
  }
});

test("backend agent automatically fails over to fallback model when primary model errors", async () => {
  const requestedModels = [];
  const mockClient = async (_url, init) => {
    const body = JSON.parse(init.body);
    requestedModels.push(body.model);
    if (body.model === "primary-model") return new Response("overloaded", { status: 503 });
    return sseResponse([
      { choices: [{ delta: { content: "已由备用模型接管回答：先检查开关与滑动变阻器位置。" } }] },
      { choices: [], usage: { prompt_tokens: 90, completion_tokens: 25, total_tokens: 115 } },
      "[DONE]"
    ]);
  };

  const config = loadConfig({
    databasePath: ":memory:",
    seedDemoData: true,
    deepseekApiKey: "unit-mock",
    agentEnabled: true,
    agentModel: "primary-model",
    agentFallbackModel: "backup-model"
  });
  const db = await openDatabase(config);
  const agent = createBackendAgentService(config, { fetchImpl: mockClient });
  try {
    const events = [];
    const res = await agent.stream({
      db,
      user: demoUser,
      scope: "junior",
      experimentId: "circuit-ohm",
      question: "为什么电流表示数偏小？"
    }, (event, data) => events.push({ event, data }));

    assert.deepEqual(requestedModels, ["primary-model", "backup-model"]);
    assert.equal(res.mode, "agent-llm");
    assert.equal(res.model, "backup-model");
    assert.ok(events.some((e) => e.event === "agent.failover" && e.data.to === "backup-model"));
  } finally {
    db.close();
  }
});

test("backend agent falls back cleanly to local rules when all upstream models fail", async () => {
  const failingClient = async () => new Response("error", { status: 500 });
  const config = loadConfig({ databasePath: ":memory:", seedDemoData: true, deepseekApiKey: "unit-mock", agentEnabled: true });
  const db = await openDatabase(config);
  const agent = createBackendAgentService(config, { fetchImpl: failingClient });
  try {
    const res = await agent.run({
      db,
      user: demoUser,
      scope: "junior",
      experimentId: "circuit-ohm",
      question: "为什么电流表示数偏小？"
    });
    assert.equal(res.mode, "agent-local");
    assert.ok(res.text.length > 0);
  } finally {
    db.close();
  }
});

test("verify_high_school_model tool verifies default and capacitor-charge parameters without throwing", async () => {
  let step = 0;
  let observedToolMessages = [];
  const mockClient = async (_url, init) => {
    step += 1;
    const parsedBody = JSON.parse(init.body);
    if (step === 1) {
      return sseResponse([
        { choices: [{ delta: { tool_calls: [{ index: 0, id: "tc_v1", type: "function", function: { name: "verify_high_school_model", arguments: JSON.stringify({ experimentId: "capacitor-charge", parameters: { emf: 6 } }) } }] } }] },
        "[DONE]"
      ]);
    }
    observedToolMessages = parsedBody.messages.filter((m) => m.role === "tool");
    return sseResponse([
      { choices: [{ delta: { content: "已通过物理模型校验电容充电曲线。" } }] },
      "[DONE]"
    ]);
  };

  const config = loadConfig({ databasePath: ":memory:", seedDemoData: true, deepseekApiKey: "unit-mock", agentEnabled: true });
  const db = await openDatabase(config);
  const agent = createBackendAgentService(config, { fetchImpl: mockClient });
  try {
    const res = await agent.run({
      db,
      user: demoUser,
      scope: "high-school",
      experimentId: "capacitor-charge",
      question: "把电动势调到 6V 后充电电流怎么变？"
    });
    assert.equal(res.mode, "agent-llm");
    assert.equal(observedToolMessages.length, 1);
    const toolPayload = JSON.parse(observedToolMessages[0].content);
    assert.equal(toolPayload.verified, true);
    assert.equal(toolPayload.experimentId, "capacitor-charge");
    assert.ok(Array.isArray(toolPayload.metrics) && toolPayload.metrics.length > 0);
  } finally {
    db.close();
  }
});

test("backend capybara only links to labeled stops and cannot apply another experiment's parameters", async () => {
  let step = 0;
  const mockClient = async () => {
    step += 1;
    if (step === 1) {
      return sseResponse([
        {
          choices: [{
            delta: {
              tool_calls: [
                { index: 0, id: "tc_gk1", type: "function", function: { name: "inspect_gaokao_checkpoint", arguments: JSON.stringify({ problemIndex: 22, targetProgress: 0.75 }) } },
                { index: 1, id: "tc_gk2", type: "function", function: { name: "inspect_gaokao_checkpoint", arguments: JSON.stringify({ problemIndex: 22, targetProgress: 0.72 }) } },
                { index: 2, id: "tc_step1", type: "function", function: { name: "propose_controlled_parameter_step", arguments: JSON.stringify({ experimentId: "pendulum", parameterKey: "length", nextValue: 1.5, reason: "对比摆长增大后的周期变化" }) } }
              ]
            }
          }]
        },
        "[DONE]"
      ]);
    }
    return sseResponse([
      { choices: [{ delta: { content: "先观察两条轨迹是否在同一角度合并。" } }] },
      "[DONE]"
    ]);
  };

  const config = loadConfig({ databasePath: ":memory:", seedDemoData: true, deepseekApiKey: "unit-mock", agentEnabled: true });
  const db = await openDatabase(config);
  const agent = createBackendAgentService(config, { fetchImpl: mockClient });
  try {
    assert.ok(agent.status().personas.includes("capybara"));
    const res = await agent.run({
      db,
      user: demoUser,
      scope: "high-school",
      persona: "capybara",
      question: "两条轨迹什么时候合并？",
      gaokaoScene: { problemIndex: 22, step: 2, progress: 0.4, stops: [{ label: "两角合并", progress: 0.75 }, null, { label: "无效", progress: 2 }] }
    });
    assert.equal(res.persona, "capybara");
    assert.equal(res.mode, "agent-llm");
    assert.equal(res.toolCalls.length, 3);
    assert.ok(res.actions.some((a) => a.kind === "scrub-scene" && a.sceneProgress === 0.75 && a.label.includes("两角合并")));
    assert.ok(!res.actions.some((a) => a.sceneProgress === 0.72 || a.kind === "apply-params"));
  } finally {
    db.close();
  }
});
