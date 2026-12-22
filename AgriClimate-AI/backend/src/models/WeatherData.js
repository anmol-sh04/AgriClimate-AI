import mongoose from 'mongoose';

const weatherDataSchema = new mongoose.Schema(
  {
    farmId: { type: String, required: true, index: true },
    location: {
      lat: Number,
      lon: Number,
      region: String,
    },
    provider: { type: String, enum: ['open-meteo', 'fallback-synthetic'], default: 'open-meteo' },
    current: {
      airTempC: Number,
      humidityPct: Number,
      windSpeedKmh: Number,
      solarRadiationMj: Number,
      rainProbabilityPct: Number,
      expectedRainfallMm: Number,
      et0MmDay: Number,
      conditionLabel: String,
    },
    hourlyForecast: [
      {
        time: String,
        tempC: Number,
        humidityPct: Number,
        precipitationMm: Number,
        precipitationProbabilityPct: Number,
      },
    ],
    dailySummary: [
      {
        date: String,
        tempMaxC: Number,
        tempMinC: Number,
        precipitationSumMm: Number,
        precipitationProbabilityMaxPct: Number,
        et0MmDay: Number,
      },
    ],
    fetchedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export default mongoose.model('WeatherData', weatherDataSchema);
