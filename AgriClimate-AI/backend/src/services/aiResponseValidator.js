import { AiProviderError } from './aiProviders/httpClient.js';
import { computeDeterministicIrrigationAndClimate } from './agronomyCalculator.js';

const ALLOWED_DECISIONS = new Set(['IRRIGATE_NOW', 'DELAY_AND_REASSESS', 'CONTINUE_MONITORING']);
const ALLOWED_CONFIDENCE = new Set(['high', 'medium', 'low']);

export function validateFarmContextInput(raw = {}) {
  const missingFields = [];
  if (raw.soil_moisture_pct === undefined || raw.soil_moisture_pct === null || Number.isNaN(Number(raw.soil_moisture_pct))) {
    missingFields.push('soil_moisture_pct');
  }
  if (raw.et0_mm_day === undefined || raw.et0_mm_day === null) {
    missingFields.push('et0_mm_day (using default 4.8 mm/day)');
  }
  if (!raw.crop_type) missingFields.push('crop_type');
  if (!raw.soil_type) missingFields.push('soil_type');

  const clamp = (val, min, max, fallback) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, num));
  };

  const sanitized = {
    crop_type: String(raw.crop_type || 'wheat').toLowerCase(),
    growth_stage: String(raw.growth_stage || 'vegetative').toLowerCase(),
    soil_type: String(raw.soil_type || 'loamy').toLowerCase(),
    area_hectares: clamp(raw.area_hectares, 0.05, 5000, 1.5),
    irrigation_method: String(raw.irrigation_method || 'drip').toLowerCase(),
    soil_moisture_pct: clamp(raw.soil_moisture_pct, 0, 100, 24.0),
    soil_temp_c: clamp(raw.soil_temp_c, -10, 65, 25.0),
    air_temp_c: clamp(raw.air_temp_c, -20, 60, 30.0),
    humidity_pct: clamp(raw.humidity_pct, 0, 100, 55.0),
    wind_speed_kmh: clamp(raw.wind_speed_kmh, 0, 150, 8.0),
    solar_radiation_mj: clamp(raw.solar_radiation_mj, 0, 45, 18.0),
    rain_probability_pct: clamp(raw.rain_probability_pct, 0, 100, 0),
    expected_rainfall_mm: clamp(raw.expected_rainfall_mm, 0, 500, 0),
    et0_mm_day: clamp(raw.et0_mm_day, 0.5, 18, 4.8),
    prev_irrigation_mm: clamp(raw.prev_irrigation_mm, 0, 200, 0),
    kc_override: raw.kc_override != null ? clamp(raw.kc_override, 0.1, 2.0, null) : null,
    pump_type: String(raw.pump_type || 'electric').toLowerCase(),
    pump_power_kw: clamp(raw.pump_power_kw, 0.1, 200, 3.7),
    flow_rate_lpm: clamp(raw.flow_rate_lpm, 10, 10000, 180),
    emission_factor: clamp(raw.emission_factor, 0.05, 10, 0.71),
  };

  return { sanitized, missingFields };
}

function extractJsonObject(rawText, providerName) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        // fall through
      }
    }
    throw new AiProviderError(`${providerName} returned non-JSON output that could not be parsed.`, {
      code: 'AI_INVALID_RESPONSE',
      statusCode: 502,
      provider: providerName,
      retryable: false,
    });
  }
}

