import mongoose from 'mongoose';

const farmSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    location: {
      region: { type: String, default: 'Punjab, India' },
      lat: { type: Number, required: true, default: 30.901 },
      lon: { type: Number, required: true, default: 75.8573 },
    },
    areaHectares: { type: Number, required: true, min: 0.05, default: 1.5 },
    soilType: {
      type: String,
      enum: ['sandy', 'sandy_loam', 'loamy', 'silty', 'clay'],
      default: 'loamy',
    },
    irrigationMethod: {
      type: String,
      enum: ['drip', 'sprinkler', 'furrow', 'flood'],
      default: 'drip',
    },
    pumpSpec: {
      type: { type: String, enum: ['electric', 'diesel'], default: 'electric' },
      powerKw: { type: Number, default: 3.7 },
      flowRateLpm: { type: Number, default: 180 },
      emissionFactor: { type: Number, default: 0.71 },
    },
    esp32DeviceId: { type: String, default: 'ESP32-AGRI-01' },
  },
  { timestamps: true }
);

export default mongoose.model('Farm', farmSchema);
