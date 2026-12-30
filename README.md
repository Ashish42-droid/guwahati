# Spend It Right — AI-Native Creator Campaign Co-Pilot (MERN + Python ML)

**Challenge:** ENCODE (UDGAM 27) × Live2.ai  
**Dataset:** [`lingbow/tiktok-video-engagement-200k`](https://huggingface.co/datasets/lingbow/tiktok-video-engagement-200k) (199,000 real TikTok posts across 1,607 anonymized creators, joined across `videos.parquet`, `engagement_daily.parquet` at day-7 snapshots, and `creator_daily.parquet` pre-post snapshots).

---

## Architecture (MERN + Python ML Microservice)

1. **React + Vite + Tailwind UI (`client/`):**
   - Split-pane AI-native campaign co-pilot workspace (no creator search forms or filter tables).
   - Displays visual **80% CQR confidence bars** per creator, proportional budget splits, **Trade-offs & Agent Disagreements**, interactive pushback thread, campaign revision history (`v1`, `v2`...), CSV brief export, and **Approve & Lock Plan**.
2. **Express + MongoDB Gateway (`server/`):**
   - Persists campaigns, revision history, pushback threads, and approval state in MongoDB via `Mongoose` (`server/models/Campaign.js`), with automatic local JSON fallback (`server/db.js`) when a local `mongod` instance is not running.
   - Proxies ML inference and validation calls to the Python ML service.
3. **Python ML Microservice (`backend/`):**
   - **Trend Scout (`backend/models.py`):** Forecasts weekly growth slopes across 9 macro topics and 12 niche subtopics (`sunscreen`, `skincare`, `college`, `tutorial`, `review`, `grwm`, etc.) strictly before `CUTOFF_DATE = 2024-10-01`.
   - **Influencer Intel (`backend/models.py`):** Trains 3 quantile `HistGradientBoostingRegressor` models (`p10`, `p50`, `p90`) on `log1p(views)` using strictly causal pre-post features + **Conformalized Quantile Regression (CQR)** calibration for an **80% prediction interval**.
   - **Campaign Auditor (`backend/models.py`):** Audits pre-cutoff engagement integrity (engagement-rate skew vs. comment/like ratio, viral-spike volatility, ad saturation, and AI-content share).
   - **Coordinator (`backend/agents.py`):** Parses plain-language goals, settles agent disagreements, optimizes budget allocation, and handles conversational pushback.

### System Design & Agent Conflict Resolution

```mermaid
flowchart LR
    U["Brand Manager\n(Plain-Language Goal / Pushback)"] --> UI["React + Vite + Tailwind\n(client/)"]
    UI -->|"/api/campaigns, /api/validation"| GW["Express + Mongoose\n(server/ · port 5000)"]
    GW <--> DB[("MongoDB\n(local JSON fallback)")]
    GW -->|"/api/plan, /api/pushback"| CO["Coordinator\n(backend/agents.py · port 8000)"]

    subgraph ML["Python ML Microservice (Strictly Causal < 2024-10-01)"]
        CO --> P["Goal & Pushback Parser\n(Regex + optional Gemini)"]
        P --> TS["Trend Scout\nWeekly topic & niche slope"]
        P --> II["Influencer Intel\nQuantile HGBR (p10/p50/p90) + CQR 80%"]
        P --> CA["Campaign Auditor\nEngagement skew, volatility, ads, AI share"]
        TS --> RES["Conflict Resolver & Budget Optimizer\nROI = pred_median × niche_fit × trend_mult × trust_score / price"]
        II --> RES
        CA --> RES
    end

    RES --> OUT["Unified Plan\n• Picks (Creator_XXXX) + 80% range\n• Skipped & Agent Disagreements\n• What Could Prove It Wrong"]
    OUT --> GW
```

**How Agent Disagreements Are Settled:**
- **Trend Scout vs. Campaign Auditor:** When a creator posts in a fast-growing topic (`fast_growing` / `growing`) but triggers an auditor review flag (e.g., high likes with unusually low comments, extreme view volatility, heavy ad share, or high AI-clip share), **Campaign Auditor holds them out by default** unless the manager explicitly forces them back in via pushback. The creator surfaces in **Risks & Skipped** with a neutral, non-accusatory review note.
- **High Views vs. Niche Fit:** `topic_fit_scores` heavily prioritizes the core product topic (`1.85` / `1.65` / `1.35`), gives secondary topics `0.95`, and penalizes unrelated primary topics to `0.25` (below the `0.60` eligibility floor) so high-view off-niche creators do not hijack unrelated campaigns.
- **High Uncertainty vs. Steadiness:** Creators with wide 80% CQR intervals or fewer than 12 historical posts are explicitly annotated with uncertainty notes; asking for `"safer, steadier picks"` further down-weights wide-swing and lower-trust profiles.
- **Human-in-the-Loop Pushback:** Managers can override exclusions, replace creators, or adjust budgets (`₹0` to crores) in plain words. Contradictory instructions on the same creator resolve by last-mentioned action.

### Privacy & Simulation Disclosure

- All creator profiles are deterministically anonymized as **`Creator_XXXX`** (`Creator_0001`–`Creator_1607`) across the UI, CSV exports, and chat replies; raw `author_id`, `video_id`, and post text descriptions are stripped.
- Audit flags mark unusual patterns **to review before booking**, never as accusations.
- **Real data:** Day-7 views (`play_count`), likes, comments, shares, collects, pre-post follower counts (`creator_daily`), dates, topics, and content metadata.
- **Simulated data (clearly labeled):** Creator INR rate cards (`simulated_price_inr`, computed purely from pre-cutoff follower counts) and campaign budgets.

---

## 4 Mandatory Validation Check Results (`CUTOFF_DATE = 2024-10-01`)

Evaluated strictly on **57,427 held-out real posts** (`2024-10-01` to `2024-11-09`) after training on **141,573 older posts** (`2024-06-24` to `2024-09-30`):

1. **Temporal Split Accuracy:**
   - **Influencer Intel:** `0.599` Log-MAE · `0.972` RMSLE · `203` views Median AE · `20,988` views Mean AE
2. **Comparison vs. Baselines (Same Held-Out Posts):**
   - **Creator's Recent 3-Post Average:** `0.759` Log-MAE · `272` views Median AE · `32,795` views Mean AE _(Model outperforms on all metrics)_
   - **Zero-Shot LLM Baseline (`gemini-3.5-flash-lite`, `n=150` stratified held-out sample):** `0.667` Log-MAE · `286` views Median AE · `11,791` views Mean AE _(Influencer Intel ML scores `0.486` Log-MAE / `196` views Median AE on the same `150`-post sample)_
   - **Untrained Follower-Tier Heuristic (Reference):** `1.101` Log-MAE · `579` views Median AE · `23,893` views Mean AE _(Model outperforms on all metrics)_
3. **80% Confidence Interval Calibration (CQR):**
   - Target: `80.0%` → **Actual coverage on held-out posts: `80.1%`**
4. **Plan Backtest on Real Oct–Nov Posts (₹10,00,000 Budget):**
   - **Our Co-Pilot Plan:** `9` creators (`₹9,99,000` simulated spend) → **`1,503,714` real mean day-7 views** (`786,849` median)
   - **Most-Followed Creators Baseline:** `2` mega creators (`₹10,00,000` simulated spend) → **`370,514` real mean day-7 views** (`21,846` median)
   - **Real Views Lift:** **`+305.8%`**

---

## Run Locally (Single Command)

From the repository root, run:

```bash
npm start
```

That single command automatically:
- Creates `.env` from `.env.example` if missing (`GEMINI_API_KEY` is optional; deterministic ML works without it)
- Creates `.venv` and installs Python dependencies from `requirements.txt` if needed
- Installs `server/` and `client/` npm packages if missing
- Builds the React UI (`client/dist`) when missing or out of date
- Downloads the dataset & caches the trained ML models in `data/` on first run
- Starts the Python ML service (`:8000`) and Express gateway (`:5000`), serving the full website at **`http://localhost:5000`**
- Stops all services cleanly on `Ctrl+C`

Other helpful root commands:
- `npm run dev` — Run with Vite hot reload at `http://localhost:5173` (proxying `/api` to `:5000`)
- `npm run setup` — Install dependencies and build the UI without starting servers
- `node scripts/start.js --rebuild` — Force rebuilding `client/dist` before starting

### Manual Setup (Alternative)

```bash
# 1. Configure Environment (.env)
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY (optional; deterministic ML fallback works without it)

# 2. Python ML Setup & Data Preparation
pip install -r requirements.txt
python -m backend.prepare_real_data

# 3. Start Python ML Microservice (port 8000)
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000

# 4. Start Express + MongoDB Gateway (port 5000)
cd server && npm install && npm start

# 5. Build or run React UI (port 5173 in dev, or served at :5000 after build)
cd client && npm install && npm run build
```

Open `http://127.0.0.1:5000` (production build served by Express) or `http://127.0.0.1:5173` (Vite dev server).
