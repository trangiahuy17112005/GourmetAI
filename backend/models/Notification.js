import db from '../config/db.js';
import { getSocketInstance } from '../socketState.js';

// Hide notifications whose actor or target no longer exists.
const NOTIFICATION_VISIBLE = `(
  EXISTS (SELECT 1 FROM users actor WHERE actor.id = n.actor_id)
  AND (
    n.entity_type <> 'post'
    OR EXISTS (
      SELECT 1 FROM community_posts p
      WHERE p.id = n.entity_id
        AND p.status = 'published'
        AND p.deleted_at IS NULL
    )
  )
)`;

const mapNotificationRow = (row) => ({
  id: row.id,
  type: row.type,
  is_read: row.is_read,
  created_at: row.created_at,
  actor: row.actor_id
    ? {
      id: row.actor_id,
      name: row.actor_name
    }
    : null,
  entity_type: row.entity_type,
  entity_id: row.entity_id,
  post_preview: row.post_id
    ? {
      id: row.post_id,
      name: row.post_name,
      image_url: row.post_image_url
    }
    : null
});

class Notification {
  /**
   * Create an in-app notification. Self-actions never create notifications.
   * Accepts an optional pg client to participate in caller's transaction.
   */
  static async create(actorId, recipientId, type, entityType, entityId, client = db, shouldEmit = true) {
    if (!recipientId || !actorId || actorId === recipientId) {
      return null;
    }

    const result = await client.query(
      `INSERT INTO notifications (user_id, actor_id, type, entity_type, entity_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [recipientId, actorId, type, entityType, entityId]
    );

    const notification = result.rows[0];
    if (shouldEmit) this.emit(notification);
    return notification;
  }

  static emit(notification) {
    if (!notification) return;
    getSocketInstance()?.to(`user:${notification.user_id}`).emit('notification:new', notification);
  }

  static async listByUser(userId, { unread = false, page = 1, limit = 20 } = {}) {
    const offset = (page - 1) * limit;
    const where = ['n.user_id = $1', NOTIFICATION_VISIBLE];
    const params = [userId];

    if (unread) {
      where.push('n.is_read = FALSE');
    }

    const whereClause = where.join(' AND ');

    const countResult = await db.query(
      `SELECT COUNT(*)::int AS total FROM notifications n WHERE ${whereClause}`,
      params
    );

    const listResult = await db.query(
      `SELECT n.*,
              u.id AS actor_id,
              u.name AS actor_name,
              p.id AS post_id,
              p.snapshot->>'name' AS post_name,
              p.snapshot->>'image_url' AS post_image_url
       FROM notifications n
       LEFT JOIN users u ON u.id = n.actor_id
       LEFT JOIN community_posts p ON n.entity_type = 'post' AND p.id = n.entity_id
         AND p.status = 'published' AND p.deleted_at IS NULL
       WHERE ${whereClause}
       ORDER BY n.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );

    return {
      items: listResult.rows.map(mapNotificationRow),
      total: countResult.rows[0].total
    };
  }

  static async unreadCount(userId) {
    const result = await db.query(
      `SELECT COUNT(*)::int AS count FROM notifications n
       WHERE n.user_id = $1 AND n.is_read = FALSE AND ${NOTIFICATION_VISIBLE}`,
      [userId]
    );
    return result.rows[0].count;
  }

  static async markRead(id, userId) {
    const result = await db.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [id, userId]
    );
    return result.rows[0] || null;
  }

  static async markAllRead(userId) {
    const result = await db.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE user_id = $1 AND is_read = FALSE
       RETURNING id`,
      [userId]
    );
    return result.rowCount || 0;
  }
}

export default Notification;
export const mapNotification = mapNotificationRow;
