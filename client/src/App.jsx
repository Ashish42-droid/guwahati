import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Info,
  RefreshCw,
  ShieldAlert,
  X,
} from "lucide-react";
import LandingPage from "./components/landing/LandingPage";
import Sidebar from "./components/Sidebar";
import GoalComposer from "./components/GoalComposer";
import BudgetBar from "./components/BudgetBar";
import CreatorCard from "./components/CreatorCard";
import ConflictsPanel from "./components/ConflictsPanel";
import CoPilotPanel from "./components/CoPilotPanel";
import ValidationView from "./components/ValidationView";
import { BudgetBreakdownView, OutreachChecklistCard } from "./components/PlanSubTabs";
import {
  ALLOC_PALETTE,
  exportPlanCsv,
  fmtCampaignTitle,
  fmtInr,
  fmtInrShort,
  fmtRelativeTime,
  fmtTopic,
  fmtViews,
  getCostPer1kViews,
  getSmartQuickPushbacks,
} from "./utils/format";

const EXAMPLES = [
  {
    label: "Sunscreen · ₹10 lakh",
    goal: "We are launching a sunscreen for college students and we have ₹10 lakh.",
  },
  {
    label: "Skincare how-tos · ₹6 lakh",
    goal: "Launch an affordable hostel skincare routine with ₹6,00,000, focusing on tutorials.",
  },
  {
    label: "Fitness · ₹8 lakh",
    goal: "Promote a fitness recovery drink with gym creators for ₹8 lakh.",
  },
];

