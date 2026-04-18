import db from '../config/db.js';

class PantryItem {
  /**
   * Create a new pantry item
   */
  static async create(userId, itemData) {
    const { name, quantity, unit, category, expiry_date, is_running_low = false } = itemData;

    const result = await db.query(
      `INSERT INTO pantry_items
       (user_id, name, quantity, unit, category, expiry_date, is_running_low)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [userId, name, quantity, unit, category, expiry_date, is_running_low]
    );

    return result.rows[0];
  }

  /**
   * Get all pantry items of a user with pagination and count (includes shared demo data)
   */
  static async findByUserId(userId, filters = {}) {
    // Get demo user ID for shared data
    const demoUserResult = await db.query("SELECT id FROM users WHERE email = 'demo@gourmet.com'");
    const demoUserId = demoUserResult.rows[0]?.id;

    // Query: user's data OR demo user's data (shared)
    let query = 'SELECT * FROM pantry_items WHERE user_id = $1 OR user_id = $2';
    const params = [userId, demoUserId];
    let paramCount = 2;

    if (filters.category) {
      paramCount++;
      query += ` AND category = $${paramCount}`;
      params.push(filters.category);
    }

    if (filters.is_running_low !== undefined) {
      paramCount++;
      query += ` AND is_running_low = $${paramCount}`;
      params.push(filters.is_running_low);
    }

    if (filters.search) {
      paramCount++;
      query += ` AND name ILIKE $${paramCount}`;
      params.push(`%${filters.search}%`);
    }

    query += ' ORDER BY (user_id != $2) DESC, created_at DESC';

    const limit = filters.limit || 10;
    const offset = filters.offset || 0;
    paramCount++;
    query += ` LIMIT $${paramCount}`;
    params.push(limit);
    paramCount++;
    query += ` OFFSET $${paramCount}`;
    params.push(offset);

    const result = await db.query(query, params);
    
    let countResult;
    if (filters.category || filters.is_running_low !== undefined || filters.search) {
      let countQuery = 'SELECT COUNT(*) as total FROM pantry_items WHERE user_id = $1';
      const countParams = [userId];
      let countIdx = 2;
      if (filters.category) {
        countQuery += ` AND category = $${countIdx}`;
        countParams.push(filters.category);
        countIdx++;
      }
      if (filters.is_running_low !== undefined) {
        countQuery += ` AND is_running_low = $${countIdx}`;
        countParams.push(filters.is_running_low);
        countIdx++;
      }
      if (filters.search) {
        countQuery += ` AND name ILIKE $${countIdx}`;
        countParams.push(`%${filters.search}%`);
      }
      countResult = await db.query(countQuery, countParams);
    } else {
      countResult = await db.query('SELECT COUNT(*) as total FROM pantry_items WHERE user_id = $1', [userId]);
    }
    
    const total = parseInt(countResult.rows[0].total);

    return { items: result.rows, total };
  }

  /**
   * Get items that are expiring soon (within the next 7 days)
   */
  static async getExpiringSoon(userId, days = 7) {
    const result = await db.query(
      `SELECT * FROM pantry_items
       WHERE user_id = $1
       AND expiry_date IS NOT NULL
       AND expiry_date <= CURRENT_DATE + INTERVAL '${days} days'
       AND expiry_date >= CURRENT_DATE
       ORDER BY expiry_date ASC`,
      [userId]
    );

    return result.rows;
  }

  /**
   * Get a pantry item by ID
   */
  static async findById(id, userId) {
    const result = await db.query(
      'SELECT * FROM pantry_items WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    return result.rows[0];
  }

  /**
   * Update a pantry item
   */
  static async update(id, userId, updates) {
    const { name, quantity, unit, category, expiry_date, is_running_low } = updates;

    const result = await db.query(
      `UPDATE pantry_items
       SET name = COALESCE($1, name),
           quantity = COALESCE($2, quantity),
           unit = COALESCE($3, unit),
           category = COALESCE($4, category),
           expiry_date = COALESCE($5, expiry_date),
           is_running_low = COALESCE($6, is_running_low)
       WHERE id = $7 AND user_id = $8
       RETURNING *`,
      [name, quantity, unit, category, expiry_date, is_running_low, id, userId]
    );

    return result.rows[0];
  }

  /**
   * Delete a pantry item
   */
  static async delete(id, userId) {
    const result = await db.query(
      'DELETE FROM pantry_items WHERE id = $1 AND user_id = $2 RETURNING *',
      [id, userId]
    );

    return result.rows[0];
  }

  /**
   * Get pantry statistics
   */
  static async getStats(userId) {
    const result = await db.query(
      `SELECT
         COUNT(*) as total_items,
         COUNT(DISTINCT category) as total_categories,
         COUNT(*) FILTER (WHERE is_running_low = true) as running_low_count,
         COUNT(*) FILTER (WHERE expiry_date <= CURRENT_DATE + INTERVAL '7 days' AND expiry_date >= CURRENT_DATE) as expiring_soon_count
       FROM pantry_items
       WHERE user_id = $1`,
      [userId]
    );

    return result.rows[0];
  }
}

export default PantryItem;