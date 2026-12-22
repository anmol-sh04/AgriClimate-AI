import { Router } from 'express';
import { ingestEsp32Telemetry, pollEsp32Command } from '../controllers/iotController.js';
import { requireIotKey } from '../middleware/auth.js';

const router = Router();
router.use(requireIotKey);
router.post('/telemetry', ingestEsp32Telemetry);
router.get('/commands/:deviceId', pollEsp32Command);

export default router;
