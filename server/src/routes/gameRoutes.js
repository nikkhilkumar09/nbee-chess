import express from 'express';
import { getUserGames, getGameById, getStats } from '../controllers/gameController.js';
import authMiddleware from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/', authMiddleware, getUserGames);
router.get('/stats', authMiddleware, getStats);
router.get('/:id', authMiddleware, getGameById);

export default router;
