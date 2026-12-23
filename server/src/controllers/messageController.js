import { getConversation } from '../services/messageService.js';

export const getMessages = async (req, res, next) => {
  try {
    const messages = await getConversation(req.user.id, req.params.friendId);
    res.status(200).json({ success: true, messages });
  } catch (error) {
    next(error);
  }
};
