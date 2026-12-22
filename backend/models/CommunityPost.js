import db from '../config/db.js';
import { mapConnectionRow } from './Connection.js';
import Notification from './Notification.js';

const escapeLike = (value) => String(value).replace(/[\\%_]/g, '\\$&');

const visibleClause = (viewerParam = '$1') => `(
  p.visibility = 'public'
  OR p.user_id = ${viewerParam}
  OR EXISTS (
    SELECT 1 FROM connections vc
    WHERE vc.status = 'accepted'
      AND ((vc.requester_id = ${viewerParam} AND vc.recipient_id = p.user_id)
        OR (vc.requester_id = p.user_id AND vc.recipient_id = ${viewerParam}))
  )
)`;

const postSelect = (viewerParam = '$1') => `
  SELECT p.id, p.user_id, p.recipe_id, p.caption, p.body, p.snapshot, p.tags,
         p.visibility, p.status, p.likes_count, p.comments_count, p.saves_count,
         p.edited_at, p.created_at, p.updated_at,
         u.id AS author_id, u.name AS author_name, u.bio AS author_bio,
         EXISTS (SELECT 1 FROM post_likes pl WHERE pl.post_id = p.id AND pl.user_id = ${viewerParam}) AS has_liked,
         EXISTS (SELECT 1 FROM post_saves ps WHERE ps.post_id = p.id AND ps.user_id = ${viewerParam}) AS has_saved,
         conn.id AS conn_id, conn.status AS conn_status, conn.requester_id AS conn_requester_id
  FROM community_posts p
  JOIN users u ON u.id = p.user_id
  LEFT JOIN LATERAL (
    SELECT c.id, c.status, c.requester_id
    FROM connections c
    WHERE c.status IN ('pending', 'accepted')
      AND ((c.requester_id = ${viewerParam} AND c.recipient_id = p.user_id)
        OR (c.requester_id = p.user_id AND c.recipient_id = ${viewerParam}))
    LIMIT 1
  ) conn ON TRUE
`;

const mapPostRow = (row, viewerId) => ({
  id: row.id,
  user_id: row.user_id,
  recipe_id: row.recipe_id,
  caption: row.caption,
  body: row.body,
  tags: row.tags || [],
  visibility: row.visibility,
  status: row.status,
  created_at: row.created_at,
  edited_at: row.edited_at,
  likes_count: Number(row.likes_count) || 0,
  comments_count: Number(row.comments_count) || 0,
  saves_count: Number(row.saves_count) || 0,
  snapshot: row.snapshot,
  author: {
    id: row.author_id,
    name: row.author_name,
    bio: row.author_bio
  },
  viewer: {
    is_author: row.user_id === viewerId,
    has_liked: Boolean(row.has_liked),
    has_saved: Boolean(row.has_saved),
    connection: mapConnectionRow(
      {
        conn_id: row.conn_id,
        conn_status: row.conn_status,
        conn_requester_id: row.conn_requester_id
      },
      viewerId
    )
  }
});

