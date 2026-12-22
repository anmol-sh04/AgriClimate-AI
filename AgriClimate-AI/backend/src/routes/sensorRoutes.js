import { Router } from 'express';
import { createReading, listReadings, simulateReadingStep } from '../controllers/sensorController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.get('/:farmId', listReadings);
router.post('/:farmId', createReading);
router.post('/:farmId/simulate', simulateReadingStep);

export default router;
