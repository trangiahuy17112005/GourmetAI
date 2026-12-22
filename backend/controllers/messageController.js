import Message from '../models/Message.js';
import Notification from '../models/Notification.js';

const getIo = (req) => req.app.get('io');

export const listConversations = async (req, res) => {
  try {
    const conversations = await Message.listConversations(req.user.id);
    res.json({ success: true, data: { conversations } });
  } catch (error) {
    console.error('List conversations error:', error);
    res.status(500).json({ success: false, message: 'Failed to load conversations' });
  }
};

export const listMessages = async (req, res) => {
  try {
    const before = req.validatedQuery?.before;
    const result = await Message.listMessages(req.user.id, req.params.conversationId, before);
    if (!result) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('List messages error:', error);
    res.status(500).json({ success: false, message: 'Failed to load messages' });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const result = await Message.send(req.user.id, req.params.userId, req.body.body);
    if (result.error === 'blocked') {
      return res.status(403).json({ success: false, message: 'Messaging is blocked' });
    }
    if (result.error === 'forbidden') {
      return res.status(403).json({ success: false, message: 'You must be connected to message this cook' });
    }

    const payload = {
      ...result.message,
      conversation_id: result.conversation.id,
      recipient_id: req.params.userId
    };
    const io = getIo(req);
    io?.to(`user:${req.params.userId}`).to(`user:${req.user.id}`).emit('message:new', payload);
    Notification.emit(result.notification);

    res.status(201).json({ success: true, data: { message: payload, conversation: result.conversation } });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ success: false, message: 'Failed to send message' });
  }
};

export const markRead = async (req, res) => {
  try {
    const result = await Message.markRead(req.user.id, req.params.conversationId);
    if (!result) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }
    const io = getIo(req);
    io?.to(`conversation:${req.params.conversationId}`).emit('message:read', {
      conversationId: req.params.conversationId,
      readerId: req.user.id,
      messageIds: result.updated.map((item) => item.id)
    });
    res.json({ success: true, data: { updated_count: result.updated.length } });
  } catch (error) {
    console.error('Mark read error:', error);
    res.status(500).json({ success: false, message: 'Failed to mark messages read' });
  }
};

export const blockUser = async (req, res) => {
  try {
    if (!(await Message.block(req.user.id, req.params.id))) {
      return res.status(400).json({ success: false, message: 'Invalid block request' });
    }
    res.json({ success: true, data: { blocked: true } });
  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json({ success: false, message: 'Failed to block user' });
  }
};

export const unblockUser = async (req, res) => {
  try {
    await Message.unblock(req.user.id, req.params.id);
    res.json({ success: true, data: { blocked: false } });
  } catch (error) {
    console.error('Unblock user error:', error);
    res.status(500).json({ success: false, message: 'Failed to unblock user' });
  }
};
