# AgriClimate AI — LLM-Powered Climate-Aware Irrigation & Smart Agriculture Platform

AgriClimate AI is a full-stack **MERN + LLM** agricultural decision-support platform that combines soil sensor telemetry, live weather forecasts (Open-Meteo), deterministic FAO-style crop evapotranspiration (`ETc = Kc × ET0`) and pump calculations, and a provider-independent LLM integration (OpenAI GPT or xAI Grok) to answer three practical farmer questions:

1. **When should I irrigate?** (`IRRIGATE_NOW`, `DELAY_AND_REASSESS`, or `CONTINUE_MONITORING`)
2. **How much water should I apply?** (Deterministic gross depth in mm, total volume in liters, and estimated pump runtime)
3. **Why is this recommendation appropriate?** (Plain-language English & Hinglish explanation, weather reasoning, water conservation tips, and confidence/uncertainty disclosure)

---

## Repository Structure

```text
AgriClimate-AI/
├── frontend/          # React + Vite + Tailwind CSS + Recharts SaaS dashboard
├── backend/           # Node.js + Express + MongoDB (Mongoose) + OpenAI/Grok LLM layer
├── iot/               # Optional ESP32 firmware sketch + Python telemetry simulator
└── docker-compose.yml # Containerized MongoDB + Node.js Backend stack
```

## Key Features Implemented

- **7 MongoDB Collections**: `Users`, `Farms`, `Crops`, `SensorReadings`, `WeatherData`, `IrrigationLogs`, and auditable `Recommendations` (storing `inputSnapshot`, `modelVersion`, `confidence`, and `uncertainties`). Includes an automatic seeded in-memory demo fallback if MongoDB is not running locally.
- **Provider-Independent LLM Layer (`backend/src/services/aiService.js`)**: Supports switching between **OpenAI** (`OPENAI_API_KEY`, `OPENAI_MODEL`) and **xAI Grok** (`XAI_API_KEY`, `XAI_MODEL`) via `AI_PROVIDER` with strict JSON schema validation, timeouts, rate-limit handling, and exponential backoff retries.
- **Deterministic Agronomy & Climate Engine (`agronomyCalculator.js`)**: Water volume, pump runtime, energy consumption, fuel, CO2e emissions, and fixed-schedule baseline savings are always calculated deterministically in Node.js—never blindly trusted from LLM math.
- **Live Weather Integration**: Open-Meteo forecast API (`et0_fao_evapotranspiration`, rainfall amount, rain probability, wind, temperature, humidity) with offline fallback.
- **Pump Safety Interlocks (`pumpSafetyService.js`)**: AI never directly controls the ESP32. All pump commands pass through backend validation, dry-run sensor fault checks, 120-minute max runtime cap, and explicit farmer approval.
- **Value-Add Enhancements**:
  - **What-If Simulator**: Interactive sliders + one-click Wheat rain-delay & Tomato dry-stress presets.
  - **Bilingual Support (English / Hinglish)** for farmer explanations and assistant replies.
  - **Grounded Farmer Assistant**: Answers questions strictly from farm sensor readings, weather context, and validated engine outputs.

---

## Quick Start (Local Development)

No Python installation is required to run the application.

### 1. MERN Backend (`backend/`)
```bash
cd backend
cp .env.example .env
# Add your OPENAI_API_KEY (or set AI_PROVIDER=grok and add XAI_API_KEY) in .env
npm install
npm run dev
```
> **Note:** If local MongoDB is not running, the backend automatically starts with a seeded in-memory fallback (`ALLOW_IN_MEMORY_FALLBACK=true`) so you can immediately explore the app using **One-Click Demo Farmer Login** (`farmer@agriclimate.ai` / `farmer123`).

### 2. React Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 3. Docker Compose (MongoDB + Backend)
```bash
docker compose up --build
```
