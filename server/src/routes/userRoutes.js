import express from 'express';
import { searchUsers, getSuggestions, getUser, updateUser, deleteUser } from '../controllers/userController.js';
import authMiddleware from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/search', authMiddleware, searchUsers);
router.get('/suggestions', authMiddleware, getSuggestions);
router.get('/:id', authMiddleware, getUser);
router.put('/:id', authMiddleware, updateUser);
router.delete('/:id', authMiddleware, deleteUser);

export default router;
