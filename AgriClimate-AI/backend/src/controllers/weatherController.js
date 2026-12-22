import { db } from '../services/dataStore.js';
import { getOrFetchWeather } from '../services/weatherService.js';

export async function getFarmWeather(req, res) {
  const farm = await db.findFarmById(req.params.farmId);
  if (!farm || String(farm.userId) !== String(req.user.id)) {
    return res.status(404).json({ message: 'Farm not found' });
  }
  const forceRefresh = req.query.refresh === 'true';
  const weather = await getOrFetchWeather(farm, forceRefresh);
  return res.json({ weather });
}
