import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { isUsingFallbackStore } from '../config/db.js';
import User from '../models/User.js';
import Farm from '../models/Farm.js';
import Crop from '../models/Crop.js';
import SensorReading from '../models/SensorReading.js';
import WeatherData from '../models/WeatherData.js';
import IrrigationLog from '../models/IrrigationLog.js';
import Recommendation from '../models/Recommendation.js';

const memory = {
  users: [],
  farms: [],
  crops: [],
  sensorReadings: [],
  weatherData: [],
  irrigationLogs: [],
  recommendations: [],
};

let seeded = false;

function buildSeedData(demoUserId, farm1Id, farm2Id, crop1Id, crop2Id) {
  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 3600 * 1000);
  const daysAgo = (d) => new Date(now - d * 24 * 3600 * 1000);

  const farms = [
    {
      _id: farm1Id,
      userId: demoUserId,
      name: 'Green Valley Wheat Plot',
      location: { region: 'Ludhiana, Punjab', lat: 30.901, lon: 75.8573 },
      areaHectares: 2.0,
      soilType: 'loamy',
      irrigationMethod: 'drip',
      pumpSpec: { type: 'electric', powerKw: 3.7, flowRateLpm: 200, emissionFactor: 0.71 },
      esp32DeviceId: 'ESP32-AGRI-01',
      createdAt: daysAgo(30),
    },
    {
      _id: farm2Id,
      userId: demoUserId,
      name: 'Suncrest Tomato Field',
      location: { region: 'Nashik, Maharashtra', lat: 19.9975, lon: 73.7898 },
      areaHectares: 1.2,
      soilType: 'sandy_loam',
      irrigationMethod: 'drip',
      pumpSpec: { type: 'electric', powerKw: 2.5, flowRateLpm: 150, emissionFactor: 0.71 },
      esp32DeviceId: 'ESP32-AGRI-02',
      createdAt: daysAgo(20),
    },
  ];

  const crops = [
    {
      _id: crop1Id,
      farmId: farm1Id,
      cropType: 'wheat',
      growthStage: 'vegetative',
      plantingDate: daysAgo(42),
      kcOverride: null,
      status: 'active',
    },
    {
      _id: crop2Id,
      farmId: farm2Id,
      cropType: 'tomato',
      growthStage: 'flowering',
      plantingDate: daysAgo(50),
      kcOverride: null,
      status: 'active',
    },
  ];

  const sensorReadings = [
    { _id: randomUUID(), farmId: farm1Id, cropId: crop1Id, soilMoisturePct: 28.4, soilTempC: 23.1, ph: 6.9, ecDsM: 0.42, source: 'simulated', timestamp: hoursAgo(48) },
    { _id: randomUUID(), farmId: farm1Id, cropId: crop1Id, soilMoisturePct: 26.8, soilTempC: 24.0, ph: 6.8, ecDsM: 0.43, source: 'simulated', timestamp: hoursAgo(36) },
    { _id: randomUUID(), farmId: farm1Id, cropId: crop1Id, soilMoisturePct: 25.5, soilTempC: 24.8, ph: 6.8, ecDsM: 0.44, source: 'simulated', timestamp: hoursAgo(24) },
    { _id: randomUUID(), farmId: farm1Id, cropId: crop1Id, soilMoisturePct: 24.6, soilTempC: 25.2, ph: 6.8, ecDsM: 0.45, source: 'simulated', timestamp: hoursAgo(12) },
    { _id: randomUUID(), farmId: farm1Id, cropId: crop1Id, soilMoisturePct: 24.0, soilTempC: 25.6, ph: 6.8, ecDsM: 0.45, source: 'simulated', timestamp: hoursAgo(1) },
    { _id: randomUUID(), farmId: farm2Id, cropId: crop2Id, soilMoisturePct: 16.5, soilTempC: 27.1, ph: 6.5, ecDsM: 0.58, source: 'simulated', timestamp: hoursAgo(24) },
    { _id: randomUUID(), farmId: farm2Id, cropId: crop2Id, soilMoisturePct: 14.2, soilTempC: 28.4, ph: 6.5, ecDsM: 0.60, source: 'simulated', timestamp: hoursAgo(12) },
    { _id: randomUUID(), farmId: farm2Id, cropId: crop2Id, soilMoisturePct: 13.4, soilTempC: 28.9, ph: 6.5, ecDsM: 0.61, source: 'simulated', timestamp: hoursAgo(1) },
  ];

  const irrigationLogs = [
    {
      _id: randomUUID(),
      farmId: farm1Id,
      cropId: crop1Id,
      durationMinutes: 95,
      waterVolumeLiters: 19000,
      baselineWaterLiters: 31000,
      energyKwh: 5.86,
      fuelLiters: 0,
      estimatedCo2eKg: 4.16,
      baselineCo2eKg: 6.79,
      mode: 'manual',
      notes: 'AI-scheduled vegetative stage drip cycle',
      timestamp: daysAgo(6),
    },
    {
      _id: randomUUID(),
      farmId: farm1Id,
      cropId: crop1Id,
      durationMinutes: 80,
      waterVolumeLiters: 16000,
      baselineWaterLiters: 29500,
      energyKwh: 4.93,
      fuelLiters: 0,
      estimatedCo2eKg: 3.5,
      baselineCo2eKg: 6.46,
      mode: 'automatic',
      notes: 'Reduced depth due to 8mm effective rain',
      timestamp: daysAgo(3),
    },
    {
      _id: randomUUID(),
      farmId: farm2Id,
      cropId: crop2Id,
      durationMinutes: 70,
      waterVolumeLiters: 10500,
      baselineWaterLiters: 18000,
      energyKwh: 2.92,
      fuelLiters: 0,
      estimatedCo2eKg: 2.07,
      baselineCo2eKg: 3.55,
      mode: 'manual',
      notes: 'Flowering stage root-zone top-up',
      timestamp: daysAgo(2),
    },
  ];

  return { farms, crops, sensorReadings, irrigationLogs };
}

