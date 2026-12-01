import User from '../models/userModel.js';

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

export const getUserById = async (id) => {
  const user = await User.findById(id).select('-password');
  if (!user) throw createHttpError(404, 'User not found');
  return user;
};

export const updateUserById = async (id, { name, avatar }) => {
  const user = await User.findByIdAndUpdate(
    id,
    { ...(name && { name }), ...(avatar !== undefined && { avatar }) },
    { new: true, runValidators: true }
  ).select('-password');

  if (!user) throw createHttpError(404, 'User not found');
  return user;
};

export const deleteUserById = async (id) => {
  const user = await User.findByIdAndDelete(id);
  if (!user) throw createHttpError(404, 'User not found');
  return user;
};
