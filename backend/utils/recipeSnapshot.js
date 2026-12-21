const toNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

/**
 * Build the immutable JSONB snapshot stored on community_posts from a
 * Recipe.findById() result. The snapshot is always built server-side.
 */
export const buildRecipeSnapshot = (recipe = {}) => {
  const nutrition = recipe.nutrition
    ? {
      calories: toNumber(recipe.nutrition.calories, 0),
      protein: toNumber(recipe.nutrition.protein, 0),
      carbs: toNumber(recipe.nutrition.carbs, 0),
      fats: toNumber(recipe.nutrition.fats, 0),
      fiber: toNumber(recipe.nutrition.fiber, 0)
    }
    : null;

  return {
    version: 1,
    name: recipe.name || '',
    description: recipe.description || '',
    cuisine_type: recipe.cuisine_type || null,
    difficulty: recipe.difficulty || 'medium',
    prep_time: toNumber(recipe.prep_time, 0),
    cook_time: toNumber(recipe.cook_time, 0),
    servings: toNumber(recipe.servings, 4),
    instructions: Array.isArray(recipe.instructions) ? recipe.instructions : [],
    dietary_tags: Array.isArray(recipe.dietary_tags) ? recipe.dietary_tags : [],
    ingredients: (Array.isArray(recipe.ingredients) ? recipe.ingredients : []).map((ingredient) => ({
      name: ingredient.name ?? ingredient.ingredient_name ?? '',
      quantity: toNumber(ingredient.quantity, 0),
      unit: ingredient.unit || ''
    })),
    nutrition,
    image_url: recipe.image_url || null
  };
};

/**
 * Convert a post snapshot into a loose recipe payload suitable for
 * normalizeRecipePayload() and Recipe.create().
 */
export const snapshotToRecipePayload = (snapshot = {}) => ({
  name: snapshot.name || '',
  description: snapshot.description || '',
  cuisine_type: snapshot.cuisine_type ?? null,
  difficulty: snapshot.difficulty || 'medium',
  prep_time: toNumber(snapshot.prep_time, 0),
  cook_time: toNumber(snapshot.cook_time, 0),
  servings: toNumber(snapshot.servings, 4),
  instructions: Array.isArray(snapshot.instructions) ? snapshot.instructions : [],
  dietary_tags: Array.isArray(snapshot.dietary_tags) ? snapshot.dietary_tags : [],
  ingredients: Array.isArray(snapshot.ingredients) ? snapshot.ingredients : [],
  nutrition: snapshot.nutrition || null,
  image_url: snapshot.image_url || null
});

export default buildRecipeSnapshot;
