import db from '../config/db.js';

class ShoppingList {
  /**
   * Tạo danh sách mua sắm từ meal plan
   */
  static async generateFromMealPlan(userId, startDate, endDate) {
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Xóa các món hàng từ meal plan cũ
      await client.query(
        'DELETE FROM shopping_list_items WHERE user_id = $1 AND from_meal_plan = true',
        [userId]
      );
      
      // Lấy tất cả nguyên liệu từ các recipes trong meal plan
      const result = await client.query(
        `SELECT r.name AS recipe_name, ri.ingredient_name, ri.unit, SUM(ri.quantity) as total_quantity
         FROM meal_plans mp
         JOIN recipes r ON mp.recipe_id = r.id
         JOIN recipe_ingredients ri ON mp.recipe_id = ri.recipe_id
         WHERE mp.user_id = $1
         AND mp.meal_date >= $2
         AND mp.meal_date <= $3
         GROUP BY r.name, ri.ingredient_name, ri.unit`,
        [userId, startDate, endDate]
      );
      
      const ingredients = result.rows;
      
      // Lấy pantry items để trừ đi
      const pantryResult = await client.query(
        'SELECT name, quantity, unit FROM pantry_items WHERE user_id = $1',
        [userId]
      );
      
      const pantryMap = new Map();
      pantryResult.rows.forEach(item => {
        const key = `${item.name.toLowerCase()}_${item.unit}`;
        pantryMap.set(key, item.quantity);
      });
      
      // Thêm shopping list items (trừ đi số lượng trong pantry)
      for (const ing of ingredients) {
        const key = `${ing.ingredient_name.toLowerCase()}_${ing.unit}`;
        const pantryQty = pantryMap.get(key) || 0;
        const neededQty = Math.max(0, parseFloat(ing.total_quantity) - parseFloat(pantryQty));
        
        if (neededQty > 0) {
          await client.query(
            `INSERT INTO shopping_list_items
             (user_id, ingredient_name, quantity, unit, from_meal_plan, category)
             VALUES ($1, $2, $3, $4, true, $5)`,
            [userId, ing.ingredient_name, neededQty, ing.unit, ing.recipe_name]
          );
        }
      }
      
      await client.query('COMMIT');
      
      return await this.findByUserId(userId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Thêm món hàng vào danh sách mua sắm
   */
  static async create(userId, itemData) {
    const { ingredient_name, quantity, unit, category, from_meal_plan } = itemData;
    
    const result = await db.query(
      `INSERT INTO shopping_list_items 
       (user_id, ingredient_name, quantity, unit, category, from_meal_plan, is_checked)
       VALUES ($1, $2, $3, $4, $5, $6, false)
       RETURNING *`,
      [userId, ingredient_name, quantity, unit, category, from_meal_plan]
    );
    
    return result.rows[0];
  }

  /**
   * Get all shopping list items for a user
   */
  static async findByUserId(userId) {
    const result = await db.query(
      `SELECT * FROM shopping_list_items
       WHERE user_id = $1
       ORDER BY created_at DESC, id DESC`,
      [userId]
    );
    
    return result.rows;
  }

  /**
   * Lấy danh sách mua sắm được nhóm theo category
   */
  static async getGroupedByCategory(userId) {
    const result = await db.query(
      `SELECT category, json_agg(
         json_build_object(
           'id', id,
           'ingredient_name', ingredient_name,
           'quantity', quantity,
           'unit', unit,
           'is_checked', is_checked,
           'from_meal_plan', from_meal_plan,
           'created_at', created_at
         )
         ORDER BY created_at DESC, id DESC
       ) as items
       FROM shopping_list_items
       WHERE user_id = $1
       GROUP BY category
       ORDER BY MAX(created_at) DESC`,
      [userId]
    );
    
    return result.rows;
  }

  /**
   * Cập nhật món hàng trong danh sách mua sắm
   */
  static async update(id, userId, updates) {
    const { ingredient_name, quantity, unit, category, is_checked } = updates;
    
    const result = await db.query(
      `UPDATE shopping_list_items
       SET ingredient_name = COALESCE($1, ingredient_name),
           quantity = COALESCE($2, quantity),
           unit = COALESCE($3, unit),
           category = COALESCE($4, category),
           is_checked = COALESCE($5, is_checked)
       WHERE id = $6 AND user_id = $7
       RETURNING *`,
      [ingredient_name, quantity, unit, category, is_checked, id, userId]
    );
    
    return result.rows[0];
  }

  /**
   * Chuyển đổi trạng thái checked của món hàng
   */
  static async toggleChecked(id, userId) {
    const result = await db.query(
      `UPDATE shopping_list_items
       SET is_checked = NOT is_checked
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [id, userId]
    );
    
    return result.rows[0];
  }

  /**
   * Xóa món hàng khỏi danh sách mua sắm
   */
  static async delete(id, userId) {
    const result = await db.query(
      'DELETE FROM shopping_list_items WHERE id = $1 AND user_id = $2 RETURNING *',
      [id, userId]
    );
    
    return result.rows[0];
  }

  /**
   * Xóa tất cả món hàng đã check
   */
  static async clearChecked(userId) {
    const result = await db.query(
      'DELETE FROM shopping_list_items WHERE user_id = $1 AND is_checked = true RETURNING *',
      [userId]
    );
    
    return result.rows;
  }

  /**
   * Xóa toàn bộ danh sách mua sắm
   */
  static async clearAll(userId) {
    const result = await db.query(
      'DELETE FROM shopping_list_items WHERE user_id = $1 RETURNING *',
      [userId]
    );
    
    return result.rows;
  }

  /**
   * Thêm các món hàng đã check vào pantry
   */
  static async addCheckedToPantry(userId) {
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Lấy các món hàng đã check
      const checkedItems = await client.query(
        'SELECT * FROM shopping_list_items WHERE user_id = $1 AND is_checked = true',
        [userId]
      );
      
      // Thêm vào pantry
      for (const item of checkedItems.rows) {
        const category = item.category || 'Other';
        const unit = item.unit || 'pieces';
        const quantity = item.quantity || 0;

        if (quantity <= 0) {
          continue;
        }

        // Merge into existing pantry row when possible to avoid duplicates.
        const existing = await client.query(
          `SELECT id, quantity FROM pantry_items
           WHERE user_id = $1
             AND LOWER(name) = LOWER($2)
             AND unit = $3
             AND category = $4
           LIMIT 1`,
          [userId, item.ingredient_name, unit, category]
        );

        if (existing.rows[0]) {
          await client.query(
            `UPDATE pantry_items
             SET quantity = quantity + $1
             WHERE id = $2`,
            [quantity, existing.rows[0].id]
          );
        } else {
          await client.query(
            `INSERT INTO pantry_items (user_id, name, quantity, unit, category)
             VALUES ($1, $2, $3, $4, $5)`,
            [userId, item.ingredient_name, quantity, unit, category]
          );
        }
      }
      
      // Xóa các món hàng đã check khỏi shopping list
      await client.query(
        'DELETE FROM shopping_list_items WHERE user_id = $1 AND is_checked = true',
        [userId]
      );
      
      await client.query('COMMIT');
      
      return checkedItems.rows;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Load ingredients from all saved recipes into shopping list.
   * Each recipe name is used as category so UI can group by dish.
   */
  static async loadFromRecipes(userId) {
    const client = await db.pool.connect();

    try {
      await client.query('BEGIN');

      const result = await client.query(
        `SELECT r.name AS recipe_name, ri.ingredient_name, ri.unit, SUM(ri.quantity) as total_quantity
         FROM recipes r
         JOIN recipe_ingredients ri ON r.id = ri.recipe_id
         WHERE r.user_id = $1
         GROUP BY r.name, ri.ingredient_name, ri.unit
         ORDER BY r.name, ri.ingredient_name`,
        [userId]
      );

      let insertedCount = 0;
      let updatedCount = 0;

      for (const row of result.rows) {
        const category = row.recipe_name || 'Other';
        const ingredientName = row.ingredient_name;
        const unit = row.unit || 'pieces';
        const quantity = parseFloat(row.total_quantity || 0);

        if (quantity <= 0) {
          continue;
        }

        const existing = await client.query(
          `SELECT id
           FROM shopping_list_items
           WHERE user_id = $1
             AND LOWER(ingredient_name) = LOWER($2)
             AND unit = $3
             AND category = $4
           LIMIT 1`,
          [userId, ingredientName, unit, category]
        );

        if (existing.rows[0]) {
          await client.query(
            `UPDATE shopping_list_items
             SET quantity = quantity + $1
             WHERE id = $2`,
            [quantity, existing.rows[0].id]
          );
          updatedCount++;
        } else {
          await client.query(
            `INSERT INTO shopping_list_items
             (user_id, ingredient_name, quantity, unit, category, from_meal_plan, is_checked)
             VALUES ($1, $2, $3, $4, $5, false, false)`,
            [userId, ingredientName, quantity, unit, category]
          );
          insertedCount++;
        }
      }

      await client.query('COMMIT');

      return {
        insertedCount,
        updatedCount,
        total: insertedCount + updatedCount
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Load pantry items into shopping list.
   * Existing rows with same name/unit/category will be merged by summing quantity.
   */
  static async loadFromPantry(userId) {
    const client = await db.pool.connect();

    try {
      await client.query('BEGIN');

      const pantryItems = await client.query(
        `SELECT name, quantity, unit, category
         FROM pantry_items
         WHERE user_id = $1
         ORDER BY name`,
        [userId]
      );

      let insertedCount = 0;
      let updatedCount = 0;

      for (const row of pantryItems.rows) {
        const ingredientName = row.name;
        const unit = row.unit || 'pieces';
        const category = row.category || 'Other';
        const quantity = parseFloat(row.quantity || 0);

        if (quantity <= 0) {
          continue;
        }

        const existing = await client.query(
          `SELECT id
           FROM shopping_list_items
           WHERE user_id = $1
             AND LOWER(ingredient_name) = LOWER($2)
             AND unit = $3
             AND category = $4
           LIMIT 1`,
          [userId, ingredientName, unit, category]
        );

        if (existing.rows[0]) {
          await client.query(
            `UPDATE shopping_list_items
             SET quantity = quantity + $1
             WHERE id = $2`,
            [quantity, existing.rows[0].id]
          );
          updatedCount++;
        } else {
          await client.query(
            `INSERT INTO shopping_list_items
             (user_id, ingredient_name, quantity, unit, category, from_meal_plan, is_checked)
             VALUES ($1, $2, $3, $4, $5, false, false)`,
            [userId, ingredientName, quantity, unit, category]
          );
          insertedCount++;
        }
      }

      await client.query('COMMIT');

      return {
        insertedCount,
        updatedCount,
        total: insertedCount + updatedCount
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

export default ShoppingList;