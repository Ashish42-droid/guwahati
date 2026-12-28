import React, { useEffect } from "react";
import { Plus, Layers, BarChart3, Trash2, Menu, X, Home } from "lucide-react";
import BrandMark from "./landing/BrandMark";

export default function Sidebar({
  view,
  onSwitchView,
  campaigns,
  activeCampaignId,
  onSelectCampaign,
  onNewPlan,
  onDeleteCampaign,
  deletingId,
  health,
  mobileOpen,
  onToggleMobile,
  onCloseMobile,
}) {
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onCloseMobile();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const mlConnected = health?.python_ml === "connected";
  const geminiConfigured = Boolean(health?.ml_details?.gemini_configured);
  const geminiModel = health?.ml_details?.gemini_model;

  const sidebarBody = (
    <div className="h-full flex flex-col justify-between p-4 gap-5">
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onSwitchView("landing");
              onCloseMobile();
            }}
            className="text-left rounded-lg py-0.5 cursor-pointer"
            title="Back to overview"
          >
            <BrandMark subtitle="Live2.ai × ENCODE" />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-[#565b69] hover:text-[#0c1229] hover:bg-[#f7f6f1] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Workspace navigation" className="space-y-1.5">
          <button
            type="button"
            onClick={() => {
              onNewPlan();
              onCloseMobile();
            }}
            className="btn-primary w-full flex items-center gap-2 px-3.5 py-2.5 rounded-[11px] text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" /> New Plan
          </button>

          <button
            type="button"
            onClick={() => {
              onSwitchView("workspace");
              onCloseMobile();
            }}
            aria-current={view === "workspace" ? "page" : undefined}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
              view === "workspace"
                ? "bg-[#f7f6f1] text-[#0c1229] border border-[#e3e1d9]"
                : "text-[#565b69] hover:text-[#0c1229] hover:bg-[#f7f6f1]/70"
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-[#2446c7]" aria-hidden="true" /> Co-Pilot
          </button>

          <button
            type="button"
            onClick={() => {
              onSwitchView("validation");
              onCloseMobile();
            }}
            aria-current={view === "validation" ? "page" : undefined}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
              view === "validation"
                ? "bg-[#f7f6f1] text-[#0c1229] border border-[#e3e1d9]"
                : "text-[#565b69] hover:text-[#0c1229] hover:bg-[#f7f6f1]/70"
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#1f7548]" aria-hidden="true" /> Validation
          </button>

          <button
            type="button"
            onClick={() => {
              onSwitchView("landing");
              onCloseMobile();
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#565b69] hover:text-[#0c1229] hover:bg-[#f7f6f1]/70 transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 text-[#6b707c]" aria-hidden="true" /> Overview
          </button>
        </nav>

        {campaigns.length > 0 && (
          <div className="space-y-1.5 pt-3 border-t border-[#e3e1d9]">
            <div className="px-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#6b707c]">
              <span>Campaigns</span>
              <span className="font-mono-code tabular-nums">{campaigns.length}</span>
            </div>

            <ul className="space-y-1 max-h-64 overflow-y-auto pr-0.5" aria-label="Saved campaigns">
              {campaigns.map((c) => {
                const isActive = activeCampaignId === c._id && view === "workspace";
                const isDeleting = deletingId === c._id;
                return (
                  <li
                    key={c._id}
                    className={`group flex items-center gap-1 rounded-xl transition-colors ${
                      isActive
                        ? "bg-[#f7f6f1] text-[#0c1229] border border-[#e3e1d9]"
                        : "text-[#565b69] hover:bg-[#f7f6f1]/70 border border-transparent"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCampaign(c);
                        onCloseMobile();
                      }}
                      aria-current={isActive ? "true" : undefined}
                      className="flex-1 min-w-0 text-left px-2.5 py-2 rounded-xl text-xs cursor-pointer"
                    >
                      <div className="truncate font-medium text-[#1d2130]">{c.title}</div>
                      <div className="text-[11px] text-[#565b69] flex items-center gap-1.5 mt-0.5">
                        <span
                          className={`inline-block w-1.5 h-1.5 rounded-full ${
                            c.status === "approved" ? "bg-[#1f7548]" : "bg-[#94570a]"
                          }`}
                          aria-hidden="true"
                        />
                        <span>
                          {c.status === "approved"
                            ? "Approved"
                            : `Draft · v${c.revisions?.length || 1}`}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={isDeleting}
                      aria-busy={isDeleting}
                      aria-label={`Delete campaign ${c.title}`}
                      onClick={(e) => onDeleteCampaign(c._id, e)}
                      className="shrink-0 mr-1 p-1.5 rounded-lg opacity-75 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 focus-visible:opacity-100 text-[#6b707c] hover:text-[#ae3443] hover:bg-[#f8e3e5] disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <div className="space-y-2 pt-3 border-t border-[#e3e1d9]">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#565b69] px-1">
          <span className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${mlConnected ? "bg-[#1f7548]" : "bg-[#ae3443]"}`}
              aria-hidden="true"
            />
            <span>{mlConnected ? "ML Live" : "ML Offline"} · 1,607</span>
          </span>
          <span className="font-mono-code text-[10px] px-1.5 py-0.5 rounded bg-[#f7f6f1] border border-[#e3e1d9] text-[#1d2130]">
            {health?.database === "mongodb" ? "MongoDB" : "Local DB"}
          </span>
        </div>

        <div
          className="flex items-center justify-between gap-2 text-[11px] px-1 text-[#565b69]"
          title={
            geminiConfigured
              ? `Gemini active (${geminiModel || "auto Flash model"}) via .env`
              : "Add GEMINI_API_KEY in .env to enable Gemini"
          }
        >
          <span className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${geminiConfigured ? "bg-[#2446c7]" : "bg-[#c8c5b9]"}`}
              aria-hidden="true"
            />
            <span>
              {geminiConfigured ? "Gemini .env ready" : "Gemini key unset (.env)"}
            </span>
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 border-b border-[#e3e1d9] bg-white/90 backdrop-blur-md">
        <button
          type="button"
          onClick={() => onSwitchView("landing")}
          className="cursor-pointer"
          title="Back to overview"
        >
          <BrandMark />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSwitchView(view === "validation" ? "workspace" : "validation")}
            className="btn-secondary px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
          >
            {view === "validation" ? "Co-Pilot" : "Validation"}
          </button>
          <button
            type="button"
            onClick={onToggleMobile}
            aria-expanded={mobileOpen}
            aria-controls="workspace-sidebar"
            aria-label="Open navigation menu"
            className="btn-secondary p-2 rounded-lg cursor-pointer"
          >
            <Menu className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-[#0c1229]/40 backdrop-blur-xs"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Persistent desktop sidebar / mobile drawer */}
      <aside
        id="workspace-sidebar"
        className={`w-68 bg-white border-r border-[#e3e1d9] lg:block lg:static lg:z-auto lg:w-64 lg:shrink-0 ${
          mobileOpen ? "fixed inset-y-0 left-0 z-50 block shadow-[var(--shadow-float)]" : "hidden"
        }`}
      >
        {sidebarBody}
      </aside>
    </>
  );
}
