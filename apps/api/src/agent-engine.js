import { mapPhysicsProblemToExperiment, runPhysicsTutorAgent } from "@physics-lab/harness/agent";
import { verifyHighSchoolModelSnapshot } from "@physics-lab/harness/lili";
import { ApiError } from "./http.js";
import { createKnowledgeCitations, retrievePhysicsKnowledge } from "./knowledge.js";
import { listLearnerMemories, upsertLearnerMemory } from "./learner-memory.js";
import { inspectContentSafety, recordAuditLog, sanitizePii } from "./safety-guard.js";
import { checkSchoolTokenQuota, recordAgentRun } from "./agent-observability.js";

const DEFAULT_BASE_URL = "https://api.deepseek.com/v1";

function positiveInt(value, fallback, max) {
  const n = Math.trunc(Number(value));
  return Number.isFinite(n) && n >= 1 ? Math.min(n, max) : fallback;
}

function safeJsonParse(raw, fallback = {}) {
  try {
    const parsed = JSON.parse(String(raw ?? "{}"));
    return parsed && typeof parsed === "object" ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export const AGENT_TOOL_DEFINITIONS = [
  {
    type: "function",
    function: {
      name: "retrieve_physics_knowledge",
      description: "检索人教版初高中物理课标知识库、实验步骤、常见错因与教学策略，用于基于权威教材给出讲解和提示。",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "检索关键词或物理问题" },
          limit: { type: "integer", minimum: 1, maximum: 8, description: "返回条数，默认 4" }
        },
        required: ["query"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "map_problem_to_experiment",
      description: "将学生的物理题目或问题映射到平台对应的虚拟实验台，并提取可一键写入实验台的建议参数与跳转路径。",
      parameters: {
        type: "object",
        properties: {
          question: { type: "string", description: "物理题目或探究问题" }
        },
        required: ["question"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "verify_high_school_model",
      description: "调用平台服务端确定性物理模型重新核算高中实验参数与理论状态，禁止凭空估算公式数值。",
      parameters: {
        type: "object",
        properties: {
          experimentId: { type: "string", description: "高中实验编号，如 pendulum、double-slit、capacitor-charge" },
          parameters: { type: "object", description: "待核验的实验参数键值对" },
          timeSeconds: { type: "number", description: "可选时间点（秒）" }
        },
        required: ["experimentId"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "read_learner_memories",
      description: "读取当前学生的历史学习记忆（薄弱点、迷思概念与学习偏好），用于个性化苏格拉底引导。",
      parameters: {
        type: "object",
        properties: {
          limit: { type: "integer", minimum: 1, maximum: 10, description: "最多返回条数，默认 5" }
        }
      }
    }
  }
];

function resolvePersona(scope, audience, requestedPersona) {
  if (requestedPersona === "guangguang" || requestedPersona === "lili" || requestedPersona === "teacher") {
    return requestedPersona;
  }
  if (audience === "teacher") return "teacher";
  return scope === "high-school" ? "lili" : "guangguang";
}

function buildSystemPrompt(persona, scope, experimentName) {
  const personaIntro = persona === "lili"
    ? "你是「力力」，柯基形象的高中物理实验建模导师，擅长变量控制、图像斜率与误差来源追问。"
    : persona === "teacher"
      ? "你是「格物实验室」教师端物理教学协作者，擅长实验课例设计、迷思概念诊断与班级探究指导。"
      : "你是「光光」，初中物理情景探究助教，擅长结合生活现象用苏格拉底式提问一步步启发学生。";
  const stage = scope === "high-school" ? "高中物理" : "初中物理";
  return [
    `${personaIntro} 当前场景：${stage}${experimentName ? `（实验：${experimentName}）` : ""}。`,
    "核心原则：",
    "1. 需要教材依据、题目定位实验或精确物理计算时，必须优先调用工具，禁止编造公式数值或把理想模型计算值说成学生已实测结果。",
    "2. 面向学生采用启发式分步引导：先接住问题关键，再给出一个可立即在实验台执行的下一步操作与一个思考追问；不要直接剧透完整标准答案。",
    "3. 用简洁、清晰的简体中文直接输出回复正文，尽量控制在 260 字以内。"
  ].join("\n");
}

function buildLocalFallbackText(graphResult, retrieval) {
  if (graphResult.overrideText) return graphResult.overrideText;
  const parts = [];
  if (graphResult.memoryHint) parts.push(graphResult.memoryHint);
  const topItem = retrieval?.results?.[0];
  if (topItem) {
    parts.push(`参考「${topItem.title}」：${String(topItem.content).slice(0, 180)}`);
  }
  const firstAction = graphResult.actions?.[0];
  if (firstAction) {
    parts.push(`建议下一步：${firstAction.label}（${firstAction.description}）。`);
  }
  return parts.join("\n\n") || "我们可以先固定其他变量，只改变一个核心参数并在实验台观察读数变化，你先告诉我你观察到了什么现象？";
}

async function consumeUpstreamSse(response, onContentDelta) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Upstream SSE body is empty");
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let content = "";
  let usage = null;
  const toolMap = new Map();

  const handleDataLine = (raw) => {
    const dataStr = raw.trim();
    if (!dataStr || dataStr === "[DONE]") return;
    const chunk = safeJsonParse(dataStr, null);
    if (!chunk) return;
    if (chunk.usage) usage = chunk.usage;
    const delta = chunk.choices?.[0]?.delta;
    if (!delta) return;
    if (typeof delta.content === "string" && delta.content) {
      content += delta.content;
      onContentDelta(delta.content);
    }
    if (Array.isArray(delta.tool_calls)) {
      for (const tc of delta.tool_calls) {
        const idx = Number.isInteger(tc.index) ? tc.index : 0;
        const entry = toolMap.get(idx) ?? { id: "", type: "function", function: { name: "", arguments: "" } };
        if (tc.id) entry.id = tc.id;
        if (tc.function?.name) entry.function.name += tc.function.name;
        if (tc.function?.arguments) entry.function.arguments += tc.function.arguments;
        toolMap.set(idx, entry);
      }
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (line.startsWith("data:")) handleDataLine(line.slice(5));
    }
  }
  if (buffer.startsWith("data:")) handleDataLine(buffer.slice(5));

  const toolCalls = [...toolMap.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  return {
    message: {
      role: "assistant",
      content: content || null,
      ...(toolCalls.length ? { tool_calls: toolCalls } : {})
    },
    usage,
    streamedContent: Boolean(content)
  };
}

export function createBackendAgentService(config, options = {}) {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const vectorKnowledge = options.vectorKnowledge ?? null;
  const enabled = Boolean(config.agentEnabled && config.deepseekApiKey);
  const baseUrl = (config.agentBaseUrl || config.deepseekBaseUrl || DEFAULT_BASE_URL).replace(/\/$/, "");
  const primaryModel = config.agentModel || config.guangguangModel || "deepseek-chat";
  const fallbackModel = (config.agentFallbackModel || "").trim();
  const maxSteps = positiveInt(config.agentMaxSteps, 4, 8);
  const timeoutMs = positiveInt(config.agentTimeoutMs, 45_000, 120_000);
  const maxTokens = positiveInt(config.agentMaxTokens, 1024, 8192);
  const requestsPerMinute = positiveInt(config.agentRequestsPerMinute, 20, 120);
  const dailyTokenLimit = Math.max(0, Math.trunc(Number(config.agentSchoolDailyTokenLimit ?? 0)));
  const requestTimes = new Map();

  function status() {
    return {
      enabled,
      architecture: "stateless-http-tool-agent-v2",
      streaming: true,
      upstreamStreaming: true,
      model: enabled ? primaryModel : "local-rules",
      fallbackModel: enabled && fallbackModel ? fallbackModel : null,
      personas: ["guangguang", "lili", "teacher"],
      maxSteps,
      tools: AGENT_TOOL_DEFINITIONS.map((t) => t.function.name)
    };
  }

  function enforceRateLimit(user) {
    const key = `${user.schoolId}:${user.id}`;
    const now = Date.now();
    const recent = (requestTimes.get(key) ?? []).filter((t) => now - t < 60_000);
    if (recent.length >= requestsPerMinute) {
      throw new ApiError(429, "AGENT_RATE_LIMIT", "提问频率较高，请先消化一下当前实验提示再继续");
    }
    recent.push(now);
    requestTimes.set(key, recent);
    if (requestTimes.size > 1000) {
      for (const [k, times] of requestTimes) {
        if (!times.some((t) => now - t < 60_000)) requestTimes.delete(k);
      }
    }
  }

  async function executeTool(name, args, ctx) {
    const started = Date.now();
    let result;
    if (name === "retrieve_physics_knowledge") {
      const query = typeof args.query === "string" && args.query.trim() ? args.query.trim() : ctx.question;
      const limit = positiveInt(args.limit, 4, 8);
      const local = retrievePhysicsKnowledge({ question: query, audience: ctx.audience, context: ctx.context, limit: Math.max(limit, 6) });
      const enhanced = vectorKnowledge
        ? await vectorKnowledge.enhance(local, { question: query, audience: ctx.audience, context: ctx.context, limit })
        : { ...local, results: local.results.slice(0, limit) };
      ctx.citations.push(...createKnowledgeCitations(enhanced));
      result = {
        mode: enhanced.mode,
        confidence: enhanced.confidence,
        items: enhanced.results.map((r) => ({ title: r.title, section: r.section, content: String(r.content).slice(0, 320) }))
      };
    } else if (name === "map_problem_to_experiment") {
      const q = typeof args.question === "string" && args.question.trim() ? args.question.trim() : ctx.question;
      const mapping = mapPhysicsProblemToExperiment(q, ctx.scope);
      if (mapping?.labParameterPatch && Object.keys(mapping.labParameterPatch).length > 0) {
        ctx.collectedActions.push({
          id: `agent-apply-${mapping.experimentId}`,
          kind: "apply-params",
          label: `一键写入「${mapping.title}」参数`,
          description: Object.entries(mapping.labParameterPatch).map(([k, v]) => `${k}=${v}`).join(", "),
          targetExperimentId: mapping.experimentId,
          paramsPatch: mapping.labParameterPatch,
          route: mapping.route
        });
      } else if (mapping) {
        ctx.collectedActions.push({
          id: `agent-nav-${mapping.experimentId}`,
          kind: "navigate",
          label: `前往「${mapping.title}」实验台`,
          description: "打开对应虚拟实验台验证规律",
          route: mapping.route
        });
      }
      result = mapping
        ? { experimentId: mapping.experimentId, title: mapping.title, route: mapping.route, extractedParameters: mapping.extractedParameters, labParameterPatch: mapping.labParameterPatch, verificationPlan: mapping.verificationPlan }
        : { matched: false, message: "未匹配到具体实验模块" };
    } else if (name === "verify_high_school_model") {
      try {
        const prepared = verifyHighSchoolModelSnapshot({
          experimentId: args.experimentId ?? ctx.experimentId,
          parameters: args.parameters && typeof args.parameters === "object" ? args.parameters : ctx.context?.parameters,
          timeSeconds: typeof args.timeSeconds === "number" ? args.timeSeconds : ctx.context?.timeSeconds
        });
        result = prepared.snapshot
          ? { verified: true, experimentId: prepared.context?.experimentId, metrics: prepared.snapshot.metrics, equations: prepared.snapshot.equations, warnings: prepared.snapshot.warnings, note: "以上为服务端物理模型理论值，非学生实测数据" }
          : { verified: false, message: "当前参数未能生成物理模型快照" };
      } catch (err) {
        result = { verified: false, error: err instanceof Error ? err.message : "参数校验失败" };
      }
    } else if (name === "read_learner_memories") {
      const limit = positiveInt(args.limit, 5, 10);
      const memories = ctx.memories.slice(0, limit);
      result = { count: memories.length, items: memories.map((m) => ({ kind: m.kind, topic: m.topic, summary: m.summary, experimentId: m.experimentId })) };
    } else {
      result = { error: `未知工具: ${name}` };
    }
    return { result, durationMs: Date.now() - started };
  }

  async function callChatCompletions(messages, { signal, modelName, onContentDelta }) {
    const response = await fetchImpl(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${config.deepseekApiKey}`
      },
      body: JSON.stringify({
        model: modelName,
        messages,
        tools: AGENT_TOOL_DEFINITIONS,
        tool_choice: "auto",
        temperature: 0.3,
        max_tokens: maxTokens,
        stream: true,
        stream_options: { include_usage: true }
      }),
      signal
    });
    if (!response.ok) throw new Error(`LLM HTTP ${response.status}`);
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("text/event-stream")) {
      return consumeUpstreamSse(response, onContentDelta);
    }
    const data = await response.json();
    const message = data?.choices?.[0]?.message;
    if (!message) throw new Error("LLM returned empty choice");
    return { message, usage: data?.usage ?? null, streamedContent: false };
  }

  async function runModelLoop(modelName, baseMessages, toolCtx, { signal, emit, usage, toolCalls }) {
    const messages = [...baseMessages];
    let streamedLive = false;
    for (let step = 0; step < maxSteps; step += 1) {
      let emittedThisStep = false;
      const { message, usage: stepUsage, streamedContent } = await callChatCompletions(messages, {
        signal,
        modelName,
        onContentDelta: (chunk) => {
          emittedThisStep = true;
          streamedLive = true;
          emit("agent.delta", { text: chunk });
        }
      });
      if (stepUsage) {
        usage.promptTokens += Number(stepUsage.prompt_tokens ?? 0);
        usage.completionTokens += Number(stepUsage.completion_tokens ?? 0);
        usage.totalTokens += Number(stepUsage.total_tokens ?? 0);
      }
      messages.push(message);
      const calls = Array.isArray(message.tool_calls) ? message.tool_calls : [];
      if (!calls.length) {
        const text = String(message.content ?? "").replaceAll("\u0000", "").trim().slice(0, 3200);
        if (!text) throw new Error("LLM returned empty response");
        return { text, streamedLive: streamedLive || (streamedContent && emittedThisStep) };
      }
      for (const call of calls) {
        const fnName = call?.function?.name ?? "";
        const fnArgs = safeJsonParse(call?.function?.arguments, {});
        emit("agent.tool_call", { id: call.id, name: fnName, arguments: fnArgs });
        const { result, durationMs } = await executeTool(fnName, fnArgs, toolCtx);
        toolCalls.push({ id: call.id, name: fnName, arguments: fnArgs, durationMs, ok: !result?.error });
        emit("agent.tool_result", { id: call.id, name: fnName, durationMs, ok: !result?.error });
        messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result) });
      }
    }
    throw new Error("Agent loop finished without final response");
  }

  async function execute(input, emit = () => {}) {
    const startedAt = Date.now();
    enforceRateLimit(input.user);
    const audience = input.user.role === "student" ? "student" : "teacher";
    const persona = resolvePersona(input.scope, audience, input.persona);
    const existingMemories = input.db ? await listLearnerMemories(input.db, input.user, input.scope) : [];

    emit("agent.start", { persona, scope: input.scope, experimentId: input.experimentId ?? null, model: enabled ? primaryModel : "local-rules" });

    const inputSafety = await inspectContentSafety(input.question, "input", { externalModerator: options.externalModerator });
    if (!inputSafety.allowed) {
      emit("agent.safety_blocked", { direction: "input", category: inputSafety.category });
      if (input.db) {
        await recordAuditLog(input.db, {
          schoolId: input.user.schoolId,
          actorId: input.user.id,
          actorRole: input.user.role,
          action: "agent.safety_blocked",
          targetType: "agent",
          targetId: input.experimentId ?? null,
          metadata: { direction: "input", category: inputSafety.category }
        }).catch(() => undefined);
      }
      emit("agent.delta", { text: inputSafety.refusalText });
      const blockedPayload = {
        text: inputSafety.refusalText,
        persona,
        mode: "safety-blocked",
        model: "safety-guard",
        intent: "safety-blocked",
        intentLabel: "校园内容安全保护",
        memoryHint: null,
        peerTurn: null,
        actions: [],
        toolCalls: [],
        citations: [],
        savedMemories: [],
        trace: [{ node: "safety_guard", label: "未成年人内容安全审核", summary: `已拦截高风险类别：${inputSafety.category}` }],
        usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
        piiRedacted: false,
        latencyMs: Date.now() - startedAt
      };
      if (input.db) {
        await recordAgentRun(input.db, { schoolId: input.user.schoolId, userId: input.user.id, userRole: input.user.role, persona, scope: input.scope, experimentId: input.experimentId ?? null, mode: blockedPayload.mode, model: blockedPayload.model, intent: blockedPayload.intent, usage: blockedPayload.usage, toolCalls: [], piiRedacted: false, latencyMs: blockedPayload.latencyMs }).catch(() => undefined);
      }
      emit("agent.done", { persona, mode: blockedPayload.mode, model: blockedPayload.model, latencyMs: blockedPayload.latencyMs, usage: blockedPayload.usage, toolCallCount: 0 });
      return blockedPayload;
    }

    const sanitizedQuestion = sanitizePii(input.question);
    const safeQuestion = sanitizedQuestion.text;

    const graphResult = runPhysicsTutorAgent({
      scope: input.scope,
      experimentId: input.experimentId ?? null,
      experimentName: input.experimentName ?? null,
      question: safeQuestion,
      memories: existingMemories,
      hasMeasurements: Boolean(input.hasMeasurements),
      hasWarning: Boolean(input.hasWarning)
    });
    for (const step of graphResult.trace) emit("agent.node", step);

    const savedMemories = [];
    if (input.db && graphResult.newMemories.length) {
      for (const draft of graphResult.newMemories) {
        savedMemories.push(await upsertLearnerMemory(input.db, input.user, draft));
      }
    }

    const toolCalls = [];
    const citations = [];
    const collectedActions = [...graphResult.actions];
    const usage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
    let text = "";
    let mode = "agent-local";
    let usedModel = "local-rules";
    let alreadyStreamed = false;

    let quotaExceeded = false;
    if (enabled && graphResult.intent !== "protected" && input.db && dailyTokenLimit > 0) {
      const quota = await checkSchoolTokenQuota(input.db, input.user.schoolId, dailyTokenLimit);
      if (!quota.allowed) {
        quotaExceeded = true;
        emit("agent.quota_exceeded", quota);
        await recordAuditLog(input.db, {
          schoolId: input.user.schoolId,
          actorId: input.user.id,
          actorRole: input.user.role,
          action: "agent.quota_exceeded",
          targetType: "school",
          targetId: input.user.schoolId,
          metadata: quota
        }).catch(() => undefined);
      }
    }
    if (graphResult.intent === "protected" || !enabled || quotaExceeded) {
      const localRetrieval = retrievePhysicsKnowledge({ question: safeQuestion, audience, context: input.context ?? {}, limit: 4 });
      citations.push(...createKnowledgeCitations(localRetrieval));
      text = buildLocalFallbackText(graphResult, localRetrieval);
      if (quotaExceeded) mode = "quota-fallback";
    } else {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      timer.unref?.();
      const baseMessages = [
        { role: "system", content: buildSystemPrompt(persona, input.scope, input.experimentName) },
        {
          role: "user",
          content: JSON.stringify({
            question: safeQuestion,
            experimentId: input.experimentId ?? null,
            experimentName: input.experimentName ?? null,
            detectedIntent: graphResult.intent,
            memoryHint: graphResult.memoryHint,
            context: input.context ?? {}
          })
        }
      ];
      const toolCtx = {
        scope: input.scope,
        audience,
        question: safeQuestion,
        experimentId: input.experimentId ?? null,
        context: input.context ?? {},
        memories: existingMemories,
        citations,
        collectedActions
      };
      const candidates = fallbackModel && fallbackModel !== primaryModel ? [primaryModel, fallbackModel] : [primaryModel];
      try {
        for (let idx = 0; idx < candidates.length; idx += 1) {
          const candidate = candidates[idx];
          try {
            const out = await runModelLoop(candidate, baseMessages, toolCtx, { signal: controller.signal, emit, usage, toolCalls });
            text = out.text;
            alreadyStreamed = out.streamedLive;
            mode = "agent-llm";
            usedModel = candidate;
            break;
          } catch (err) {
            if (idx + 1 < candidates.length && !controller.signal.aborted) {
              emit("agent.failover", { from: candidate, to: candidates[idx + 1] });
              continue;
            }
            throw err;
          }
        }
      } catch {
        const localRetrieval = retrievePhysicsKnowledge({ question: safeQuestion, audience, context: input.context ?? {}, limit: 4 });
        citations.push(...createKnowledgeCitations(localRetrieval));
        text = buildLocalFallbackText(graphResult, localRetrieval);
        mode = "agent-local";
        usedModel = "local-rules";
      } finally {
        clearTimeout(timer);
      }
    }

    const uniqueActions = [...new Map(collectedActions.map((a) => [a.id, a])).values()].slice(0, 5);
    const outputSafety = await inspectContentSafety(text, "output", { externalModerator: options.externalModerator });
    if (!outputSafety.allowed) {
      text = outputSafety.refusalText;
      mode = "safety-blocked";
      usedModel = "safety-guard";
      emit("agent.safety_blocked", { refusalText: text, category: outputSafety.category });
    } else if (!alreadyStreamed) {
      for (let i = 0; i < text.length; i += 24) {
        emit("agent.delta", { text: text.slice(i, i + 24) });
      }
    }
    if (uniqueActions.length && mode !== "safety-blocked") emit("agent.actions", { actions: uniqueActions });
    const payload = {
      text,
      persona,
      mode,
      model: usedModel,
      intent: graphResult.intent,
      intentLabel: graphResult.intentLabel,
      memoryHint: graphResult.memoryHint,
      peerTurn: graphResult.peerTurn,
      actions: uniqueActions,
      toolCalls,
      citations: citations.slice(0, 6),
      savedMemories,
      trace: graphResult.trace,
      usage,
      piiRedacted: sanitizedQuestion.redacted,
      latencyMs: Date.now() - startedAt
    };
    if (input.db) {
      await recordAgentRun(input.db, {
        schoolId: input.user.schoolId,
        userId: input.user.id,
        userRole: input.user.role,
        persona,
        scope: input.scope,
        experimentId: input.experimentId ?? null,
        mode: payload.mode,
        model: payload.model,
        intent: payload.intent,
        usage: payload.usage,
        toolCalls,
        piiRedacted: payload.piiRedacted,
        latencyMs: payload.latencyMs
      }).catch(() => undefined);
    }
    emit("agent.done", { persona, mode: payload.mode, model: payload.model, latencyMs: payload.latencyMs, usage: payload.usage, toolCallCount: toolCalls.length });
    return payload;
  }

  return {
    status,
    run: (input) => execute(input),
    stream: (input, emit) => execute(input, emit),
    close: async () => {}
  };
}
