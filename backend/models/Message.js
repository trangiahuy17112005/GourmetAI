import db from '../config/db.js';
import Notification from './Notification.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const sortUserIds = (a, b) => (a < b ? [a, b] : [b, a]);

class Message {
  static async isBlocked(viewerId, otherId) {
    const result = await db.query(
      `SELECT 1 FROM user_blocks
       WHERE (blocker_id = $1 AND blocked_id = $2)
          OR (blocker_id = $2 AND blocked_id = $1)
       LIMIT 1`,
      [viewerId, otherId]
    );
    return result.rowCount > 0;
  }

  static async isConnected(a, b) {
    const result = await db.query(
      `SELECT 1 FROM connections
       WHERE status = 'accepted'
         AND ((requester_id = $1 AND recipient_id = $2)
           OR (requester_id = $2 AND recipient_id = $1))
       LIMIT 1`,
      [a, b]
    );
    return result.rowCount > 0;
  }

  static async findConversation(viewerId, otherId) {
    const [low, high] = sortUserIds(viewerId, otherId);
    const result = await db.query(
      `SELECT * FROM conversations
       WHERE user_low_id = $1 AND user_high_id = $2`,
      [low, high]
    );
    return result.rows[0] || null;
  }

  static async canMessage(viewerId, otherId) {
    if (viewerId === otherId) return false;
    if (await this.isBlocked(viewerId, otherId)) return false;
    if (await this.isConnected(viewerId, otherId)) return true;
    return Boolean(await this.findConversation(viewerId, otherId));
  }

  static async createDirectConversation(viewerId, otherId) {
    if (!(await this.canMessage(viewerId, otherId))) return null;
    const [low, high] = sortUserIds(viewerId, otherId);
    const result = await db.query(
      `INSERT INTO conversations (user_low_id, user_high_id)
       VALUES ($1, $2)
       ON CONFLICT (user_low_id, user_high_id) DO UPDATE
       SET user_low_id = EXCLUDED.user_low_id
       RETURNING *`,
      [low, high]
    );
    return result.rows[0];
  }

