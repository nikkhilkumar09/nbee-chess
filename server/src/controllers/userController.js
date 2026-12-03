import {
  getUserById,
  updateUserById,
  deleteUserById,
  searchUsersByQuery,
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
    const user = await updateUserById(req.params.id, req.body);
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
