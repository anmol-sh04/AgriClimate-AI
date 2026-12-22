import { db } from '../services/dataStore.js';

export function calibrateRawAdc(rawAdc, dryAdc = 3200, wetAdc = 1300) {
  if (rawAdc === null || rawAdc === undefined) return null;
  const span = Math.max(100, dryAdc - wetAdc);
  const ratio = (dryAdc - Number(rawAdc)) / span;
  return Number(Math.max(5, Math.min(55, ratio * 45 + 5)).toFixed(1));
}

export async function listReadings(req, res) {
  const farm = await db.findFarmById(req.params.farmId);
  if (!farm || String(farm.userId) !== String(req.user.id)) {
    return res.status(404).json({ message: 'Farm not found' });
  }
  const readings = await db.listSensorReadings(req.params.farmId, Number(req.query.limit || 40));
  return res.json({ readings: [...readings].reverse() });
}

export async function createReading(req, res) {
  const farm = await db.findFarmById(req.params.farmId);
  if (!farm || String(farm.userId) !== String(req.user.id)) {
    return res.status(404).json({ message: 'Farm not found' });
  }
  const { soilMoisturePct, rawAdcValue, soilTempC, ph, ecDsM, source = 'manual', cropId } = req.body;
  const calibrated =
    soilMoisturePct !== undefined
      ? Number(soilMoisturePct)
      : calibrateRawAdc(rawAdcValue);

  if (calibrated === null || Number.isNaN(calibrated)) {
    return res.status(400).json({ message: 'Provide soilMoisturePct or rawAdcValue' });
  }

  const reading = await db.createSensorReading({
    farmId: String(farm._id),
    cropId: cropId || null,
    soilMoisturePct: calibrated,
    rawAdcValue: rawAdcValue ?? null,
    soilTempC: Number(soilTempC ?? 25.0),
    ph: Number(ph ?? 6.8),
    ecDsM: Number(ecDsM ?? 0.45),
    source,
  });
  return res.status(201).json({ reading });
}

export async function simulateReadingStep(req, res) {
  const farm = await db.findFarmById(req.params.farmId);
  if (!farm || String(farm.userId) !== String(req.user.id)) {
    return res.status(404).json({ message: 'Farm not found' });
  }
  const { scenario = 'normal' } = req.body; // normal | dry_spell | rain_pulse
  const latest = (await db.listSensorReadings(String(farm._id), 1))[0];
  const prevMoisture = latest ? Number(latest.soilMoisturePct) : 24.0;
  const prevTemp = latest ? Number(latest.soilTempC) : 25.0;

  let nextMoisture = prevMoisture - (0.6 + Math.random() * 0.9);
  let nextTemp = prevTemp + (Math.random() - 0.4) * 0.8;

  if (scenario === 'dry_spell') {
    nextMoisture = Math.max(11.0, prevMoisture - (3.2 + Math.random() * 2.0));
    nextTemp = Math.min(36.0, prevTemp + 1.8);
  } else if (scenario === 'rain_pulse') {
    nextMoisture = Math.min(36.0, prevMoisture + (4.5 + Math.random() * 3.0));
    nextTemp = Math.max(18.0, prevTemp - 1.5);
  }

  const reading = await db.createSensorReading({
    farmId: String(farm._id),
    soilMoisturePct: Number(Math.max(8.0, Math.min(45.0, nextMoisture)).toFixed(1)),
    soilTempC: Number(nextTemp.toFixed(1)),
    ph: latest?.ph ?? 6.8,
    ecDsM: latest?.ecDsM ?? 0.45,
    source: 'simulated',
  });
  return res.status(201).json({ reading, scenario });
}
