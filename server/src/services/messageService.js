import Message from '../models/messageModel.js';

export const getConversation = async (userId, friendId) => {
  return Message.find({
    $or: [
      { sender: userId, receiver: friendId },
      { sender: friendId, receiver: userId },
    ],
  })
    .sort({ createdAt: 1 })
    .limit(100);
};

export const saveMessage = async (senderId, receiverId, text) => {
  const trimmed = (text || '').trim();
  if (!trimmed) return null;
  return Message.create({ sender: senderId, receiver: receiverId, text: trimmed });
};
