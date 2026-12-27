import express from 'express';
import protect, { requireAdmin } from '../middleware/auth_middleware.js';
import {
  deleteUser,
  downloadAdminReportCsv,
  getAdminOverview,
  getUserFiles,
  updateUserRole,
} from '../controllers/admin_controller.js';

const router = express.Router();

router.use(protect, requireAdmin);

router.get('/overview', getAdminOverview);
router.get('/users/:userId/notes', getUserFiles);
router.patch('/users/:userId/role', updateUserRole);
router.delete('/users/:userId', deleteUser);
router.get('/report.csv', downloadAdminReportCsv);

export default router;
