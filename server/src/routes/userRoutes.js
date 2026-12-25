import express from 'express';
import {
  searchUsers,
  getSuggestions,
  getUser,
  updateUser,
  deleteUser,
  listUsers,
} from '../controllers/userController.js';
import authMiddleware from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';

const router = express.Router();

router.get('/', authMiddleware, requireRole('admin'), listUsers);
router.get('/search', authMiddleware, searchUsers);
router.get('/suggestions', authMiddleware, getSuggestions);
router.get('/:id', authMiddleware, getUser);
router.put('/:id', authMiddleware, updateUser);
router.delete('/:id', authMiddleware, deleteUser);

export default router;
