import db from '../config/db.js';
import Notification from './Notification.js';

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const NONE_RELATION = () => ({ status: 'none', connection_id: null, is_requester: false });

/**
 * Normalize a raw connections row for the given viewer.
 * A rejected row is intentionally exposed as "none" to both sides.
 */
export const mapConnectionRow = (row, viewerId) => {
  if (!row) return NONE_RELATION();

  const status = row.conn_status ?? row.status;
  if (status !== 'pending' && status !== 'accepted') {
    return NONE_RELATION();
  }

  const requesterId = row.conn_requester_id ?? row.requester_id;
  return {
    status,
    connection_id: row.conn_id ?? row.id,
    is_requester: requesterId === viewerId
  };
};

const mapListUserRow = (row) => ({
  connection_id: row.connection_id,
  note: row.note || null,
  created_at: row.created_at,
  ...(row.responded_at !== undefined ? { responded_at: row.responded_at } : {}),
  user: {
    id: row.user_id,
    name: row.user_name,
    bio: row.user_bio
  }
});

class Connection {
  static relationFromRow(row, viewerId) {
    return mapConnectionRow(row, viewerId);
  }

  static async getRelation(viewerId, targetId) {
    if (!viewerId || !targetId || viewerId === targetId) {
      return NONE_RELATION();
    }

    const result = await db.query(
      `SELECT id AS conn_id, status AS conn_status, requester_id AS conn_requester_id
       FROM connections
       WHERE (requester_id = $1 AND recipient_id = $2)
          OR (requester_id = $2 AND recipient_id = $1)
       LIMIT 1`,
      [viewerId, targetId]
    );

    return mapConnectionRow(result.rows[0], viewerId);
  }

  /**
   * Build a Map<otherUserId, connection> for all pending/accepted relations
   * involving viewerId. Used to enrich cook lists without N+1 queries.
   */
  static async getRelationMap(viewerId, targetIds = []) {
    const map = new Map();
    if (!Array.isArray(targetIds) || targetIds.length === 0) return map;

    const validIds = targetIds.filter((id) => typeof id === 'string' && uuidRegex.test(id));
    const result = await db.query(
      `SELECT id, requester_id, recipient_id, status
       FROM connections
       WHERE status IN ('pending', 'accepted')
         AND (
           (requester_id = $1 AND recipient_id = ANY($2::uuid[]))
           OR (recipient_id = $1 AND requester_id = ANY($2::uuid[]))
         )`,
      [viewerId, validIds]
    );

    for (const row of result.rows) {
      const otherId = row.requester_id === viewerId ? row.recipient_id : row.requester_id;
      map.set(otherId, mapConnectionRow(row, viewerId));
    }

    return map;
  }

  static async isConnected(userA, userB) {
    if (!userA || !userB || userA === userB) return false;
    const result = await db.query(
      `SELECT 1 FROM connections
       WHERE status = 'accepted'
         AND ((requester_id = $1 AND recipient_id = $2) OR (requester_id = $2 AND recipient_id = $1))
       LIMIT 1`,
      [userA, userB]
    );
    return result.rows.length > 0;
  }

  static async sendRequest(requesterId, targetId, note = null) {
    if (requesterId === targetId) {
      return { error: 'SELF' };
    }

    const client = await db.pool.connect();

    try {
      await client.query('BEGIN');

      const targetUser = await client.query('SELECT 1 FROM users WHERE id = $1', [targetId]);
      if (targetUser.rows.length === 0) {
        await client.query('ROLLBACK');
        return { error: 'USER_NOT_FOUND' };
      }

      // Create the pair row if it does not exist yet. A unique index on the
      // unordered pair guarantees only one row can exist for (A, B).
      const insertResult = await client.query(
        `INSERT INTO connections (requester_id, recipient_id, status, note)
         VALUES ($1, $2, 'pending', $3)
         ON CONFLICT DO NOTHING
         RETURNING *`,
        [requesterId, targetId, note || null]
      );

      let row = insertResult.rows[0];

      if (!row) {
        const existingResult = await client.query(
          `SELECT * FROM connections
           WHERE (requester_id = $1 AND recipient_id = $2)
              OR (requester_id = $2 AND recipient_id = $1)
           FOR UPDATE`,
          [requesterId, targetId]
        );

        const existing = existingResult.rows[0];
        if (!existing) {
          await client.query('ROLLBACK');
          return { error: 'CONFLICT' };
        }

        if (existing.status === 'accepted') {
          await client.query('ROLLBACK');
          return { error: 'ALREADY_CONNECTED' };
        }

        if (existing.status === 'pending') {
          await client.query('ROLLBACK');
          return {
            error: existing.requester_id === requesterId ? 'ALREADY_SENT' : 'INCOMING_PENDING'
          };
        }

        // rejected -> reuse the existing row (avoids duplicate pair rows).
        const updatedResult = await client.query(
          `UPDATE connections
           SET requester_id = $1,
               recipient_id = $2,
               status = 'pending',
               note = $3,
               responded_at = NULL,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $4
           RETURNING *`,
          [requesterId, targetId, note || null, existing.id]
        );
        row = updatedResult.rows[0];
      }

      const notification = await Notification.create(
        requesterId,
        targetId,
        'connection_request',
        'user',
        requesterId,
        client,
        false
      );

      await client.query('COMMIT');
      Notification.emit(notification);

      return {
        connection: {
          id: row.id,
          status: 'pending',
          is_requester: true
        }
      };
    } catch (error) {
      await client.query('ROLLBACK');
      if (error?.code === '23503') {
        return { error: 'USER_NOT_FOUND' };
      }
      throw error;
    } finally {
      client.release();
    }
  }

