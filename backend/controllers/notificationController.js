import Notification from '../models/Notification.js';

const getQuery = (req) => req.validatedQuery || req.query || {};

export const listNotifications = async (req, res, next) => {
  try {
    const q = getQuery(req);
    const page = Number(q.page) || 1;
    const limit = Number(q.limit) || 20;
    const unread = q.unread === true || q.unread === 'true';

    const { items, total } = await Notification.listByUser(req.user.id, { unread, page, limit });

    res.json({
      success: true,
      data: {
        notifications: items,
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

export const getUnreadCount = async (req, res, next) => {
  try {
    const count = await Notification.unreadCount(req.user.id);
    res.json({
      success: true,
      data: { count }
    });
  } catch (error) {
    next(error);
  }
};

export const markNotificationRead = async (req, res, next) => {
  try {
    const notification = await Notification.markRead(req.params.id, req.user.id);
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.json({
      success: true,
      message: 'Notification marked as read',
      data: {
        notification: {
          id: notification.id,
          is_read: notification.is_read
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

export const markAllNotificationsRead = async (req, res, next) => {
  try {
    const updated = await Notification.markAllRead(req.user.id);
    res.json({
      success: true,
      message: 'All notifications marked as read',
      data: { updated }
    });
  } catch (error) {
    next(error);
  }
};
