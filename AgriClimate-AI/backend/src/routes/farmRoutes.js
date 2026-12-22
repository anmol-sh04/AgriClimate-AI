import { Router } from 'express';
import { addOrUpdateCrop, createFarm, deleteFarm, listFarms, updateFarm } from '../controllers/farmController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.get('/', listFarms);
router.post('/', createFarm);
router.patch('/:id', updateFarm);
router.delete('/:id', deleteFarm);
router.post('/:id/crops', addOrUpdateCrop);

export default router;
