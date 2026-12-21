import express from 'express';
import { changePassword, forgotPassword, getMe, googleAuth, login, register, resetPassword, setLockPassword, updateProfile, updateSettings, verifyLockPassword, verifyPassword } from '../controllers/auth_controller.js';
import protect from '../middleware/auth_middleware.js';


const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/google', googleAuth);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/change-password', protect, changePassword);
router.post('/verify-password', protect, verifyPassword);
router.put('/settings', protect, updateSettings);
router.post('/lock-password', protect, setLockPassword);
router.post('/verify-lock', protect, verifyLockPassword);


export default router;