import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ["manager", "copilot"], required: true },
    text: { type: String, required: true },
    action: { type: String, default: "info" },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const revisionSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true },
    label: { type: String, required: true },
    budget_inr: { type: Number, required: true },
    allocated_inr: { type: Number, required: true },
    creators_backed: { type: Number, required: true },
    expected_views_median: { type: Number, required: true },
    plan: { type: mongoose.Schema.Types.Mixed, required: true },
    created_at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const campaignSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    goal_text: { type: String, required: true },
    budget_inr: { type: Number, required: true },
    status: { type: String, enum: ["draft", "approved"], default: "draft" },
    exclude_creators: { type: [String], default: [] },
    include_creators: { type: [String], default: [] },
    current_plan: { type: mongoose.Schema.Types.Mixed, required: true },
    revisions: { type: [revisionSchema], default: [] },
    messages: { type: [messageSchema], default: [] },
    approved_at: { type: Date, default: null },
  },
  { timestamps: true }
);

campaignSchema.index({ updatedAt: -1 });

export const CampaignModel = mongoose.model("Campaign", campaignSchema);