export function validateAndNormalizeAiResponse(rawText, { providerName, modelUsed, input, agronomy, missingFields }) {
  const parsed = extractJsonObject(rawText, providerName);

  const decision = String(parsed.decision || '').trim().toUpperCase();
  if (!ALLOWED_DECISIONS.has(decision)) {
    throw new AiProviderError(`${providerName} returned invalid irrigation decision "${parsed.decision}".`, {
      code: 'AI_INVALID_RESPONSE',
      statusCode: 502,
      provider: providerName,
      retryable: false,
    });
  }

  const pred24 = Number(parsed.predictions?.soil_moisture_24h);
  const pred48 = Number(parsed.predictions?.soil_moisture_48h);
  if (!Number.isFinite(pred24) || pred24 < 0 || pred24 > 100 || !Number.isFinite(pred48) || pred48 < 0 || pred48 > 100) {
    throw new AiProviderError(`${providerName} returned out-of-range soil moisture predictions.`, {
      code: 'AI_INVALID_RESPONSE',
      statusCode: 502,
      provider: providerName,
      retryable: false,
    });
  }

  const confidenceRaw = String(parsed.confidence || 'medium').toLowerCase();
  const confidence = ALLOWED_CONFIDENCE.has(confidenceRaw) ? confidenceRaw : 'medium';

  const explanationEn = String(parsed.explanation?.english || '').trim();
  const explanationHi = String(parsed.explanation?.hinglish || '').trim();
  if (!explanationEn) {
    throw new AiProviderError(`${providerName} omitted the farmer explanation.`, {
      code: 'AI_INVALID_RESPONSE',
      statusCode: 502,
      provider: providerName,
      retryable: false,
    });
  }

  const suggestedTiming = String(
    parsed.irrigation?.suggested_timing ||
      (decision === 'IRRIGATE_NOW'
        ? 'Early morning or late evening'
        : decision === 'DELAY_AND_REASSESS'
          ? 'Reassess after expected rainfall window'
          : 'Continue monitoring; reassess in 24 hours')
  ).trim();

  const weatherSummary = String(
    parsed.weather_analysis?.summary ||
      `Expected rainfall ${input.expected_rainfall_mm} mm (${input.rain_probability_pct}% probability), ET0 ${agronomy.et0_mm_day} mm/day.`
  ).trim();

  const uncertainties = Array.isArray(parsed.uncertainties)
    ? parsed.uncertainties.map((u) => String(u).trim()).filter(Boolean)
    : [];
  for (const mf of missingFields) {
    if (!uncertainties.some((u) => u.toLowerCase().includes(mf.toLowerCase()))) {
      uncertainties.push(`Missing/defaulted input: ${mf}`);
    }
  }

  const tips = Array.isArray(parsed.water_conservation_tips)
    ? parsed.water_conservation_tips.map((t) => String(t).trim()).filter(Boolean)
    : [];

  // Deterministic Node.js calculation for water volume, runtime, energy, CO2e, and baseline
  const deterministic = computeDeterministicIrrigationAndClimate(
    input,
    agronomy,
    decision,
    parsed.irrigation?.recommended_depth_mm
  );

  const modelVersion = `${providerName}:${modelUsed}`;

  // Canonical structured LLM response + legacy-compatible fields for MongoDB & UI
  return {
    decision,
    reason_code: `LLM_${providerName.toUpperCase()}`,
    suggested_timing: suggestedTiming,
    recommended_depth_mm: deterministic.recommended_depth_mm,
    net_depth_mm: deterministic.net_depth_mm,
    recommended_volume_liters: deterministic.recommended_volume_liters,
    irrigation_efficiency: deterministic.irrigation_efficiency,
    predictions: {
      soil_moisture_24h: Number(pred24.toFixed(1)),
      soil_moisture_48h: Number(pred48.toFixed(1)),
      unit: 'percentage',
      is_ai_estimate: true,
    },
    irrigation: {
      required: decision === 'IRRIGATE_NOW',
      recommended_depth_mm: deterministic.recommended_depth_mm,
      water_volume_liters: deterministic.recommended_volume_liters,
      suggested_timing: suggestedTiming,
    },
    weather_analysis: {
      rainfall_considered: Boolean(parsed.weather_analysis?.rainfall_considered ?? input.expected_rainfall_mm > 0),
      summary: weatherSummary,
    },
    explanation: explanationEn,
    explanation_hi: explanationHi || explanationEn,
    explanation_i18n: {
      english: explanationEn,
      hinglish: explanationHi || explanationEn,
    },
    water_conservation_tips: tips,
    confidence,
    uncertainties,
    provider: providerName,
    model_version: modelVersion,
    agronomy,
    ml_prediction: {
      predicted_soil_moisture_24h_pct: Number(pred24.toFixed(1)),
      predicted_soil_moisture_48h_pct: Number(pred48.toFixed(1)),
      model_version: modelVersion,
      is_ai_estimate: true,
    },
    climate_impact: deterministic.climate_impact,
    agent_breakdown: [
      {
        agent: 'LLM Agronomic Advisor',
        status: decision,
        summary: `${providerName} (${modelUsed}) • Confidence: ${confidence}. 24h est: ${Number(pred24.toFixed(1))}%, 48h est: ${Number(pred48.toFixed(1))}%.`,
      },
      {
        agent: 'Weather Context',
        status: input.rain_probability_pct >= 50 ? 'RAIN_EXPECTED' : 'DRY_WINDOW',
        summary: weatherSummary,
      },
      {
        agent: 'Deterministic Calculator',
        status: 'VERIFIED',
        summary: `ETc=${agronomy.etc_mm_day} mm/day, Volume=${deterministic.recommended_volume_liters} L, Runtime=${deterministic.climate_impact.ai_strategy.estimated_runtime_minutes} min.`,
      },
      {
        agent: 'Climate Impact',
        status: 'OPTIMIZED',
        summary: `Saves ${deterministic.climate_impact.water_saved_liters} L (${deterministic.climate_impact.water_saved_pct}%) & ${deterministic.climate_impact.co2e_saved_kg} kg CO2e vs fixed schedule.`,
      },
    ],
  };
}

export function validateAssistantResponse(rawText, { providerName, modelUsed }) {
  const parsed = extractJsonObject(rawText, providerName);
  const reply = String(parsed.reply || '').trim();
  if (!reply) {
    throw new AiProviderError(`${providerName} returned an empty assistant reply.`, {
      code: 'AI_INVALID_RESPONSE',
      statusCode: 502,
      provider: providerName,
      retryable: false,
    });
  }
  return {
    reply,
    topic: String(parsed.topic || 'irrigation_advice'),
    water_conservation_tips: Array.isArray(parsed.water_conservation_tips)
      ? parsed.water_conservation_tips.map((t) => String(t).trim()).filter(Boolean)
      : [],
    uncertainties: Array.isArray(parsed.uncertainties)
      ? parsed.uncertainties.map((u) => String(u).trim()).filter(Boolean)
      : [],
    provider: providerName,
    model_version: `${providerName}:${modelUsed}`,
  };
}
