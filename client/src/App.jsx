import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Download, RefreshCw, X } from "lucide-react";
import LandingPage from "./components/landing/LandingPage";
import Sidebar from "./components/Sidebar";
import GoalComposer from "./components/GoalComposer";
import BudgetBar from "./components/BudgetBar";
import CreatorCard from "./components/CreatorCard";
import ConflictsPanel from "./components/ConflictsPanel";
import CoPilotPanel from "./components/CoPilotPanel";
import ValidationView from "./components/ValidationView";
import { exportPlanCsv, fmtInr, fmtViews } from "./utils/format";

const EXAMPLES = [
  {
    label: "Sunscreen · ₹10L",
    goal: "We are launching a sunscreen for college students and we have ₹10 lakh.",
  },
  {
    label: "Skincare Tutorials · ₹6L",
    goal: "Launch a budget hostel skincare routine with ₹6,00,000 focusing on tutorials.",
  },
  {
    label: "Fitness · ₹8L",
    goal: "Promote a fitness recovery drink to gym creators with ₹8 lakh.",
  },
];

const QUICK_PUSHBACKS = ["Cut to ₹6,00,000", "Tutorials only", "Micro creators"];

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [health, setHealth] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [activeCampaign, setActiveCampaign] = useState(null);
  const [selectedRevisionIdx, setSelectedRevisionIdx] = useState(null);
  const [expandedCreator, setExpandedCreator] = useState(null);
  const [highlightedCreator, setHighlightedCreator] = useState(null);
  const [showRisks, setShowRisks] = useState(false);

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
        const [hRes, cRes] = await Promise.all([fetch("/api/health"), fetch("/api/campaigns")]);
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
      } catch {
        setError("Gateway offline on port 5000. Start server and Python ML service to generate plans.");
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
        throw new Error(
          data?.error ||
            "Backend unavailable — start Express (:5000) and Python ML (:8000) to load validation metrics."
        );
      }
      setValidation(data);
    } catch (e) {
      setError(e.message || "Failed to load validation metrics");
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
      if (!res.ok || !data) throw new Error(data?.error || "Failed to run Gemini baseline");
      setValidation(data);
      await refreshHealth();
    } catch (e) {
      setLlmError(e.message || "Failed to run Gemini baseline");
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
          data?.error ||
            "Gateway unavailable — start Express (:5000) and Python ML (:8000) to generate plans."
        );
      }
      setCampaigns((prev) => [data, ...prev]);
      setActiveCampaign(data);
      setSelectedRevisionIdx(null);
      setExpandedCreator(null);
      setHighlightedCreator(null);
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
      if (!res.ok || !data) throw new Error(data?.error || "Pushback failed");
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
      if (!res.ok || !updated) throw new Error(updated?.error || "Failed to approve plan");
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
      if (!res.ok) throw new Error("Failed to delete campaign");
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
  const maxViewScale = recommendations.length
    ? Math.max(...recommendations.map((r) => r.pred_high), 500_000)
    : 2_000_000;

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
          switchView("workspace");
        }}
        onNewPlan={() => {
          setActiveCampaign(null);
          setSelectedRevisionIdx(null);
          switchView("workspace");
        }}
        onDeleteCampaign={handleDelete}
        deletingId={deletingId}
        health={health}
        mobileOpen={mobileMenuOpen}
        onToggleMobile={() => setMobileMenuOpen((v) => !v)}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-y-auto">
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
              aria-label="Dismiss error"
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
        ) : !activeCampaign ? (
          <GoalComposer
            goalInput={goalInput}
            onChangeGoal={setGoalInput}
            examples={EXAMPLES}
            creating={creating}
            onCreate={handleCreateCampaign}
          />
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* LEFT 8 COLS */}
            <div className="xl:col-span-8 space-y-4">
              {/* Plan Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 anim-plan-in">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-display text-2xl sm:text-3xl text-[#0c1229]">
                      {activeCampaign.title}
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

                  {displayedPlan?.parsed_goal?.inferred_topics?.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {displayedPlan.parsed_goal.inferred_topics.map((t) => (
                        <span
                          key={t}
                          className="px-2.5 py-0.5 rounded-full bg-white border border-[#e3e1d9] text-[#565b69]"
                        >
                          {t.replace(/_/g, " ")}
                        </span>
                      ))}
                      {displayedPlan.parsed_goal.preferred_format !== "general" && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#e9edfb] text-[#2446c7] font-medium">
                          Format: {displayedPlan.parsed_goal.preferred_format}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activeCampaign.revisions?.length > 1 && (
                    <div
                      role="group"
                      aria-label="Campaign revisions"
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
                            className={`font-mono-code px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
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
                    className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-xs font-medium cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>CSV</span>
                  </button>

                  {activeCampaign.status !== "approved" && (
                    <button
                      type="button"
                      disabled={approving}
                      aria-busy={approving}
                      onClick={handleApprove}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[10px] bg-[#1f7548] hover:bg-[#19613b] disabled:opacity-50 text-white text-xs font-medium shadow-[var(--shadow-pop)] transition-colors cursor-pointer"
                    >
                      {approving ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{approving ? "Approving..." : "Approve"}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Clarifying Banner */}
              {displayedPlan?.parsed_goal?.clarifying_question && (
                <div className="rounded-2xl bg-[#f7ecda] border border-[#94570a]/20 px-4 py-3 text-xs text-[#94570a] font-medium">
                  {displayedPlan.parsed_goal.clarifying_question}
                </div>
              )}

              {/* 4 Compact KPI Cards */}
              {summary && (
                <div
                  className="grid grid-cols-2 sm:grid-cols-4 gap-3 anim-plan-in"
                  style={{ "--stagger": 1 }}
                >
                  <div className="paper-card p-3.5">
                    <div className="text-[11px] text-[#6b707c]">Spend (Sim)</div>
                    <div className="font-mono-code text-lg font-semibold text-[#0c1229] tabular-nums mt-0.5">
                      {fmtInr(summary.allocated_inr)}
                    </div>
                  </div>
                  <div className="paper-card p-3.5">
                    <div className="text-[11px] text-[#6b707c]">Creators</div>
                    <div className="font-mono-code text-lg font-semibold text-[#0c1229] tabular-nums mt-0.5">
                      {summary.creators_backed}{" "}
                      <span
                        className={`font-sans text-xs font-medium ${
                          summary.creators_backed > 0 ? "text-[#1f7548]" : "text-[#94570a]"
                        }`}
                      >
                        {summary.creators_backed > 0 ? "verified" : "none fit"}
                      </span>
                    </div>
                  </div>
                  <div className="paper-card p-3.5">
                    <div className="text-[11px] text-[#6b707c]">Expected Views (p50)</div>
                    <div className="font-mono-code text-lg font-semibold text-[#2446c7] tabular-nums mt-0.5">
                      {fmtViews(summary.expected_views_median)}
                    </div>
                  </div>
                  <div className="paper-card p-3.5">
                    <div className="text-[11px] text-[#6b707c]">80% CQR Range</div>
                    <div className="font-mono-code text-sm font-semibold text-[#1d2130] tabular-nums mt-1.5">
                      {fmtViews(summary.expected_views_low)} –{" "}
                      {fmtViews(summary.expected_views_high)}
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
              />

              {/* Creator Cards or Friendly Low-Budget Empty State */}
              <section aria-label="Recommended creators" className="space-y-3">
                {recommendations.length === 0 ? (
                  <div className="rounded-[16px] bg-[#f7ecda]/70 border border-[#94570a]/25 p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-[#0c1229]">
                        No verified creators fit within {fmtInr(summary?.budget_inr || 0)}
                      </h2>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#f7ecda] text-[#94570a]">
                        Budget too low
                      </span>
                    </div>
                    <p className="text-xs text-[#565b69] leading-relaxed">
                      {summary?.empty_state_message ||
                        `Your budget of ${fmtInr(summary?.budget_inr || 0)} is below the lowest eligible creator rate card for this campaign.`}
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
                        Try{" "}
                        {fmtInr(
                          Math.max(15_000, summary?.min_eligible_price_inr || 25_000)
                        )}{" "}
                        budget
                      </button>
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => handlePushback("Include all tiers")}
                        className="btn-secondary px-3.5 py-1.5 rounded-[10px] text-xs font-medium cursor-pointer disabled:opacity-50"
                      >
                        Allow all creator tiers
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
                      isExpanded={expandedCreator === c.creator_id}
                      isHighlighted={highlightedCreator === c.creator_id}
                      updating={updating}
                      onToggleExpand={(id) =>
                        setExpandedCreator((prev) => (prev === id ? null : id))
                      }
                      onSwap={(id) => handlePushback(`Remove ${id}`)}
                      onHover={setHighlightedCreator}
                    />
                  ))
                )}
              </section>

              {/* Trade-offs & Agent Conflicts */}
              <ConflictsPanel
                skipped={displayedPlan?.trade_offs_and_skipped || []}
                risks={displayedPlan?.what_could_prove_it_wrong || []}
                showRisks={showRisks}
                onToggleRisks={() => setShowRisks((v) => !v)}
                onAskWhyNot={(id) => handlePushback(`Why not ${id}?`)}
                updating={updating}
              />

              <footer className="text-xs text-[#6b707c] flex flex-wrap justify-between gap-2 px-1 pt-1">
                <span>Real day-7 TikTok data (lingbow/tiktok-video-engagement-200k)</span>
                <span>Creator rate cards &amp; budgets simulated in INR</span>
              </footer>
            </div>

            {/* RIGHT 4 COLS: CO-PILOT */}
            <CoPilotPanel
              messages={activeCampaign.messages || []}
              quickPushbacks={QUICK_PUSHBACKS}
              pushbackInput={pushbackInput}
              onChangePushback={setPushbackInput}
              onSendPushback={handlePushback}
              updating={updating}
              status={activeCampaign.status}
              geminiConfigured={Boolean(health?.ml_details?.gemini_configured)}
            />
          </div>
        )}
      </main>
    </div>
  );
}
