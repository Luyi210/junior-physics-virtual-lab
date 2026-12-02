import { useCallback, useEffect, useState } from "react";
import type { PlatformUser } from "@physics-lab/contracts";
import { Activity, Cpu, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { teacherApi } from "../../data/teacherApi";
import "./TeacherGovernancePanel.css";

interface UsageSummary {
  schoolId: string;
  windowDays: number;
  todayQuota: { allowed: boolean; usedTokens: number; dailyLimit: number; remainingTokens: number | null };
  totalRuns: number;
  llmRuns: number;
  localRuns: number;
  safetyBlockedRuns: number;
  quotaFallbackRuns: number;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  avgLatencyMs: number;
  totalToolCalls: number;
  byPersona: Record<string, { runs: number; totalTokens: number }>;
}

interface AgentRunRow {
  id: string;
  persona: string;
  scope: string;
  experimentId: string | null;
  mode: string;
  model: string;
  intent: string;
  usage: { promptTokens: number; completionTokens: number; totalTokens: number };
  toolCallCount: number;
  piiRedacted: boolean;
  latencyMs: number;
  createdAt: string;
}

interface AuditLogRow {
  id: string;
  actorId: string | null;
  actorRole: string | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  ip: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

const DEMO_USAGE: UsageSummary = {
  schoolId: "school-demo",
  windowDays: 7,
  todayQuota: { allowed: true, usedTokens: 18420, dailyLimit: 200000, remainingTokens: 181580 },
  totalRuns: 64,
  llmRuns: 52,
  localRuns: 9,
  safetyBlockedRuns: 1,
  quotaFallbackRuns: 2,
  totalTokens: 96480,
  promptTokens: 61200,
  completionTokens: 35280,
  avgLatencyMs: 1180,
  totalToolCalls: 87,
  byPersona: {
    guangguang: { runs: 38, totalTokens: 54120 },
    lili: { runs: 21, totalTokens: 35860 },
    teacher: { runs: 5, totalTokens: 6500 }
  }
};

const DEMO_RUNS: AgentRunRow[] = [
  { id: "demo-1", persona: "lili", scope: "high-school", experimentId: "pendulum", mode: "agent-llm", model: "deepseek-chat", intent: "problem-to-lab", usage: { promptTokens: 410, completionTokens: 185, totalTokens: 595 }, toolCallCount: 2, piiRedacted: false, latencyMs: 1090, createdAt: new Date(Date.now() - 120_000).toISOString() },
  { id: "demo-2", persona: "guangguang", scope: "junior", experimentId: "lens", mode: "agent-llm", model: "deepseek-chat", intent: "experiment-coach", usage: { promptTokens: 320, completionTokens: 140, totalTokens: 460 }, toolCallCount: 1, piiRedacted: true, latencyMs: 940, createdAt: new Date(Date.now() - 420_000).toISOString() },
  { id: "demo-3", persona: "guangguang", scope: "junior", experimentId: "circuit-ohm", mode: "safety-blocked", model: "safety-guard", intent: "safety-blocked", usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 }, toolCallCount: 0, piiRedacted: false, latencyMs: 8, createdAt: new Date(Date.now() - 900_000).toISOString() }
];

const DEMO_USAGE_30D: UsageSummary = {
  schoolId: "school-demo",
  windowDays: 30,
  todayQuota: { allowed: true, usedTokens: 18420, dailyLimit: 200000, remainingTokens: 181580 },
  totalRuns: 248,
  llmRuns: 204,
  localRuns: 34,
  safetyBlockedRuns: 3,
  quotaFallbackRuns: 7,
  totalTokens: 372640,
  promptTokens: 236800,
  completionTokens: 135840,
  avgLatencyMs: 1140,
  totalToolCalls: 332,
  byPersona: {
    guangguang: { runs: 146, totalTokens: 208400 },
    lili: { runs: 82, totalTokens: 138940 },
    teacher: { runs: 20, totalTokens: 25300 }
  }
};

const DEMO_AUDIT: AuditLogRow[] = [
  { id: "audit-demo-1", actorId: "user-admin", actorRole: "admin", action: "auth.login_success", targetType: "user", targetId: "user-admin", ip: "127.0.0.1", metadata: {}, createdAt: new Date(Date.now() - 300_000).toISOString() },
  { id: "audit-demo-2", actorId: "user-student-1", actorRole: "student", action: "agent.safety_blocked", targetType: "agent", targetId: "circuit-ohm", ip: "127.0.0.1", metadata: { category: "dangerous-explosive" }, createdAt: new Date(Date.now() - 900_000).toISOString() },
  { id: "audit-demo-3", actorId: null, actorRole: null, action: "auth.login_failed", targetType: "auth", targetId: "teacher@school.edu", ip: "192.168.10.24", metadata: { reason: "invalid_password" }, createdAt: new Date(Date.now() - 1_800_000).toISOString() },
  { id: "audit-demo-4", actorId: "user-teacher-1", actorRole: "teacher", action: "auth.logout", targetType: "token", targetId: "jti-demo-9f2a", ip: "192.168.10.18", metadata: { revoked: true }, createdAt: new Date(Date.now() - 3_600_000).toISOString() },
  { id: "audit-demo-5", actorId: "user-student-2", actorRole: "student", action: "agent.quota_exceeded", targetType: "school", targetId: "school-demo", ip: "192.168.10.52", metadata: { fallback: "local-rules" }, createdAt: new Date(Date.now() - 7_200_000).toISOString() }
];

const PERSONA_LABELS: Record<string, string> = { guangguang: "光光（初中）", lili: "力力（高中）", teacher: "教师协作者" };
const MODE_LABELS: Record<string, string> = { "agent-llm": "大模型推理", "agent-local": "本地规则", "quota-fallback": "配额降级", "safety-blocked": "安全拦截" };
const ACTION_LABELS: Record<string, string> = {
  "auth.login_success": "登录成功",
  "auth.login_failed": "登录失败",
  "auth.logout": "主动登出（令牌吊销）",
  "agent.safety_blocked": "未成年人内容安全拦截",
  "agent.quota_exceeded": "学校日配额触发降级"
};

function fmtTime(iso: string) {
  try { return new Date(iso).toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }); }
  catch { return iso; }
}

