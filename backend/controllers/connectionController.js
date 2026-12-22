import Connection from '../models/Connection.js';

const getQuery = (req) => req.validatedQuery || req.query || {};

export const sendConnectionRequest = async (req, res, next) => {
  try {
    const note = req.body.note || null;
    const result = await Connection.sendRequest(req.user.id, req.params.id, note);

    if (result.error === 'SELF') {
      return res.status(400).json({ success: false, message: 'Cannot connect with yourself' });
    }
    if (result.error === 'USER_NOT_FOUND') {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (result.error === 'ALREADY_CONNECTED') {
      return res.status(409).json({ success: false, message: 'Already connected' });
    }
    if (result.error === 'ALREADY_SENT') {
      return res.status(409).json({ success: false, message: 'Connection request already sent' });
    }
    if (result.error === 'INCOMING_PENDING') {
      return res.status(409).json({ success: false, message: 'This user already sent you a connection request' });
    }
    if (result.error === 'CONFLICT') {
      return res.status(409).json({ success: false, message: 'Connection request conflict, please retry' });
    }

    res.status(201).json({
      success: true,
      message: 'Connection request sent',
      data: { connection: result.connection }
    });
  } catch (error) {
    next(error);
  }
};

export const respondToConnection = async (req, res, next) => {
  try {
    const { action } = req.body;
    const result = await Connection.respond(req.params.id, req.user.id, action);

    if (result.error === 'NOT_FOUND') {
      return res.status(404).json({ success: false, message: 'Connection not found' });
    }
    if (result.error === 'FORBIDDEN') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (result.error === 'ALREADY_HANDLED') {
      return res.status(409).json({ success: false, message: 'Request already handled' });
    }

    res.json({
      success: true,
      message: action === 'accepted' ? 'Connection accepted' : 'Connection request declined',
      data: { connection: result.connection }
    });
  } catch (error) {
    next(error);
  }
};

export const removeConnection = async (req, res, next) => {
  try {
    const result = await Connection.remove(req.params.id, req.user.id);

    if (result.error === 'NOT_FOUND') {
      return res.status(404).json({ success: false, message: 'Connection not found' });
    }
    if (result.error === 'FORBIDDEN') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    res.json({
      success: true,
      message: result.previous_status === 'accepted' ? 'Connection removed' : 'Request cancelled'
    });
  } catch (error) {
    next(error);
  }
};

export const listConnections = async (req, res, next) => {
  try {
    const q = getQuery(req);
    const type = q.type || 'accepted';
    const page = Number(q.page) || 1;
    const limit = Number(q.limit) || 20;

    const { items, total } = await Connection.list(req.user.id, type, page, limit);

    res.json({
      success: true,
      data: {
        items,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};
