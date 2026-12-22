import { db } from '../services/dataStore.js';

export async function listFarms(req, res) {
  const farms = await db.listFarmsByUser(req.user.id);
  const enriched = await Promise.all(
    farms.map(async (farm) => {
      const crops = await db.listCropsByFarm(String(farm._id));
      const readings = await db.listSensorReadings(String(farm._id), 1);
      return {
        ...farm,
        crops,
        latestReading: readings[0] || null,
      };
    })
  );
  return res.json({ farms: enriched });
}

export async function createFarm(req, res) {
  try {
    const {
      name,
      location,
      areaHectares,
      soilType,
      irrigationMethod,
      pumpSpec,
      esp32DeviceId,
      initialCrop,
    } = req.body;

    if (!name) return res.status(400).json({ message: 'Farm name is required' });

    const farm = await db.createFarm({
      userId: req.user.id,
      name,
      location: {
        region: location?.region || 'Custom Plot',
        lat: Number(location?.lat ?? 30.9),
        lon: Number(location?.lon ?? 75.85),
      },
      areaHectares: Number(areaHectares || 1.5),
      soilType: soilType || 'loamy',
      irrigationMethod: irrigationMethod || 'drip',
      pumpSpec: {
        type: pumpSpec?.type || 'electric',
        powerKw: Number(pumpSpec?.powerKw || 3.7),
        flowRateLpm: Number(pumpSpec?.flowRateLpm || 180),
        emissionFactor: Number(pumpSpec?.emissionFactor || (pumpSpec?.type === 'diesel' ? 2.68 : 0.71)),
      },
      esp32DeviceId: esp32DeviceId || `ESP32-${Date.now().toString().slice(-4)}`,
    });

    let crop = null;
    if (initialCrop?.cropType) {
      crop = await db.createCrop({
        farmId: String(farm._id),
        cropType: initialCrop.cropType,
        growthStage: initialCrop.growthStage || 'vegetative',
        plantingDate: initialCrop.plantingDate ? new Date(initialCrop.plantingDate) : new Date(),
        status: 'active',
      });
    }

    // Seed an initial baseline sensor reading so the dashboard renders immediately
    await db.createSensorReading({
      farmId: String(farm._id),
      cropId: crop ? String(crop._id) : null,
      soilMoisturePct: 24.0,
      soilTempC: 25.0,
      ph: 6.8,
      ecDsM: 0.45,
      source: 'simulated',
    });

    return res.status(201).json({ farm, crop });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to create farm', error: err.message });
  }
}

export async function updateFarm(req, res) {
  const farm = await db.findFarmById(req.params.id);
  if (!farm || String(farm.userId) !== String(req.user.id)) {
    return res.status(404).json({ message: 'Farm not found' });
  }
  const updated = await db.updateFarm(req.params.id, req.body);
  return res.json({ farm: updated });
}

export async function deleteFarm(req, res) {
  const farm = await db.findFarmById(req.params.id);
  if (!farm || String(farm.userId) !== String(req.user.id)) {
    return res.status(404).json({ message: 'Farm not found' });
  }
  await db.deleteFarm(req.params.id);
  return res.json({ message: 'Farm deleted' });
}

export async function addOrUpdateCrop(req, res) {
  const farm = await db.findFarmById(req.params.id);
  if (!farm || String(farm.userId) !== String(req.user.id)) {
    return res.status(404).json({ message: 'Farm not found' });
  }
  const { cropId, cropType, growthStage, plantingDate, kcOverride, status } = req.body;
  if (cropId) {
    const updated = await db.updateCrop(cropId, {
      ...(cropType && { cropType }),
      ...(growthStage && { growthStage }),
      ...(plantingDate && { plantingDate }),
      ...(kcOverride !== undefined && { kcOverride }),
      ...(status && { status }),
    });
    return res.json({ crop: updated });
  }
  const crop = await db.createCrop({
    farmId: String(farm._id),
    cropType: cropType || 'wheat',
    growthStage: growthStage || 'vegetative',
    plantingDate: plantingDate ? new Date(plantingDate) : new Date(),
    kcOverride: kcOverride || null,
    status: 'active',
  });
  return res.status(201).json({ crop });
}
