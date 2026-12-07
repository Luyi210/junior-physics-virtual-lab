import { runPhysicsTutorAgent } from "@physics-lab/harness/agent";
import { ApiError, optionalString, readJson, requiredEnum, requiredString, sendJson } from "./http.js";
import { deleteLearnerMemory, listLearnerMemories, upsertLearnerMemory, validateLearnerMemoryDraft } from "./learner-memory.js";
import { getAgentUsageSummary, listAgentRuns } from "./agent-observability.js";
import { inspectContentSafety, sanitizePii } from "./safety-guard.js";

export async function handleAgentRoutes({ request, response, path, url, id, headers, db, config, user, agentService, match, requireRole }) {
  if (request.method === "GET" && path === "/api/learner/memories") {
    const scope = url.searchParams.get("scope");
    sendJson(response, 200, await listLearnerMemories(db, user, scope), id, headers);
    return true;
  }

  if (request.method === "POST" && path === "/api/learner/memories") {
    const draft = validateLearnerMemoryDraft(await readJson(request, config.bodyLimitBytes));
    sendJson(response, 201, await upsertLearnerMemory(db, user, draft), id, headers);
    return true;
  }

  const memoryParams = match(path, "/api/learner/memories/:memoryId");
  if (request.method === "DELETE" && memoryParams) {
    sendJson(response, 200, await deleteLearnerMemory(db, user, memoryParams.memoryId), id, headers);
    return true;
  }

  if (request.method === "POST" && path === "/api/agent/analyze") {
    const body = await readJson(request, config.bodyLimitBytes);
    const scope = requiredEnum(body, "scope", ["junior", "high-school"]);
    const rawQuestion = requiredString(body, "question", { max: 1600 });
    const safety = await inspectContentSafety(rawQuestion, "input");
    if (!safety.allowed) {
      sendJson(response, 200, {
        intent: "safety-blocked",
        intentLabel: "内容安全保护",
        overrideText: safety.refusalText,
        actions: [],
        newMemories: [],
        savedMemories: [],
        trace: []
      }, id, headers);
      return true;
    }
    const { text: question } = sanitizePii(rawQuestion);
    const experimentId = optionalString(body, "experimentId", { max: 80 });
    const experimentName = optionalString(body, "experimentName", { max: 120 });
    const existingMemories = await listLearnerMemories(db, user, scope);
    const agentResult = runPhysicsTutorAgent({
      scope,
      experimentId,
      experimentName,
      question,
      memories: existingMemories,
      hasMeasurements: Boolean(body.hasMeasurements),
      hasWarning: Boolean(body.hasWarning)
    });
    const savedMemories = [];
    for (const draft of agentResult.newMemories) {
      savedMemories.push(await upsertLearnerMemory(db, user, draft));
    }
    sendJson(response, 200, { ...agentResult, savedMemories }, id, headers);
    return true;
  }

  if (request.method === "POST" && path === "/api/agent/run") {
    const body = await readJson(request, config.bodyLimitBytes);
    const scope = requiredEnum(body, "scope", ["junior", "high-school"]);
    const question = requiredString(body, "question", { max: 1600 });
    const experimentId = optionalString(body, "experimentId", { max: 80 });
    const experimentName = optionalString(body, "experimentName", { max: 120 });
    const persona = optionalString(body, "persona", { max: 40 });
    const context = body.context && typeof body.context === "object" && !Array.isArray(body.context) ? body.context : {};
    const gaokaoScene = body.gaokaoScene && typeof body.gaokaoScene === "object" && !Array.isArray(body.gaokaoScene) ? body.gaokaoScene : null;
    const result = await agentService.run({
      db,
      user,
      scope,
      persona,
      question,
      experimentId,
      experimentName,
      context,
      gaokaoScene,
      hasMeasurements: Boolean(body.hasMeasurements),
      hasWarning: Boolean(body.hasWarning)
    });
    sendJson(response, 200, result, id, headers);
    return true;
  }

  if (request.method === "POST" && path === "/api/agent/stream") {
    const body = await readJson(request, config.bodyLimitBytes);
    const scope = requiredEnum(body, "scope", ["junior", "high-school"]);
    const question = requiredString(body, "question", { max: 1600 });
    const experimentId = optionalString(body, "experimentId", { max: 80 });
    const experimentName = optionalString(body, "experimentName", { max: 120 });
    const persona = optionalString(body, "persona", { max: 40 });
    const context = body.context && typeof body.context === "object" && !Array.isArray(body.context) ? body.context : {};
    const gaokaoScene = body.gaokaoScene && typeof body.gaokaoScene === "object" && !Array.isArray(body.gaokaoScene) ? body.gaokaoScene : null;
    response.writeHead(200, {
      ...headers,
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-request-id": id
    });
    const emit = (event, data) => {
      if (!response.writableEnded) {
        response.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      }
    };
    try {
      await agentService.stream({
        db,
        user,
        scope,
        persona,
        question,
        experimentId,
        experimentName,
        context,
        gaokaoScene,
        hasMeasurements: Boolean(body.hasMeasurements),
        hasWarning: Boolean(body.hasWarning)
      }, emit);
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError(500, "AGENT_STREAM_ERROR", "流式推演中断");
      emit("agent.error", { code: apiErr.code, message: apiErr.message, requestId: id });
    } finally {
      if (!response.writableEnded) response.end();
    }
    return true;
  }

  if (request.method === "GET" && path === "/api/agent/usage") {
    requireRole(user, "admin");
    const days = url.searchParams.get("days");
    sendJson(response, 200, await getAgentUsageSummary(db, user.schoolId, {
      days,
      dailyLimit: config.agentSchoolDailyTokenLimit
    }), id, headers);
    return true;
  }

  if (request.method === "GET" && path === "/api/agent/runs") {
    requireRole(user, "admin");
    const limit = url.searchParams.get("limit");
    sendJson(response, 200, await listAgentRuns(db, user.schoolId, { limit }), id, headers);
    return true;
  }

  return false;
}
