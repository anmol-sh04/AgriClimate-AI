import mongoose from 'mongoose';

const recommendationSchema = new mongoose.Schema(
  {
    farmId: { type: String, required: true, index: true },
    cropId: { type: String, default: null },
    inputSnapshot: { type: mongoose.Schema.Types.Mixed, required: true },
    predictedSoilMoisture24h: { type: Number, required: true },
    predictedSoilMoisture48h: { type: Number, required: true },
    etcMmDay: { type: Number, required: true },
    effectiveRainfallMm: { type: Number, required: true },
    decision: {
      type: String,
      enum: ['IRRIGATE_NOW', 'DELAY_AND_REASSESS', 'CONTINUE_MONITORING'],
      required: true,
    },
    reasonCode: { type: String, default: '' },
    recommendedDepthMm: { type: Number, default: 0 },
    recommendedVolumeLiters: { type: Number, default: 0 },
    suggestedTiming: { type: String, default: '' },
    explanation: { type: String, required: true },
    explanationHi: { type: String, default: '' },
    weatherAnalysis: { type: mongoose.Schema.Types.Mixed, default: {} },
    waterConservationTips: { type: [String], default: [] },
    confidence: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    uncertainties: { type: [String], default: [] },
    provider: { type: String, default: 'openai' },
    climateImpact: { type: mongoose.Schema.Types.Mixed, default: {} },
    agentBreakdown: { type: Array, default: [] },
    modelVersion: { type: String, required: true },
    actionTaken: { type: String, enum: ['pending', 'approved', 'delayed', 'dismissed'], default: 'pending' },
  },
  { timestamps: true }
);

export default mongoose.model('Recommendation', recommendationSchema);