export async function ensureSeedData() {
  if (seeded) return;
  const demoEmail = 'farmer@agriclimate.ai';
  const passwordHash = await bcrypt.hash('farmer123', 10);

  if (isUsingFallbackStore()) {
    const existing = memory.users.find((u) => u.email === demoEmail);
    if (!existing) {
      const userId = 'demo-user-001';
      const farm1Id = 'demo-farm-001';
      const farm2Id = 'demo-farm-002';
      const crop1Id = 'demo-crop-001';
      const crop2Id = 'demo-crop-002';
      memory.users.push({
        _id: userId,
        name: 'Aarav Singh (Demo Farmer)',
        email: demoEmail,
        passwordHash,
        role: 'farmer',
        languagePreference: 'en',
        preferences: { unitSystem: 'metric', notificationsEnabled: true },
        createdAt: new Date(),
      });
      const seed = buildSeedData(userId, farm1Id, farm2Id, crop1Id, crop2Id);
      memory.farms.push(...seed.farms);
      memory.crops.push(...seed.crops);
      memory.sensorReadings.push(...seed.sensorReadings);
      memory.irrigationLogs.push(...seed.irrigationLogs);
    }
    seeded = true;
    return;
  }

  const existingUser = await User.findOne({ email: demoEmail });
  if (!existingUser) {
    const user = await User.create({
      name: 'Aarav Singh (Demo Farmer)',
      email: demoEmail,
      passwordHash,
      role: 'farmer',
      languagePreference: 'en',
    });
    const farm1 = await Farm.create({
      userId: user._id.toString(),
      name: 'Green Valley Wheat Plot',
      location: { region: 'Ludhiana, Punjab', lat: 30.901, lon: 75.8573 },
      areaHectares: 2.0,
      soilType: 'loamy',
      irrigationMethod: 'drip',
      pumpSpec: { type: 'electric', powerKw: 3.7, flowRateLpm: 200, emissionFactor: 0.71 },
      esp32DeviceId: 'ESP32-AGRI-01',
    });
    const farm2 = await Farm.create({
      userId: user._id.toString(),
      name: 'Suncrest Tomato Field',
      location: { region: 'Nashik, Maharashtra', lat: 19.9975, lon: 73.7898 },
      areaHectares: 1.2,
      soilType: 'sandy_loam',
      irrigationMethod: 'drip',
      pumpSpec: { type: 'electric', powerKw: 2.5, flowRateLpm: 150, emissionFactor: 0.71 },
      esp32DeviceId: 'ESP32-AGRI-02',
    });
    const crop1 = await Crop.create({
      farmId: farm1._id.toString(),
      cropType: 'wheat',
      growthStage: 'vegetative',
      plantingDate: new Date(Date.now() - 42 * 86400000),
      status: 'active',
    });
    const crop2 = await Crop.create({
      farmId: farm2._id.toString(),
      cropType: 'tomato',
      growthStage: 'flowering',
      plantingDate: new Date(Date.now() - 50 * 86400000),
      status: 'active',
    });
    const seed = buildSeedData(
      user._id.toString(),
      farm1._id.toString(),
      farm2._id.toString(),
      crop1._id.toString(),
      crop2._id.toString()
    );
    await SensorReading.insertMany(seed.sensorReadings.map(({ _id, ...rest }) => rest));
    await IrrigationLog.insertMany(seed.irrigationLogs.map(({ _id, ...rest }) => rest));
  }
  seeded = true;
}