  static async respond(connectionId, viewerId, action) {
    const client = await db.pool.connect();

    try {
      await client.query('BEGIN');

      const existingResult = await client.query(
        'SELECT * FROM connections WHERE id = $1 FOR UPDATE',
        [connectionId]
      );
      const existing = existingResult.rows[0];

      if (!existing) {
        await client.query('ROLLBACK');
        return { error: 'NOT_FOUND' };
      }

      if (existing.recipient_id !== viewerId) {
        await client.query('ROLLBACK');
        return { error: 'FORBIDDEN' };
      }

      if (existing.status !== 'pending') {
        await client.query('ROLLBACK');
        return { error: 'ALREADY_HANDLED' };
      }

      const updatedResult = await client.query(
        `UPDATE connections
         SET status = $1,
             responded_at = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING *`,
        [action, connectionId]
      );
      const updated = updatedResult.rows[0];

      let notification = null;
      if (action === 'accepted') {
        notification = await Notification.create(
          viewerId,
          existing.requester_id,
          'connection_accepted',
          'user',
          viewerId,
          client,
          false
        );
      }

      await client.query('COMMIT');
      Notification.emit(notification);

      return {
        connection: {
          id: updated.id,
          status: updated.status,
          responded_at: updated.responded_at
        }
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async remove(connectionId, viewerId) {
    const existingResult = await db.query(
      'SELECT * FROM connections WHERE id = $1',
      [connectionId]
    );
    const existing = existingResult.rows[0];

    if (!existing) {
      return { error: 'NOT_FOUND' };
    }

    const isRequester = existing.requester_id === viewerId;
    const isRecipient = existing.recipient_id === viewerId;

    if (!isRequester && !isRecipient) {
      return { error: 'NOT_FOUND' };
    }

    if (existing.status === 'pending' && !isRequester) {
      return { error: 'FORBIDDEN' };
    }

    if (existing.status === 'rejected' && !isRequester) {
      return { error: 'FORBIDDEN' };
    }

    await db.query('DELETE FROM connections WHERE id = $1', [connectionId]);

    return { removed: true, previous_status: existing.status };
  }

  static async list(viewerId, type = 'accepted', page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    let whereClause;
    let params;
    let orderBy;
    let selectExtra = '';
    let paramIndex = 2;

    if (type === 'incoming') {
      whereClause = `c.recipient_id = $1 AND c.status = 'pending'`;
      params = [viewerId];
      orderBy = 'c.created_at DESC, c.id DESC';
    } else if (type === 'outgoing') {
      whereClause = `c.requester_id = $1 AND c.status = 'pending'`;
      params = [viewerId];
      orderBy = 'c.created_at DESC, c.id DESC';
    } else {
      whereClause = `c.status = 'accepted' AND (c.requester_id = $1 OR c.recipient_id = $1)`;
      params = [viewerId];
      orderBy = 'COALESCE(c.responded_at, c.created_at) DESC, c.id DESC';
      selectExtra = ', c.responded_at';
    }

    const otherUserJoin = type === 'incoming'
      ? 'u.id = c.requester_id'
      : type === 'outgoing'
        ? 'u.id = c.recipient_id'
        : 'u.id = CASE WHEN c.requester_id = $1 THEN c.recipient_id ELSE c.requester_id END';

    const countResult = await db.query(
      `SELECT COUNT(*)::int AS total FROM connections c WHERE ${whereClause}`,
      params
    );

    const listResult = await db.query(
      `SELECT c.id AS connection_id, c.note, c.created_at${selectExtra},
              u.id AS user_id, u.name AS user_name, u.bio AS user_bio
       FROM connections c
       JOIN users u ON ${otherUserJoin}
       WHERE ${whereClause}
       ORDER BY ${orderBy}
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limit, offset]
    );

    return {
      items: listResult.rows.map(mapListUserRow),
      total: countResult.rows[0].total
    };
  }
}

export default Connection;
