import { Router } from 'express';
import {
  chatWithAssistant,
  generateRecommendation,
  getAiInfo,
  listRecommendations,
  simulateWhatIf,
  updateRecommendationAction,
} from '../controllers/recommendationController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.get('/ai-info', getAiInfo);
router.use(requireAuth);
router.get('/:farmId', listRecommendations);
router.post('/:farmId/generate', generateRecommendation);
router.post('/:farmId/simulate', simulateWhatIf);
router.post('/:farmId/assistant', chatWithAssistant);
router.patch('/action/:id', updateRecommendationAction);

export default router;
