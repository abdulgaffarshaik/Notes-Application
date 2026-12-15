import express from "express";
import { createTodo, deleteTodo, getTodos, updateTodo } from "../controllers/todos_contoller.js";
import protect from "../middleware/auth_middleware.js";

const router = express.Router();

router.use(protect);

router.get('/', getTodos);
router.post('/', createTodo);
router.put('/:id', updateTodo);
router.delete('/:id', deleteTodo);

export default router;