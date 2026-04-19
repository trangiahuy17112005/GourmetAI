import db from '../config/db.js';
import { COMMON_PANTRY_ITEMS } from './commonPantryItems.js';

const addDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const buildExpiryDate = (category) => {
  if (category === 'Spices' || category === 'Other' || category === 'Grains') {
    return addDays(300);
  }
  if (category === 'Dairy' || category === 'Meat') {
    return addDays(7);
  }
  if (category === 'Fruits' || category === 'Vegetables') {
    return addDays(14);
  }
  return addDays(60);
};

export const seedCommonPantryForUser = async (userId, options = {}) => {
  const { reset = false } = options;

  if (reset) {
    await db.query('DELETE FROM pantry_items WHERE user_id = $1', [userId]);
  }

  const existingResult = await db.query(
    'SELECT LOWER(name) AS name FROM pantry_items WHERE user_id = $1',
    [userId]
  );

  const existingNames = new Set(existingResult.rows.map((row) => row.name));

  let inserted = 0;
  for (const item of COMMON_PANTRY_ITEMS) {
    if (existingNames.has(item.name.toLowerCase())) {
      continue;
    }

    await db.query(
      `INSERT INTO pantry_items
       (user_id, name, quantity, unit, category, expiry_date, is_running_low)
       VALUES ($1, $2, $3, $4, $5, $6, false)`,
      [
        userId,
        item.name,
        item.quantity,
        item.unit,
        item.category,
        buildExpiryDate(item.category)
      ]
    );

    inserted++;
  }

  return {
    inserted,
    totalTemplate: COMMON_PANTRY_ITEMS.length
  };
};
