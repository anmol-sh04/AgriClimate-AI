import { Router } from 'express';
import {
  controlPump,
  exportIrrigationCsv,
  getClimateImpactSummary,
  getPumpState,
  listIrrigationLogs,
  logIrrigation,
} from '../controllers/irrigationController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.get('/:farmId', listIrrigationLogs);
router.post('/:farmId', logIrrigation);
router.get('/:farmId/climate-impact', getClimateImpactSummary);
router.get('/:farmId/export-csv', exportIrrigationCsv);
router.get('/:farmId/pump', getPumpState);
router.post('/:farmId/pump', controlPump);

export default router;
