// Deterministic agronomic & climate-impact calculations in Node.js.
// The LLM provides qualitative reasoning, decision, and moisture estimates,
// while all physical quantities (volume, pump runtime, energy, CO2e, baseline)
// are calculated deterministically here.

const KC_MAP = {
  wheat: { initial: 0.45, vegetative: 0.85, flowering: 1.15, maturity: 0.4 },
  rice: { initial: 1.05, vegetative: 1.15, flowering: 1.2, maturity: 0.9 },
  maize: { initial: 0.4, vegetative: 0.85, flowering: 1.2, maturity: 0.55 },
  tomato: { initial: 0.5, vegetative: 0.85, flowering: 1.15, maturity: 0.8 },
  cotton: { initial: 0.45, vegetative: 0.8, flowering: 1.15, maturity: 0.65 },
  potato: { initial: 0.5, vegetative: 0.85, flowering: 1.15, maturity: 0.75 },
  sugarcane: { initial: 0.5, vegetative: 0.9, flowering: 1.25, maturity: 0.75 },
  soybean: { initial: 0.4, vegetative: 0.8, flowering: 1.15, maturity: 0.5 },
};

const SOIL_MAP = {
  sandy: { fc: 16, pwp: 7, inf: 0.88 },
  sandy_loam: { fc: 24, pwp: 11, inf: 0.82 },
  loamy: { fc: 32, pwp: 15, inf: 0.78 },
  silty: { fc: 36, pwp: 17, inf: 0.7 },
  clay: { fc: 42, pwp: 22, inf: 0.58 },
};

const EFFICIENCY_MAP = {
  drip: 0.9,
  sprinkler: 0.78,
  furrow: 0.65,
  flood: 0.55,
};

export function computeAgronomyMetrics(input) {
  const cropKey = String(input.crop_type || 'wheat').toLowerCase();
  const stageKey = String(input.growth_stage || 'vegetative').toLowerCase();
  const soilKey = String(input.soil_type || 'loamy').toLowerCase();
  const methodKey = String(input.irrigation_method || 'drip').toLowerCase();

  const soil = SOIL_MAP[soilKey] || SOIL_MAP.loamy;
  const kc = input.kc_override != null
    ? Number(input.kc_override)
    : (KC_MAP[cropKey]?.[stageKey] ?? 0.85);

  const et0 = Number(input.et0_mm_day ?? 4.8);
  const etc = Number((kc * et0).toFixed(2));
  const rainProb = Number(input.rain_probability_pct ?? 0);
  const expectedRain = Number(input.expected_rainfall_mm ?? 0);
  const effRain = rainProb >= 30
    ? Number((expectedRain * soil.inf * 0.85).toFixed(2))
    : 0;

  const trigger = Number((soil.fc - (soil.fc - soil.pwp) * 0.5).toFixed(1));
  const critical = Number((soil.pwp + (soil.fc - soil.pwp) * 0.25).toFixed(1));
  const target = Number((soil.fc - 1.5).toFixed(1));
  const efficiency = EFFICIENCY_MAP[methodKey] || 0.78;

  return {
    et0_mm_day: et0,
    kc,
    etc_mm_day: etc,
    effective_rainfall_mm: effRain,
    net_water_deficit_24h_mm: Number(Math.max(0, etc - effRain).toFixed(2)),
    root_depth_cm: 60,
    irrigation_efficiency: efficiency,
    soil_thresholds: {
      field_capacity_pct: soil.fc,
      wilting_point_pct: soil.pwp,
      trigger_moisture_pct: trigger,
      critical_stress_pct: critical,
      target_moisture_pct: target,
    },
  };
}

export function computeDeterministicIrrigationAndClimate(input, agronomy, decision, aiDepthMm) {
  const eff = agronomy.irrigation_efficiency;
  const areaHectares = Math.max(0.05, Number(input.area_hectares || 1));
  const flowRateLpm = Math.max(10, Number(input.flow_rate_lpm || 180));
  const pumpPowerKw = Math.max(0.1, Number(input.pump_power_kw || 3.7));
  const pumpType = String(input.pump_type || 'electric').toLowerCase();
  const emissionFactor = Number(input.emission_factor || (pumpType === 'diesel' ? 2.68 : 0.71));
  const currentMoisture = Number(input.soil_moisture_pct ?? 24);
  const fc = agronomy.soil_thresholds.field_capacity_pct;

  let grossDepthMm = 0;
  if (decision === 'IRRIGATE_NOW') {
    const fallbackDepth = Number((Math.max(10, (fc - currentMoisture) * 1.4) / eff).toFixed(1));
    const candidate = Number(aiDepthMm);
    grossDepthMm = Number.isFinite(candidate) && candidate > 0
      ? Number(Math.min(100, Math.max(5, candidate)).toFixed(1))
      : fallbackDepth;
  }

  const netDepthMm = Number((grossDepthMm * eff).toFixed(1));
  const volumeLiters = Math.round(grossDepthMm * areaHectares * 10000);
  const runtimeMinutes = volumeLiters > 0 ? Number((volumeLiters / flowRateLpm).toFixed(1)) : 0;
  const runtimeHours = runtimeMinutes / 60;

  const energyKwh = pumpType === 'electric' ? Number((runtimeHours * pumpPowerKw).toFixed(2)) : 0;
  const fuelLiters = pumpType === 'diesel' ? Number((runtimeHours * pumpPowerKw * 0.28).toFixed(2)) : 0;
  const co2eKg = Number(((pumpType === 'diesel' ? fuelLiters : energyKwh) * emissionFactor).toFixed(2));

  // Fixed-schedule baseline: 25 mm net depth applied regardless of weather/moisture
  const baselineDepthMm = Number((25 / eff).toFixed(1));
  const baselineVolumeLiters = Math.round(baselineDepthMm * areaHectares * 10000);
  const baselineHours = baselineVolumeLiters / flowRateLpm / 60;
  const baselineUsage = pumpType === 'diesel'
    ? baselineHours * pumpPowerKw * 0.28
    : baselineHours * pumpPowerKw;
  const baselineCo2eKg = Number((baselineUsage * emissionFactor).toFixed(2));

  const waterSavedLiters = Math.max(0, baselineVolumeLiters - volumeLiters);
  const waterSavedPct = baselineVolumeLiters > 0
    ? Number(((waterSavedLiters / baselineVolumeLiters) * 100).toFixed(1))
    : 0;
  const co2eSavedKg = Number(Math.max(0, baselineCo2eKg - co2eKg).toFixed(2));

  return {
    recommended_depth_mm: grossDepthMm,
    net_depth_mm: netDepthMm,
    recommended_volume_liters: volumeLiters,
    irrigation_efficiency: eff,
    climate_impact: {
      ai_strategy: {
        estimated_runtime_minutes: runtimeMinutes,
        estimated_energy_kwh: energyKwh,
        estimated_fuel_liters: fuelLiters,
        estimated_co2e_kg: co2eKg,
        emission_factor_used: emissionFactor,
      },
      fixed_baseline: {
        baseline_depth_mm: baselineDepthMm,
        baseline_volume_liters: baselineVolumeLiters,
        estimated_co2e_kg: baselineCo2eKg,
      },
      water_saved_liters: waterSavedLiters,
      water_saved_pct: waterSavedPct,
      co2e_saved_kg: co2eSavedKg,
    },
  };
}
