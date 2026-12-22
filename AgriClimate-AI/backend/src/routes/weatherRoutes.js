import { Router } from 'express';
import { getFarmWeather } from '../controllers/weatherController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.get('/:farmId', getFarmWeather);

export default router;