class CommunityPost {
  static async create(userId, { recipe_id, caption, body, tags = [], visibility = 'public', snapshot }) {
    const result = await db.query(
      `INSERT INTO community_posts (user_id, recipe_id, caption, body, tags, visibility, snapshot)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        userId,
        recipe_id,
        caption,
        body || null,
        tags,
        visibility,
        JSON.stringify(snapshot)
      ]
    );

    return result.rows[0];
  }

  static async findFeed(viewerId, filters = {}) {
    const {
      tab = 'discover',
      search,
      cuisine_type,
      difficulty,
      dietary_tag,
      max_total_time,
      sort = 'recent',
      page = 1,
      limit = 9
    } = filters;

    const params = [viewerId];
    // Keep $1 typed and referenced in every variant so the COUNT query always
    // receives a valid parameter list even when no filter references the viewer.
    const where = ['($1::uuid IS NOT NULL)'];

    if (tab === 'connections') {
      where.push(`p.status = 'published' AND p.deleted_at IS NULL`);
      where.push(`p.user_id IN (
        SELECT CASE WHEN c.requester_id = $1 THEN c.recipient_id ELSE c.requester_id END
        FROM connections c
        WHERE c.status = 'accepted' AND (c.requester_id = $1 OR c.recipient_id = $1)
      )`);
    } else if (tab === 'saved') {
      where.push(`p.status = 'published' AND p.deleted_at IS NULL`);
      where.push(`EXISTS (SELECT 1 FROM post_saves sp WHERE sp.post_id = p.id AND sp.user_id = $1)`);
      where.push(visibleClause('$1'));
    } else {
      where.push(`p.status = 'published' AND p.deleted_at IS NULL AND p.visibility = 'public'`);
    }

    if (search && String(search).trim()) {
      params.push(`%${escapeLike(String(search).trim())}%`);
      const idx = params.length;
      where.push(`(
        p.caption ILIKE $${idx}
        OR COALESCE(p.body, '') ILIKE $${idx}
        OR COALESCE(p.snapshot->>'name', '') ILIKE $${idx}
        OR COALESCE(array_to_string(p.tags, ' '), '') ILIKE $${idx}
      )`);
    }

    if (cuisine_type && String(cuisine_type).trim()) {
      params.push(String(cuisine_type).trim());
      where.push(`p.snapshot->>'cuisine_type' = $${params.length}`);
    }

    if (difficulty && String(difficulty).trim()) {
      params.push(String(difficulty).trim());
      where.push(`p.snapshot->>'difficulty' = $${params.length}`);
    }

    if (dietary_tag && String(dietary_tag).trim()) {
      params.push(String(dietary_tag).trim());
      where.push(`EXISTS (
        SELECT 1 FROM jsonb_array_elements_text(COALESCE(p.snapshot->'dietary_tags', '[]'::jsonb)) AS dt(value)
        WHERE dt.value = $${params.length}
      )`);
    }

    if (max_total_time !== undefined && max_total_time !== null && max_total_time !== '') {
      const parsedMax = Number(max_total_time);
      if (Number.isFinite(parsedMax)) {
        params.push(parsedMax);
        where.push(`(
          COALESCE((p.snapshot->>'prep_time')::int, 0) + COALESCE((p.snapshot->>'cook_time')::int, 0)
        ) <= $${params.length}`);
      }
    }

    const whereClause = where.join(' AND ');
    const orderBy = sort === 'popular'
      ? '(p.likes_count + p.comments_count * 2 + p.saves_count * 2) DESC, p.created_at DESC, p.id DESC'
      : 'p.created_at DESC, p.id DESC';

    const countResult = await db.query(
      `SELECT COUNT(*)::int AS total FROM community_posts p WHERE ${whereClause}`,
      params
    );
    const total = countResult.rows[0].total;

    const offset = (page - 1) * limit;
    const listParams = [...params, limit, offset];
    const listResult = await db.query(
      `${postSelect('$1')}
       WHERE ${whereClause}
       ORDER BY ${orderBy}
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      listParams
    );

    return {
      posts: listResult.rows.map((row) => mapPostRow(row, viewerId)),
      total
    };
  }

  static async findById(id, viewerId) {
    const result = await db.query(
      `${postSelect('$1')}
       WHERE p.id = $2
         AND p.status = 'published'
         AND p.deleted_at IS NULL
         AND ${visibleClause('$1')}`,
      [viewerId, id]
    );

    if (result.rows.length === 0) return null;
    return mapPostRow(result.rows[0], viewerId);
  }

  static async findVisibleRow(id, viewerId, client = db) {
    const result = await client.query(
      `SELECT p.*
       FROM community_posts p
       WHERE p.id = $2
         AND p.status = 'published'
         AND p.deleted_at IS NULL
         AND ${visibleClause('$1')}`,
      [viewerId, id]
    );

    return result.rows[0] || null;
  }

