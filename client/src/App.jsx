import React, { useEffect, useState } from "react";
import {
  Sparkles,
  Plus,
  CheckCircle2,
  AlertCircle,
  Send,
  Download,
  Trash2,
  BarChart3,
  Layers,
  ArrowRight,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import ConfidenceBar from "./components/ConfidenceBar";
import ValidationView from "./components/ValidationView";

const EXAMPLES = [
  { label: "Sunscreen · ₹10L", goal: "We are launching a sunscreen for college students and we have ₹10 lakh." },
  { label: "Skincare Tutorials · ₹6L", goal: "Launch a budget hostel skincare routine with ₹6,00,000 focusing on tutorials." },
  { label: "Fitness · ₹8L", goal: "Promote a fitness recovery drink to gym creators with ₹8 lakh." },
];

const QUICK_PUSHBACKS = ["Cut to ₹6,00,000", "Tutorials only", "Micro creators"];

const ALLOC_COLORS = [
  "bg-indigo-500",
  "bg-violet-500",
  "bg-emerald-500",
  "bg-sky-500",
  "bg-amber-500",
  "bg-pink-500",
  "bg-teal-500",
];

const fmtViews = (n) => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return `${n}`;
};

export default function App() {
  const [view, setView] = useState("workspace");
  const [health, setHealth] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [activeCampaign, setActiveCampaign] = useState(null);
  const [selectedRevisionIdx, setSelectedRevisionIdx] = useState(null);
  const [expandedCreator, setExpandedCreator] = useState(null);
  const [showRisks, setShowRisks] = useState(false);

  const [goalInput, setGoalInput] = useState(EXAMPLES[0].goal);
  const [pushbackInput, setPushbackInput] = useState("");
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  const [validation, setValidation] = useState(null);
  const [valLoading, setValLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [hRes, cRes] = await Promise.all([fetch("/api/health"), fetch("/api/campaigns")]);
        if (hRes.ok) setHealth(await hRes.json());
        if (cRes.ok) {
          const list = await cRes.json();
          setCampaigns(list);
          if (list.length > 0) setActiveCampaign(list[0]);
        }
      } catch {
        setError("Gateway offline on port 5000.");
      }
    })();
  }, []);

  async function loadValidation() {
    if (validation) return;
    setValLoading(true);
    try {
      const res = await fetch("/api/validation");
      if (res.ok) setValidation(await res.json());
    } finally {
      setValLoading(false);
    }
  }

  function switchView(next) {
    setView(next);
    if (next === "validation") loadValidation();
  }

  async function handleCreateCampaign(customGoal) {
    const goal = (customGoal ?? goalInput).trim();
    if (!goal) return;
    setCreating(true);
    setError("");
    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate plan");
      setCampaigns((prev) => [data, ...prev]);
      setActiveCampaign(data);
      setSelectedRevisionIdx(null);
      setView("workspace");
    } catch (e) {
      setError(e.message);
    } finally {
      setCreating(false);
    }
  }

  async function handlePushback(customMsg) {
    const msg = (customMsg ?? pushbackInput).trim();
    if (!msg || !activeCampaign) return;
    setUpdating(true);
    setError("");
    try {
      const res = await fetch(`/api/campaigns/${activeCampaign._id}/pushback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Pushback failed");
      setActiveCampaign(data.campaign);
      setSelectedRevisionIdx(null);
      setCampaigns((prev) =>
        prev.map((c) => (c._id === data.campaign._id ? data.campaign : c))
      );
      if (!customMsg) setPushbackInput("");
    } catch (e) {
      setError(e.message);
    } finally {
      setUpdating(false);
    }
  }

  async function handleApprove() {
    if (!activeCampaign) return;
    const res = await fetch(`/api/campaigns/${activeCampaign._id}/approve`, { method: "POST" });
    if (res.ok) {
      const updated = await res.json();
      setActiveCampaign(updated);
      setCampaigns((prev) => prev.map((c) => (c._id === updated._id ? updated : c)));
    }
  }

  async function handleDelete(id, e) {
    e.stopPropagation();
    await fetch(`/api/campaigns/${id}`, { method: "DELETE" });
    const next = campaigns.filter((c) => c._id !== id);
    setCampaigns(next);
    if (activeCampaign?._id === id) {
      setActiveCampaign(next[0] || null);
      setSelectedRevisionIdx(null);
    }
  }

  function exportCsv(plan) {
    const headers = ["creator_id", "tier", "topic", "simulated_price_inr", "pred_low", "pred_median", "pred_high", "trust_score"];
    const rows = plan.recommendations.map((r) =>
      [r.creator_id, r.tier, r.topic, r.simulated_price_inr, r.pred_low, r.pred_median, r.pred_high, r.trust_score].join(",")
    );
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "campaign-plan.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const displayedPlan =
    activeCampaign &&
    selectedRevisionIdx !== null &&
    activeCampaign.revisions?.[selectedRevisionIdx]
      ? activeCampaign.revisions[selectedRevisionIdx].plan
      : activeCampaign?.current_plan;

  const summary = displayedPlan?.summary;
  const maxViewScale = displayedPlan?.recommendations?.length
    ? Math.max(...displayedPlan.recommendations.map((r) => r.pred_high), 500_000)
    : 2_000_000;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#09090b] text-zinc-100">
      {/* SIDEBAR */}
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-zinc-800/80 bg-[#0d0d12] flex flex-col justify-between p-4 gap-5">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white leading-none">Spend It Right</div>
              <div className="text-[10px] text-zinc-500 mt-1">Live2.ai × ENCODE</div>
            </div>
          </div>

          <div className="space-y-1">
            <button
              onClick={() => {
                setActiveCampaign(null);
                setView("workspace");
              }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New Plan
            </button>
            <button
              onClick={() => switchView("workspace")}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs transition cursor-pointer ${
                view === "workspace" ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-indigo-400" /> Co-Pilot
            </button>
            <button
              onClick={() => switchView("validation")}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs transition cursor-pointer ${
                view === "validation" ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 text-emerald-400" /> Validation
            </button>
          </div>

          {campaigns.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-zinc-800/70">
              <div className="px-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                Campaigns
              </div>
              <div className="space-y-1 max-h-60 overflow-y-auto">
                {campaigns.map((c) => (
                  <div
                    key={c._id}
                    onClick={() => {
                      setActiveCampaign(c);
                      setSelectedRevisionIdx(null);
                      setView("workspace");
                    }}
                    className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg cursor-pointer text-xs ${
                      activeCampaign?._id === c._id && view === "workspace"
                        ? "bg-zinc-800/90 text-white"
                        : "text-zinc-400 hover:bg-zinc-800/40"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">{c.title}</div>
                      <div className="text-[10px] text-zinc-500">
                        {c.status === "approved" ? "● Approved" : `v${c.revisions?.length || 1}`}
                      </div>
                    </div>
                    <button
                      onClick={(e) => handleDelete(c._id, e)}
                      className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between text-[11px] text-zinc-500 px-1 pt-3 border-t border-zinc-800/70">
          <span className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${health?.python_ml === "connected" ? "bg-emerald-400" : "bg-rose-400"}`} />
            1,607 creators
          </span>
          <span>{health?.database === "mongodb" ? "MongoDB" : "Local DB"}</span>
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 min-w-0 p-4 md:p-6 overflow-y-auto">
        {error && (
          <div className="mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-3.5 h-3.5" /> {error}
          </div>
        )}

        {view === "validation" ? (
          <ValidationView validation={validation} loading={valLoading} />
        ) : !activeCampaign ? (
          <div className="max-w-2xl mx-auto py-16 space-y-6">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold tracking-tight text-white">
                Plan your creator campaign.
              </h1>
              <p className="text-sm text-zinc-400">
                Describe your goal and budget. No search forms or spreadsheets.
              </p>
            </div>

            <div className="rounded-2xl bg-[#111116] border border-zinc-800 p-4 space-y-3">
              <textarea
                rows={2}
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                placeholder="e.g., Launching a sunscreen for college students with ₹10 lakh..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500 resize-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {EXAMPLES.map((ex) => (
                    <button
                      key={ex.label}
                      onClick={() => {
                        setGoalInput(ex.goal);
                        handleCreateCampaign(ex.goal);
                      }}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 cursor-pointer"
                    >
                      {ex.label}
                    </button>
                  ))}
                </div>
                <button
                  disabled={creating}
                  onClick={() => handleCreateCampaign()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  {creating ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Planning...
                    </>
                  ) : (
                    <>
                      Build Plan <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* LEFT 8 COLS */}
            <div className="xl:col-span-8 space-y-4">
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-lg font-semibold text-white">{activeCampaign.title}</h1>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                        activeCampaign.status === "approved"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {activeCampaign.status === "approved" ? "Approved" : "Draft"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {activeCampaign.revisions?.length > 1 && (
                    <div className="flex gap-1 bg-zinc-900 border border-zinc-800 rounded-lg p-0.5 text-[11px]">
                      {activeCampaign.revisions.map((rev, i) => {
                        const active =
                          selectedRevisionIdx === i ||
                          (selectedRevisionIdx === null && i === activeCampaign.revisions.length - 1);
                        return (
                          <button
                            key={rev.version}
                            onClick={() =>
                              setSelectedRevisionIdx(
                                i === activeCampaign.revisions.length - 1 ? null : i
                              )
                            }
                            className={`px-2 py-1 rounded-md cursor-pointer ${
                              active ? "bg-indigo-600 text-white" : "text-zinc-400"
                            }`}
                          >
                            v{rev.version}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <button
                    onClick={() => exportCsv(displayedPlan)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-300 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> CSV
                  </button>

                  {activeCampaign.status !== "approved" && (
                    <button
                      onClick={handleApprove}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </button>
                  )}
                </div>
              </div>

              {/* Clarifying Banner */}
              {displayedPlan?.parsed_goal?.clarifying_question && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-3.5 py-2.5 text-xs text-amber-200">
                  {displayedPlan.parsed_goal.clarifying_question}
                </div>
              )}

              {/* Compact 4 KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl bg-[#111116] border border-zinc-800/80 p-3.5">
                  <div className="text-[11px] text-zinc-500">Spend (Sim)</div>
                  <div className="text-lg font-bold text-white tabular-nums mt-0.5">
                    ₹{summary.allocated_inr.toLocaleString("en-IN")}
                  </div>
                </div>
                <div className="rounded-xl bg-[#111116] border border-zinc-800/80 p-3.5">
                  <div className="text-[11px] text-zinc-500">Creators</div>
                  <div className="text-lg font-bold text-white tabular-nums mt-0.5">
                    {summary.creators_backed} verified
                  </div>
                </div>
                <div className="rounded-xl bg-[#111116] border border-zinc-800/80 p-3.5">
                  <div className="text-[11px] text-zinc-500">Expected Views</div>
                  <div className="text-lg font-bold text-indigo-300 tabular-nums mt-0.5">
                    {fmtViews(summary.expected_views_median)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#111116] border border-zinc-800/80 p-3.5">
                  <div className="text-[11px] text-zinc-500">80% Range</div>
                  <div className="text-sm font-semibold text-zinc-200 tabular-nums mt-1">
                    {fmtViews(summary.expected_views_low)} – {fmtViews(summary.expected_views_high)}
                  </div>
                </div>
              </div>

              {/* Budget Bar */}
              <div className="h-2 w-full rounded-full bg-zinc-900 overflow-hidden flex gap-0.5">
                {displayedPlan.recommendations.map((c, idx) => (
                  <div
                    key={c.creator_id}
                    title={`${c.creator_id}: ₹${c.simulated_price_inr.toLocaleString("en-IN")}`}
                    className={`${ALLOC_COLORS[idx % ALLOC_COLORS.length]} h-full`}
                    style={{ width: `${(c.simulated_price_inr / Math.max(1, summary.budget_inr)) * 100}%` }}
                  />
                ))}
              </div>

              {/* Creator Cards */}
              <div className="space-y-2.5">
                {displayedPlan.recommendations.map((c, idx) => {
                  const isOpen = expandedCreator === c.creator_id;
                  return (
                    <div
                      key={c.creator_id}
                      className="rounded-xl bg-[#111116] border border-zinc-800/80 hover:border-zinc-700 p-3.5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs">
                          <span className={`w-2 h-2 rounded-full ${ALLOC_COLORS[idx % ALLOC_COLORS.length]}`} />
                          <span className="font-semibold text-white text-sm">{c.creator_id}</span>
                          <span className="text-zinc-400">{c.tier} · {Math.round(c.followers / 1000)}k</span>
                          <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 text-[11px]">
                            {c.topic.replace(/_/g, " ")}
                          </span>
                          <span className="text-emerald-400 text-[11px]">
                            {c.trend_growth_pct >= 0 ? "+" : ""}{c.trend_growth_pct}%/wk
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-xs">
                          <span className="font-semibold text-white tabular-nums">
                            ₹{c.simulated_price_inr.toLocaleString("en-IN")}
                          </span>
                          <button
                            onClick={() => setExpandedCreator(isOpen ? null : c.creator_id)}
                            className="text-zinc-400 hover:text-white cursor-pointer"
                            title="Details"
                          >
                            {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                          <button
                            disabled={updating}
                            onClick={() => handlePushback(`Remove ${c.creator_id}`)}
                            className="text-zinc-500 hover:text-rose-300 cursor-pointer"
                          >
                            Swap
                          </button>
                        </div>
                      </div>

                      <ConfidenceBar
                        low={c.pred_low}
                        median={c.pred_median}
                        high={c.pred_high}
                        maxScale={maxViewScale}
                      />

                      {isOpen && (
                        <p className="text-xs text-zinc-400 pt-1 border-t border-zinc-800/70">
                          {c.reason}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Compact Trade-offs & Risks */}
              <div className="rounded-xl bg-[#111116] border border-zinc-800/80 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-300">Skipped / Agent Conflicts</span>
                  <button
                    onClick={() => setShowRisks(!showRisks)}
                    className="text-[11px] text-zinc-500 hover:text-amber-300 cursor-pointer"
                  >
                    {showRisks ? "Hide risks" : "What could prove this wrong?"}
                  </button>
                </div>

                {showRisks && (
                  <ul className="text-[11px] text-amber-200/80 list-disc pl-4 space-y-1 pb-2 border-b border-zinc-800/70">
                    {displayedPlan.what_could_prove_it_wrong.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                )}

                <div className="flex flex-wrap gap-2">
                  {displayedPlan.trade_offs_and_skipped.slice(0, 4).map((c) => (
                    <button
                      key={c.creator_id}
                      disabled={updating}
                      onClick={() => handlePushback(`Why not ${c.creator_id}?`)}
                      className={`text-[11px] px-2.5 py-1.5 rounded-lg border cursor-pointer transition ${
                        c.audit_status === "flagged"
                          ? "bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500/20"
                          : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white"
                      }`}
                    >
                      Why not {c.creator_id}? {c.audit_status === "flagged" ? "• Flagged" : ""}
                    </button>
                  ))}
                </div>
              </div>

              <div className="text-[11px] text-zinc-500 flex flex-wrap justify-between gap-2 px-1">
                <span>Real day-7 TikTok data (lingbow/tiktok-video-engagement-200k)</span>
                <span>Prices &amp; budgets simulated in INR</span>
              </div>
            </div>

            {/* RIGHT 4 COLS: CO-PILOT */}
            <div className="xl:col-span-4 xl:sticky xl:top-6 rounded-2xl bg-[#111116] border border-zinc-800/80 flex flex-col h-[calc(100vh-3rem)] max-h-[700px]">
              <div className="px-4 py-3 border-b border-zinc-800/80 text-xs font-semibold text-white">
                Co-Pilot
              </div>

              <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
                {activeCampaign.messages?.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex ${m.role === "manager" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[90%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                        m.role === "manager"
                          ? "bg-indigo-600 text-white"
                          : "bg-zinc-900 border border-zinc-800 text-zinc-300"
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                ))}
                {updating && (
                  <div className="text-xs text-zinc-500 flex items-center gap-1.5">
                    <RefreshCw className="w-3 h-3 animate-spin" /> Updating...
                  </div>
                )}
              </div>

              <div className="p-3 border-t border-zinc-800/80 space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PUSHBACKS.map((q) => (
                    <button
                      key={q}
                      disabled={updating}
                      onClick={() => handlePushback(q)}
                      className="text-[11px] px-2 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handlePushback();
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={pushbackInput}
                    onChange={(e) => setPushbackInput(e.target.value)}
                    placeholder="Cut to ₹6L or Why not Creator_..."
                    className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={updating || !pushbackInput.trim()}
                    className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
