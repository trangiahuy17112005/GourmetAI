import db from '../config/db.js';
import Connection from '../models/Connection.js';
import CommunityPost from '../models/CommunityPost.js';

const getQuery = (req) => req.validatedQuery || req.query || {};
const escapeLike = (value) => String(value).replace(/[\\%_]/g, '\\$&');

const NONE = () => ({ status: 'none', connection_id: null, is_requester: false });

export const listCooks = async (req, res, next) => {
  try {
    const viewerId = req.user.id;
    const q = getQuery(req);
    const page = Number(q.page) || 1;
    const limit = Number(q.limit) || 12;
    const search = q.search && String(q.search).trim();
    const sort = q.sort === 'new' ? 'new' : 'popular';

    const params = [viewerId];
    const where = [
      'u.id <> $1',
      `EXISTS (
        SELECT 1 FROM community_posts p
        WHERE p.user_id = u.id
          AND p.status = 'published'
          AND p.deleted_at IS NULL
          AND p.visibility = 'public'
      )`
    ];

    if (search) {
      params.push(`%${escapeLike(search)}%`);
      where.push(`u.name ILIKE $${params.length}`);
    }

    const whereClause = where.join(' AND ');

    const countResult = await db.query(
      `SELECT COUNT(*)::int AS total FROM users u WHERE ${whereClause}`,
      params
    );
    const total = countResult.rows[0].total;

    const orderBy = sort === 'new'
      ? 'u.created_at DESC, u.id DESC'
      : 'connections_count DESC, posts_count DESC, u.created_at DESC, u.id DESC';

    const offset = (page - 1) * limit;
    const listResult = await db.query(
      `SELECT u.id, u.name, u.bio,
              (SELECT COUNT(*)::int FROM community_posts p
               WHERE p.user_id = u.id AND p.status = 'published' AND p.deleted_at IS NULL
                 AND (
                   p.visibility = 'public'
                   OR EXISTS (
                     SELECT 1 FROM connections visible_connection
                     WHERE visible_connection.status = 'accepted'
                       AND ((visible_connection.requester_id = $1 AND visible_connection.recipient_id = u.id)
                         OR (visible_connection.requester_id = u.id AND visible_connection.recipient_id = $1))
                   )
                 )) AS posts_count,
              (SELECT COUNT(*)::int FROM connections c
               WHERE c.status = 'accepted' AND (c.requester_id = u.id OR c.recipient_id = u.id)) AS connections_count
       FROM users u
       WHERE ${whereClause}
       ORDER BY ${orderBy}
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );

    const relationMap = await Connection.getRelationMap(viewerId, listResult.rows.map((row) => row.id));

    const cooks = listResult.rows.map((row) => ({
      id: row.id,
      name: row.name,
      bio: row.bio,
      posts_count: Number(row.posts_count) || 0,
      connections_count: Number(row.connections_count) || 0,
      connection: relationMap.get(row.id) || NONE()
    }));

    res.json({
      success: true,
      data: {
        cooks,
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

export const getCookById = async (req, res, next) => {
  try {
    const viewerId = req.user.id;
    const cookId = req.params.id;

    const cookResult = await db.query(
      'SELECT id, name, bio FROM users WHERE id = $1',
      [cookId]
    );
    const cook = cookResult.rows[0];
    if (!cook) {
      return res.status(404).json({
        success: false,
        message: 'Cook not found'
      });
    }

    const relation = await Connection.getRelation(viewerId, cookId);
    const posts = await CommunityPost.findByAuthor(cookId, viewerId);

    const canSeeConnectionsOnly = viewerId === cookId || relation.status === 'accepted';
    const statsResult = await db.query(
      `SELECT
         (SELECT COUNT(*)::int FROM community_posts p
          WHERE p.user_id = $1 AND p.status = 'published' AND p.deleted_at IS NULL
            AND ($2::boolean OR p.visibility = 'public')) AS posts_count,
         (SELECT COUNT(*)::int FROM connections c
          WHERE c.status = 'accepted' AND (c.requester_id = $1 OR c.recipient_id = $1)) AS connections_count`,
      [cookId, canSeeConnectionsOnly]
    );

    let hasHiddenConnectionsPosts = false;
    if (!canSeeConnectionsOnly) {
      const hiddenResult = await db.query(
        `SELECT 1 FROM community_posts p
         WHERE p.user_id = $1 AND p.status = 'published' AND p.deleted_at IS NULL
           AND p.visibility = 'connections'
         LIMIT 1`,
        [cookId]
      );
      hasHiddenConnectionsPosts = hiddenResult.rows.length > 0;
    }

    res.json({
      success: true,
      data: {
        cook: {
          id: cook.id,
          name: cook.name,
          bio: cook.bio,
          connection: relation
        },
        posts,
        stats: {
          posts_count: Number(statsResult.rows[0].posts_count) || 0,
          connections_count: Number(statsResult.rows[0].connections_count) || 0
        },
        has_hidden_connections_posts: hasHiddenConnectionsPosts
      }
    });
  } catch (error) {
    next(error);
  }
};