  static async findRawById(id) {
    const result = await db.query(
      `SELECT * FROM community_posts
       WHERE id = $1 AND status = 'published' AND deleted_at IS NULL`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async findByAuthor(authorId, viewerId) {
    const result = await db.query(
      `${postSelect('$1')}
       WHERE p.user_id = $2
         AND p.status = 'published'
         AND p.deleted_at IS NULL
         AND ${visibleClause('$1')}
       ORDER BY p.created_at DESC, p.id DESC`,
      [viewerId, authorId]
    );

    return result.rows.map((row) => mapPostRow(row, viewerId));
  }

  static async update(id, userId, fields = {}) {
    const set = [];
    const params = [];

    const addField = (column, value) => {
      params.push(value);
      set.push(`${column} = $${params.length}`);
    };

    if (fields.caption !== undefined) addField('caption', fields.caption);
    if (fields.body !== undefined) addField('body', fields.body);
    if (fields.tags !== undefined) addField('tags', fields.tags);
    if (fields.visibility !== undefined) addField('visibility', fields.visibility);
    if (fields.snapshot !== undefined) addField('snapshot', JSON.stringify(fields.snapshot));

    if (set.length === 0) return null;

    params.push(id);
    const idIdx = params.length;
    params.push(userId);
    const userIdx = params.length;

    set.push('edited_at = CURRENT_TIMESTAMP');

    const result = await db.query(
      `UPDATE community_posts
       SET ${set.join(', ')}
       WHERE id = $${idIdx} AND user_id = $${userIdx}
         AND status = 'published' AND deleted_at IS NULL
       RETURNING id`,
      params
    );

    return result.rows[0] || null;
  }

  static async softDelete(id, userId) {
    const result = await db.query(
      `UPDATE community_posts
       SET status = 'removed', deleted_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL
       RETURNING id`,
      [id, userId]
    );
    return result.rows[0] || null;
  }

  static async toggleLike(postId, viewerId) {
    const client = await db.pool.connect();

    try {
      await client.query('BEGIN');

      const postResult = await client.query(
        `SELECT p.id, p.user_id
         FROM community_posts p
         WHERE p.id = $2
           AND p.status = 'published'
           AND p.deleted_at IS NULL
           AND ${visibleClause('$1')}
         FOR UPDATE OF p`,
        [viewerId, postId]
      );

      const post = postResult.rows[0];
      if (!post) {
        await client.query('ROLLBACK');
        return null;
      }

      const insertResult = await client.query(
        `INSERT INTO post_likes (post_id, user_id)
         VALUES ($1, $2)
         ON CONFLICT (post_id, user_id) DO NOTHING
         RETURNING id`,
        [postId, viewerId]
      );

      if (insertResult.rows.length > 0) {
        const countResult = await client.query(
          `UPDATE community_posts
           SET likes_count = likes_count + 1
           WHERE id = $1
           RETURNING likes_count`,
          [postId]
        );

        const notification = await Notification.create(
          viewerId,
          post.user_id,
          'post_like',
          'post',
          postId,
          client,
          false
        );

        await client.query('COMMIT');
        Notification.emit(notification);
        return { liked: true, likes_count: Number(countResult.rows[0].likes_count) };
      }

      const deleteResult = await client.query(
        'DELETE FROM post_likes WHERE post_id = $1 AND user_id = $2 RETURNING id',
        [postId, viewerId]
      );

      let likesCount;
      if (deleteResult.rows.length > 0) {
        const countResult = await client.query(
          `UPDATE community_posts
           SET likes_count = GREATEST(likes_count - 1, 0)
           WHERE id = $1
           RETURNING likes_count`,
          [postId]
        );
        likesCount = Number(countResult.rows[0].likes_count);
      } else {
        const currentResult = await client.query(
          'SELECT likes_count FROM community_posts WHERE id = $1',
          [postId]
        );
        likesCount = Number(currentResult.rows[0].likes_count);
      }

      await client.query('COMMIT');
      return { liked: false, likes_count: likesCount };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async toggleSave(postId, viewerId) {
    const client = await db.pool.connect();

    try {
      await client.query('BEGIN');

      const postResult = await client.query(
        `SELECT p.id
         FROM community_posts p
         WHERE p.id = $2
           AND p.status = 'published'
           AND p.deleted_at IS NULL
           AND ${visibleClause('$1')}
         FOR UPDATE OF p`,
        [viewerId, postId]
      );

      if (!postResult.rows[0]) {
        await client.query('ROLLBACK');
        return null;
      }

      const insertResult = await client.query(
        `INSERT INTO post_saves (post_id, user_id)
         VALUES ($1, $2)
         ON CONFLICT (post_id, user_id) DO NOTHING
         RETURNING id`,
        [postId, viewerId]
      );

      if (insertResult.rows.length > 0) {
        const countResult = await client.query(
          `UPDATE community_posts
           SET saves_count = saves_count + 1
           WHERE id = $1
           RETURNING saves_count`,
          [postId]
        );

        await client.query('COMMIT');
        return { saved: true, saves_count: Number(countResult.rows[0].saves_count) };
      }

      await client.query(
        'DELETE FROM post_saves WHERE post_id = $1 AND user_id = $2',
        [postId, viewerId]
      );

      const countResult = await client.query(
        `UPDATE community_posts
         SET saves_count = GREATEST(saves_count - 1, 0)
         WHERE id = $1
         RETURNING saves_count`,
        [postId]
      );

      await client.query('COMMIT');
      return { saved: false, saves_count: Number(countResult.rows[0].saves_count) };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

export default CommunityPost;
export { mapPostRow, postSelect, visibleClause };
