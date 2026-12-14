import express from 'express';
import { getMe, login, register, setLockPassword, updateSettings, verifyLockPassword } from '../controllers/auth_controller.js';
import protect from '../middleware/auth_middleware.js';


const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.put('/settings', protect, updateSettings);
router.post('/lock-password', protect, setLockPassword);
router.post('/verify-lock', protect, verifyLockPassword);

export default router;