async function safeJson(res) {
  const raw = await res.text();
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function getInitialView() {
  if (typeof window === "undefined") return "landing";
  const hash = window.location.hash;
  if (hash === "#/copilot") return "workspace";
  if (hash === "#/validation") return "validation";
  return "landing";
}

export default function App() {
  const [view, setView] = useState(getInitialView);
  const [activeTab, setActiveTab] = useState("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [health, setHealth] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [bootLoading, setBootLoading] = useState(true);
  const [activeCampaign, setActiveCampaign] = useState(null);
  const [selectedRevisionIdx, setSelectedRevisionIdx] = useState(null);
  const [expandedCreator, setExpandedCreator] = useState(null);
  const [highlightedCreator, setHighlightedCreator] = useState(null);
  const [showRisks, setShowRisks] = useState(false);
  const [dismissedNotice, setDismissedNotice] = useState(false);

  const [goalInput, setGoalInput] = useState(EXAMPLES[0].goal);
  const [pushbackInput, setPushbackInput] = useState("");
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [approving, setApproving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");

  const [validation, setValidation] = useState(null);
  const [valLoading, setValLoading] = useState(false);
  const [runningLlm, setRunningLlm] = useState(false);
  const [llmError, setLlmError] = useState("");

  async function refreshHealth() {
    try {
      const hRes = await fetch("/api/health");
      if (hRes.ok) {
        const hData = await safeJson(hRes);
        if (hData) setHealth(hData);
        return hData;
      }
    } catch {
      // ignore transient network check failures
    }
    return null;
  }

  useEffect(() => {
    (async () => {
      try {
        const [hRes, cRes, vRes] = await Promise.all([
          fetch("/api/health"),
          fetch("/api/campaigns"),
          fetch("/api/validation"),
        ]);
        if (hRes.ok) {
          const hData = await safeJson(hRes);
          if (hData) setHealth(hData);
        }
        if (cRes.ok) {
          const list = await safeJson(cRes);
          if (Array.isArray(list)) {
            setCampaigns(list);
            if (list.length > 0) setActiveCampaign(list[0]);
          }
        }
        if (vRes.ok) {
          const vData = await safeJson(vRes);
          if (vData) setValidation(vData);
        }
      } catch {
        setError("We could not reach the planner right now. Please make sure the app is running and try again.");
      } finally {
        setBootLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    const onHashChange = () => setView(getInitialView());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  async function loadValidation() {
    refreshHealth();
    if (validation || valLoading) return;
    setValLoading(true);
    setError("");
    try {
      const res = await fetch("/api/validation");
      const data = await safeJson(res);
      if (!res.ok || !data) {
        throw new Error(data?.error || "We could not load test results right now. Please try again shortly.");
      }
      setValidation(data);
    } catch (e) {
      setError(e.message || "Could not load test results.");
    } finally {
      setValLoading(false);
    }
  }

  async function handleRunLlmBaseline() {
    if (runningLlm) return;
    setRunningLlm(true);
    setLlmError("");
    try {
      const res = await fetch("/api/validation/llm-baseline?force=true", { method: "POST" });
      const data = await safeJson(res);
      if (!res.ok || !data) throw new Error(data?.error || "Could not run the AI comparison right now.");
      setValidation(data);
      await refreshHealth();
    } catch (e) {
      setLlmError(e.message || "Could not run the AI comparison right now.");
    } finally {
      setRunningLlm(false);
    }
  }

  function switchView(next) {
    setView(next);
    setError("");
    const nextHash =
      next === "landing" ? "#/" : next === "validation" ? "#/validation" : "#/copilot";
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, "", nextHash);
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  useEffect(() => {
    if (view === "validation") loadValidation();
  }, [view]);

  async function handleCreateCampaign(customGoal) {
    const goal = (customGoal ?? goalInput).trim();
    if (!goal || creating) return;
    setCreating(true);
    setError("");
    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal }),
      });
      const data = await safeJson(res);
      if (!res.ok || !data) {
        throw new Error(
          data?.error || "We could not build your plan right now. Please try again in a moment."
        );
      }
      setCampaigns((prev) => [data, ...prev]);
      setActiveCampaign(data);
      setSelectedRevisionIdx(null);
      setExpandedCreator(null);
      setHighlightedCreator(null);
      setActiveTab("overview");
      setPushbackInput("");
      switchView("workspace");
    } catch (e) {
      if (view === "landing") switchView("workspace");
      setError(e.message);
    } finally {
      setCreating(false);
    }
  }

  async function handlePushback(customMsg) {
    const msg = (customMsg ?? pushbackInput).trim();
    if (!msg || !activeCampaign || updating) return;
    setUpdating(true);
    setError("");
    try {
      const res = await fetch(`/api/campaigns/${activeCampaign._id}/pushback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg }),
      });
      const data = await safeJson(res);
      if (!res.ok || !data) throw new Error(data?.error || "Could not update your plan. Please try again.");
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
    if (!activeCampaign || approving) return;
    setApproving(true);
    setError("");
    try {
      const res = await fetch(`/api/campaigns/${activeCampaign._id}/approve`, { method: "POST" });
      const updated = await safeJson(res);
      if (!res.ok || !updated) throw new Error(updated?.error || "Could not approve this plan. Please try again.");
      setActiveCampaign(updated);
      setCampaigns((prev) => prev.map((c) => (c._id === updated._id ? updated : c)));
    } catch (e) {
      setError(e.message);
    } finally {
      setApproving(false);
    }
  }

  async function handleDelete(id, e) {
    e.stopPropagation();
    if (deletingId) return;
    setDeletingId(id);
    setError("");
    try {
      const res = await fetch(`/api/campaigns/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Could not delete this plan. Please try again.");
      const next = campaigns.filter((c) => c._id !== id);
      setCampaigns(next);
      if (activeCampaign?._id === id) {
        setActiveCampaign(next[0] || null);
        setSelectedRevisionIdx(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  function focusCreatorCard(creatorId) {
    setExpandedCreator(creatorId);
    setHighlightedCreator(creatorId);
    if (activeTab !== "overview" && activeTab !== "creators") {
      setActiveTab("overview");
    }
    setTimeout(() => {
      const el = document.getElementById(`creator-card-${creatorId}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
  }

  if (view === "landing") {
    return (
      <LandingPage
        goalInput={goalInput}
        onChangeGoal={setGoalInput}
        examples={EXAMPLES}
        creating={creating}
        onLaunchGoal={(g) => handleCreateCampaign(g)}
        onOpenWorkspace={() => switchView("workspace")}
        onOpenValidation={() => switchView("validation")}
      />
    );
  }

  const displayedPlan =
    activeCampaign &&
    selectedRevisionIdx !== null &&
    activeCampaign.revisions?.[selectedRevisionIdx]
      ? activeCampaign.revisions[selectedRevisionIdx].plan
      : activeCampaign?.current_plan;

  const summary = displayedPlan?.summary;
  const recommendations = displayedPlan?.recommendations || [];
  const skipped = displayedPlan?.trade_offs_and_skipped || [];
  const flaggedCount = skipped.filter((s) => s.audit_status === "flagged").length;
  const targetSubtopics = displayedPlan?.parsed_goal?.inferred_subtopics || [];
  const maxViewScale = recommendations.length
    ? Math.max(...recommendations.map((r) => r.pred_high), 500_000)
    : 2_000_000;
  const maxRecMedian = recommendations.length
    ? Math.max(...recommendations.map((r) => r.pred_median), 1)
    : 1;
  const overallCpm = summary
    ? getCostPer1kViews(summary.allocated_inr, summary.expected_views_median)
    : null;
  const cpmValues = recommendations
    .map((r) => r.cpm_est_inr || getCostPer1kViews(r.simulated_price_inr, r.pred_median))
    .filter((v) => typeof v === "number" && Number.isFinite(v))
    .sort((a, b) => a - b);
  const medianCpm = cpmValues.length ? cpmValues[Math.floor(cpmValues.length / 2)] : overallCpm;

  const leftPct = summary?.budget_inr
    ? ((summary.remaining_inr / Math.max(1, summary.budget_inr)) * 100).toFixed(1)
    : null;

  const quickPushbacks = getSmartQuickPushbacks(summary?.budget_inr || 0);
  const lastUpdatedText = fmtRelativeTime(activeCampaign?.updatedAt || activeCampaign?.createdAt);

  // Mini range bar coordinates inside KPI card 4
  const rangeBarPos = (() => {
    if (!summary || !summary.expected_views_high) return { left: 10, width: 60, mid: 40 };
    const lmin = Math.log10(Math.max(100, summary.expected_views_low * 0.6));
    const lmax = Math.log10(Math.max(1000, summary.expected_views_high * 1.1));
    const toPct = (v) =>
      Math.min(94, Math.max(4, ((Math.log10(Math.max(100, v)) - lmin) / Math.max(0.2, lmax - lmin)) * 100));
    const l = toPct(summary.expected_views_low);
    const m = toPct(summary.expected_views_median);
    const h = Math.max(l + 8, toPct(summary.expected_views_high));
    return { left: l, width: h - l, mid: m };
  })();

  const subTabs = [
    { id: "overview", label: "Plan Overview" },
    { id: "creators", label: `Creators (${recommendations.length})` },
    { id: "budget", label: "Budget Breakdown" },
    { id: "risks", label: `Risks & Skipped${skipped.length ? ` (${skipped.length})` : ""}` },
  ];

  const accuracyPct = validation?.check_3_confidence_calibration?.actual_coverage_pct;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row arch-grid text-[#1d2130]">
      <Sidebar
        view={view}
        onSwitchView={switchView}
        campaigns={campaigns}
        activeCampaignId={activeCampaign?._id}
        onSelectCampaign={(c) => {
          setActiveCampaign(c);
          setSelectedRevisionIdx(null);
          setExpandedCreator(null);
          setActiveTab("overview");
          switchView("workspace");
        }}
        onNewPlan={() => {
          setActiveCampaign(null);
          setSelectedRevisionIdx(null);
          setActiveTab("overview");
          switchView("workspace");
        }}
        onDeleteCampaign={handleDelete}
        deletingId={deletingId}
        health={health}
        accuracyPct={accuracyPct}
        mobileOpen={mobileMenuOpen}
        onToggleMobile={() => setMobileMenuOpen((v) => !v)}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:px-8 lg:py-6 overflow-x-clip">
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-2xl bg-[#f8e3e5] border border-[#ae3443]/30 px-4 py-3 text-xs text-[#ae3443] flex items-center justify-between gap-2 shadow-[var(--shadow-pop)]"
          >
            <div className="flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Close message"
              className="p-1 rounded-md hover:bg-[#ae3443]/15 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {view === "validation" ? (
          <ValidationView
            validation={validation}
            loading={valLoading}
            error={error}
            onRetry={loadValidation}
            geminiConfigured={Boolean(health?.ml_details?.gemini_configured)}
            runningLlm={runningLlm}
            llmError={llmError}
            onRunLlmBaseline={handleRunLlmBaseline}
            onRefreshHealth={refreshHealth}
          />
        ) : bootLoading && !activeCampaign ? (
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-6 animate-pulse" aria-busy="true" aria-label="Loading your plans">
            <div className="space-y-4">
              <div className="h-10 w-80 rounded-xl bg-[#e5e4dc]" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {[0, 1, 2, 3].map((k) => (
                  <div key={k} className="paper-card h-28 bg-[#eeede6]/70" />
                ))}
              </div>
              <div className="paper-card h-24 bg-[#eeede6]/70" />
              <div className="paper-card h-28 bg-[#eeede6]/70" />
            </div>
            <div className="hidden xl:block rounded-[20px] h-[540px] bg-[#0c1229]/15" />
          </div>
        ) : !activeCampaign ? (
          <GoalComposer
            goalInput={goalInput}
            onChangeGoal={setGoalInput}
            examples={EXAMPLES}
            creating={creating}
            onCreate={handleCreateCampaign}
          />
        ) : (
          /* Exact Three-Column Desktop Workspace: [Sidebar] | [Center Plan] | [Right Sticky Dark Helper] */
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_370px] gap-6 items-start">
            {/* CENTER COLUMN */}
            <div className="min-w-0 space-y-4">
              {/* Header */}
              <header className="space-y-3 anim-plan-in">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="font-display text-2xl sm:text-[30px] leading-tight text-[#0c1229]">
                        {fmtCampaignTitle(activeCampaign.title)}
                      </h1>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          activeCampaign.status === "approved"
                            ? "bg-[#e4f1e8] text-[#1f7548]"
                            : "bg-[#f7ecda] text-[#94570a]"
                        }`}
                      >
                        {activeCampaign.status === "approved" ? "Approved" : "Draft"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                      {displayedPlan?.parsed_goal?.inferred_topics?.map((t) => (
                        <span
                          key={t}
                          className="px-2.5 py-0.5 rounded-full bg-white border border-[#e3e1d9] text-[#565b69]"
                        >
                          {fmtTopic(t)}
                        </span>
                      ))}
                      {displayedPlan?.parsed_goal?.preferred_format &&
                        displayedPlan.parsed_goal.preferred_format !== "general" && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#e9edfb] text-[#2446c7] font-medium">
                            Focus: {displayedPlan.parsed_goal.preferred_format}
                          </span>
                        )}
                      {lastUpdatedText && (
                        <span className="inline-flex items-center gap-1 text-[#6b707c] pl-1">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          <span>Updated {lastUpdatedText}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Header Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {activeCampaign.revisions?.length > 1 && (
                      <div
                        role="group"
                        aria-label="Plan versions"
                        className="flex gap-1 bg-white border border-[#e3e1d9] rounded-xl p-1 text-[11px] shadow-[var(--shadow-pop)]"
                      >
                        {activeCampaign.revisions.map((rev, i) => {
                          const isLast = i === activeCampaign.revisions.length - 1;
                          const active =
                            selectedRevisionIdx === i || (selectedRevisionIdx === null && isLast);
                          return (
                            <button
                              key={rev.version}
                              type="button"
                              onClick={() => setSelectedRevisionIdx(isLast ? null : i)}
                              className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                                active
                                  ? "bg-[#2446c7] text-white"
                                  : "text-[#565b69] hover:text-[#0c1229]"
                              }`}
                            >
                              v{rev.version}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => exportPlanCsv(displayedPlan, activeCampaign.title)}
                      className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-xs font-medium cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Download CSV</span>
                    </button>

                    {activeCampaign.status !== "approved" && (
                      <button
                        type="button"
                        disabled={approving}
                        aria-busy={approving}
                        onClick={handleApprove}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#1f7548] hover:bg-[#19613b] disabled:opacity-50 text-white text-xs font-medium shadow-[var(--shadow-pop)] transition-colors cursor-pointer"
                      >
                        {approving ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{approving ? "Approving..." : "Approve this plan"}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Underline Sub-Navigation Tabs matching reference image */}
                <div
                  role="tablist"
                  aria-label="Plan sections"
                  className="flex items-center gap-5 border-b border-[#e3e1d9] overflow-x-auto no-scrollbar pt-1"
                >
                  {subTabs.map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveTab(tab.id)}
                        className={`relative pb-2.5 text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          isActive
                            ? "text-[#2446c7]"
                            : "text-[#565b69] hover:text-[#0c1229]"
                        }`}
                      >
                        {tab.label}
                        {isActive && (
                          <span
                            className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#2446c7]"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </header>

              {/* Clarifying Banner */}
              {displayedPlan?.parsed_goal?.clarifying_question && (
                <div className="rounded-2xl bg-[#f7ecda] border border-[#94570a]/20 px-4 py-3 text-xs text-[#94570a] font-medium">
                  {displayedPlan.parsed_goal.clarifying_question}
                </div>
              )}

              {/* One calm assumption strip instead of repeating disclaimers everywhere */}
              {!dismissedNotice && (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-white/80 border border-[#e3e1d9] px-3.5 py-2 text-[11.5px] text-[#565b69]">
                  <div className="flex items-center gap-2 min-w-0">
                    <Info className="w-3.5 h-3.5 text-[#2446c7] shrink-0" aria-hidden="true" />
                    <span>
                      Prices shown are <strong>rough estimates</strong> based on follower size — always confirm real quotes before booking. Example names protect creator privacy.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDismissedNotice(true)}
                    aria-label="Hide note"
                    className="p-1 rounded-md text-[#6b707c] hover:text-[#0c1229] hover:bg-[#f7f6f1] cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* TAB: PLAN OVERVIEW */}
              {activeTab === "overview" && (
                <div className="space-y-4">
                  {/* 4 Crisp KPI Cards matching reference image */}
                  {summary && (
                    <div
                      className="grid grid-cols-2 lg:grid-cols-4 gap-3 anim-plan-in"
                      style={{ "--stagger": 1 }}
                    >
                      {/* KPI 1: Estimated spend */}
                      <div className="paper-card p-4 space-y-1.5">
                        <div className="text-[11.5px] text-[#6b707c]">Estimated spend</div>
                        <div className="text-[22px] leading-tight font-bold text-[#0c1229] tabular-nums">
                          {fmtInr(summary.allocated_inr)}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] tabular-nums">
                          <span className="px-2 py-0.5 rounded-full bg-[#f7f6f1] text-[#565b69] font-medium">
                            {summary.remaining_inr > 0
                              ? `${leftPct}% left over`
                              : "Full budget used"}
                          </span>
                        </div>
                      </div>

                      {/* KPI 2: Creators */}
                      <div className="paper-card p-4 space-y-1.5">
                        <div className="text-[11.5px] text-[#6b707c]">Creators picked</div>
                        <div className="flex items-center gap-1.5 text-[15px] font-bold text-[#0c1229] pt-1">
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 ${
                              summary.creators_backed > 0 ? "text-[#1f7548]" : "text-[#94570a]"
                            }`}
                            aria-hidden="true"
                          />
                          <span className="tabular-nums">
                            {summary.creators_backed}{" "}
                            {summary.creators_backed > 0 ? "passed checks" : "none fit"}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab("risks")}
                          className="inline-flex items-center gap-1 text-[11px] text-[#565b69] hover:text-[#2446c7] cursor-pointer tabular-nums"
                        >
                          <ShieldAlert className="w-3 h-3 text-[#6b707c]" aria-hidden="true" />
                          <span>
                            {flaggedCount > 0
                              ? `${flaggedCount} flagged skipped`
                              : "0 flagged skipped"}
                          </span>
                        </button>
                      </div>

                      {/* KPI 3: Typical views + mini real distribution bars */}
                      <div className="paper-card p-4 space-y-1.5">
                        <div className="text-[11.5px] text-[#6b707c]">Typical views (7 days)</div>
                        <div className="flex items-end justify-between gap-2">
                          <span className="text-[22px] leading-tight font-bold text-[#0c1229] tabular-nums">
                            {fmtViews(summary.expected_views_median)}
                          </span>
                          {recommendations.length > 0 && (
                            <div
                              className="flex items-end gap-0.5 h-6 pb-0.5"
                              aria-hidden="true"
                              title="Relative typical views across picked creators"
                            >
                              {recommendations.slice(0, 8).map((r, i) => {
                                const hPct = Math.max(
                                  18,
                                  Math.round((r.pred_median / maxRecMedian) * 100)
                                );
                                const pal = ALLOC_PALETTE[i % ALLOC_PALETTE.length];
                                return (
                                  <span
                                    key={r.creator_id}
                                    className={`w-1.5 rounded-xs ${pal.bg} opacity-80`}
                                    style={{ height: `${hPct}%` }}
                                  />
                                );
                              })}
                            </div>
                          )}
                        </div>
                        <div className="text-[11px] text-[#565b69] tabular-nums">
                          {overallCpm ? `~${fmtInr(overallCpm)} per 1k views est.` : "All posts combined"}
                        </div>
                      </div>

                      {/* KPI 4: Likely range + mini range visual */}
                      <div className="paper-card p-4 space-y-2">
                        <div className="text-[11.5px] text-[#6b707c]">Likely range (total)</div>
                        <div className="text-[17px] leading-tight font-bold text-[#0c1229] tabular-nums pt-0.5">
                          {fmtViews(summary.expected_views_low)} to{" "}
                          {fmtViews(summary.expected_views_high)}
                        </div>
                        <div className="relative h-1.5 w-full rounded-full bg-[#e5e4dc]" aria-hidden="true">
                          <div
                            className="absolute inset-y-0 rounded-full bg-[#2446c7]/40"
                            style={{ left: `${rangeBarPos.left}%`, width: `${rangeBarPos.width}%` }}
                          />
                          <span
                            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#2446c7] border border-white"
                            style={{ left: `${rangeBarPos.mid}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Interactive Budget Allocation */}
                  <BudgetBar
                    recommendations={recommendations}
                    budgetInr={summary?.budget_inr || 0}
                    allocatedInr={summary?.allocated_inr || 0}
                    remainingInr={summary?.remaining_inr || 0}
                    highlightedCreatorId={highlightedCreator}
                    onHighlightCreator={setHighlightedCreator}
                    onSelectCreator={focusCreatorCard}
                  />

                  {/* Creator Cards or Friendly Low-Budget Empty State */}
                  <section aria-label="Your creator list" className="space-y-3">
                    {recommendations.length === 0 ? (
                      <div className="rounded-[18px] bg-[#f7ecda]/70 border border-[#94570a]/25 p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h2 className="text-sm font-semibold text-[#0c1229]">
                            No checked creators fit inside {fmtInr(summary?.budget_inr || 0)}
                          </h2>
                          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#f7ecda] text-[#94570a]">
                            Budget too low
                          </span>
                        </div>
                        <p className="text-xs text-[#565b69] leading-relaxed">
                          {summary?.empty_state_message ||
                            `Your budget of ${fmtInr(summary?.budget_inr || 0)} is lower than the smallest estimated creator price for this plan.`}
                        </p>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            disabled={updating}
                            onClick={() =>
                              handlePushback(
                                `Set budget to ₹${Math.max(
                                  15_000,
                                  summary?.min_eligible_price_inr || 25_000
                                ).toLocaleString("en-IN")}`
                              )
                            }
                            className="btn-primary px-3.5 py-1.5 rounded-[10px] text-xs font-medium cursor-pointer disabled:opacity-50"
                          >
                            Try a{" "}
                            {fmtInr(Math.max(15_000, summary?.min_eligible_price_inr || 25_000))}{" "}
                            budget
                          </button>
                          <button
                            type="button"
                            disabled={updating}
                            onClick={() => handlePushback("Include all tiers")}
                            className="btn-secondary px-3.5 py-1.5 rounded-[10px] text-xs font-medium cursor-pointer disabled:opacity-50"
                          >
                            Include all creator sizes
                          </button>
                        </div>
                      </div>
                    ) : (
                      recommendations.map((c, idx) => (
                        <CreatorCard
                          key={c.creator_id}
                          creator={c}
                          index={idx}
                          budgetInr={summary?.budget_inr || 0}
                          maxScale={maxViewScale}
                          medianCpm={medianCpm}
                          targetSubtopics={targetSubtopics}
                          isExpanded={expandedCreator === c.creator_id}
                          isHighlighted={highlightedCreator === c.creator_id}
                          updating={updating}
                          onToggleExpand={(id) =>
                            setExpandedCreator((prev) => (prev === id ? null : id))
                          }
                          onSwap={(name) => handlePushback(`Remove ${name}`)}
                          onAskAbout={(name) => handlePushback(`Explain ${name}`)}
                          onHover={setHighlightedCreator}
                        />
                      ))
                    )}
                  </section>

                  {/* Trade-offs & Skipped */}
                  <ConflictsPanel
                    skipped={skipped}
                    risks={displayedPlan?.what_could_prove_it_wrong || []}
                    showRisks={showRisks}
                    onToggleRisks={() => setShowRisks((v) => !v)}
                    onAskWhyNot={(name) => handlePushback(`Why not ${name}?`)}
                    onViewAll={() => setActiveTab("risks")}
                    updating={updating}
                  />
                </div>
              )}

              {/* TAB: CREATORS (focused list + practical outreach checklist) */}
              {activeTab === "creators" && (
                <div className="space-y-4">
                  <OutreachChecklistCard plan={displayedPlan} title={activeCampaign.title} />
                  <section aria-label="Detailed creator list" className="space-y-3">
                    {recommendations.map((c, idx) => (
                      <CreatorCard
                        key={c.creator_id}
                        creator={c}
                        index={idx}
                        budgetInr={summary?.budget_inr || 0}
                        maxScale={maxViewScale}
                        medianCpm={medianCpm}
                        targetSubtopics={targetSubtopics}
                        isExpanded={expandedCreator === null ? idx === 0 : expandedCreator === c.creator_id}
                        isHighlighted={highlightedCreator === c.creator_id}
                        updating={updating}
                        onToggleExpand={(id) =>
                          setExpandedCreator((prev) =>
                            (prev === null && idx === 0) || prev === id ? "" : id
                          )
                        }
                        onSwap={(name) => handlePushback(`Remove ${name}`)}
                        onAskAbout={(name) => handlePushback(`Explain ${name}`)}
                        onHover={setHighlightedCreator}
                      />
                    ))}
                  </section>
                </div>
              )}

              {/* TAB: BUDGET BREAKDOWN */}
              {activeTab === "budget" && (
                <BudgetBreakdownView recommendations={recommendations} summary={summary} />
              )}

              {/* TAB: RISKS & SKIPPED */}
              {activeTab === "risks" && (
                <div className="space-y-4">
                  <ConflictsPanel
                    skipped={skipped}
                    risks={displayedPlan?.what_could_prove_it_wrong || []}
                    showRisks={true}
                    onToggleRisks={() => {}}
                    onAskWhyNot={(name) => handlePushback(`Why not ${name}?`)}
                    updating={updating}
                    expandedView={true}
                  />
                  <OutreachChecklistCard plan={displayedPlan} title={activeCampaign.title} />
                </div>
              )}

              <footer className="text-[11px] text-[#6b707c] flex flex-wrap justify-between gap-2 px-1 pt-1">
                <span>Estimates use real short-form video creator data (anonymized).</span>
                <button
                  type="button"
                  onClick={() => switchView("validation")}
                  className="text-[#2446c7] hover:underline font-medium cursor-pointer"
                >
                  See how accurate this is →
                </button>
              </footer>
            </div>

            {/* RIGHT STICKY DARK HELPER */}
            <CoPilotPanel
              messages={activeCampaign.messages || []}
              quickPushbacks={quickPushbacks}
              pushbackInput={pushbackInput}
              onChangePushback={setPushbackInput}
              onSendPushback={handlePushback}
              updating={updating}
              status={activeCampaign.status}
              activeBudgetLabel={quickPushbacks[0] || fmtInrShort(summary?.budget_inr || 500_000)}
            />
          </div>
        )}
      </main>
    </div>
  );
}
