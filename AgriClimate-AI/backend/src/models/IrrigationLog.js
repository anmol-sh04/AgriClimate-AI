import mongoose from 'mongoose';

const irrigationLogSchema = new mongoose.Schema(
  {
    farmId: { type: String, required: true, index: true },
    cropId: { type: String, default: null },
    durationMinutes: { type: Number, required: true, min: 0 },
    waterVolumeLiters: { type: Number, required: true, min: 0 },
    baselineWaterLiters: { type: Number, default: 0 },
    energyKwh: { type: Number, default: 0 },
    fuelLiters: { type: Number, default: 0 },
    estimatedCo2eKg: { type: Number, default: 0 },
    baselineCo2eKg: { type: Number, default: 0 },
    mode: { type: String, enum: ['manual', 'automatic'], default: 'manual' },
    notes: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export default mongoose.model('IrrigationLog', irrigationLogSchema);
