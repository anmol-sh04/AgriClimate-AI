import { db } from '../services/dataStore.js';
import { calibrateRawAdc } from './sensorController.js';
import { consumeDeviceCommand } from '../services/pumpSafetyService.js';

export async function ingestEsp32Telemetry(req, res) {
  const { deviceId, farmId, rawAdcValue, soilMoisturePct, soilTempC, ph, ecDsM } = req.body;
  const farm = farmId ? await db.findFarmById(farmId) : await db.findFarmByDeviceId(deviceId);
  if (!farm) {
    return res.status(404).json({ message: 'Registered farm not found for deviceId/farmId' });
  }

  const calibrated =
    soilMoisturePct !== undefined ? Number(soilMoisturePct) : calibrateRawAdc(rawAdcValue);
  if (calibrated === null || Number.isNaN(calibrated)) {
    return res.status(400).json({ message: 'Provide rawAdcValue or soilMoisturePct' });
  }

  const reading = await db.createSensorReading({
    farmId: String(farm._id),
    soilMoisturePct: calibrated,
    rawAdcValue: rawAdcValue ?? null,
    soilTempC: Number(soilTempC ?? 25.0),
    ph: Number(ph ?? 6.8),
    ecDsM: Number(ecDsM ?? 0.45),
    source: 'esp32',
  });

  const deviceCommand = consumeDeviceCommand(String(farm._id));
  return res.status(201).json({
    status: 'ingested',
    farmId: String(farm._id),
    reading,
    deviceCommand,
  });
}

export async function pollEsp32Command(req, res) {
  const farm = await db.findFarmByDeviceId(req.params.deviceId);
  if (!farm) {
    return res.status(404).json({ message: 'Device not registered to any farm' });
  }
  return res.json(consumeDeviceCommand(String(farm._id)));
}
