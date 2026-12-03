import express from 'express';
import { getFriends, sendRequest, respondRequest, deleteFriend } from '../controllers/friendController.js';
import authMiddleware from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/', authMiddleware, getFriends);
router.post('/request', authMiddleware, sendRequest);
router.post('/respond', authMiddleware, respondRequest);
router.delete('/:friendId', authMiddleware, deleteFriend);

export default router;
