import "./env.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import { connectDB, getDbMode } from "./db.js";
import campaignRoutes from "./routes/campaigns.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 5000);
const ML_API_URL = process.env.ML_API_URL || "http://127.0.0.1:8000";

const app = express();
app.use(cors());
app.use(express.json({ limit: "4mb" }));
app.use("/api", (req, res, next) => {
  const t0 = performance.now();
  const origJson = res.json.bind(res);
  res.json = (body) => {
    res.setHeader("X-Response-Time-Ms", (performance.now() - t0).toFixed(1));
    return origJson(body);
  };
  next();
});

app.get("/api/health", async (_req, res) => {
  let mlStatus = "unreachable";
  let mlDetails = null;
  try {
    const r = await fetch(`${ML_API_URL}/api/health`);
    if (r.ok) {
      mlStatus = "connected";
      mlDetails = await r.json();
    }
  } catch {
    mlStatus = "unreachable";
  }
  res.json({
    status: "ok",
    service: "express-gateway",
    database: getDbMode(),
    python_ml: mlStatus,
    ml_details: mlDetails,
  });
});

app.use("/api", campaignRoutes);

// Serve built React client if client/dist exists
const clientDist = path.resolve(__dirname, "../client/dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

await connectDB();
app.listen(PORT, "127.0.0.1", () => {
  console.log(`[Express] Gateway listening on http://127.0.0.1:${PORT} (ML upstream: ${ML_API_URL})`);
});
