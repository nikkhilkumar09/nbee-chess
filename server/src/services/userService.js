import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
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

export const updateUserById = async (id, { name, avatar, email, password, isActive }, isAdmin = false) => {
  const updates = {};
  if (name !== undefined && name.trim()) updates.name = name.trim();
  if (avatar !== undefined) updates.avatar = avatar;

  if (isAdmin) {
    if (email !== undefined && email.trim()) updates.email = email.trim().toLowerCase();
    if (typeof isActive === 'boolean') updates.isActive = isActive;
    if (password && password.trim()) {
      updates.password = await bcrypt.hash(password.trim(), 12);
    }
  }

  const user = await User.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  }).select('-password');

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

export const getAllUsers = async (page = 1, limit = 10) => {
  const skip = (page - 1) * limit;
  const [users, total] = await Promise.all([
    User.find().select('-password').sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(),
  ]);

  return {
    users,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
};
