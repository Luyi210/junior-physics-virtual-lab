import { mapPhysicsProblemToExperiment, runPhysicsTutorAgent } from "@physics-lab/harness/agent";
import { verifyHighSchoolModelSnapshot } from "@physics-lab/harness/lili";
import { getGaokaoTutorPrompts } from "@physics-lab/knowledge/gaokao-tutor";
import { HIGH_SCHOOL_EXPERIMENTS } from "@physics-lab/physics/high-school";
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

function normalizeGaokaoScene(scene) {
  if (!scene || !Number.isInteger(scene.problemIndex) || scene.problemIndex < 1 || scene.problemIndex > 22) return null;
  const normalized = { problemIndex: scene.problemIndex };
  for (const key of ["title", "paper", "subquestion", "reading", "explanation", "xLabel", "yLabel", "trackedCurve", "equation", "relatedExperimentId", "relatedExperimentName"]) {
    if (typeof scene[key] === "string") normalized[key] = scene[key].trim().slice(0, 500);
  }
  for (const key of ["xValue", "revealedSteps", "step"]) {
    if (Number.isFinite(scene[key])) normalized[key] = scene[key];
  }
  const isProgress = value => Number.isFinite(value) && value >= 0 && value <= 1;
  if (isProgress(scene.progress)) normalized.progress = scene.progress;
  if (Array.isArray(scene.stops)) {
    normalized.stops = scene.stops.slice(0, 12)
      .filter(stop => stop && isProgress(stop.progress) && typeof stop.label === "string" && stop.label.trim())
      .map(stop => ({ progress: stop.progress, label: stop.label.trim().slice(0, 100) }));
  }
  return normalized;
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
  },
  {
    type: "function",
    function: {
      name: "propose_controlled_parameter_step",
      description: "基于控制变量法生成经过物理模型边界核验的单变量对照参数建议，并在前端生成一键调参按钮。",
      parameters: {
        type: "object",
        properties: {
          experimentId: { type: "string", description: "高中实验编号，如 pendulum、double-slit、newton-second-law" },
          parameterKey: { type: "string", description: "要单独改变的自变量键名，如 length、wavelengthNm" },
          nextValue: { type: "number", description: "建议切换到的对照数值" },
          reason: { type: "string", description: "为什么只改该变量的一句话教学说明" }
        },
        required: ["experimentId", "parameterKey", "nextValue"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "inspect_gaokao_checkpoint",
      description: "查询 2026 高考物理压轴题（第 1–22 组）的分步破题提示、临界条件与当前动画时间轴状态，辅助卡皮巴拉做苏格拉底讲题。",
      parameters: {
        type: "object",
        properties: {
          problemIndex: { type: "integer", minimum: 1, maximum: 22, description: "高考题组编号 1 到 22" },
          targetProgress: { type: "number", minimum: 0, maximum: 1, description: "仅可选取当前小问 liveScene.stops 已标注的进度；没有标注时只返回讲题资料" }
        },
        required: ["problemIndex"]
      }
    }
  }
];

function resolvePersona(scope, audience, requestedPersona, hasGaokaoScene = false) {
  if (requestedPersona === "guangguang" || requestedPersona === "lili" || requestedPersona === "capybara" || requestedPersona === "teacher") {
    return requestedPersona;
  }
  if (audience === "teacher") return "teacher";
  if (hasGaokaoScene) return "capybara";
  return scope === "high-school" ? "lili" : "guangguang";
}

function buildSystemPrompt(persona, scope, experimentName, gaokaoScene = null) {
  const personaIntro = persona === "capybara"
    ? "你是「卡皮巴拉」，水豚形象的高考物理压轴题动态伴学导师，性格沉稳松弛，擅长帮学生切分多物理过程、抓临界条件、检查守恒量与量纲。"
    : persona === "lili"
      ? "你是「力力」，柯基形象的高中物理实验建模导师，擅长变量控制、图像斜率与误差来源追问。"
      : persona === "teacher"
        ? "你是「格物实验室」教师端物理教学协作者，擅长实验课例设计、迷思概念诊断与班级探究指导。"
        : "你是「光光」，初中物理情景探究助教，擅长结合生活现象用苏格拉底式提问一步步启发学生。";
  const stage = persona === "capybara"
    ? `高考物理压轴题讲题（第 ${gaokaoScene?.problemIndex ?? "?"} 组${gaokaoScene?.title ? `：${gaokaoScene.title}` : ""}）`
    : scope === "high-school" ? "高中物理" : "初中物理";
  const sceneLine = gaokaoScene
    ? `学生当前画面遥测：进度 ${Math.round((gaokaoScene.progress ?? 0) * 100)}%${gaokaoScene.xLabel && typeof gaokaoScene.xValue === "number" ? `，${gaokaoScene.xLabel} = ${gaokaoScene.xValue}` : ""}${gaokaoScene.trackedCurve ? `，正在追踪「${gaokaoScene.trackedCurve}」曲线` : ""}。`
    : "";
  return [
    `${personaIntro} 当前场景：${stage}${experimentName ? `（实验：${experimentName}）` : ""}。${sceneLine}`,
    "核心原则：",
    "1. 需要教材依据、高考题组提示、题目定位实验或精确物理计算时，必须优先调用工具，禁止编造公式数值或把理想模型计算值说成学生已实测结果。",
    "2. 面向学生采用启发式分步引导：先接住当前卡点（或当前动画帧对应的临界状态），再给出一个可执行操作/列式抓手与一个思考追问；除非学生明确要求核对完整结果，不要直接剧透整题答案。",
    "3. 仅把当前小问给出的标注称为关键位置。工具未返回可跳转位置或通过核验的参数时，不得宣称已定位或设置。",
    "4. 用简洁、清晰的简体中文直接输出回复正文，尽量控制在 260 字以内。"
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
      personas: ["guangguang", "lili", "capybara", "teacher"],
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
    } else if (name === "propose_controlled_parameter_step") {
      try {
        const expId = args.experimentId ?? ctx.experimentId;
        const paramKey = typeof args.parameterKey === "string" ? args.parameterKey.trim() : "";
        const nextVal = args.nextValue;
        const baseParams = ctx.context?.parameters;
        const definition = ctx.scope === "high-school" && expId === ctx.experimentId
          ? HIGH_SCHOOL_EXPERIMENTS.find(item => item.id === expId) : undefined;
        const parameter = definition?.parameters.find(item => item.key === paramKey);
        if (!parameter || !Number.isFinite(nextVal) || !baseParams || !definition.parameters.every(item => Number.isFinite(baseParams[item.key]))) {
          result = { verified: false, message: "缺少当前实验的完整参数，无法核验单变量对照。" };
        } else if (baseParams[paramKey] === nextVal) {
          result = { verified: false, message: "建议值与当前读数相同，请选择另一组对照条件。" };
        } else {
          const prepared = verifyHighSchoolModelSnapshot({ experimentId: expId, parameters: { ...baseParams, [paramKey]: nextVal } });
          if (!prepared.snapshot) throw new RangeError("参数组合未通过模型核验");
          ctx.collectedActions.push({
            id: `tool-contrast-${expId}-${paramKey}`,
            kind: "apply-params",
            label: `设置${parameter.label}为 ${nextVal}${parameter.unit ? ` ${parameter.unit}` : ""}`,
            description: typeof args.reason === "string" && args.reason ? args.reason : "保持其余参数不变，单独改变该自变量观察响应",
            targetExperimentId: expId,
            paramsPatch: { [paramKey]: nextVal }
          });
          result = {
            verified: true, experimentId: expId, appliedPatch: { [paramKey]: nextVal },
            predictedMetrics: prepared.snapshot.metrics, warnings: prepared.snapshot.warnings,
            note: "理论模型预测仅供参考，需学生在实验台实际记录"
          };
        }
      } catch (err) {
        result = { verified: false, error: err instanceof Error ? err.message : "对照参数核验失败" };
      }
    } else if (name === "inspect_gaokao_checkpoint") {
      try {
        const idx = args.problemIndex ?? ctx.gaokaoScene?.problemIndex;
        if (!Number.isInteger(idx) || idx < 1 || idx > 22) throw new RangeError("题组编号必须是 1 到 22");
        const tutorPrompts = getGaokaoTutorPrompts(idx);
        const liveScene = ctx.gaokaoScene?.problemIndex === idx ? ctx.gaokaoScene : null;
        const stop = liveScene?.stops?.find(item => item.progress === args.targetProgress);
        if (stop) {
          ctx.collectedActions.push({
            id: `tool-scrub-gk-${idx}-${stop.progress}`,
            kind: "scrub-scene",
            label: `观察「${stop.label}」`,
            description: "跳到当前小问已标注的位置",
            sceneProgress: stop.progress
          });
        }
        result = {
          problemIndex: idx,
          pedagogicalPrompts: tutorPrompts,
          liveScene,
          targetAvailable: stop !== undefined
        };
      } catch (err) {
        result = { error: err instanceof Error ? err.message : "未找到该组高考题辅导资料" };
      }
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
        const ok = !result?.error && result?.verified !== false;
        toolCalls.push({ id: call.id, name: fnName, arguments: fnArgs, durationMs, ok });
        emit("agent.tool_result", { id: call.id, name: fnName, durationMs, ok });
        messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result) });
      }
    }
    throw new Error("Agent loop finished without final response");
  }

  async function execute(input, emit = () => {}) {
    const startedAt = Date.now();
    enforceRateLimit(input.user);
    const audience = input.user.role === "student" ? "student" : "teacher";
    const gaokaoScene = input.scope === "high-school" ? normalizeGaokaoScene(input.gaokaoScene) : null;
    const definition = input.scope === "high-school"
      ? HIGH_SCHOOL_EXPERIMENTS.find(item => item.id === input.experimentId) : undefined;
    const persona = resolvePersona(input.scope, audience, input.persona, Boolean(gaokaoScene));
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
      hasWarning: Boolean(input.hasWarning),
      parameters: input.context?.parameters,
      parameterSpecs: definition?.parameters.map(spec => ({ ...spec, hasChoices: Boolean(spec.choices?.length) })),
      gaokaoScene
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
        { role: "system", content: buildSystemPrompt(persona, input.scope, input.experimentName, gaokaoScene) },
        {
          role: "user",
          content: JSON.stringify({
            question: safeQuestion,
            experimentId: input.experimentId ?? null,
            experimentName: input.experimentName ?? null,
            detectedIntent: graphResult.intent,
            memoryHint: graphResult.memoryHint,
            gaokaoScene,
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
        gaokaoScene,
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
