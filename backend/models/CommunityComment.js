import db from '../config/db.js';
import CommunityPost from './CommunityPost.js';
import Notification from './Notification.js';

const mapCommentRow = (row, viewerId, { includeReplies = false } = {}) => ({
  id: row.id,
  post_id: row.post_id,
  user_id: row.user_id,
  parent_id: row.parent_id,
  body: row.body,
  edited_at: row.edited_at,
  created_at: row.created_at,
  author: {
    id: row.author_id,
    name: row.author_name
  },
  is_owner: row.user_id === viewerId,
  ...(includeReplies ? { replies: [] } : {})
});

const COMMENT_SELECT = `
  SELECT c.id, c.post_id, c.user_id, c.parent_id, c.body, c.edited_at, c.created_at,
         u.id AS author_id, u.name AS author_name
  FROM post_comments c
  JOIN users u ON u.id = c.user_id
`;

class CommunityComment {
  static async listByPost(postId, viewerId, { page = 1, limit = 20 } = {}) {
    const offset = (page - 1) * limit;

    const countResult = await db.query(
      `SELECT COUNT(*)::int AS total
       FROM post_comments
       WHERE post_id = $1 AND parent_id IS NULL
         AND status = 'published' AND deleted_at IS NULL`,
      [postId]
    );
    const total = countResult.rows[0].total;

    const topResult = await db.query(
      `${COMMENT_SELECT}
       WHERE c.post_id = $1 AND c.parent_id IS NULL
         AND c.status = 'published' AND c.deleted_at IS NULL
       ORDER BY c.created_at ASC, c.id ASC
       LIMIT $2 OFFSET $3`,
      [postId, limit, offset]
    );

    const comments = topResult.rows.map((row) => mapCommentRow(row, viewerId, { includeReplies: true }));

    if (comments.length > 0) {
      const parentIds = comments.map((comment) => comment.id);
      const repliesResult = await db.query(
        `${COMMENT_SELECT}
         WHERE c.parent_id = ANY($1::uuid[])
           AND c.status = 'published' AND c.deleted_at IS NULL
         ORDER BY c.created_at ASC, c.id ASC`,
        [parentIds]
      );

      const byParent = new Map(comments.map((comment) => [comment.id, comment]));
      for (const row of repliesResult.rows) {
        const parent = byParent.get(row.parent_id);
        if (parent) {
          parent.replies.push(mapCommentRow(row, viewerId));
        }
      }
    }

    return { comments, total };
  }

  static async create(postId, userId, { body, parent_id = null }) {
    const client = await db.pool.connect();

    try {
      await client.query('BEGIN');

      const post = await CommunityPost.findVisibleRow(postId, userId, client);
      if (!post) {
        await client.query('ROLLBACK');
        return { error: 'POST_NOT_FOUND' };
      }

      let parent = null;
      if (parent_id) {
        const parentResult = await client.query(
          `SELECT id, post_id, user_id, parent_id
           FROM post_comments
           WHERE id = $1 AND status = 'published' AND deleted_at IS NULL`,
          [parent_id]
        );
        parent = parentResult.rows[0] || null;

        if (!parent) {
          await client.query('ROLLBACK');
          return { error: 'PARENT_NOT_FOUND' };
        }
        if (parent.post_id !== postId) {
          await client.query('ROLLBACK');
          return { error: 'PARENT_WRONG_POST' };
        }
        if (parent.parent_id !== null) {
          await client.query('ROLLBACK');
          return { error: 'REPLY_DEPTH' };
        }
      }

      const insertResult = await client.query(
        `INSERT INTO post_comments (post_id, user_id, parent_id, body)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [postId, userId, parent_id || null, body]
      );
      const created = insertResult.rows[0];

      await client.query(
        `UPDATE community_posts
         SET comments_count = comments_count + 1
         WHERE id = $1`,
        [postId]
      );

      const notification = parent
        ? await Notification.create(userId, parent.user_id, 'comment_reply', 'post', postId, client, false)
        : await Notification.create(userId, post.user_id, 'post_comment', 'post', postId, client, false);

      const authorResult = await client.query(
        'SELECT id, name FROM users WHERE id = $1',
        [userId]
      );
      const author = authorResult.rows[0] || { id: userId, name: '' };

      await client.query('COMMIT');
      Notification.emit(notification);

      return {
        comment: {
          id: created.id,
          post_id: created.post_id,
          user_id: created.user_id,
          parent_id: created.parent_id,
          body: created.body,
          edited_at: created.edited_at,
          created_at: created.created_at,
          author,
          is_owner: true,
          replies: created.parent_id ? undefined : []
        }
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async update(id, userId, body) {
    const existingResult = await db.query(
      `SELECT * FROM post_comments
       WHERE id = $1 AND status = 'published' AND deleted_at IS NULL`,
      [id]
    );
    const existing = existingResult.rows[0];

    if (!existing) return { error: 'NOT_FOUND' };
    if (existing.user_id !== userId) return { error: 'FORBIDDEN' };

    const updateResult = await db.query(
      `UPDATE post_comments
       SET body = $1, edited_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
      [body, id]
    );
    const updated = updateResult.rows[0];

    const authorResult = await db.query(
      'SELECT id, name FROM users WHERE id = $1',
      [userId]
    );
    const author = authorResult.rows[0] || { id: userId, name: '' };

    return {
      comment: {
        id: updated.id,
        post_id: updated.post_id,
        user_id: updated.user_id,
        parent_id: updated.parent_id,
        body: updated.body,
        edited_at: updated.edited_at,
        created_at: updated.created_at,
        author,
        is_owner: true
      }
    };
  }

  static async softDelete(id, userId) {
    const client = await db.pool.connect();

    try {
      await client.query('BEGIN');

      const existingResult = await client.query(
        `SELECT * FROM post_comments
         WHERE id = $1 AND status = 'published' AND deleted_at IS NULL
         FOR UPDATE`,
        [id]
      );
      const existing = existingResult.rows[0];

      if (!existing) {
        await client.query('ROLLBACK');
        return { error: 'NOT_FOUND' };
      }
      if (existing.user_id !== userId) {
        await client.query('ROLLBACK');
        return { error: 'FORBIDDEN' };
      }

      await client.query(
        `UPDATE post_comments
         SET status = 'removed', deleted_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [id]
      );

      let decrement = 1;
      if (existing.parent_id === null) {
        const repliesResult = await client.query(
          `SELECT COUNT(*)::int AS cnt
           FROM post_comments
           WHERE parent_id = $1 AND status = 'published' AND deleted_at IS NULL`,
          [id]
        );
        decrement = 1 + repliesResult.rows[0].cnt;
      }

      await client.query(
        `UPDATE community_posts
         SET comments_count = GREATEST(comments_count - $2, 0)
         WHERE id = $1`,
        [existing.post_id, decrement]
      );

      await client.query('COMMIT');
      return { removed: true, decrement };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

export default CommunityComment;
