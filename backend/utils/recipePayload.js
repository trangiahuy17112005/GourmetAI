const toNumberOrDefault = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

/**
 * Normalize a loose recipe payload into the shape expected by Recipe.create.
 * Mirrors the helper in recipeController so community import shares the same
 * validation/normalization rules without changing existing controller code.
 */
export const normalizeRecipePayload = (payload = {}) => {
  const rawInstructions = payload.instructions;
  const instructions = Array.isArray(rawInstructions)
    ? rawInstructions.map((step) => String(step || '').trim()).filter(Boolean)
    : String(rawInstructions || '')
      .split('\n')
      .map((step) => step.trim())
      .filter(Boolean);

  const rawIngredients = Array.isArray(payload.ingredients) ? payload.ingredients : [];
  const ingredients = rawIngredients
    .map((ingredient) => {
      const name = String(ingredient?.name || ingredient?.ingredient_name || '').trim();
      if (!name) return null;

      const quantity = toNumberOrDefault(ingredient?.quantity, 1);
      const unit = String(ingredient?.unit || 'pieces').trim() || 'pieces';

      return {
        name,
        quantity: quantity > 0 ? quantity : 1,
        unit
      };
    })
    .filter(Boolean);

  const difficultyRaw = String(payload.difficulty || 'medium').toLowerCase();
  const difficulty = ['easy', 'medium', 'hard'].includes(difficultyRaw) ? difficultyRaw : 'medium';

  const dietaryTagsRaw = payload.dietary_tags ?? payload.dietaryTags ?? [];
  const dietary_tags = Array.isArray(dietaryTagsRaw) ? dietaryTagsRaw.filter(Boolean) : [];

  const nutritionRaw = payload.nutrition;
  const nutrition = nutritionRaw
    ? {
      calories: toNumberOrDefault(nutritionRaw.calories, 0),
      protein: toNumberOrDefault(nutritionRaw.protein, 0),
      carbs: toNumberOrDefault(nutritionRaw.carbs, 0),
      fats: toNumberOrDefault(nutritionRaw.fats ?? nutritionRaw.fat, 0),
      fiber: toNumberOrDefault(nutritionRaw.fiber, 0)
    }
    : null;

  return {
    name: String(payload.name || payload.title || '').trim(),
    description: String(payload.description || '').trim(),
    cuisine_type: payload.cuisine_type ?? payload.cuisineType ?? null,
    difficulty,
    prep_time: Math.max(0, Math.round(toNumberOrDefault(payload.prep_time ?? payload.prepTime, 0))),
    cook_time: Math.max(0, Math.round(toNumberOrDefault(payload.cook_time ?? payload.cookTime, 0))),
    servings: Math.max(1, Math.round(toNumberOrDefault(payload.servings, 4))),
    instructions,
    dietary_tags,
    ingredients,
    nutrition,
    image_url: payload.image_url ?? null
  };
};

export default normalizeRecipePayload;
