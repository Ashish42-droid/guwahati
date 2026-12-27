import express from "express";
import { CampaignStore } from "../db.js";

const router = express.Router();
const ML_API_URL = process.env.ML_API_URL || "http://127.0.0.1:8000";

async function callML(endpoint, options = {}) {
  const res = await fetch(`${ML_API_URL}${endpoint}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Python ML service error (${res.status}): ${body}`);
  }
  return res.json();
}

function makeTitle(goalText, budget) {
  const clean = goalText.replace(/^(we are|we're|i want to|help me)\s+/i, "").trim();
  const short = clean.length > 44 ? `${clean.slice(0, 44)}...` : clean;
  const lakh = (budget / 100000).toFixed(budget % 100000 === 0 ? 0 : 1);
  return `${short} (₹${lakh}L)`;
}

router.get("/validation", async (_req, res) => {
  try {
    const data = await callML("/api/validation");
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

router.get("/campaigns", async (_req, res) => {
  try {
    const items = await CampaignStore.list();
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/campaigns/:id", async (req, res) => {
  try {
    const item = await CampaignStore.getById(req.params.id);
    if (!item) return res.status(404).json({ error: "Campaign not found" });
    res.json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/campaigns", async (req, res) => {
  try {
    const { goal, budget_inr } = req.body;
    if (!goal || !goal.trim()) {
      return res.status(400).json({ error: "Campaign goal is required" });
    }
    const plan = await callML("/api/plan", {
      method: "POST",
      body: JSON.stringify({ goal: goal.trim(), budget_inr: budget_inr ?? null }),
    });

    const summary = plan.summary;
    const clarify = plan.parsed_goal.clarifying_question;
    const introReply = clarify
      ? clarify
      : `Built initial plan v1 for ₹${summary.budget_inr.toLocaleString("en-IN")}: backing ${summary.creators_backed} verified creators for ${summary.expected_views_median.toLocaleString("en-IN")} expected median day-7 views (80% CQR range: ${summary.expected_views_low.toLocaleString("en-IN")}–${summary.expected_views_high.toLocaleString("en-IN")}).`;

    const campaign = await CampaignStore.create({
      title: makeTitle(goal.trim(), summary.budget_inr),
      goal_text: goal.trim(),
      budget_inr: summary.budget_inr,
      status: "draft",
      current_plan: plan,
      revisions: [
        {
          version: 1,
          label: "Initial Plan",
          budget_inr: summary.budget_inr,
          allocated_inr: summary.allocated_inr,
          creators_backed: summary.creators_backed,
          expected_views_median: summary.expected_views_median,
          plan,
        },
      ],
      messages: [
        { role: "manager", text: goal.trim(), action: "goal" },
        { role: "copilot", text: introReply, action: clarify ? "clarify" : "plan_created" },
      ],
    });

    res.status(201).json(campaign);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

router.post("/campaigns/:id/pushback", async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: "Message is required" });
    }
    const existing = await CampaignStore.getById(req.params.id);
    if (!existing) return res.status(404).json({ error: "Campaign not found" });

    const mlResp = await callML("/api/pushback", {
      method: "POST",
      body: JSON.stringify({
        current_goal: existing.goal_text,
        current_budget: existing.budget_inr,
        message: message.trim(),
        exclude_creators: existing.exclude_creators || [],
        include_creators: existing.include_creators || [],
      }),
    });

    const updated = await CampaignStore.updateById(req.params.id, (doc) => {
      doc.messages.push({ role: "manager", text: message.trim(), action: "pushback" });
      doc.messages.push({ role: "copilot", text: mlResp.reply, action: mlResp.action });
      doc.exclude_creators = mlResp.exclude_creators || doc.exclude_creators;
      doc.include_creators = mlResp.include_creators || doc.include_creators;
      if (mlResp.updated_goal) doc.goal_text = mlResp.updated_goal;

      if (mlResp.action === "plan_updated" && mlResp.plan) {
        doc.current_plan = mlResp.plan;
        doc.budget_inr = mlResp.plan.summary.budget_inr;
        doc.status = "draft";
        const nextVer = (doc.revisions?.length || 0) + 1;
        doc.revisions.push({
          version: nextVer,
          label: message.trim().slice(0, 40),
          budget_inr: mlResp.plan.summary.budget_inr,
          allocated_inr: mlResp.plan.summary.allocated_inr,
          creators_backed: mlResp.plan.summary.creators_backed,
          expected_views_median: mlResp.plan.summary.expected_views_median,
          plan: mlResp.plan,
        });
      }
    });

    res.json({ campaign: updated, reply: mlResp.reply, action: mlResp.action });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

router.post("/campaigns/:id/approve", async (req, res) => {
  try {
    const updated = await CampaignStore.updateById(req.params.id, (doc) => {
      doc.status = "approved";
      doc.approved_at = new Date().toISOString();
      doc.messages.push({
        role: "copilot",
        text: `Plan approved and locked at ₹${doc.current_plan.summary.allocated_inr.toLocaleString("en-IN")} across ${doc.current_plan.summary.creators_backed} creators.`,
        action: "approved",
      });
    });
    if (!updated) return res.status(404).json({ error: "Campaign not found" });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/campaigns/:id", async (req, res) => {
  try {
    await CampaignStore.deleteById(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
