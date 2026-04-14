import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

if (!process.env.GEMINI_API_KEY) {
  console.error('WARNING: GEMINI_API_KEY is not set. AI features will not work.');
}

export const generateRecipe = async ({ ingredients, dietaryRestrictions = [], cuisineType = 'any', servings = 4, cookingTime = 'medium' }) => {
  const dietaryInfo = dietaryRestrictions.length > 0
    ? `Dietary restrictions: ${dietaryRestrictions.join(', ')}`
    : 'No dietary restrictions';

  const timeGuide = {
    quick: 'under 30 minutes',
    medium: '30-60 minutes',
    long: 'over 60 minutes'
  };

  const prompt = `Create a detailed recipe with the following requirements:

Available ingredients: ${ingredients.join(', ')}
${dietaryInfo}
Cuisine type: ${cuisineType}
Servings: ${servings}
Cooking time: ${timeGuide[cookingTime] || 'any'}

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

Make sure the recipe is creative, delicious, and uses the provided ingredients efficiently.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    const generatedText = response.text.trim();

    // Remove markdown code fences if present
    let jsonText = generatedText;
    if (jsonText.startsWith('```json')) {
      jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?$/g, '');
    } else if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/```\n?/g, '');
    }

    const recipe = JSON.parse(jsonText);
    return recipe;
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