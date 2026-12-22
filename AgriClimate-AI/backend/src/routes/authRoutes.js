import { Router } from 'express';
import { demoLogin, getProfile, login, register, updatePreferences } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.post('/register', register);
router.post('/login', login);
router.post('/demo-login', demoLogin);
router.get('/me', requireAuth, getProfile);
router.patch('/preferences', requireAuth, updatePreferences);

export default router;
