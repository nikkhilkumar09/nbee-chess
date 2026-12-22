import mongoose from 'mongoose';
import User from '../models/userModel.js';
import Friend from '../models/friendModel.js';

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

export const searchUsersByQuery = async (query, currentUserId) => {
  const trimmed = (query || '').trim();
  if (!trimmed) return [];

  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const filter = {
    name: { $regex: escaped, $options: 'i' },
    role: { $ne: 'admin' },
  };

  if (mongoose.Types.ObjectId.isValid(currentUserId)) {
    filter._id = { $ne: currentUserId };
  }

  return User.find(filter).select('_id name avatar').limit(10);
};

export const getSuggestedUsers = async (currentUserId, page = 1, limit = 3) => {
  const excludeIds = [];

  if (mongoose.Types.ObjectId.isValid(currentUserId)) {
    excludeIds.push(currentUserId);
    const relations = await Friend.find({
      $or: [{ requester: currentUserId }, { recipient: currentUserId }],
    }).select('requester recipient');

    for (const rel of relations) {
      excludeIds.push(rel.requester, rel.recipient);
    }
  }

  const filter = {
    role: { $ne: 'admin' },
    ...(excludeIds.length && { _id: { $nin: excludeIds } }),
  };

  const skip = (page - 1) * limit;
  const docs = await User.find(filter)
    .select('_id name avatar')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit + 1);

  return {
    users: docs.slice(0, limit),
    hasMore: docs.length > limit,
  };
};
