import { getUserGamesByUserId, getGameHistoryById, getUserStats } from '../services/gameService.js';

export const getUserGames = async (req, res, next) => {
  try {
    const games = await getUserGamesByUserId(req.user.id);
    res.status(200).json({ success: true, games });
  } catch (error) {
    next(error);
  }
};

export const getGameById = async (req, res, next) => {
  try {
    const game = await getGameHistoryById(req.params.id);
    res.status(200).json({ success: true, game });
  } catch (error) {
    next(error);
  }
};

export const getStats = async (req, res, next) => {
  try {
    const stats = await getUserStats(req.user.id);
    res.status(200).json({ success: true, ...stats });
  } catch (error) {
    next(error);
  }
};
