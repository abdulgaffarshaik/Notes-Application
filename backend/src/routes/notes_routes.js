import express from 'express';
import protect from '../middleware/auth_middleware.js';
import { createNote, deleteNote, getNotes, updateNote } from '../controllers/notes_controller.js';

const router = express.Router();

router.use(protect);
router.get('/', getNotes);
router.post('/', createNote);
router.put('/:id', updateNote);
router.delete('/:id', deleteNote);

export default router;