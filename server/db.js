import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { CampaignModel } from "./models/Campaign.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FALLBACK_DB_PATH = path.resolve(__dirname, "../data/campaigns_db.json");

let useMongo = false;

export async function connectDB() {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/spend_it_right";
  const safeUri = uri.replace(/:\/\/[^@]+@/, "://***@");
  const isSrv = uri.startsWith("mongodb+srv://");
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: isSrv ? 10000 : 1800,
    });
    useMongo = true;
    console.log(`[DB] Connected to MongoDB at ${safeUri}`);
  } catch (err) {
    useMongo = false;
    fs.mkdirSync(path.dirname(FALLBACK_DB_PATH), { recursive: true });
    if (!fs.existsSync(FALLBACK_DB_PATH)) {
      fs.writeFileSync(FALLBACK_DB_PATH, JSON.stringify([]), "utf-8");
    }
    console.log(`[DB] MongoDB unavailable (${err.message}); using local JSON store at ${FALLBACK_DB_PATH}`);
  }
}

export function getDbMode() {
  return useMongo ? "mongodb" : "local-json-fallback";
}

function readLocal() {
  try {
    return JSON.parse(fs.readFileSync(FALLBACK_DB_PATH, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocal(items) {
  fs.mkdirSync(path.dirname(FALLBACK_DB_PATH), { recursive: true });
  fs.writeFileSync(FALLBACK_DB_PATH, JSON.stringify(items, null, 2), "utf-8");
}

export const CampaignStore = {
  async list() {
    if (useMongo) {
      return CampaignModel.find().sort({ updatedAt: -1 }).lean();
    }
    return readLocal().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  },

  async getById(id) {
    if (useMongo) {
      return CampaignModel.findById(id).lean();
    }
    return readLocal().find((c) => c._id === id) || null;
  },

  async create(doc) {
    if (useMongo) {
      const created = await CampaignModel.create(doc);
      return created.toObject();
    }
    const items = readLocal();
    const now = new Date().toISOString();
    const full = {
      _id: crypto.randomUUID(),
      status: "draft",
      exclude_creators: [],
      include_creators: [],
      revisions: [],
      messages: [],
      approved_at: null,
      ...doc,
      createdAt: now,
      updatedAt: now,
    };
    items.unshift(full);
    writeLocal(items);
    return full;
  },

  async updateById(id, updater) {
    if (useMongo) {
      const current = await CampaignModel.findById(id);
      if (!current) return null;
      updater(current);
      await current.save();
      return current.toObject();
    }
    const items = readLocal();
    const idx = items.findIndex((c) => c._id === id);
    if (idx === -1) return null;
    updater(items[idx]);
    items[idx].updatedAt = new Date().toISOString();
    writeLocal(items);
    return items[idx];
  },

  async deleteById(id) {
    if (useMongo) {
      await CampaignModel.findByIdAndDelete(id);
      return true;
    }
    const items = readLocal().filter((c) => c._id !== id);
    writeLocal(items);
    return true;
  },
};
