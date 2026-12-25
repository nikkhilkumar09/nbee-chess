import {
  getUserById,
  updateUserById,
  deleteUserById,
  searchUsersByQuery,
  getSuggestedUsers,
  getAllUsers,
} from '../services/userService.js';

export const getUser = async (req, res, next) => {
  try {
    const user = await getUserById(req.params.id);
    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const isAdmin = req.user?.role === 'admin';
    const user = await updateUserById(req.params.id, req.body, isAdmin);
    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    await deleteUserById(req.params.id);
    res.status(200).json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const searchUsers = async (req, res, next) => {
  try {
    const users = await searchUsersByQuery(req.query.q, req.user.id);
    res.status(200).json({ success: true, users });
  } catch (error) {
    next(error);
  }
};

export const getSuggestions = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const data = await getSuggestedUsers(req.user.id, page, 3);
    res.status(200).json({ success: true, ...data });
  } catch (error) {
    next(error);
  }
};

export const listUsers = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Number(req.query.limit) || 10);
    const data = await getAllUsers(page, limit);
    res.status(200).json({ success: true, ...data });
  } catch (error) {
    next(error);
  }
};
