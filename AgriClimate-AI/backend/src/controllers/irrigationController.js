import { db } from '../services/dataStore.js';
import { getPumpStatus, triggerPumpCommand } from '../services/pumpSafetyService.js';

export async function listIrrigationLogs(req, res) {
  const farm = await db.findFarmById(req.params.farmId);
  if (!farm || String(farm.userId) !== String(req.user.id)) {
    return res.status(404).json({ message: 'Farm not found' });
  }
  const logs = await db.listIrrigationLogs(req.params.farmId, Number(req.query.limit || 50));
  return res.json({ logs });
}

export async function logIrrigation(req, res) {
  const farm = await db.findFarmById(req.params.farmId);
  if (!farm || String(farm.userId) !== String(req.user.id)) {
    return res.status(404).json({ message: 'Farm not found' });
  }

  const {
    durationMinutes = 60,
    waterVolumeLiters,
    baselineWaterLiters,
    mode = 'manual',
    notes = '',
    cropId = null,
  } = req.body;

  const flowLpm = farm.pumpSpec?.flowRateLpm || 180;
  const powerKw = farm.pumpSpec?.powerKw || 3.7;
  const pumpType = farm.pumpSpec?.type || 'electric';
  const ef = farm.pumpSpec?.emissionFactor || (pumpType === 'diesel' ? 2.68 : 0.71);

  const volume = Number(waterVolumeLiters ?? Number(durationMinutes) * flowLpm);
  const runtimeHours = Number(durationMinutes) / 60;
  const energyKwh = pumpType === 'electric' ? Number((runtimeHours * powerKw).toFixed(2)) : 0;
  const fuelLiters = pumpType === 'diesel' ? Number((runtimeHours * powerKw * 0.28).toFixed(2)) : 0;
  const estimatedCo2eKg = Number(((pumpType === 'diesel' ? fuelLiters : energyKwh) * ef).toFixed(2));

  // Default fixed-schedule baseline assumes ~35% more water than AI-guided event if not provided
  const baseVol = Number(baselineWaterLiters ?? Math.round(volume * 1.38));
  const baseHours = baseVol / flowLpm / 60;
  const baseUsage = pumpType === 'diesel' ? baseHours * powerKw * 0.28 : baseHours * powerKw;
  const baselineCo2eKg = Number((baseUsage * ef).toFixed(2));

  const log = await db.createIrrigationLog({
    farmId: String(farm._id),
    cropId,
    durationMinutes: Number(durationMinutes),
    waterVolumeLiters: volume,
    baselineWaterLiters: baseVol,
    energyKwh,
    fuelLiters,
    estimatedCo2eKg,
    baselineCo2eKg,
    mode,
    notes,
  });

  // Also simulate post-irrigation soil moisture uptick in sensor readings
  const readings = await db.listSensorReadings(String(farm._id), 1);
  const currentMoisture = readings[0]?.soilMoisturePct ?? 20.0;
  const depthMm = volume / (farm.areaHectares * 10000);
  const moistureGain = Math.min(12.0, depthMm * 0.28);
  await db.createSensorReading({
    farmId: String(farm._id),
    cropId,
    soilMoisturePct: Number(Math.min(40.0, currentMoisture + moistureGain).toFixed(1)),
    soilTempC: readings[0]?.soilTempC ?? 24.5,
    ph: readings[0]?.ph ?? 6.8,
    ecDsM: readings[0]?.ecDsM ?? 0.45,
    source: 'simulated',
  });

  return res.status(201).json({ log });
}

