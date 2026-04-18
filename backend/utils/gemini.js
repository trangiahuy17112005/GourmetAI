import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

if (!process.env.GEMINI_API_KEY) {
  console.error('WARNING: GEMINI_API_KEY is not set. AI features will not work.');
}

const extractJsonText = (text = '') => {
  let normalized = String(text).trim();

  // Remove markdown code fences if present
  if (normalized.startsWith('```json')) {
    normalized = normalized.replace(/```json\n?/g, '').replace(/```\n?$/g, '');
  } else if (normalized.startsWith('```')) {
    normalized = normalized.replace(/```\n?/g, '').replace(/```\n?$/g, '');
  }

  const firstBrace = normalized.indexOf('{');
  const lastBrace = normalized.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return normalized.slice(firstBrace, lastBrace + 1);
  }

  return normalized;
};

// Strip markdown bold (**text**) and italic (*text*) from strings
const stripMarkdown = (value) => {
  if (typeof value === 'string') {
    return value.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1');
  }
  if (Array.isArray(value)) return value.map(stripMarkdown);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, stripMarkdown(v)]));
  }
  return value;
};

const parseRecipeJson = (text) => {
  const jsonText = extractJsonText(text);
  const parsed = JSON.parse(jsonText);
  return stripMarkdown(parsed);
};

export const generateRecipe = async ({ ingredients, usePantryIngredients = false, dietaryRestrictions = [], cuisineType = 'any', servings = 4, cookingTime = 'medium', variationHint = null }) => {
  const dietaryInfo = dietaryRestrictions.length > 0
    ? `Dietary restrictions: ${dietaryRestrictions.join(', ')}`
    : 'No dietary restrictions';

  const timeGuide = {
    quick: 'under 30 minutes',
    medium: '30-60 minutes',
    long: 'over 60 minutes'
  };

  const rulesBlock = usePantryIngredients
    ? `STRICT RULES (pantry mode — must follow):
- The recipe MUST use ONLY the ingredients listed above as its main ingredients.
- You are NOT allowed to add extra main ingredients outside the provided list.
- You may only supplement with basic cooking staples (salt, black pepper, olive oil, water, garlic) if absolutely necessary — nothing else.
- Keep the dish aligned with the requested cuisine type.
- Prefer a different dish concept and dish name from previous attempts.
- Do NOT default to generic roasted vegetable recipes unless ingredients strongly require it.

Make sure the recipe is creative and delicious while staying strictly within the provided pantry ingredients.`
    : `RULES (ingredient-guided mode):
- Use the provided ingredients as the primary base of the recipe.
- You may suggest a small number of common complementary ingredients if they significantly improve the dish (e.g., garlic, butter, cream, broth, lemon) — list them clearly in the ingredients.
- Keep the dish aligned with the requested cuisine type.
- Prefer a different dish concept and dish name from previous attempts.
- Do NOT default to generic roasted vegetable recipes unless ingredients strongly require it.

Make sure the recipe is creative, delicious, and highlights the provided ingredients.`;

  const prompt = `Create a detailed recipe with the following requirements:

Available ingredients: ${ingredients.join(', ')}
${dietaryInfo}
Cuisine type: ${cuisineType}
Servings: ${servings}
Cooking time: ${timeGuide[cookingTime] || 'any'}
Variation token: ${variationHint || 'none'}

Please provide a complete recipe in the following JSON format (return valid JSON only, no markdown):
{
  "name": "Dish name",
  "description": "Short description of the dish",
  "cuisineType": "\${cuisineType}",
  "difficulty": "easy|medium|hard",
  "prepTime": number (in minutes),
  "cookTime": number (in minutes),
  "servings": \${servings},
  "ingredients": [
    {"name": "ingredient name", "quantity": number, "unit": "measurement unit"}
  ],
  "instructions": [
    "Step 1 description",
    "Step 2 description"
  ],
  "dietaryTags": ["vegetarian", "gluten-free", v.v.],
  "nutrition": {
    "calories": number,
    "protein": number (grams),
    "carbs": number (grams),
    "fats": number (grams),
    "fiber": number (grams)
  },
  "cookingTips": ["Tip 1", "Tip 2"]
}

${rulesBlock}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    const generatedText = response.text?.trim() || '';

    try {
      return parseRecipeJson(generatedText);
    } catch (parseError) {
      // Recovery pass: ask model to reformat only
      const repairResponse = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Convert the following content into ONE valid JSON object only. Do not add markdown.\n\n${generatedText}`,
      });

      const repairedText = repairResponse.text?.trim() || '';
      return parseRecipeJson(repairedText);
    }
  } catch (error) {
    console.error('Gemini API error:', error);
    throw new Error('Unable to generate the recipe. Please try again.');
  }
};

export const generatePantrySuggestions = async (pantryItems, expiringItems = []) => {
  const ingredients = pantryItems.map(item => item.name).join(', ');
  const expiringText = expiringItems.length > 0
    ? `\nPriority ingredients (expiring soon): ${expiringItems.join(', ')}`
    : '';

  const prompt = `Based on these available ingredients: ${ingredients}${expiringText}

Suggest 3 creative recipe ideas using these ingredients. Return only a JSON array of strings (no markdown):
["Recipe idea 1", "Recipe idea 2", "Recipe idea 3"]

Each suggestion should be a short, appealing description (1-2 sentences).`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    let generatedText = response.text.trim();

    // Remove markdown if present
    if (generatedText.startsWith('```json')) {
      generatedText = generatedText
        .replace(/```json\n?/g, "")
        .replace(/```\n?$/g, "");
    } else if (generatedText.startsWith('```')) {
      generatedText = generatedText.replace(/```\n?/g, "");
    }

    const suggestions = JSON.parse(generatedText);
    return suggestions;
  } catch (error) {
    console.error('Gemini API error:', error);
    throw new Error('Unable to generate suggestions');
  }
};

export const generateCookingTips = async (recipe) => {
  const prompt = `For this dish: "${recipe.name}"
Ingredients: ${recipe.ingredients?.map(i => i.name).join(', ') || 'N/A'}

Provide 3-5 useful cooking tips to make this recipe better. Return only a JSON array of strings (no markdown):
["Tip 1", "Tip 2", "Tip 3"]`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    let generatedText = response.text.trim();

    if (generatedText.startsWith('```json')) {
      generatedText = generatedText.replace(/```json\n?/g, '').replace(/```\n?$/g, '');
    } else if (generatedText.startsWith('```')) {
      generatedText = generatedText.replace(/```\n?/g, '');
    }

    const tips = JSON.parse(generatedText);
    return tips;
  } catch (error) {
    console.error('Lỗi Gemini API:', error);
    return ['Cook with love and patience!'];
  }
};

export default {
  generateRecipe,
  generatePantrySuggestions,
  generateCookingTips
};