export function TeacherGovernancePanel({ currentUser }: { currentUser: PlatformUser | null }) {
  const isLiveAdmin = currentUser?.role === "admin";
  const [days, setDays] = useState<7 | 30>(7);
  const [actionFilter, setActionFilter] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [usage, setUsage] = useState<UsageSummary>(DEMO_USAGE);
  const [runs, setRuns] = useState<AgentRunRow[]>(DEMO_RUNS);
  const [logs, setLogs] = useState<AuditLogRow[]>(DEMO_AUDIT);

  const loadData = useCallback(async () => {
    if (!isLiveAdmin) return;
    setLoading(true);
    setError("");
    try {
      const [u, r, l] = await Promise.all([
        teacherApi.agentUsage(days),
        teacherApi.agentRuns(25),
        teacherApi.auditLogs({ limit: 30, action: actionFilter || undefined })
      ]);
      setUsage(u as unknown as UsageSummary);
      setRuns(r as unknown as AgentRunRow[]);
      setLogs(l as unknown as AuditLogRow[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载治理与审计数据失败");
    } finally {
      setLoading(false);
    }
  }, [isLiveAdmin, days, actionFilter]);

  useEffect(() => {
    if (!isLiveAdmin) {
      setUsage(days === 30 ? DEMO_USAGE_30D : DEMO_USAGE);
      setLogs(actionFilter ? DEMO_AUDIT.filter((row) => row.action === actionFilter) : DEMO_AUDIT);
      return;
    }
    void loadData();
  }, [isLiveAdmin, days, actionFilter, loadData]);

  const quotaPct = usage.todayQuota.dailyLimit > 0
    ? Math.min(100, Math.round((usage.todayQuota.usedTokens / usage.todayQuota.dailyLimit) * 100))
    : 0;

  return (
    <div className="gov-panel">
      {!isLiveAdmin && (
        <div className="gov-banner" role="status">
          <ShieldAlert size={16} />
          <span>
            {currentUser
              ? "当前为教师身份，正在展示演示预览数据；请使用学校管理员（admin）账号登录真实后台查看本校实时 Token 账单与审计日志。"
              : "当前为本地演示模式，以下为企业级 AI 治理与审计面板预览；连接真实后台并登录管理员账号后将展示实时落库数据。"}
          </span>
        </div>
      )}

      <div className="gov-toolbar">
        <div className="gov-pills">
          <button type="button" className={days === 7 ? "active" : ""} onClick={() => setDays(7)}>近 7 天</button>
          <button type="button" className={days === 30 ? "active" : ""} onClick={() => setDays(30)}>近 30 天</button>
        </div>
        {isLiveAdmin && (
          <button type="button" className="gov-refresh" onClick={() => void loadData()} disabled={loading}>
            <RefreshCw size={14} className={loading ? "spin" : ""} />
            <span>{loading ? "刷新中…" : "刷新实时数据"}</span>
          </button>
        )}
      </div>

      {error && <div className="gov-error">{error}</div>}

      <section className="gov-kpi-grid" aria-label="AI 治理核心指标">
        <article className="gov-kpi-card">
          <header><span>今日学校配额</span><Cpu size={16} /></header>
          <strong>{usage.todayQuota.usedTokens.toLocaleString()} <small>/ {usage.todayQuota.dailyLimit > 0 ? usage.todayQuota.dailyLimit.toLocaleString() : "不限"}</small></strong>
          <div className="gov-bar"><i style={{ width: `${quotaPct}%` }} /></div>
          <p>{usage.todayQuota.dailyLimit > 0 ? `今日已用 ${quotaPct}%，剩余 ${(usage.todayQuota.remainingTokens ?? 0).toLocaleString()} Token` : "当前学校未设置日配额上限"}</p>
        </article>

        <article className="gov-kpi-card">
          <header><span>近 {usage.windowDays} 天调用量</span><Activity size={16} /></header>
          <strong>{usage.totalRuns} <small>次推演</small></strong>
          <p>大模型 {usage.llmRuns} · 本地兜底 {usage.localRuns} · 配额降级 {usage.quotaFallbackRuns}</p>
        </article>

        <article className="gov-kpi-card">
          <header><span>Token 与工具调用</span><Cpu size={16} /></header>
          <strong>{usage.totalTokens.toLocaleString()} <small>Tokens</small></strong>
          <p>工具调用 {usage.totalToolCalls} 次 · 平均耗时 {usage.avgLatencyMs} ms</p>
        </article>

        <article className="gov-kpi-card">
          <header><span>内容安全拦截</span><ShieldCheck size={16} /></header>
          <strong>{usage.safetyBlockedRuns} <small>次拦截</small></strong>
          <p>未成年人高危输入前置拦截 + 隐私脱敏已启用</p>
        </article>
      </section>

      <section className="gov-card">
        <header className="gov-card-head">
          <div>
            <span>AGENT RUN TRACE · 最近运行轨迹</span>
            <h2>后端 Agent 调用与工具执行记录</h2>
          </div>
          <div className="gov-persona-chips">
            {Object.entries(usage.byPersona).map(([key, stat]) => (
              <span key={key}>{PERSONA_LABELS[key] ?? key}：{stat.runs} 次 / {stat.totalTokens.toLocaleString()} tok</span>
            ))}
          </div>
        </header>
        <div className="gov-table-wrap">
          <table className="gov-table">
            <thead>
              <tr><th>时间</th><th>角色</th><th>实验模块</th><th>模式</th><th>模型</th><th>Token</th><th>工具</th><th>脱敏</th><th>耗时</th></tr>
            </thead>
            <tbody>
              {runs.length === 0 ? (
                <tr><td colSpan={9} className="gov-empty">暂无 Agent 运行轨迹记录</td></tr>
              ) : runs.map((row) => (
                <tr key={row.id}>
                  <td>{fmtTime(row.createdAt)}</td>
                  <td>{PERSONA_LABELS[row.persona] ?? row.persona}</td>
                  <td><code>{row.experimentId ?? "—"}</code></td>
                  <td><b className={`gov-badge mode-${row.mode}`}>{MODE_LABELS[row.mode] ?? row.mode}</b></td>
                  <td><code>{row.model}</code></td>
                  <td>{row.usage.totalTokens.toLocaleString()}</td>
                  <td>{row.toolCallCount} 次</td>
                  <td>{row.piiRedacted ? "已脱敏" : "—"}</td>
                  <td>{row.latencyMs} ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="gov-card">
        <header className="gov-card-head">
          <div>
            <span>SECURITY AUDIT LOGS · 合规审计日志</span>
            <h2>关键鉴权与安全事件留痕</h2>
          </div>
          <select aria-label="按审计事件筛选" value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
            <option value="">全部审计事件</option>
            {Object.entries(ACTION_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </header>
        <div className="gov-table-wrap">
          <table className="gov-table">
            <thead>
              <tr><th>时间</th><th>事件类型</th><th>身份</th><th>目标</th><th>来源 IP</th><th>附加详情</th></tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr><td colSpan={6} className="gov-empty">暂无审计日志记录</td></tr>
              ) : logs.map((row) => (
                <tr key={row.id}>
                  <td>{fmtTime(row.createdAt)}</td>
                  <td><b className={`gov-badge audit-${row.action.replaceAll(".", "-")}`}>{ACTION_LABELS[row.action] ?? row.action}</b></td>
                  <td>{row.actorRole ?? "—"}</td>
                  <td><code>{row.targetId ?? row.targetType ?? "—"}</code></td>
                  <td><code>{row.ip ?? "—"}</code></td>
                  <td><code>{Object.keys(row.metadata ?? {}).length ? JSON.stringify(row.metadata) : "—"}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
