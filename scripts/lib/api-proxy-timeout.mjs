/** Upstream budgets only; the browser keeps its own existing waiting limit. */
export function apiProxyTimeoutMs(pathname, environment = process.env) {
  if (pathname === "/api/guangguang/chat") return 165_000;
  if (/^\/api\/classes\/[^/]+\/live\/stream\/?$/.test(pathname)) return 0;

  const normalized = pathname.replace(/\/$/, "");
  if (!pathname.endsWith("//") && (normalized === "/api/agent/run" || normalized === "/api/agent/stream")) {
    const configuredAgent = Number(environment.PHYSICS_AGENT_TIMEOUT_MS);
    const agentBudget = Number.isFinite(configuredAgent) && configuredAgent > 0
      ? Math.max(1, Math.min(Math.trunc(configuredAgent), 120_000))
      : 45_000;
    return agentBudget + 5_000;
  }

  // The API accepts one trailing slash. Keep other routes on their old budget.
  if (normalized !== "/api/lili/chat" || pathname.endsWith("//")) return 15_000;

  // Match config.js number parsing and lili.js's bounded service deadline.
  // The extra five seconds allow its guided fallback/response to reach the proxy.
  const configured = Number(environment.PHYSICS_LILI_TIMEOUT_MS);
  const serviceBudget = Number.isFinite(configured) && configured > 0
    ? Math.max(1, Math.min(Math.trunc(configured), 120_000))
    : 45_000;
  return serviceBudget + 5_000;
}
