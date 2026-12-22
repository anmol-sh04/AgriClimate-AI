import React, { useState } from 'react';
import { SlidersHorizontal, Sparkles, FlaskConical, AlertTriangle } from 'lucide-react';
import { aiApi } from '../services/api';
import DecisionBanner from '../components/DecisionBanner';

const CROPS = ['wheat', 'rice', 'maize', 'tomato', 'cotton', 'sugarcane', 'potato', 'soybean'];
const STAGES = ['initial', 'vegetative', 'flowering', 'maturity'];
const SOILS = ['sandy', 'sandy_loam', 'loamy', 'silty', 'clay'];

export default function WhatIfSimulatorPage({ farm, language }) {
  const [form, setForm] = useState({
    crop_type: 'wheat',
    growth_stage: 'vegetative',
    soil_type: 'loamy',
    soil_moisture_pct: 24,
    air_temp_c: 32,
    humidity_pct: 55,
    rain_probability_pct: 80,
    expected_rainfall_mm: 12,
    area_hectares: farm?.areaHectares || 2.0,
    irrigation_method: farm?.irrigationMethod || 'drip',
  });

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [simError, setSimError] = useState(null);

  async function runSimulation(customForm = form) {
    if (!farm) return;
    setLoading(true);
    setSimError(null);
    try {
      const data = await aiApi.simulate(farm._id, customForm);
      setResult(data.simulation);
    } catch (err) {
      setSimError({
        message: err.response?.data?.message || err.message || 'Simulation failed.',
        provider: err.response?.data?.provider,
      });
    } finally {
      setLoading(false);
    }
  }

  function loadWheatPreset() {
    const preset = {
      ...form,
      crop_type: 'wheat',
      growth_stage: 'vegetative',
      soil_type: 'loamy',
      soil_moisture_pct: 24,
      air_temp_c: 32,
      humidity_pct: 55,
      rain_probability_pct: 80,
      expected_rainfall_mm: 12,
    };
    setForm(preset);
    runSimulation(preset);
  }

  function loadHeatwavePreset() {
    const preset = {
      ...form,
      crop_type: 'tomato',
      growth_stage: 'flowering',
      soil_type: 'sandy_loam',
      soil_moisture_pct: 13,
      air_temp_c: 38,
      humidity_pct: 30,
      rain_probability_pct: 10,
      expected_rainfall_mm: 0,
    };
    setForm(preset);
    runSimulation(preset);
  }

  const normalizedRec = result
    ? {
        decision: result.decision,
        recommendedDepthMm: result.recommended_depth_mm,
        recommendedVolumeLiters: result.recommended_volume_liters,
        suggestedTiming: result.suggested_timing,
        etcMmDay: result.agronomy.etc_mm_day,
        effectiveRainfallMm: result.agronomy.effective_rainfall_mm,
        explanation: result.explanation,
        explanationHi: result.explanation_hi,
        weatherAnalysis: result.weather_analysis,
        waterConservationTips: result.water_conservation_tips,
        confidence: result.confidence,
        uncertainties: result.uncertainties,
        modelVersion: result.ml_prediction.model_version,
        climateImpact: result.climate_impact,
        agentBreakdown: result.agent_breakdown,
      }
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200">
            <FlaskConical className="h-3 w-3" />
            SIMULATION MODE — Hypothetical Scenarios (Does Not Affect Real Sensors)
          </div>
          <h2 className="mt-2 flex items-center gap-2 text-lg font-extrabold text-forest-950">
            <SlidersHorizontal className="h-5 w-5 text-emerald-700" />
            Interactive What-If Irrigation Simulator
          </h2>
          <p className="text-xs text-slate-500">
            Experiment with soil moisture, rainfall, temperature, and crop conditions to see how the LLM responds.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={loadWheatPreset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-900 transition hover:bg-sky-100"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Wheat Rain-Delay Preset
          </button>
          <button
            onClick={loadHeatwavePreset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
          >
            Tomato Dry-Stress Preset
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm lg:col-span-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Crop</label>
              <select
                value={form.crop_type}
                onChange={(e) => setForm({ ...form, crop_type: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-2.5 py-2 text-sm capitalize"
              >
                {CROPS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Growth Stage</label>
              <select
                value={form.growth_stage}
                onChange={(e) => setForm({ ...form, growth_stage: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-2.5 py-2 text-sm capitalize"
              >
                {STAGES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Soil Type</label>
            <select
              value={form.soil_type}
              onChange={(e) => setForm({ ...form, soil_type: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-2.5 py-2 text-sm capitalize"
            >
              {SOILS.map((s) => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Simulated Soil Moisture</span>
              <span className="text-emerald-700">{form.soil_moisture_pct}%</span>
            </div>
            <input
              type="range"
              min="8"
              max="42"
              step="0.5"
              value={form.soil_moisture_pct}
              onChange={(e) => setForm({ ...form, soil_moisture_pct: Number(e.target.value) })}
              className="mt-1.5 w-full accent-emerald-700"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Air Temperature</span>
              <span className="text-amber-700">{form.air_temp_c}°C</span>
            </div>
            <input
              type="range"
              min="12"
              max="46"
              step="1"
              value={form.air_temp_c}
              onChange={(e) => setForm({ ...form, air_temp_c: Number(e.target.value) })}
              className="mt-1.5 w-full accent-amber-600"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Rain Probability</span>
              <span className="text-sky-700">{form.rain_probability_pct}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={form.rain_probability_pct}
              onChange={(e) => setForm({ ...form, rain_probability_pct: Number(e.target.value) })}
              className="mt-1.5 w-full accent-sky-600"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Expected Rainfall (24h)</span>
              <span className="text-sky-700">{form.expected_rainfall_mm} mm</span>
            </div>
            <input
              type="range"
              min="0"
              max="40"
              step="1"
              value={form.expected_rainfall_mm}
              onChange={(e) => setForm({ ...form, expected_rainfall_mm: Number(e.target.value) })}
              className="mt-1.5 w-full accent-sky-600"
            />
          </div>

          <button
            type="button"
            onClick={() => runSimulation()}
            disabled={loading}
            className="w-full rounded-xl bg-forest-900 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-forest-800 disabled:opacity-50"
          >
            {loading ? 'Running Simulation...' : 'Run What-If Simulation'}
          </button>
        </div>

        {/* Results */}
        <div className="space-y-4 lg:col-span-8">
          {simError ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="h-5 w-5 text-amber-700" />
                Simulation Unavailable
              </div>
              <p className="mt-1 text-xs">{simError.message}</p>
            </div>
          ) : normalizedRec ? (
            <>
              <DecisionBanner
                recommendation={normalizedRec}
                fullAnalysis={result}
                language={language}
                onRefreshDecision={() => runSimulation()}
                loading={loading}
              />

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">AI-Estimated 24h Moisture</div>
                  <div className="mt-1 text-2xl font-extrabold text-forest-950">
                    {result.ml_prediction.predicted_soil_moisture_24h_pct}%
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    48h est: {result.ml_prediction.predicted_soil_moisture_48h_pct}%
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">Deterministic Thresholds</div>
                  <div className="mt-1 text-lg font-extrabold text-forest-950">
                    Trigger: {result.agronomy.soil_thresholds.trigger_moisture_pct}%
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    FC: {result.agronomy.soil_thresholds.field_capacity_pct}% • PWP:{' '}
                    {result.agronomy.soil_thresholds.wilting_point_pct}%
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">Simulated Runtime</div>
                  <div className="mt-1 text-2xl font-extrabold text-forest-950">
                    {result.climate_impact.ai_strategy.estimated_runtime_minutes} min
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    CO2e: {result.climate_impact.ai_strategy.estimated_co2e_kg} kg
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-forest-200 bg-white p-8 text-center">
              <FlaskConical className="h-9 w-9 text-emerald-600" />
              <h3 className="mt-3 text-sm font-bold text-forest-950">No Simulation Run Yet</h3>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                Adjust the sliders on the left or choose a quick preset to test how weather and soil changes affect
                the LLM irrigation recommendation.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
