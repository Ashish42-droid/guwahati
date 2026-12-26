# Spend It Right — 15-Day Execution Plan
**Challenge:** ENCODE (UDGAM 27) × Live2.ai  
**Objective:** Build an AI-native creator campaign planning co-pilot that turns a plain-language goal and budget into an explainable, adjustable spending plan backed by a trained ML model.

---

## 1. Core Architecture & Non-Negotiable Rules

### Three Specialist Agents → One Unified Experience
1. **Trend Scout:** Forecasts which topics/formats are likely to grow in the coming weeks using time-series momentum over historical posts.
2. **Influencer Intel (ML-Mandatory):** Uses a **model trained on real posts** (prompting alone is not allowed) to predict next-post performance with an **80% low-to-high confidence interval**. Changing its predictions must visibly change the spending plan.
3. **Campaign Auditor:** Flags suspicious/inflated engagement patterns and evaluates brand/content fit.

### Key Design Principles
- **Conflict Resolution:** Explicitly define how the system settles disagreements between agents (e.g., a creator riding a fast-growing trend whose engagement looks suspicious) and surfaces that trade-off to the manager.
- **Strict Grounding:** Use an LLM for goal understanding, reasoning, and pushback—**never** to invent numbers. Every figure must come from your trained model, dataset, or clearly labeled simulated inputs.
- **Privacy & Ethics:** Use only public creator accounts, **anonymize/hide creator names** in all code, UI, and submissions, and never contact creators.
- **What to Avoid:** Do not build a creator search engine/analytics dashboard, a chatbot without a trained model behind it, or an accurate model without a usable co-pilot UI.

---

## 2. 15-Day Phased Execution Plan

### Phase 1: Data Collection & Problem Framing (Days 1–3)
- **Day 1 – Dataset Sourcing:** Collect public post-level creator data (timestamps, post type/topic, views, likes, comments, etc.) and document the exact public source.
- **Day 2 – Temporal Split & Anonymization:**
  - Anonymize all creator identifiers (e.g., `Creator_001`).
  - Establish a simulated "today" cutoff date: train on older posts, hold out newer posts for testing, and explicitly log any fields recorded after publish (e.g., current follower count).
- **Day 3 – Simulated Economics:** Define realistic, clearly labeled simulated creator pricing tiers and sample brand/campaign scenarios (e.g., *"Launching a sunscreen for college students with ₹10,00,000"*).

### Phase 2: ML Modeling & Agent Logic (Days 4–7)
- **Day 4–5 – Influencer Intel Model:**
  - Train a tabular/gradient-boosted or quantile regression model (e.g., LightGBM/XGBoost with quantile loss or conformal prediction) on pre-post features to predict **views/engagement + 80% prediction interval (low–high)**.
- **Day 6 – Trend Scout & Campaign Auditor:**
  - **Trend Scout:** Topic/keyword growth-rate forecasting over rolling time windows.
  - **Campaign Auditor:** Anomaly detection (engagement-to-view ratios, sudden spikes, comment/like skew) + content-brand fit classification.
- **Day 7 – Validation & Baselines (Mandatory 4 Checks):**
  1. **Test on later posts:** Evaluate on held-out newer posts using only pre-post information.
  2. **Compare with two baselines:** (a) creator's own recent average, and (b) an LLM asked to guess from the same information.
  3. **Check confidence:** Verify that ~80% of real results fall inside your 80% predicted range.
  4. **Test the plan:** On those later posts, compare your recommended portfolio's real results against a naive "most-followed creators" baseline using the same budget and assumed prices.

### Phase 3: AI-Native Co-Pilot & Interactive UI (Days 8–11)
- **Day 8 – Goal-to-Plan Orchestrator:** Build the backend pipeline where a 1–2 sentence goal + budget triggers topic inference, agent scoring, conflict resolution, and budget allocation.
- **Day 9–10 – Web/Mobile Interface:**
  - Build a clean, non-technical manager UI (not a notebook or CLI).
  - Present **one unified spending plan**: who to back, how much to spend, expected results (with uncertainty ranges), *why* each pick was chosen, what was given up, and what could prove it wrong.
- **Day 11 – Interactive Pushback:** Support plain-language edits that dynamically recompute the plan:
  - *"Cut the budget to ₹6,00,000"*
  - *"Why not this creator?"*
  - *"Swap out X for Y"*

### Phase 4: Polish, Testing & Deliverables (Days 12–15)
- **Day 12 – End-to-End Stability:** Test edge cases (small budgets, conflicting agent signals, ambiguous goals) and verify reproducibility.
- **Day 13 – PDF Report (Max 5 Pages):** Document data sources, model architecture, the 4 validation check results (honestly reporting where the model fails), and system limits.
- **Day 14 – Demo Video (2 Minutes):** Script and record a single narrative following one manager from an unclear goal to a confident, approved plan.
- **Day 15 – GitHub Repo & Final Submission:** Clean up code, write a clear `README.md` with system design and reproduction steps, verify creator anonymization, and submit.

---

## 3. Judging Criteria & Deliverables Checklist

### Judging Weights
- **40% AI-native experience:** Feels like a capable colleague; understands goals without forms; makes decisions easier and adapts to pushback.
- **40% Prediction & reasoning:** Trained model beats baselines on later posts; each agent visibly shapes the plan; disagreements are settled sensibly; honest about uncertainty.
- **20% Technical execution:** Well put together, every model/tool earns its place, stable and reproducible.

### Final Deliverables
- [ ] **GitHub Repository:** Documented code, system design, and steps to reproduce results.
- [ ] **Live Prototype:** Working web or mobile interface for a non-technical manager.
- [ ] **PDF Report (≤ 5 pages):** Data, model, test results, and limits.
- [ ] **Demo Video (2 minutes):** Follows one manager from an unclear goal to a confident decision.