export async function getClimateImpactSummary(req, res) {
  const farm = await db.findFarmById(req.params.farmId);
  if (!farm || String(farm.userId) !== String(req.user.id)) {
    return res.status(404).json({ message: 'Farm not found' });
  }
  const logs = await db.listIrrigationLogs(req.params.farmId, 100);

  const totals = logs.reduce(
    (acc, l) => {
      acc.totalWaterLiters += Number(l.waterVolumeLiters || 0);
      acc.baselineWaterLiters += Number(l.baselineWaterLiters || l.waterVolumeLiters * 1.35);
      acc.totalEnergyKwh += Number(l.energyKwh || 0);
      acc.totalFuelLiters += Number(l.fuelLiters || 0);
      acc.totalCo2eKg += Number(l.estimatedCo2eKg || 0);
      acc.baselineCo2eKg += Number(l.baselineCo2eKg || l.estimatedCo2eKg * 1.35);
      acc.totalDurationMinutes += Number(l.durationMinutes || 0);
      return acc;
    },
    {
      totalWaterLiters: 0,
      baselineWaterLiters: 0,
      totalEnergyKwh: 0,
      totalFuelLiters: 0,
      totalCo2eKg: 0,
      baselineCo2eKg: 0,
      totalDurationMinutes: 0,
    }
  );

  const waterSavedLiters = Math.max(0, totals.baselineWaterLiters - totals.totalWaterLiters);
  const waterSavedPct = totals.baselineWaterLiters > 0 ? Number(((waterSavedLiters / totals.baselineWaterLiters) * 100).toFixed(1)) : 0;
  const co2eSavedKg = Number(Math.max(0, totals.baselineCo2eKg - totals.totalCo2eKg).toFixed(2));

  return res.json({
    summary: {
      cyclesCount: logs.length,
      ...totals,
      waterSavedLiters: Math.round(waterSavedLiters),
      waterSavedPct,
      co2eSavedKg,
      pumpType: farm.pumpSpec?.type || 'electric',
      emissionFactor: farm.pumpSpec?.emissionFactor || 0.71,
    },
    logs,
  });
}

export async function exportIrrigationCsv(req, res) {
  const farm = await db.findFarmById(req.params.farmId);
  if (!farm || String(farm.userId) !== String(req.user.id)) {
    return res.status(404).json({ message: 'Farm not found' });
  }
  const logs = await db.listIrrigationLogs(req.params.farmId, 200);
  const header = 'Timestamp,Mode,DurationMin,WaterLiters,BaselineLiters,EnergyKwh,FuelLiters,EstimatedCO2eKg,Notes\n';
  const rows = logs
    .map((l) =>
      [
        new Date(l.timestamp).toISOString(),
        l.mode,
        l.durationMinutes,
        l.waterVolumeLiters,
        l.baselineWaterLiters,
        l.energyKwh,
        l.fuelLiters,
        l.estimatedCo2eKg,
        `"${String(l.notes || '').replace(/"/g, '""')}"`,
      ].join(',')
    )
    .join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="agriclimate-${farm.name.replace(/\s+/g, '_')}-logs.csv"`);
  return res.send(header + rows);
}

export async function getPumpState(req, res) {
  const farm = await db.findFarmById(req.params.farmId);
  if (!farm || String(farm.userId) !== String(req.user.id)) {
    return res.status(404).json({ message: 'Farm not found' });
  }
  return res.json({ pump: getPumpStatus(req.params.farmId) });
}

export async function controlPump(req, res) {
  const farm = await db.findFarmById(req.params.farmId);
  if (!farm || String(farm.userId) !== String(req.user.id)) {
    return res.status(404).json({ message: 'Farm not found' });
  }
  const { action, durationMinutes = 30, manualOverride = false } = req.body;
  const readings = await db.listSensorReadings(String(farm._id), 1);
  const latestMoisturePct = readings[0]?.soilMoisturePct ?? 24.0;

  const pump = triggerPumpCommand(req.params.farmId, {
    action,
    durationMinutes,
    latestMoisturePct,
    manualOverride,
  });

  if (action === 'START' && pump.status === 'RUNNING') {
    const flowLpm = farm.pumpSpec?.flowRateLpm || 180;
    const powerKw = farm.pumpSpec?.powerKw || 3.7;
    const ef = farm.pumpSpec?.emissionFactor || 0.71;
    const vol = Math.round(pump.targetDurationMinutes * flowLpm);
    const kwh = Number(((pump.targetDurationMinutes / 60) * powerKw).toFixed(2));
    await db.createIrrigationLog({
      farmId: String(farm._id),
      durationMinutes: pump.targetDurationMinutes,
      waterVolumeLiters: vol,
      baselineWaterLiters: Math.round(vol * 1.35),
      energyKwh: kwh,
      fuelLiters: 0,
      estimatedCo2eKg: Number((kwh * ef).toFixed(2)),
      baselineCo2eKg: Number((kwh * 1.35 * ef).toFixed(2)),
      mode: 'automatic',
      notes: manualOverride ? 'ESP32 manual override relay run' : 'Approved AI-assisted relay run',
    });
  }

  return res.json({ pump });
}