const clean = (doc) => (doc && typeof doc.toObject === 'function' ? doc.toObject() : doc);

export const db = {
  async findUserByEmail(email) {
    if (isUsingFallbackStore()) return memory.users.find((u) => u.email === email.toLowerCase()) || null;
    return clean(await User.findOne({ email: email.toLowerCase() }));
  },
  async findUserById(id) {
    if (isUsingFallbackStore()) return memory.users.find((u) => String(u._id) === String(id)) || null;
    return clean(await User.findById(id));
  },
  async createUser(data) {
    if (isUsingFallbackStore()) {
      const doc = { _id: randomUUID(), ...data, createdAt: new Date() };
      memory.users.push(doc);
      return doc;
    }
    return clean(await User.create(data));
  },
  async updateUser(id, updates) {
    if (isUsingFallbackStore()) {
      const idx = memory.users.findIndex((u) => String(u._id) === String(id));
      if (idx === -1) return null;
      memory.users[idx] = { ...memory.users[idx], ...updates };
      return memory.users[idx];
    }
    return clean(await User.findByIdAndUpdate(id, updates, { new: true }));
  },

  async listFarmsByUser(userId) {
    if (isUsingFallbackStore()) return memory.farms.filter((f) => String(f.userId) === String(userId));
    return (await Farm.find({ userId: String(userId) }).sort({ createdAt: -1 })).map(clean);
  },
  async findFarmById(farmId) {
    if (isUsingFallbackStore()) return memory.farms.find((f) => String(f._id) === String(farmId)) || null;
    return clean(await Farm.findById(farmId));
  },
  async findFarmByDeviceId(deviceId) {
    if (isUsingFallbackStore()) return memory.farms.find((f) => f.esp32DeviceId === deviceId) || null;
    return clean(await Farm.findOne({ esp32DeviceId: deviceId }));
  },
  async createFarm(data) {
    if (isUsingFallbackStore()) {
      const doc = { _id: randomUUID(), ...data, createdAt: new Date() };
      memory.farms.push(doc);
      return doc;
    }
    return clean(await Farm.create(data));
  },
  async updateFarm(farmId, updates) {
    if (isUsingFallbackStore()) {
      const idx = memory.farms.findIndex((f) => String(f._id) === String(farmId));
      if (idx === -1) return null;
      memory.farms[idx] = { ...memory.farms[idx], ...updates };
      return memory.farms[idx];
    }
    return clean(await Farm.findByIdAndUpdate(farmId, updates, { new: true }));
  },
  async deleteFarm(farmId) {
    if (isUsingFallbackStore()) {
      memory.farms = memory.farms.filter((f) => String(f._id) !== String(farmId));
      memory.crops = memory.crops.filter((c) => String(c.farmId) !== String(farmId));
      return true;
    }
    await Farm.findByIdAndDelete(farmId);
    await Crop.deleteMany({ farmId: String(farmId) });
    return true;
  },

  async listCropsByFarm(farmId) {
    if (isUsingFallbackStore()) return memory.crops.filter((c) => String(c.farmId) === String(farmId));
    return (await Crop.find({ farmId: String(farmId) }).sort({ createdAt: -1 })).map(clean);
  },
  async createCrop(data) {
    if (isUsingFallbackStore()) {
      const doc = { _id: randomUUID(), ...data, createdAt: new Date() };
      memory.crops.push(doc);
      return doc;
    }
    return clean(await Crop.create(data));
  },
  async updateCrop(cropId, updates) {
    if (isUsingFallbackStore()) {
      const idx = memory.crops.findIndex((c) => String(c._id) === String(cropId));
      if (idx === -1) return null;
      memory.crops[idx] = { ...memory.crops[idx], ...updates };
      return memory.crops[idx];
    }
    return clean(await Crop.findByIdAndUpdate(cropId, updates, { new: true }));
  },

  async listSensorReadings(farmId, limit = 40) {
    if (isUsingFallbackStore()) {
      return memory.sensorReadings
        .filter((r) => String(r.farmId) === String(farmId))
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, limit);
    }
    return (await SensorReading.find({ farmId: String(farmId) }).sort({ timestamp: -1 }).limit(limit)).map(clean);
  },
  async createSensorReading(data) {
    if (isUsingFallbackStore()) {
      const doc = { _id: randomUUID(), timestamp: new Date(), ...data };
      memory.sensorReadings.push(doc);
      return doc;
    }
    return clean(await SensorReading.create(data));
  },

  async getLatestWeather(farmId) {
    if (isUsingFallbackStore()) {
      const list = memory.weatherData
        .filter((w) => String(w.farmId) === String(farmId))
        .sort((a, b) => new Date(b.fetchedAt) - new Date(a.fetchedAt));
      return list[0] || null;
    }
    return clean(await WeatherData.findOne({ farmId: String(farmId) }).sort({ fetchedAt: -1 }));
  },
  async saveWeather(data) {
    if (isUsingFallbackStore()) {
      const doc = { _id: randomUUID(), fetchedAt: new Date(), ...data };
      memory.weatherData.push(doc);
      return doc;
    }
    return clean(await WeatherData.create(data));
  },

  async listIrrigationLogs(farmId, limit = 50) {
    if (isUsingFallbackStore()) {
      return memory.irrigationLogs
        .filter((l) => String(l.farmId) === String(farmId))
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, limit);
    }
    return (await IrrigationLog.find({ farmId: String(farmId) }).sort({ timestamp: -1 }).limit(limit)).map(clean);
  },
  async createIrrigationLog(data) {
    if (isUsingFallbackStore()) {
      const doc = { _id: randomUUID(), timestamp: new Date(), ...data };
      memory.irrigationLogs.push(doc);
      return doc;
    }
    return clean(await IrrigationLog.create(data));
  },

  async listRecommendations(farmId, limit = 25) {
    if (isUsingFallbackStore()) {
      return memory.recommendations
        .filter((r) => String(r.farmId) === String(farmId))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, limit);
    }
    return (await Recommendation.find({ farmId: String(farmId) }).sort({ createdAt: -1 }).limit(limit)).map(clean);
  },
  async createRecommendation(data) {
    if (isUsingFallbackStore()) {
      const doc = { _id: randomUUID(), createdAt: new Date(), actionTaken: 'pending', ...data };
      memory.recommendations.push(doc);
      return doc;
    }
    return clean(await Recommendation.create(data));
  },
  async updateRecommendation(id, updates) {
    if (isUsingFallbackStore()) {
      const idx = memory.recommendations.findIndex((r) => String(r._id) === String(id));
      if (idx === -1) return null;
      memory.recommendations[idx] = { ...memory.recommendations[idx], ...updates };
      return memory.recommendations[idx];
    }
    return clean(await Recommendation.findByIdAndUpdate(id, updates, { new: true }));
  },
};
