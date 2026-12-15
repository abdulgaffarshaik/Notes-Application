import express from 'express';
import protect from '../middleware/auth_middleware.js';
import { emptyTrash, getTrash, permanentDeleteItem, restoreItem } from '../controllers/trash_contoller.js';

const router = express.Router();

router.use(protect);

router.get('/', getTrash);
router.put('/:type/:id/restore', restoreItem);
router.delete('/:type/:id', permanentDeleteItem);
router.delete('/empty', emptyTrash);

export default router;