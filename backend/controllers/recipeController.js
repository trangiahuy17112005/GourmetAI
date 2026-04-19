import Recipe from '../models/Recipe.js';
import PantryItem from '../models/PantryItem.js';
import { generateRecipe as generateRecipeAI, generatePantrySuggestions as generatePantrySuggestionsAI } from '../utils/gemini.js';

const toNumberOrDefault = (value, fallback) => {
	const parsed = Number(value);
	return Number.isFinite(parsed) ? parsed : fallback;
};

const normalizeRecipePayload = (payload = {}) => {
	const rawInstructions = payload.instructions;
	const instructions = Array.isArray(rawInstructions)
		? rawInstructions.map(step => String(step || '').trim()).filter(Boolean)
		: String(rawInstructions || '')
			.split('\n')
			.map(step => step.trim())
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
		nutrition
	};
};

/**
 * Generate recipe using AI
 */
export const generateRecipe = async (req, res, next) => {
	try {
		const {
			ingredients = [],
			usePantryIngredients = false,
			dietaryRestrictions = [],
			cuisineType = 'any',
			servings = 4,
			cookingTime = 'medium',
			variationHint = null
		} = req.body;

		let finalIngredients = [...ingredients];

		// Add pantry ingredients if requested
		if (usePantryIngredients) {
			const pantryResult = await PantryItem.findByUserId(req.user.id, {
				limit: 1000,
				offset: 0
			});
			const pantryItems = pantryResult.items || [];
			const pantryIngredientNames = pantryItems.map(item => item.name);
			finalIngredients = [...new Set([...finalIngredients, ...pantryIngredientNames])];
		}

		if (finalIngredients.length === 0) {
			return res.status(400).json({
				success: false,
				message: 'Please provide at least one ingredient'
			});
		}

		// Generate recipe using Gemini
		const recipe = await generateRecipeAI({
			ingredients: finalIngredients,
			usePantryIngredients,
			dietaryRestrictions,
			cuisineType,
			servings,
			cookingTime,
			variationHint
		});

		res.json({
			success: true,
			message: 'Recipe generated successfully',
			data: { recipe }
		});
	} catch (error) {
		next(error);
	}
};

/**
 * Get smart pantry suggestions
 */
export const getPantrySuggestions = async (req, res, next) => {
	try {
		const pantryResult = await PantryItem.findByUserId(req.user.id, {
			limit: 1000,
			offset: 0
		});
		const pantryItems = pantryResult.items || [];
		const expiringItems = await PantryItem.getExpiringSoon(req.user.id, 7);

		const expiringNames = expiringItems.map(item => item.name);
		const suggestions = await generatePantrySuggestionsAI(pantryItems, expiringNames);

		res.json({
			success: true,
			data: { suggestions }
		});
	} catch (error) {
		next(error);
	}
};

/**
 * Save recipe
 */
export const saveRecipe = async (req, res, next) => {
	try {
		const normalizedRecipe = normalizeRecipePayload(req.body);

		if (!normalizedRecipe.name) {
			return res.status(400).json({
				success: false,
				message: 'Recipe name is required'
			});
		}

		if (!normalizedRecipe.instructions.length) {
			return res.status(400).json({
				success: false,
				message: 'Recipe instructions are required'
			});
		}

		const recipe = await Recipe.create(req.user.id, normalizedRecipe);

		res.status(201).json({
			success: true,
			message: 'Recipe saved successfully',
			data: { recipe }
		});
	} catch (error) {
		next(error);
	}
};

/**
 * Get all recipes
 */
export const getRecipes = async (req, res, next) => {
	try {
		const { search, cuisine_type, difficulty, dietary_tag, max_cook_time, sort_by, sort_order, page = 1, limit = 9 } = req.query;
		const offset = (parseInt(page) - 1) * parseInt(limit);

		const result = await Recipe.findByUserId(req.user.id, {
			search,
			cuisine_type,
			difficulty,
			dietary_tag,
			max_cook_time: max_cook_time ? parseInt(max_cook_time) : undefined,
			sort_by,
			sort_order,
			limit: parseInt(limit),
			offset
		});

		res.json({
			success: true,
			data: { 
				recipes: result.recipes,
				total: result.total,
				page: parseInt(page),
				limit: parseInt(limit),
				totalPages: Math.ceil(result.total / parseInt(limit))
			}
		});
	} catch (error) {
		next(error);
	}
};

/**
 * Get recent recipes
 */
export const getRecentRecipes = async (req, res, next) => {
	try {
		const limit = parseInt(req.query.limit) || 5;
		const recipes = await Recipe.getRecent(req.user.id, limit);

		res.json({
			success: true,
			data: { recipes }
		});
	} catch (error) {
		next(error);
	}
};

/**
 * Get recipe by ID
 */
export const getRecipeById = async (req, res, next) => {
	try {
		const { id } = req.params;
		const recipe = await Recipe.findById(id, req.user.id);

		if (!recipe) {
			return res.status(404).json({
				success: false,
				message: 'Recipe not found'
			});
		}

		res.json({
			success: true,
			data: { recipe }
		});
	} catch (error) {
		next(error);
	}
};

/**
 * Update recipe
 */
export const updateRecipe = async (req, res, next) => {
	try {
		const { id } = req.params;
		const recipe = await Recipe.update(id, req.user.id, req.body);

		if (!recipe) {
			return res.status(404).json({
				success: false,
				message: 'Recipe not found'
			});
		}

		res.json({
			success: true,
			message: 'Recipe updated successfully',
			data: { recipe }
		});
	} catch (error) {
		next(error);
	}
};

/**
 * Delete recipe
 */
export const deleteRecipe = async (req, res, next) => {
	try {
		const { id } = req.params;
		const recipe = await Recipe.delete(id, req.user.id);

		if (!recipe) {
			return res.status(404).json({
				success: false,
				message: 'Recipe not found'
			});
		}

		res.json({
			success: true,
			message: 'Recipe deleted successfully',
			data: { recipe }
		});
	} catch (error) {
		next(error);
	}
};

/**
 * Get recipe stats
 */
export const getRecipeStats = async (req, res, next) => {
	try {
		const stats = await Recipe.getStats(req.user.id);

		res.json({
			success: true,
			data: { stats }
		});
	} catch (error) {
		next(error);
	}
};
