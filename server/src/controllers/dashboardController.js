import { getDashboardStats } from '../services/dashboardService.js';

export const getDashboard = async (req, res, next) => {
  try {
    const data = await getDashboardStats({ from: req.query.from, to: req.query.to });
    res.status(200).json({ success: true, ...data });
  } catch (error) {
    next(error);
  }
};
