# AgriClimate AI — Complete Project Reference & Runbook

**Project Title:** AI-Powered Climate-Aware Irrigation and Smart Agriculture System  
**Stack:** React + Tailwind CSS + Recharts (Frontend) | Node.js + Express + MongoDB/Mongoose (Backend) | OpenAI GPT / xAI Grok API (LLM Decision Support) | Open-Meteo API (Weather) | ESP32 + Capacitive Soil Moisture Sensor (Optional IoT)

---

## 1. Core Purpose & Questions Answered

AgriClimate AI replaces fixed-schedule guesswork with an auditable, weather-aware agricultural decision-support system answering three practical questions for farmers:
1. **When should I irrigate?** — Outputs `IRRIGATE_NOW`, `DELAY_AND_REASSESS`, or `CONTINUE_MONITORING` with recommended timing.
2. **How much water should I apply?** — Deterministically computes net & gross irrigation depth (`mm`), total field volume (`liters`), and estimated pump runtime (`minutes`) in Node.js.
3. **Why is this recommendation appropriate?** — Explains soil moisture, crop stage ($ET_c = K_c \times ET_0$), and effective rainfall reasoning in plain **English** and **Hinglish**, with explicit confidence levels and uncertainty disclosures.

---

## 2. System Architecture

```text
React + Tailwind Frontend (Vite :5173)
        ↕  REST / JSON (JWT Auth)
Node.js + Express Backend (:5000)
   ├── Open-Meteo Forecast API (ET0, Rain, Temp, RH, Wind)
   ├── LLM AI Layer (OpenAI GPT / xAI Grok via AI_PROVIDER)
   ├── Deterministic Agronomy & Climate Calculator (Node.js)
   ├── Pump Safety Service (120-min cap, dry-run & fault guard)
   └── MongoDB (7 collections, or seeded in-memory fallback)
        ▲
        │
ESP32 Telemetry & Relay (optional hardware / simulator)
```

---

## 3. Complete File Structure

### Root
- `docker-compose.yml` — Containerized orchestration for MongoDB and `backend`
- `README.md` — Quick-start developer guide
- `FINAL_PROJECT_GUIDE.md` — Consolidated project specification & runbook

### Frontend (`frontend/`)
- `package.json`, `vite.config.js`, `tailwind.config.js`, `postcss.config.js`, `index.html`
- `src/services/api.js` — Axios client with JWT interceptor and API wrappers
- `src/components/Navbar.jsx` — Responsive SaaS navigation, plot switcher, EN/Hinglish toggle
- `src/components/DecisionBanner.jsx` — Prominent LLM decision card, confidence badge, uncertainties, and conservation tips
- `src/charts/MoistureForecastChart.jsx` — Measured vs AI-estimated 24h/48h moisture projection with trigger line
- `src/charts/WaterBaselineChart.jsx` — AgriClimate AI vs Fixed-Schedule Baseline water comparison
- `src/pages/LoginPage.jsx` — Split-screen agri-tech authentication + One-Click Demo Farmer Login
- `src/pages/DashboardPage.jsx` — Executive farmer dashboard
- `src/pages/WhatIfSimulatorPage.jsx` — Interactive parameter sliders + presets
- `src/pages/FarmsCropsPage.jsx` — Farm registration, pump specs, crop & growth-stage management
- `src/pages/ClimateImpactPage.jsx` — Water/energy/CO2e savings ledger, cycle logger, and CSV export
- `src/pages/IotPumpPage.jsx` — Sensor calibration + ESP32 pump relay safety console
- `src/pages/AssistantAuditPage.jsx` — Grounded bilingual Farmer Assistant chat + auditable recommendation snapshots

### MERN Backend (`backend/`)
- `package.json`, `.env.example`, `Dockerfile`
- `src/server.js` — Express server entry point & health endpoint
- `src/config/db.js` — Mongoose connection with graceful seeded in-memory demo fallback
- `src/middleware/auth.js` — JWT bearer authentication & ESP32 `x-iot-key` validation
- `src/models/` — All 7 Mongoose schemas: `User.js`, `Farm.js`, `Crop.js`, `SensorReading.js`, `WeatherData.js`, `IrrigationLog.js`, `Recommendation.js`
- `src/services/`:
  - `dataStore.js` — Unified MongoDB / in-memory fallback persistence + demo seed data
  - `weatherService.js` — Live Open-Meteo API client with 30-min cache & offline fallback
  - `aiService.js` — Provider-independent LLM orchestrator (`openai` / `grok`)
  - `aiPrompt.js` — System & user prompt engineering for decision-support and assistant chat
  - `aiResponseValidator.js` — Input validation, JSON parsing, schema validation, and normalization
  - `agronomyCalculator.js` — Deterministic ETc, soil thresholds, volume, runtime, energy, and CO2e calculations
  - `aiProviders/httpClient.js` — Timeout, rate-limit, exponential backoff retry, and safe logging
  - `aiProviders/openaiProvider.js` — OpenAI Chat Completions provider
  - `aiProviders/grokProvider.js` — xAI Grok Chat Completions provider
  - `pumpSafetyService.js` — Relay state machine enforcing 120-min max duration & dry-run sensor check

### Optional IoT (`iot/`)
- `esp32_sensor/esp32_agriclimate.ino` — ESP32 firmware with capacitive ADC reading, telemetry POST, relay control, dry-run guard, and hardware manual stop
- `simulator.py` — Optional CLI Python simulator pushing ESP32 telemetry to `/api/iot/telemetry`

---

## 4. How to Run

### Prerequisites
- **Node.js 18+ LTS & npm**
- **MongoDB** (optional — if not running locally, the backend uses its seeded in-memory demo fallback automatically)
- **OpenAI API Key** or **xAI Grok API Key**

### Terminal 1 — MERN Backend
```bash
cd backend
copy .env.example .env
# Edit .env and set AI_PROVIDER, OPENAI_API_KEY / XAI_API_KEY
npm install
npm run dev
```

### Terminal 2 — React Frontend
```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** and click **"One-Click Demo Farmer Login"** (or sign in with `farmer@agriclimate.ai` / `farmer123`).
