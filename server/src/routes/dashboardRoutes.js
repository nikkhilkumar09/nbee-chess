import express from 'express';
import authMiddleware from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { getDashboard } from '../controllers/dashboardController.js';

const router = express.Router();

router.get('/', authMiddleware, requireRole('admin'), getDashboard);

export default router;
