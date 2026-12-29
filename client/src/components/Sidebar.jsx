import React, { useEffect } from "react";
import { Plus, Layers, ShieldCheck, Trash2, Menu, X, Home } from "lucide-react";
import BrandMark from "./landing/BrandMark";
import { fmtCampaignTitle } from "../utils/format";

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
  accuracyPct,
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

  const mlOffline = health && health.python_ml !== "connected";
  const badgeText =
    typeof accuracyPct === "number" ? `${Math.round(accuracyPct)}% tested` : "Real tests";

  const sidebarBody = (
    <div className="h-full flex flex-col justify-between p-4 gap-5">
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={() => {
              onSwitchView("landing");
              onCloseMobile();
            }}
            className="text-left rounded-lg py-0.5 cursor-pointer"
            title="Back to home"
          >
            <BrandMark subtitle="Creator budget planner" />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close menu"
            className="lg:hidden p-1.5 rounded-lg text-[#565b69] hover:text-[#0c1229] hover:bg-[#f7f6f1] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Main menu" className="space-y-1.5">
          <button
            type="button"
            onClick={() => {
              onNewPlan();
              onCloseMobile();
            }}
            className="btn-primary w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-[12px] text-[13px] font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Start a new plan</span>
          </button>

          <div className="pt-1 space-y-1">
            <button
              type="button"
              onClick={() => {
                onSwitchView("workspace");
                onCloseMobile();
              }}
              aria-current={view === "workspace" ? "page" : undefined}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ${
                view === "workspace"
                  ? "bg-[#f7f6f1] text-[#0c1229] border border-[#e3e1d9]"
                  : "text-[#565b69] hover:text-[#0c1229] hover:bg-[#f7f6f1]/70 border border-transparent"
              }`}
            >
              <Layers className="w-4 h-4 text-[#2446c7] shrink-0" aria-hidden="true" />
              <span className="truncate">Your creator list</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSwitchView("validation");
                onCloseMobile();
              }}
              aria-current={view === "validation" ? "page" : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ${
                view === "validation"
                  ? "bg-[#f7f6f1] text-[#0c1229] border border-[#e3e1d9]"
                  : "text-[#565b69] hover:text-[#0c1229] hover:bg-[#f7f6f1]/70 border border-transparent"
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <ShieldCheck className="w-4 h-4 text-[#1f7548] shrink-0" aria-hidden="true" />
                <span className="truncate">Why trust this?</span>
              </span>
              <span className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#e4f1e8] text-[#1f7548] tabular-nums">
                {badgeText}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSwitchView("landing");
                onCloseMobile();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium text-[#565b69] hover:text-[#0c1229] hover:bg-[#f7f6f1]/70 border border-transparent transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4 text-[#6b707c] shrink-0" aria-hidden="true" />
              <span>Home</span>
            </button>
          </div>
        </nav>

        {campaigns.length > 0 ? (
          <div className="space-y-2 pt-4 border-t border-[#e3e1d9]">
            <div className="px-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#6b707c]">
              <span>Your plans</span>
              <span className="tabular-nums font-medium px-1.5 py-0.5 rounded-md bg-[#f7f6f1] text-[#565b69]">
                {campaigns.length}
              </span>
            </div>

            <ul className="space-y-1 max-h-[calc(100vh-22rem)] overflow-y-auto pr-0.5" aria-label="Your saved plans">
              {campaigns.map((c) => {
                const isActive = activeCampaignId === c._id && view === "workspace";
                const isDeleting = deletingId === c._id;
                return (
                  <li
                    key={c._id}
                    className={`group flex items-center gap-1 rounded-xl transition-colors ${
                      isActive
                        ? "bg-[#e9edfb] border border-[#2446c7]/20"
                        : "hover:bg-[#f7f6f1]/80 border border-transparent"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCampaign(c);
                        onCloseMobile();
                      }}
                      aria-current={isActive ? "true" : undefined}
                      className="flex-1 min-w-0 text-left px-3 py-2.5 rounded-xl text-xs cursor-pointer"
                    >
                      <div
                        className={`truncate font-semibold ${
                          isActive ? "text-[#2446c7]" : "text-[#1d2130]"
                        }`}
                      >
                        {fmtCampaignTitle(c.title)}
                      </div>
                      <div className="text-[11px] text-[#565b69] flex items-center gap-1.5 mt-0.5">
                        <span
                          className={`inline-block w-1.5 h-1.5 rounded-full ${
                            c.status === "approved"
                              ? "bg-[#1f7548]"
                              : isActive
                              ? "bg-[#2446c7]"
                              : "bg-[#94a3b8]"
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
                      aria-label={`Delete plan ${c.title}`}
                      onClick={(e) => onDeleteCampaign(c._id, e)}
                      className="shrink-0 mr-1.5 p-1.5 rounded-lg opacity-75 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 focus-visible:opacity-100 text-[#6b707c] hover:text-[#ae3443] hover:bg-[#f8e3e5] disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <div className="pt-4 border-t border-[#e3e1d9] px-2">
            <p className="text-xs text-[#6b707c] leading-relaxed">
              No saved plans yet. Tell us what you sell and your budget to build one.
            </p>
          </div>
        )}
      </div>

      {/* Minimal status footer — no developer/infra jargon */}
      <div className="pt-3 border-t border-[#e3e1d9] px-2 flex items-center justify-between text-[11px] text-[#6b707c]">
        <span className="flex items-center gap-1.5">
          <span
            className={`w-2 h-2 rounded-full ${mlOffline ? "bg-[#ae3443]" : "bg-[#1f7548]"}`}
            aria-hidden="true"
          />
          <span>{mlOffline ? "Offline right now" : "Ready to plan"}</span>
        </span>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 border-b border-[#e3e1d9] bg-white/95 backdrop-blur-md">
        <button
          type="button"
          onClick={() => onSwitchView("landing")}
          className="cursor-pointer"
          title="Back to home"
        >
          <BrandMark />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSwitchView(view === "validation" ? "workspace" : "validation")}
            className="btn-secondary px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
          >
            {view === "validation" ? "Your list" : "Trust & tests"}
          </button>
          <button
            type="button"
            onClick={onToggleMobile}
            aria-expanded={mobileOpen}
            aria-controls="workspace-sidebar"
            aria-label="Open menu"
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
        className={`w-68 bg-white border-r border-[#e3e1d9] lg:block lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 ${
          mobileOpen ? "fixed inset-y-0 left-0 z-50 block shadow-[var(--shadow-float)]" : "hidden"
        }`}
      >
        {sidebarBody}
      </aside>
    </>
  );
}
