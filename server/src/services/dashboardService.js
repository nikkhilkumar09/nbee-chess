import User from '../models/userModel.js';
import Game from '../models/gameModel.js';

const buildDateFilter = (from, to) => {
  const range = {};
  if (from) {
    const [y, m] = from.split('-').map(Number);
    if (y && m) range.$gte = new Date(Date.UTC(y, m - 1, 1));
  }
  if (to) {
    const [y, m] = to.split('-').map(Number);
    if (y && m) range.$lte = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999));
  }
  return Object.keys(range).length ? { createdAt: range } : {};
};

const groupByMonth = (docs) => {
  const map = {};
  for (const doc of docs) {
    const d = new Date(doc.createdAt);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    map[key] = (map[key] || 0) + 1;
  }
  return map;
};

export const getDashboardStats = async ({ from, to }) => {
  const filter = buildDateFilter(from, to);

  const [users, games] = await Promise.all([
    User.find(filter).select('createdAt'),
    Game.find(filter).select('createdAt'),
  ]);

  const userMonths = groupByMonth(users);
  const gameMonths = groupByMonth(games);
  const allMonths = Array.from(new Set([...Object.keys(userMonths), ...Object.keys(gameMonths)])).sort();

  const chart = allMonths.map((month) => ({
    month,
    users: userMonths[month] || 0,
    games: gameMonths[month] || 0,
  }));

  return {
    totalUsers: users.length,
    totalGames: games.length,
    chart,
  };
};
