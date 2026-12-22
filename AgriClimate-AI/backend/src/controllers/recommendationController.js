import { db } from '../services/dataStore.js';
import { getOrFetchWeather } from '../services/weatherService.js';
import { AiProviderError, callAiAssistant, callAiRecommend, fetchAiModelInfo } from '../services/aiService.js';

async function buildFarmContextPayload(farm, overrides = {}) {
  const crops = await db.listCropsByFarm(String(farm._id));
  const activeCrop = crops.find((c) => c.status === 'active') || crops[0];
  const readings = await db.listSensorReadings(String(farm._id), 1);
  const latestReading = readings[0] || { soilMoisturePct: 24.0, soilTempC: 25.0 };
  const weather = await getOrFetchWeather(farm);
  const irrigLogs = await db.listIrrigationLogs(String(farm._id), 1);
  const prevLog = irrigLogs[0];
  const prevDepthMm = prevLog ? Number((prevLog.waterVolumeLiters / (farm.areaHectares * 10000)).toFixed(1)) : 0;

  return {
    farm,
    activeCrop,
    latestReading,
    weather,
    aiInput: {
      crop_type: overrides.crop_type || activeCrop?.cropType || 'wheat',
      growth_stage: overrides.growth_stage || activeCrop?.growthStage || 'vegetative',
      soil_type: overrides.soil_type || farm.soilType || 'loamy',
      area_hectares: Number(overrides.area_hectares ?? farm.areaHectares ?? 1.5),
      irrigation_method: overrides.irrigation_method || farm.irrigationMethod || 'drip',
      soil_moisture_pct: Number(overrides.soil_moisture_pct ?? latestReading.soilMoisturePct ?? 24.0),
      soil_temp_c: Number(overrides.soil_temp_c ?? latestReading.soilTempC ?? 25.0),
      air_temp_c: Number(overrides.air_temp_c ?? weather.current?.airTempC ?? 30.0),
      humidity_pct: Number(overrides.humidity_pct ?? weather.current?.humidityPct ?? 55.0),
      wind_speed_kmh: Number(overrides.wind_speed_kmh ?? weather.current?.windSpeedKmh ?? 8.0),
      solar_radiation_mj: Number(overrides.solar_radiation_mj ?? weather.current?.solarRadiationMj ?? 18.0),
      rain_probability_pct: Number(overrides.rain_probability_pct ?? weather.current?.rainProbabilityPct ?? 0.0),
      expected_rainfall_mm: Number(overrides.expected_rainfall_mm ?? weather.current?.expectedRainfallMm ?? 0.0),
      et0_mm_day: overrides.et0_mm_day ?? weather.current?.et0MmDay ?? null,
      prev_irrigation_mm: prevDepthMm,
      kc_override: activeCrop?.kcOverride ?? null,
      pump_type: farm.pumpSpec?.type || 'electric',
      pump_power_kw: farm.pumpSpec?.powerKw || 3.7,
      flow_rate_lpm: farm.pumpSpec?.flowRateLpm || 180,
      emission_factor: farm.pumpSpec?.emissionFactor || 0.71,
    },
  };
}

export async function generateRecommendation(req, res) {
  try {
    const farm = await db.findFarmById(req.params.farmId);
    if (!farm || String(farm.userId) !== String(req.user.id)) {
      return res.status(404).json({ message: 'Farm not found' });
    }

    const { activeCrop, aiInput } = await buildFarmContextPayload(farm, req.body || {});
    const aiResult = await callAiRecommend(aiInput, false);

    const saved = await db.createRecommendation({
      farmId: String(farm._id),
      cropId: activeCrop ? String(activeCrop._id) : null,
      inputSnapshot: aiInput,
      predictedSoilMoisture24h: aiResult.ml_prediction.predicted_soil_moisture_24h_pct,
      predictedSoilMoisture48h: aiResult.ml_prediction.predicted_soil_moisture_48h_pct,
      etcMmDay: aiResult.agronomy.etc_mm_day,
      effectiveRainfallMm: aiResult.agronomy.effective_rainfall_mm,
      decision: aiResult.decision,
      reasonCode: aiResult.reason_code,
      recommendedDepthMm: aiResult.recommended_depth_mm,
      recommendedVolumeLiters: aiResult.recommended_volume_liters,
      suggestedTiming: aiResult.suggested_timing,
      explanation: aiResult.explanation,
      explanationHi: aiResult.explanation_hi,
      weatherAnalysis: aiResult.weather_analysis,
      waterConservationTips: aiResult.water_conservation_tips,
      confidence: aiResult.confidence,
      uncertainties: aiResult.uncertainties,
      provider: aiResult.provider,
      climateImpact: aiResult.climate_impact,
      agentBreakdown: aiResult.agent_breakdown,
      modelVersion: aiResult.ml_prediction.model_version,
    });

    return res.status(201).json({ recommendation: saved, fullAnalysis: aiResult });
  } catch (err) {
    if (err instanceof AiProviderError) {
      return res.status(err.statusCode).json({
        message: err.message,
        code: err.code,
        provider: err.provider,
        retryable: err.retryable,
      });
    }
    return res.status(500).json({ message: 'Failed to generate recommendation', error: err.message });
  }
}

export async function listRecommendations(req, res) {
  const farm = await db.findFarmById(req.params.farmId);
  if (!farm || String(farm.userId) !== String(req.user.id)) {
    return res.status(404).json({ message: 'Farm not found' });
  }
  const recommendations = await db.listRecommendations(req.params.farmId, Number(req.query.limit || 20));
  return res.json({ recommendations });
}

export async function updateRecommendationAction(req, res) {
  const { actionTaken } = req.body;
  const updated = await db.updateRecommendation(req.params.id, { actionTaken });
  if (!updated) return res.status(404).json({ message: 'Recommendation not found' });
  return res.json({ recommendation: updated });
}

export async function simulateWhatIf(req, res) {
  try {
    const farm = await db.findFarmById(req.params.farmId);
    if (!farm || String(farm.userId) !== String(req.user.id)) {
      return res.status(404).json({ message: 'Farm not found' });
    }
    const { aiInput } = await buildFarmContextPayload(farm, req.body || {});
    const simulation = await callAiRecommend(aiInput, true);
    return res.json({ simulation, input: aiInput });
  } catch (err) {
    if (err instanceof AiProviderError) {
      return res.status(err.statusCode).json({
        message: err.message,
        code: err.code,
        provider: err.provider,
        retryable: err.retryable,
      });
    }
    return res.status(500).json({ message: 'Failed to run simulation', error: err.message });
  }
}

export async function chatWithAssistant(req, res) {
  try {
    const farm = await db.findFarmById(req.params.farmId);
    if (!farm || String(farm.userId) !== String(req.user.id)) {
      return res.status(404).json({ message: 'Farm not found' });
    }
    const { question, language = 'en', overrides = {} } = req.body;
    if (!question) return res.status(400).json({ message: 'Question is required' });
    const { aiInput } = await buildFarmContextPayload(farm, overrides);
    const recentRecs = await db.listRecommendations(String(farm._id), 1);
    const response = await callAiAssistant(question, language, aiInput, recentRecs[0] || null);
    return res.json({ response, context: aiInput });
  } catch (err) {
    if (err instanceof AiProviderError) {
      return res.status(err.statusCode).json({
        message: err.message,
        code: err.code,
        provider: err.provider,
        retryable: err.retryable,
      });
    }
    return res.status(500).json({ message: 'Assistant request failed', error: err.message });
  }
}

export async function getAiInfo(req, res) {
  const info = await fetchAiModelInfo();
  return res.json(info);
}
