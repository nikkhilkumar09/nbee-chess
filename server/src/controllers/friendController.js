import {
  getFriendsData,
  sendFriendRequest,
  respondFriendRequest,
  removeFriend,
  withdrawFriendRequest,
} from '../services/friendService.js';

export const getFriends = async (req, res, next) => {
  try {
    const data = await getFriendsData(req.user.id);
    res.status(200).json({ success: true, ...data });
  } catch (error) {
    next(error);
  }
};

export const sendRequest = async (req, res, next) => {
  try {
    const result = await sendFriendRequest(req.user.id, req.body.recipientId);
    res.status(201).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

export const respondRequest = async (req, res, next) => {
  try {
    const result = await respondFriendRequest(req.body.requestId, req.user.id, req.body.action);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

export const deleteFriend = async (req, res, next) => {
  try {
    await removeFriend(req.user.id, req.params.friendId);
    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
};

export const withdrawRequest = async (req, res, next) => {
  try {
    await withdrawFriendRequest(req.params.requestId, req.user.id);
    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
};
