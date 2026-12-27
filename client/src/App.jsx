import React, { useEffect, useState } from "react";
import {
  Sparkles,
  Plus,
  CheckCircle2,
  AlertCircle,
  Send,
  ShieldCheck,
  TrendingUp,
  Download,
  Trash2,
  BarChart3,
  Layers,
  Database,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import ConfidenceBar from "./components/ConfidenceBar";
import ValidationView from "./components/ValidationView";

const EXAMPLE_GOALS = [
  "We are launching a sunscreen for college students and we have ₹10 lakh.",
  "Launch a budget hostel skincare routine with ₹6,00,000 focusing on tutorials.",
  "Promote a fitness recovery drink to gym creators with ₹8 lakh.",
];

const QUICK_PUSHBACKS = [
  "Cut the budget to ₹6,00,000",
  "Focus on tutorial videos",
  "Prefer rising micro creators",
];

const ALLOC_COLORS = [
  "bg-indigo-500",
  "bg-violet-500",
  "bg-emerald-500",
  "bg-sky-500",
  "bg-amber-500",
  "bg-pink-500",
  "bg-teal-500",
];

export default function App() {
  const [view, setView] = useState("workspace"); // 'workspace' | 'validation'
  const [health, setHealth] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [activeCampaign, setActiveCampaign] = useState(null);
  const [selectedRevisionIdx, setSelectedRevisionIdx] = useState(null);

  const [goalInput, setGoalInput] = useState(EXAMPLE_GOALS[0]);
  const [pushbackInput, setPushbackInput] = useState("");
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  const [validation, setValidation] = useState(null);
  const [valLoading, setValLoading] = useState(false);

  async function fetchInitial() {
    try {
      const [hRes, cRes] = await Promise.all([fetch("/api/health"), fetch("/api/campaigns")]);
      if (hRes.ok) setHealth(await hRes.json());
      if (cRes.ok) {
        const list = await cRes.json();
        setCampaigns(list);
        if (list.length > 0) {
          setActiveCampaign(list[0]);
          setSelectedRevisionIdx(null);
        }
      }
    } catch {
      setError("Unable to reach Express gateway on port 5000.");
    }
  }

  useEffect(() => {
    fetchInitial();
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
    const res = await fetch(`/api/campaigns/${activeCampaign._id}/approve`, {
      method: "POST",
    });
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
    const headers = [
      "creator_id",
      "tier",
      "followers",
      "topic",
      "format",
      "simulated_price_inr",
      "pred_low_views",
      "pred_median_views",
      "pred_high_views",
      "trust_score",
      "trend_growth_pct",
    ];
    const rows = plan.recommendations.map((r) =>
      [
        r.creator_id,
        r.tier,
        r.followers,
        r.topic,
        r.format,
        r.simulated_price_inr,
        r.pred_low,
        r.pred_median,
        r.pred_high,
        r.trust_score,
        r.trend_growth_pct,
      ].join(",")
    );
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "spend-it-right-plan.csv";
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
      {/* LEFT SIDEBAR */}
      <aside className="w-full lg:w-72 shrink-0 border-b lg:border-b-0 lg:border-r border-zinc-800/80 bg-[#0d0d12] flex flex-col justify-between p-4 gap-6">
        <div className="space-y-5">
          {/* Brand */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-sm font-bold text-white leading-tight">Spend It Right</div>
                <div className="text-[11px] text-zinc-400">ENCODE × Live2.ai</div>
              </div>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-medium">
              MERN+ML
            </span>
          </div>

          {/* Primary Nav */}
          <div className="space-y-1">
            <button
              onClick={() => {
                setActiveCampaign(null);
                setView("workspace");
              }}
              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> New Campaign Plan
            </button>
            <button
              onClick={() => switchView("workspace")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
                view === "workspace"
                  ? "bg-zinc-800/90 text-white"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
              }`}
            >
              <Layers className="w-4 h-4 text-indigo-400" /> Co-Pilot Workspace
            </button>
            <button
              onClick={() => switchView("validation")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
                view === "validation"
                  ? "bg-zinc-800/90 text-white"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
              }`}
            >
              <BarChart3 className="w-4 h-4 text-emerald-400" /> Validation &amp; Proof (4 Checks)
            </button>
          </div>

          {/* Saved Campaigns */}
          <div className="space-y-2">
            <div className="px-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Saved Campaigns ({campaigns.length})
            </div>
            <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
              {campaigns.length === 0 ? (
                <div className="px-2 py-3 text-xs text-zinc-500">
                  No campaigns saved yet. Start one on the right.
                </div>
              ) : (
                campaigns.map((c) => (
                  <div
                    key={c._id}
                    onClick={() => {
                      setActiveCampaign(c);
                      setSelectedRevisionIdx(null);
                      setView("workspace");
                    }}
                    className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left cursor-pointer transition ${
                      activeCampaign?._id === c._id && view === "workspace"
                        ? "bg-zinc-800/80 border-zinc-700 text-white"
                        : "bg-transparent border-transparent hover:bg-zinc-800/40 text-zinc-400"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate text-zinc-200">{c.title}</div>
                      <div className="flex items-center gap-2 mt-0.5 text-[10px]">
                        <span
                          className={
                            c.status === "approved" ? "text-emerald-400" : "text-amber-400"
                          }
                        >
                          {c.status === "approved" ? "● Approved" : "○ Draft"}
                        </span>
                        <span className="text-zinc-500">
                          v{c.revisions?.length || 1}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={(e) => handleDelete(c._id, e)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-zinc-500 hover:text-rose-400 transition"
                      title="Delete campaign"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Live Stack Health Footer */}
        <div className="rounded-xl bg-zinc-900/70 border border-zinc-800/80 p-3 space-y-1.5 text-[11px] text-zinc-400">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-indigo-400" /> Store
            </span>
            <span className="text-zinc-200 font-medium">
              {health?.database === "mongodb" ? "MongoDB" : "Local JSON Store"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Python ML Engine</span>
            <span
              className={
                health?.python_ml === "connected" ? "text-emerald-400 font-medium" : "text-rose-400"
              }
            >
              {health?.python_ml === "connected"
                ? `${health.ml_details?.creators?.toLocaleString()} creators`
                : "Offline"}
            </span>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 min-w-0 p-4 md:p-6 lg:p-8 overflow-y-auto">
        {error && (
          <div className="mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        {view === "validation" ? (
          <ValidationView validation={validation} loading={valLoading} />
        ) : !activeCampaign ? (
          /* ONBOARDING / NEW CAMPAIGN HERO */
          <div className="max-w-3xl mx-auto py-12 space-y-8">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-300 bg-indigo-500/10 border border-indigo-500/25 px-3 py-1 rounded-full">
                <Sparkles className="w-3.5 h-3.5" /> Trained on 199,000 Real TikTok Day-7 Outcomes
              </span>
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
                Describe your campaign goal. <br />
                <span className="text-zinc-400">Your AI co-pilot plans the spend.</span>
              </h1>
              <p className="text-sm text-zinc-400 max-w-2xl">
                No creator search bars or filter spreadsheets. Three specialist agents—
                <strong className="text-zinc-200">Trend Scout</strong>,{" "}
                <strong className="text-zinc-200">Influencer Intel</strong>, and{" "}
                <strong className="text-zinc-200">Campaign Auditor</strong>—recommend who to back,
                how much to spend, and what 80% confidence range to expect.
              </p>
            </div>

            <div className="rounded-2xl bg-[#111116] border border-zinc-800 p-5 space-y-4 shadow-2xl">
              <textarea
                rows={3}
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                placeholder="e.g., We are launching a sunscreen for college students and we have ₹10 lakh."
                className="w-full bg-zinc-950/80 border border-zinc-800 rounded-xl p-4 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500 resize-none"
              />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {EXAMPLE_GOALS.map((ex, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setGoalInput(ex);
                        handleCreateCampaign(ex);
                      }}
                      className="text-[11px] px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition cursor-pointer"
                    >
                      Try example {idx + 1}
                    </button>
                  ))}
                </div>
                <button
                  disabled={creating}
                  onClick={() => handleCreateCampaign()}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold transition cursor-pointer shrink-0"
                >
                  {creating ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" /> Running 3 Agents...
                    </>
                  ) : (
                    <>
                      Generate Spending Plan <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ACTIVE TWO-COLUMN CO-PILOT WORKSPACE */
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* LEFT 8 COLS: UNIFIED SPENDING PLAN */}
            <div className="xl:col-span-8 space-y-5">
              {/* Plan Top Header */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl font-bold text-white">{activeCampaign.title}</h1>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        activeCampaign.status === "approved"
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                          : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                      }`}
                    >
                      {activeCampaign.status === "approved" ? "Approved & Locked" : "Draft Plan"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">{activeCampaign.goal_text}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Revision pills */}
                  {activeCampaign.revisions?.length > 1 && (
                    <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded-lg p-1 text-xs">
                      {activeCampaign.revisions.map((rev, i) => {
                        const isLatest =
                          selectedRevisionIdx === null && i === activeCampaign.revisions.length - 1;
                        const isSelected = selectedRevisionIdx === i || isLatest;
                        return (
                          <button
                            key={rev.version}
                            onClick={() =>
                              setSelectedRevisionIdx(
                                i === activeCampaign.revisions.length - 1 ? null : i
                              )
                            }
                            className={`px-2 py-1 rounded-md font-medium cursor-pointer ${
                              isSelected
                                ? "bg-indigo-600 text-white"
                                : "text-zinc-400 hover:text-white"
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
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-200 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Export CSV
                  </button>

                  {activeCampaign.status !== "approved" && (
                    <button
                      onClick={handleApprove}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Lock Plan
                    </button>
                  )}
                </div>
              </div>

              {/* Clarifying Question Banner if goal was ambiguous */}
              {displayedPlan?.parsed_goal?.clarifying_question && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs text-amber-200">
                  {displayedPlan.parsed_goal.clarifying_question}
                </div>
              )}

              {/* KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl bg-[#111116] border border-zinc-800/90 p-4">
                  <div className="text-[11px] text-zinc-400">Simulated Spend</div>
                  <div className="text-xl font-bold text-white mt-1 tabular-nums">
                    ₹{summary.allocated_inr.toLocaleString("en-IN")}
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-0.5 tabular-nums">
                    of ₹{summary.budget_inr.toLocaleString("en-IN")} budget
                  </div>
                </div>
                <div className="rounded-2xl bg-[#111116] border border-zinc-800/90 p-4">
                  <div className="text-[11px] text-zinc-400">Creators Backed</div>
                  <div className="text-xl font-bold text-white mt-1 tabular-nums">
                    {summary.creators_backed}
                  </div>
                  <div className="text-[11px] text-emerald-400 mt-0.5 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> All Auditor-verified
                  </div>
                </div>
                <div className="rounded-2xl bg-[#111116] border border-zinc-800/90 p-4">
                  <div className="text-[11px] text-zinc-400">Expected Day-7 Views</div>
                  <div className="text-xl font-bold text-indigo-300 mt-1 tabular-nums">
                    {summary.expected_views_median.toLocaleString("en-IN")}
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-0.5 tabular-nums">
                    80% CI: {summary.expected_views_low.toLocaleString("en-IN")}–
                    {summary.expected_views_high.toLocaleString("en-IN")}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#111116] border border-zinc-800/90 p-4">
                  <div className="text-[11px] text-zinc-400">Est. Cost / 1K Views</div>
                  <div className="text-xl font-bold text-white mt-1 tabular-nums">
                    ₹
                    {Math.round(
                      (summary.allocated_inr / Math.max(1, summary.expected_views_median)) * 1000
                    ).toLocaleString("en-IN")}
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">
                    Niches: {displayedPlan.parsed_goal.inferred_subtopics.slice(0, 3).join(", ")}
                  </div>
                </div>
              </div>

              {/* Proportional Budget Allocation Strip */}
              <div className="rounded-2xl bg-[#111116] border border-zinc-800/90 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-300">Budget Allocation Split</span>
                  <span className="text-zinc-500 tabular-nums">
                    Remaining buffer: ₹{summary.remaining_inr.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-zinc-900 overflow-hidden flex gap-0.5">
                  {displayedPlan.recommendations.map((c, idx) => (
                    <div
                      key={c.creator_id}
                      title={`${c.creator_id}: ₹${c.simulated_price_inr.toLocaleString("en-IN")}`}
                      className={`${ALLOC_COLORS[idx % ALLOC_COLORS.length]} h-full transition-all`}
                      style={{
                        width: `${(c.simulated_price_inr / Math.max(1, summary.budget_inr)) * 100}%`,
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Recommended Creators */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white">
                    Recommended Creators ({displayedPlan.recommendations.length})
                  </h2>
                  <span className="text-[11px] text-zinc-500">
                    Confidence intervals from trained Quantile GBR + CQR
                  </span>
                </div>

                {displayedPlan.recommendations.map((c, idx) => (
                  <div
                    key={c.creator_id}
                    className="rounded-2xl bg-[#111116] border border-zinc-800/90 hover:border-zinc-700 transition p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            ALLOC_COLORS[idx % ALLOC_COLORS.length]
                          }`}
                        />
                        <span className="text-sm font-bold text-white">{c.creator_id}</span>
                        <span className="px-2 py-0.5 rounded-md text-[11px] bg-zinc-800 text-zinc-300 uppercase font-medium">
                          {c.tier} · {(c.followers / 1000).toFixed(1)}k followers
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[11px] bg-indigo-500/15 text-indigo-300 font-medium">
                          {c.topic.replace(/_/g, " ")}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] bg-emerald-500/10 text-emerald-300">
                          <TrendingUp className="w-3 h-3" /> {c.trend_growth_pct >= 0 ? "+" : ""}
                          {c.trend_growth_pct}%/wk
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[11px] bg-emerald-500/10 text-emerald-300">
                          Trust {c.trust_score}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-white tabular-nums">
                          ₹{c.simulated_price_inr.toLocaleString("en-IN")}{" "}
                          <span className="text-[11px] text-zinc-500 font-normal">(sim)</span>
                        </span>
                        <button
                          disabled={updating}
                          onClick={() => handlePushback(`Remove ${c.creator_id}`)}
                          className="text-xs text-zinc-400 hover:text-rose-300 underline cursor-pointer"
                        >
                          Swap out
                        </button>
                      </div>
                    </div>

                    <ConfidenceBar
                      low={c.pred_low}
                      median={c.pred_median}
                      high={c.pred_high}
                      maxScale={maxViewScale}
                    />

                    <p className="text-xs text-zinc-300 leading-relaxed">{c.reason}</p>
                  </div>
                ))}
              </div>

              {/* Trade-offs & Agent Disagreements + Risks */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-[#111116] border border-zinc-800/90 p-4 space-y-3">
                  <h3 className="text-sm font-semibold text-white">
                    Trade-offs &amp; Agent Disagreements
                  </h3>
                  <div className="space-y-2.5">
                    {displayedPlan.trade_offs_and_skipped.map((c) => (
                      <div
                        key={c.creator_id}
                        className={`rounded-xl p-3 bg-zinc-900/70 border-l-2 space-y-1.5 ${
                          c.audit_status === "flagged" ? "border-rose-500" : "border-zinc-600"
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-zinc-200">
                            {c.creator_id}{" "}
                            <span className="text-zinc-500 font-normal">
                              ({c.tier} · ₹{c.simulated_price_inr.toLocaleString("en-IN")})
                            </span>
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              c.audit_status === "flagged"
                                ? "bg-rose-500/20 text-rose-300"
                                : "bg-zinc-800 text-zinc-400"
                            }`}
                          >
                            {c.audit_status}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 leading-relaxed">{c.skip_reason}</p>
                        <button
                          disabled={updating}
                          onClick={() => handlePushback(`Why not ${c.creator_id}?`)}
                          className="text-[11px] text-indigo-300 hover:underline cursor-pointer"
                        >
                          Ask Co-Pilot: Why not {c.creator_id}?
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl bg-[#111116] border border-zinc-800/90 p-4 space-y-3">
                  <h3 className="text-sm font-semibold text-amber-300">What Could Prove This Wrong</h3>
                  <ul className="space-y-2 text-xs text-zinc-300 list-disc pl-4">
                    {displayedPlan.what_could_prove_it_wrong.map((r, i) => (
                      <li key={i} className="leading-relaxed">
                        {r}
                      </li>
                    ))}
                  </ul>
                  <div className="pt-3 border-t border-zinc-800/80 text-[11px] text-zinc-500 space-y-1">
                    <div>
                      <strong className="text-zinc-400">Real Data:</strong> {summary.data_source}
                    </div>
                    <div>
                      <strong className="text-zinc-400">Simulated:</strong> {summary.simulated_label}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT 4 COLS: COLLEAGUE CO-PILOT THREAD */}
            <div className="xl:col-span-4 xl:sticky xl:top-6 rounded-2xl bg-[#111116] border border-zinc-800/90 flex flex-col h-[calc(100vh-4rem)] max-h-[780px]">
              <div className="p-4 border-b border-zinc-800/80 flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-white">Co-Pilot Reasoning Thread</div>
                  <div className="text-[11px] text-zinc-400">
                    Question picks, challenge exclusions, or change budget
                  </div>
                </div>
              </div>

              {/* Message History */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {activeCampaign.messages?.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col ${
                      m.role === "manager" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        m.role === "manager"
                          ? "bg-indigo-600 text-white"
                          : "bg-zinc-900 border border-zinc-800 text-zinc-200"
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                ))}
                {updating && (
                  <div className="text-xs text-zinc-400 flex items-center gap-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-400" /> Re-running
                    3 agents...
                  </div>
                )}
              </div>

              {/* Quick Pushbacks + Input */}
              <div className="p-3 border-t border-zinc-800/80 space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PUSHBACKS.map((q) => (
                    <button
                      key={q}
                      disabled={updating}
                      onClick={() => handlePushback(q)}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 cursor-pointer transition"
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
                    placeholder="Cut budget to ₹6,00,000 or Why not..."
                    className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={updating || !pushbackInput.trim()}
                    className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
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
