import mongoose from 'mongoose';

const sensorReadingSchema = new mongoose.Schema(
  {
    farmId: { type: String, required: true, index: true },
    cropId: { type: String, default: null },
    soilMoisturePct: { type: Number, required: true, min: 0, max: 100 },
    rawAdcValue: { type: Number, default: null },
    soilTempC: { type: Number, default: 25.0 },
    ph: { type: Number, default: 6.8 },
    ecDsM: { type: Number, default: 0.45 },
    source: { type: String, enum: ['simulated', 'esp32', 'manual'], default: 'simulated' },
    calibrationContext: {
      dryAdc: { type: Number, default: 3200 },
      wetAdc: { type: Number, default: 1300 },
      depthCm: { type: Number, default: 15 },
      note: { type: String, default: 'Calibrated volumetric water content estimate' },
    },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export default mongoose.model('SensorReading', sensorReadingSchema);
