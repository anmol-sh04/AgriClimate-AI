import mongoose from 'mongoose';

const cropSchema = new mongoose.Schema(
  {
    farmId: { type: String, required: true, index: true },
    cropType: {
      type: String,
      enum: ['wheat', 'rice', 'maize', 'tomato', 'cotton', 'sugarcane', 'potato', 'soybean'],
      required: true,
    },
    growthStage: {
      type: String,
      enum: ['initial', 'vegetative', 'flowering', 'maturity'],
      default: 'vegetative',
    },
    plantingDate: { type: Date, default: Date.now },
    kcOverride: { type: Number, default: null },
    status: { type: String, enum: ['active', 'harvested'], default: 'active' },
  },
  { timestamps: true }
);

export default mongoose.model('Crop', cropSchema);
