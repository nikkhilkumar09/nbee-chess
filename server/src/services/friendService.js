import mongoose from 'mongoose';
import Friend from '../models/friendModel.js';
import User from '../models/userModel.js';

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

export const getFriendsData = async (userId) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return { friends: [], incomingRequests: [], outgoingUserIds: [] };
  }

  const relations = await Friend.find({
    $or: [{ requester: userId }, { recipient: userId }],
  })
    .populate('requester', 'name avatar')
    .populate('recipient', 'name avatar');

  const friends = [];
  const incomingRequests = [];
  const outgoingRequests = [];
  const outgoingUserIds = [];

  for (const rel of relations) {
    const isRequester = String(rel.requester._id) === String(userId);
    if (rel.status === 'accepted') {
      friends.push(isRequester ? rel.recipient : rel.requester);
    } else if (isRequester) {
      outgoingUserIds.push(String(rel.recipient._id));
      outgoingRequests.push({ _id: rel._id, to: rel.recipient });
    } else {
      incomingRequests.push({ _id: rel._id, from: rel.requester });
    }
  }

  return { friends, incomingRequests, outgoingRequests, outgoingUserIds };
};

export const sendFriendRequest = async (requesterId, recipientId) => {
  if (!mongoose.Types.ObjectId.isValid(requesterId) || !mongoose.Types.ObjectId.isValid(recipientId)) {
    throw createHttpError(400, 'Sign in with an account to add friends');
  }
  if (String(requesterId) === String(recipientId)) {
    throw createHttpError(400, 'Cannot add yourself');
  }

  const target = await User.findById(recipientId).select('role');
  if (!target || target.role === 'admin') {
    throw createHttpError(404, 'User not found');
  }

  const existing = await Friend.findOne({
    $or: [
      { requester: requesterId, recipient: recipientId },
      { requester: recipientId, recipient: requesterId },
    ],
  });

  if (existing) {
    if (existing.status === 'accepted') {
      throw createHttpError(409, 'Already friends');
    }
    if (String(existing.requester) === String(recipientId)) {
      existing.status = 'accepted';
      await existing.save();
      return { status: 'accepted', request: existing };
    }
    throw createHttpError(409, 'Friend request already sent');
  }

  const request = await Friend.create({ requester: requesterId, recipient: recipientId });
  return { status: 'pending', request };
};

export const respondFriendRequest = async (requestId, userId, action) => {
  const request = await Friend.findById(requestId);
  if (!request || String(request.recipient) !== String(userId)) {
    throw createHttpError(404, 'Friend request not found');
  }

  if (action === 'accept') {
    request.status = 'accepted';
    await request.save();
    return { status: 'accepted' };
  }

  await Friend.findByIdAndDelete(requestId);
  return { status: 'rejected' };
};

export const removeFriend = async (userId, friendId) => {
  await Friend.findOneAndDelete({
    status: 'accepted',
    $or: [
      { requester: userId, recipient: friendId },
      { requester: friendId, recipient: userId },
    ],
  });
};

export const withdrawFriendRequest = async (requestId, userId) => {
  const deleted = await Friend.findOneAndDelete({
    _id: requestId,
    requester: userId,
    status: 'pending',
  });
  if (!deleted) throw createHttpError(404, 'Sent request not found');
};