  static async send(viewerId, otherId, body) {
    if (await this.isBlocked(viewerId, otherId)) return { error: 'blocked' };
    const connected = await this.isConnected(viewerId, otherId);
    let conversation = await this.findConversation(viewerId, otherId);
    if (!connected && !conversation) return { error: 'forbidden' };
    if (!conversation) {
      conversation = await this.createDirectConversation(viewerId, otherId);
    }
    if (!conversation) return { error: 'forbidden' };

    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const messageResult = await client.query(
        `INSERT INTO messages (conversation_id, sender_id, body)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [conversation.id, viewerId, body]
      );
      await client.query(
        `UPDATE conversations
         SET last_message_at = $1
         WHERE id = $2`,
        [messageResult.rows[0].created_at, conversation.id]
      );
      const notification = await Notification.create(
        viewerId,
        otherId,
        'message',
        'conversation',
        conversation.id,
        client,
        false
      );
      await client.query('COMMIT');
      return { conversation, message: messageResult.rows[0], notification };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async canAccessConversation(viewerId, conversationId) {
    if (!UUID_REGEX.test(String(conversationId || ''))) return null;
    const result = await db.query(
      `SELECT c.* FROM conversations c
       WHERE c.id = $1
         AND (c.user_low_id = $2 OR c.user_high_id = $2)`,
      [conversationId, viewerId]
    );
    if (!result.rows[0]) return null;
    const conversation = result.rows[0];
    const otherId = conversation.user_low_id === viewerId
      ? conversation.user_high_id
      : conversation.user_low_id;
    if (await this.isBlocked(viewerId, otherId)) return null;
    return conversation;
  }

  static async listConversations(viewerId) {
    const result = await db.query(
      `WITH peers AS (
         SELECT CASE
                  WHEN requester_id = $1 THEN recipient_id
                  ELSE requester_id
                END AS other_id
         FROM connections
         WHERE status = 'accepted'
           AND (requester_id = $1 OR recipient_id = $1)
         UNION
         SELECT CASE
                  WHEN user_low_id = $1 THEN user_high_id
                  ELSE user_low_id
                END AS other_id
         FROM conversations
         WHERE user_low_id = $1 OR user_high_id = $1
       ),
       ranked AS (
         SELECT m.*,
                ROW_NUMBER() OVER (PARTITION BY m.conversation_id ORDER BY m.created_at DESC, m.id DESC) rn
         FROM messages m
         WHERE m.deleted_at IS NULL
       )
       SELECT c.*,
              u.id AS other_id, u.name AS other_name,
              u.last_seen_at AS other_last_seen_at,
              (u.last_seen_at > NOW() - INTERVAL '5 minutes') AS other_is_online,
              lm.body AS last_message_body, lm.sender_id AS last_message_sender_id,
              lm.created_at AS last_message_created_at,
              (SELECT COUNT(*) FROM messages um
               WHERE um.conversation_id = c.id
                 AND um.sender_id <> $1
                 AND um.read_at IS NULL
                 AND um.deleted_at IS NULL) AS unread_count,
              EXISTS (
                SELECT 1 FROM connections connected
                WHERE connected.status = 'accepted'
                  AND ((connected.requester_id = $1 AND connected.recipient_id = peer.other_id)
                    OR (connected.requester_id = peer.other_id AND connected.recipient_id = $1))
              ) AS is_connected
       FROM peers peer
       JOIN users u ON u.id = peer.other_id
       LEFT JOIN conversations c
         ON c.user_low_id = LEAST($1::uuid, peer.other_id)
        AND c.user_high_id = GREATEST($1::uuid, peer.other_id)
       LEFT JOIN ranked lm ON lm.conversation_id = c.id AND lm.rn = 1
       WHERE NOT EXISTS (
         SELECT 1 FROM user_blocks b
         WHERE (b.blocker_id = $1 AND b.blocked_id = peer.other_id)
            OR (b.blocker_id = peer.other_id AND b.blocked_id = $1)
       )
       ORDER BY COALESCE(c.last_message_at, c.created_at) DESC NULLS LAST, u.name`,
      [viewerId]
    );
    return result.rows.map((row) => ({
      id: row.id,
      user_low_id: row.user_low_id,
      user_high_id: row.user_high_id,
      last_message_at: row.last_message_at,
      created_at: row.created_at,
      other_user: {
        id: row.other_id,
        name: row.other_name,
        last_seen_at: row.other_last_seen_at,
        is_online: Boolean(row.other_is_online)
      },
      last_message: row.last_message_body ? {
        body: row.last_message_body,
        sender_id: row.last_message_sender_id,
        created_at: row.last_message_created_at
      } : null,
      unread_count: Number(row.unread_count) || 0,
      is_connected: Boolean(row.is_connected)
    }));
  }

  static async listMessages(viewerId, conversationId, before) {
    const conversation = await this.canAccessConversation(viewerId, conversationId);
    if (!conversation) return null;
    const params = [conversationId];
    let beforeClause = '';
    if (before) {
      params.push(before);
      beforeClause = 'AND m.created_at < $2';
    }
    const result = await db.query(
      `SELECT m.id, m.conversation_id, m.sender_id, m.body, m.read_at, m.created_at, m.deleted_at,
              u.name AS sender_name
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.conversation_id = $1
         ${beforeClause}
         AND m.deleted_at IS NULL
       ORDER BY m.created_at DESC
       LIMIT 30`,
      params
    );
    return { conversation, messages: result.rows.reverse() };
  }

  static async markRead(viewerId, conversationId) {
    const conversation = await this.canAccessConversation(viewerId, conversationId);
    if (!conversation) return null;
    const result = await db.query(
      `UPDATE messages
       SET read_at = COALESCE(read_at, CURRENT_TIMESTAMP)
       WHERE conversation_id = $1
         AND sender_id <> $2
         AND read_at IS NULL
       RETURNING id, sender_id`,
      [conversationId, viewerId]
    );
    await db.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE user_id = $1
         AND type = 'message'
         AND entity_type = 'conversation'
         AND entity_id = $2
         AND is_read = FALSE`,
      [viewerId, conversationId]
    );
    return { conversation, updated: result.rows };
  }

  static async block(viewerId, blockedId) {
    if (viewerId === blockedId) return false;
    await db.query(
      `INSERT INTO user_blocks (blocker_id, blocked_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [viewerId, blockedId]
    );
    return true;
  }

  static async unblock(viewerId, blockedId) {
    await db.query(
      `DELETE FROM user_blocks WHERE blocker_id = $1 AND blocked_id = $2`,
      [viewerId, blockedId]
    );
  }

  static async isBlocking(viewerId, otherId) {
    const result = await db.query(
      `SELECT 1 FROM user_blocks
       WHERE blocker_id = $1 AND blocked_id = $2`,
      [viewerId, otherId]
    );
    return result.rowCount > 0;
  }
}

export default Message;
