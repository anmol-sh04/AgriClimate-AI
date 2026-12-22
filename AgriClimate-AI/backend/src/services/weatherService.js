import axios from 'axios';
import { db } from './dataStore.js';

function buildFallbackWeather(farm) {
  const lat = farm.location?.lat ?? 30.9;
  const isWheatDemo = String(farm.name || '').toLowerCase().includes('wheat');
  const now = new Date();
  const hourlyForecast = Array.from({ length: 12 }, (_, idx) => {
    const dt = new Date(now.getTime() + idx * 3600 * 1000);
    return {
      time: dt.toISOString(),
      tempC: Number((isWheatDemo ? 30 + Math.sin(idx / 3) * 3 : 33 + Math.sin(idx / 3) * 2).toFixed(1)),
      humidityPct: isWheatDemo ? 55 : 42,
      precipitationMm: isWheatDemo && idx >= 4 && idx <= 7 ? 3.0 : 0.0,
      precipitationProbabilityPct: isWheatDemo ? 80 : 15,
    };
  });

  const dailySummary = Array.from({ length: 5 }, (_, idx) => {
    const dt = new Date(now.getTime() + idx * 86400 * 1000);
    return {
      date: dt.toISOString().slice(0, 10),
      tempMaxC: isWheatDemo ? 33 - idx * 0.4 : 36,
      tempMinC: isWheatDemo ? 20 : 23,
      precipitationSumMm: idx === 0 && isWheatDemo ? 12.0 : idx === 2 ? 4.5 : 0.0,
      precipitationProbabilityMaxPct: idx === 0 && isWheatDemo ? 80 : 20,
      et0MmDay: isWheatDemo ? 4.8 : 5.9,
    };
  });

  return {
    farmId: String(farm._id),
    location: { lat, lon: farm.location?.lon ?? 75.85, region: farm.location?.region || 'Demo Region' },
    provider: 'fallback-synthetic',
    current: {
      airTempC: isWheatDemo ? 32.0 : 34.5,
      humidityPct: isWheatDemo ? 55 : 42,
      windSpeedKmh: 9.2,
      solarRadiationMj: 18.8,
      rainProbabilityPct: isWheatDemo ? 80 : 15,
      expectedRainfallMm: isWheatDemo ? 12.0 : 0.0,
      et0MmDay: isWheatDemo ? 4.8 : 5.9,
      conditionLabel: isWheatDemo ? 'Showers likely later today' : 'Warm & mostly dry',
    },
    hourlyForecast,
    dailySummary,
    fetchedAt: new Date(),
  };
}

export async function getOrFetchWeather(farm, forceRefresh = false) {
  const existing = await db.getLatestWeather(String(farm._id));
  const thirtyMinsAgo = Date.now() - 30 * 60 * 1000;
  if (!forceRefresh && existing && new Date(existing.fetchedAt).getTime() > thirtyMinsAgo) {
    return existing;
  }

  const lat = farm.location?.lat ?? 30.901;
  const lon = farm.location?.lon ?? 75.8573;

  try {
    const url = 'https://api.open-meteo.com/v1/forecast';
    const { data } = await axios.get(url, {
      timeout: 5000,
      params: {
        latitude: lat,
        longitude: lon,
        current: 'temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation',
        hourly: 'temperature_2m,relative_humidity_2m,precipitation_probability,precipitation',
        daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,et0_fao_evapotranspiration,shortwave_radiation_sum',
        forecast_days: 5,
        timezone: 'auto',
      },
    });

    const cur = data.current || {};
    const hourly = data.hourly || {};
    const daily = data.daily || {};

    const next24RainMm = (hourly.precipitation || []).slice(0, 24).reduce((s, v) => s + (Number(v) || 0), 0);
    const max24RainProb = Math.max(0, ...(hourly.precipitation_probability || [0]).slice(0, 24).map((v) => Number(v) || 0));

    const payload = {
      farmId: String(farm._id),
      location: { lat, lon, region: farm.location?.region || 'Farm Coordinates' },
      provider: 'open-meteo',
      current: {
        airTempC: Number(cur.temperature_2m ?? 28),
        humidityPct: Number(cur.relative_humidity_2m ?? 55),
        windSpeedKmh: Number(cur.wind_speed_10m ?? 8),
        solarRadiationMj: Number(daily.shortwave_radiation_sum?.[0] ?? 18.0),
        rainProbabilityPct: Math.round(max24RainProb),
        expectedRainfallMm: Number(next24RainMm.toFixed(1)),
        et0MmDay: Number(daily.et0_fao_evapotranspiration?.[0] ?? 4.8),
        conditionLabel: max24RainProb >= 60 && next24RainMm >= 4 ? 'Rain forecast within 24h' : 'Clear to partly cloudy',
      },
      hourlyForecast: (hourly.time || []).slice(0, 12).map((t, i) => ({
        time: t,
        tempC: hourly.temperature_2m?.[i] ?? 28,
        humidityPct: hourly.relative_humidity_2m?.[i] ?? 55,
        precipitationMm: hourly.precipitation?.[i] ?? 0,
        precipitationProbabilityPct: hourly.precipitation_probability?.[i] ?? 0,
      })),
      dailySummary: (daily.time || []).map((d, i) => ({
        date: d,
        tempMaxC: daily.temperature_2m_max?.[i] ?? 32,
        tempMinC: daily.temperature_2m_min?.[i] ?? 20,
        precipitationSumMm: daily.precipitation_sum?.[i] ?? 0,
        precipitationProbabilityMaxPct: daily.precipitation_probability_max?.[i] ?? 0,
        et0MmDay: daily.et0_fao_evapotranspiration?.[i] ?? 4.5,
      })),
      fetchedAt: new Date(),
    };

    return await db.saveWeather(payload);
  } catch (err) {
    console.warn(`[Weather] Open-Meteo fetch failed (${err.message}); using resilient fallback forecast.`);
    const fallback = buildFallbackWeather(farm);
    return await db.saveWeather(fallback);
  }
}
