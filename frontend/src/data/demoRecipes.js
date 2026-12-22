/**
 * Static sample data for the public landing page.
 *
 * The landing demo runs entirely in the browser: it never calls the backend
 * or Gemini. Recipes here are pre-written and selected from the visitor's
 * choices (ingredient preset + dietary mode).
 */

export const CUISINE_LABELS = {
  Italian: 'Italian',
  Mexican: 'Mexican',
  Indian: 'Indian',
  Chinese: 'Chinese',
  Japanese: 'Japanese',
  Thai: 'Thai',
  French: 'French',
  Mediterranean: 'Mediterranean',
  American: 'American',
  Vietnamese: 'Vietnamese'
};

export const DIFFICULTY_LABELS = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard'
};

export const DIET_TAG_LABELS = {
  'high-protein': 'High protein',
  'gluten-free': 'Gluten-free',
  'dairy-free': 'Dairy-free',
  'low-carb': 'Low carb',
  vegan: 'Vegan',
  vegetarian: 'Vegetarian',
  keto: 'Keto',
  paleo: 'Paleo'
};

export const DEMO_PRESETS = [
  {
    id: 'weeknight',
    label: 'Chicken, tomato & basil',
    note: 'Chicken breast · Tomatoes · Garlic · Basil',
    ingredients: ['Chicken breast', 'Tomatoes', 'Garlic', 'Basil']
  },
  {
    id: 'family-rice',
    label: 'Chicken mushroom rice',
    note: 'Chicken breast · Shiitake mushrooms · Carrots · Rice',
    ingredients: ['Chicken breast', 'Shiitake mushrooms', 'Carrots', 'Rice']
  },
  {
    id: 'weekend',
    label: 'Beef potato stew',
    note: 'Beef · Potatoes · Carrots · Onion',
    ingredients: ['Beef', 'Potatoes', 'Carrots', 'Onion']
  }
];

export const DEMO_DIET_MODES = [
  { id: 'default', label: 'No preference' },
  { id: 'vegetarian', label: 'Vegetarian' },
  { id: 'vegan', label: 'Vegan' },
  { id: 'gluten-free', label: 'Gluten-Free' },
  { id: 'dairy-free', label: 'Dairy-Free' },
  { id: 'keto', label: 'Keto' },
  { id: 'paleo', label: 'Paleo' }
];

export const DEMO_TIME_MODES = [
  { id: 'any', label: 'Any time' },
  { id: 'quick', label: 'Quick (<30 min)' },
  { id: 'medium', label: 'Medium (30-60 min)' },
  { id: 'long', label: 'Long (>60 min)' }
];

const RECIPES = {
  'weeknight:default': {
    id: 'weeknight-chicken',
    name: 'Pan-Seared Chicken with Tomato Basil Sauce',
    description:
      'Golden, juicy chicken breast simmered in a garlicky tomato sauce with fresh basil — a light weeknight dinner ready in about 20 minutes.',
    cuisine_type: 'Italian',
    difficulty: 'easy',
    prep_time: 8,
    cook_time: 15,
    servings: 2,
    dietary_tags: ['high-protein', 'gluten-free', 'dairy-free', 'low-carb'],
    ingredients: [
      { name: 'Chicken breast', quantity: 300, unit: 'g' },
      { name: 'Ripe tomatoes', quantity: 3, unit: 'whole' },
      { name: 'Garlic', quantity: 3, unit: 'cloves' },
      { name: 'Fresh basil', quantity: 10, unit: 'g' },
      { name: 'Olive oil', quantity: 2, unit: 'tbsp' },
      { name: 'Salt', quantity: 0.5, unit: 'tsp' },
      { name: 'Black pepper', quantity: 0.25, unit: 'tsp' }
    ],
    instructions: [
      'Rinse and pat the chicken breast dry, slice into 1.5 cm thick pieces, then season with salt and black pepper.',
      'Heat the olive oil in a large skillet and sear the chicken for 4–5 minutes per side until golden and cooked through. Transfer to a plate.',
      'In the same skillet, sauté the minced garlic for 20 seconds, add the diced tomatoes and cook for about 5 minutes until soft, then season with a pinch of salt.',
      'Return the chicken to the skillet and simmer for 2 minutes so it absorbs the sauce. Stir in the sliced fresh basil and turn off the heat.',
      'Plate the chicken, spoon the tomato sauce over the top and serve warm.'
    ],
    nutrition: { calories: 320, protein: 38, carbs: 9, fats: 14, fiber: 2.5 },
    cooking_tips: [
      'Pat the chicken dry before searing so it browns evenly instead of steaming.',
      'If you have cherry tomatoes, halve them and sauté quickly for a naturally sweeter sauce.',
      'Add a few fresh basil leaves right before turning off the heat to keep the aroma bright.'
    ]
  },
  'weeknight:vegetarian': {
    id: 'weeknight-tofu',
    name: 'Crispy Tofu with Tomato Basil Sauce',
    description:
      'Golden pan-seared tofu with crisp edges, topped with a garlicky tomato and basil sauce — a satisfying plant-based dinner in under 25 minutes.',
    cuisine_type: 'Italian',
    difficulty: 'easy',
    prep_time: 8,
    cook_time: 15,
    servings: 2,
    dietary_tags: ['vegan', 'vegetarian', 'gluten-free', 'dairy-free', 'high-protein'],
    ingredients: [
      { name: 'Firm tofu', quantity: 300, unit: 'g' },
      { name: 'Ripe tomatoes', quantity: 3, unit: 'whole' },
      { name: 'Garlic', quantity: 3, unit: 'cloves' },
      { name: 'Fresh basil', quantity: 10, unit: 'g' },
      { name: 'Olive oil', quantity: 2, unit: 'tbsp' },
      { name: 'Salt', quantity: 0.5, unit: 'tsp' },
      { name: 'Black pepper', quantity: 0.25, unit: 'tsp' }
    ],
    instructions: [
      'Cut the tofu into 1.5 cm thick slabs and pat completely dry with paper towels.',
      'Heat the olive oil and sear the tofu for 4 minutes per side until golden with crisp edges. Transfer to a plate.',
      'Sauté the minced garlic, add the diced tomatoes and cook for 5 minutes until soft, then season with salt and pepper.',
      'Return the tofu to the skillet and simmer for 2 minutes so it absorbs the sauce, then sprinkle with sliced fresh basil.',
      'Serve warm with steamed rice or toasted bread.'
    ],
    nutrition: { calories: 260, protein: 18, carbs: 12, fats: 15, fiber: 3.5 },
    cooking_tips: [
      'Press the tofu under a heavy weight for 10 minutes before searing for an even crispier crust.',
      'Avoid stirring the tofu too much so the edges stay intact.',
      'Add a pinch of chili flakes if you like a gentle kick of heat.'
    ]
  },
  'family-rice:default': {
    id: 'family-rice-chicken',
    name: 'Chicken & Shiitake Rice Pot',
    description:
      'A warm one-pot rice dish with tender chicken, aromatic shiitake mushrooms and sweet carrots — enough to feed the whole family.',
    cuisine_type: 'Vietnamese',
    difficulty: 'easy',
    prep_time: 12,
    cook_time: 30,
    servings: 3,
    dietary_tags: ['high-protein', 'gluten-free', 'dairy-free'],
    ingredients: [
      { name: 'Chicken breast', quantity: 350, unit: 'g' },
      { name: 'Shiitake mushrooms', quantity: 150, unit: 'g' },
      { name: 'Carrot', quantity: 1, unit: 'whole' },
      { name: 'Rice', quantity: 300, unit: 'g' },
      { name: 'Garlic', quantity: 3, unit: 'cloves' },
      { name: 'Tamari soy sauce', quantity: 2, unit: 'tbsp' },
      { name: 'Cooking oil', quantity: 1, unit: 'tbsp' },
      { name: 'Scallions', quantity: 30, unit: 'g' },
      { name: 'Water', quantity: 600, unit: 'ml' },
      { name: 'Salt', quantity: 0.5, unit: 'tsp' }
    ],
    instructions: [
      'Rinse the rice and drain well. Dice the chicken and marinate with tamari, minced garlic and a pinch of salt for 10 minutes.',
      'Soak the shiitake mushrooms until soft and slice them; peel and finely dice the carrot.',
      'Sauté the garlic in cooking oil until fragrant, add the chicken and stir-fry for 3 minutes until lightly browned, then add the mushrooms and carrot.',
      'Add the rice and stir for 1 minute, pour in the water and salt, bring to a boil, then reduce the heat, cover and simmer for 18–20 minutes.',
      'Turn off the heat, let the rice rest for 5 minutes, fluff with a fork and sprinkle with sliced scallions.'
    ],
    nutrition: { calories: 520, protein: 34, carbs: 62, fats: 12, fiber: 3.5 },
    cooking_tips: [
      'Use tamari soy sauce to keep the dish gluten-free.',
      'If using a rice cooker, add all the ingredients and cook on the regular rice setting.',
      'Dried shiitake mushrooms need about 20 minutes in warm water before slicing.'
    ]
  },
  'family-rice:vegetarian': {
    id: 'family-rice-veg',
    name: 'Shiitake & Carrot Rice Pot',
    description:
      'A comforting vegetarian rice pot with shiitake mushrooms, sweet carrots and golden tofu, seasoned with tamari — cozy and nourishing.',
    cuisine_type: 'Vietnamese',
    difficulty: 'easy',
    prep_time: 12,
    cook_time: 25,
    servings: 3,
    dietary_tags: ['vegan', 'vegetarian', 'gluten-free', 'dairy-free'],
    ingredients: [
      { name: 'Shiitake mushrooms', quantity: 200, unit: 'g' },
      { name: 'Carrot', quantity: 1, unit: 'whole' },
      { name: 'Tofu', quantity: 150, unit: 'g' },
      { name: 'Rice', quantity: 300, unit: 'g' },
      { name: 'Garlic', quantity: 2, unit: 'cloves' },
      { name: 'Tamari soy sauce', quantity: 2, unit: 'tbsp' },
      { name: 'Cooking oil', quantity: 1, unit: 'tbsp' },
      { name: 'Scallions', quantity: 30, unit: 'g' },
      { name: 'Water', quantity: 600, unit: 'ml' },
      { name: 'Salt', quantity: 0.5, unit: 'tsp' }
    ],
    instructions: [
      'Rinse the rice and drain well. Soak the shiitake mushrooms until soft and slice, dice the carrot and cut the tofu into small cubes.',
      'Sauté the garlic in cooking oil, add the mushrooms and carrot and stir-fry for 3 minutes until fragrant.',
      'Add the tofu, tamari and a pinch of salt, then toss gently.',
      'Add the rice and water to the pot, bring to a boil, then reduce the heat, cover and simmer for 18–20 minutes until the rice is cooked.',
      'Let it rest for 5 minutes, fluff with a fork, sprinkle with scallions and serve warm.'
    ],
    nutrition: { calories: 440, protein: 18, carbs: 68, fats: 11, fiber: 5 },
    cooking_tips: [
      'Pan-fry the tofu first so it holds its shape when folded into the rice.',
      'Tamari is already salty enough, so no extra salt is needed.',
      'Serve with blanched greens or quick-pickled vegetables for balance.'
    ]
  },
  'weekend:default': {
    id: 'weekend-beef',
    name: 'Hearty Beef Stew with Potatoes & Carrots',
    description:
      'Tender beef slow-simmered with potatoes, carrots and onion in a rich savory broth — a weekend comfort dish made for sharing.',
    cuisine_type: 'Vietnamese',
    difficulty: 'medium',
    prep_time: 20,
    cook_time: 55,
    servings: 4,
    dietary_tags: ['high-protein', 'gluten-free', 'dairy-free'],
    ingredients: [
      { name: 'Beef', quantity: 600, unit: 'g' },
      { name: 'Potatoes', quantity: 3, unit: 'whole' },
      { name: 'Carrots', quantity: 2, unit: 'whole' },
      { name: 'Onion', quantity: 2, unit: 'whole' },
      { name: 'Garlic', quantity: 3, unit: 'cloves' },
      { name: 'Fish sauce', quantity: 2, unit: 'tbsp' },
      { name: 'Cooking oil', quantity: 1, unit: 'tbsp' },
      { name: 'Water', quantity: 700, unit: 'ml' },
      { name: 'Salt', quantity: 0.5, unit: 'tsp' },
      { name: 'Black pepper', quantity: 0.5, unit: 'tsp' }
    ],
    instructions: [
      'Cut the beef into 3–4 cm chunks and marinate with fish sauce, minced garlic, salt and pepper for 15 minutes.',
      'Sauté the sliced onion in cooking oil until fragrant, add the beef and sear evenly on all sides.',
      'Pour in the water, bring to a boil, then reduce the heat, cover and simmer for 30 minutes.',
      'Add the chunked potatoes and carrots and cook for another 20 minutes until the beef is tender and the vegetables are cooked through.',
      'Taste and adjust the seasoning, ladle into deep bowls and serve hot with rice or bread.'
    ],
    nutrition: { calories: 520, protein: 38, carbs: 32, fats: 24, fiber: 4.5 },
    cooking_tips: [
      'Choose chuck or brisket with a little marbling for the most tender slow-cooked beef.',
      'Avoid stirring vigorously once the potatoes are in so they do not break apart.',
      'Add a pinch of chili flakes or cayenne while marinating if you enjoy a little heat.'
    ]
  },
  'weekend:vegetarian': {
    id: 'weekend-curry',
    name: 'Coconut Curry with Potatoes, Carrots & Chickpeas',
    description:
      'Potatoes, carrots and onion simmered with chickpeas, coconut milk and fragrant curry powder — a hearty plant-based curry for the whole table.',
    cuisine_type: 'Indian',
    difficulty: 'easy',
    prep_time: 15,
    cook_time: 50,
    servings: 4,
    dietary_tags: ['vegan', 'vegetarian', 'gluten-free', 'dairy-free'],
    ingredients: [
      { name: 'Potatoes', quantity: 3, unit: 'whole' },
      { name: 'Carrots', quantity: 2, unit: 'whole' },
      { name: 'Onion', quantity: 1, unit: 'whole' },
      { name: 'Cooked chickpeas', quantity: 200, unit: 'g' },
      { name: 'Coconut milk', quantity: 200, unit: 'ml' },
      { name: 'Curry powder', quantity: 1, unit: 'tbsp' },
      { name: 'Garlic', quantity: 2, unit: 'cloves' },
      { name: 'Cooking oil', quantity: 1, unit: 'tbsp' },
      { name: 'Water', quantity: 300, unit: 'ml' },
      { name: 'Salt', quantity: 0.5, unit: 'tsp' },
      { name: 'Fresh cilantro', quantity: 20, unit: 'g' }
    ],
    instructions: [
      'Peel and cube the potatoes and carrots, slice the onion and mince the garlic.',
      'Sauté the garlic in cooking oil, add the curry powder and toast for 30 seconds until fragrant.',
      'Add the onion and cook until soft, then stir in the potatoes, carrots, chickpeas and water.',
      'Bring to a boil, reduce the heat and simmer for 25–30 minutes until the vegetables are fork-tender. Stir in the coconut milk and salt and simmer for 8–10 more minutes.',
      'Turn off the heat, scatter over fresh cilantro and serve hot with rice or bread.'
    ],
    nutrition: { calories: 380, protein: 13, carbs: 56, fats: 14, fiber: 9 },
    cooking_tips: [
      'Toasting the curry powder in oil first brings out a deeper aroma.',
      'Canned chickpeas work great — drain and rinse them before adding.',
      'Add the coconut milk near the end to keep it creamy without splitting.'
    ]
  }
};

export const getDemoRecipe = (presetId, dietMode = 'default') => {
  const variant = dietMode === 'vegetarian' || dietMode === 'vegan' ? 'vegetarian' : 'default';
  return RECIPES[`${presetId}:${variant}`] || RECIPES['weeknight:default'];
};

export const DEMO_HERO_RECIPE = RECIPES['weeknight:default'];

export const DEMO_COMMUNITY_POSTS = [
  {
    id: 'preview-1',
    recipe: RECIPES['weeknight:default'],
    author: 'Minh Anh Nguyen',
    initials: 'MA',
    avatarClass: 'from-orange-400 to-amber-400',
    timeAgo: '2 hours ago',
    likes: 48,
    comments: 12
  },
  {
    id: 'preview-2',
    recipe: RECIPES['weekend:vegetarian'],
    author: 'Gia Bao Hoang',
    initials: 'GB',
    avatarClass: 'from-emerald-400 to-teal-400',
    timeAgo: '5 hours ago',
    likes: 64,
    comments: 18
  },
  {
    id: 'preview-3',
    recipe: RECIPES['family-rice:default'],
    author: 'Ngoc Lan Vu',
    initials: 'NL',
    avatarClass: 'from-rose-400 to-orange-400',
    timeAgo: '1 day ago',
    likes: 39,
    comments: 7
  }
];

export const getTotalTime = (recipe) => (recipe.prep_time || 0) + (recipe.cook_time || 0);

export const formatIngredientAmount = ({ quantity, unit }) =>
  !unit || unit === 'whole' ? `${quantity}` : `${quantity} ${unit}`;

/**
 * Returns 'quick' | 'medium' | 'long' for a recipe's total time.
 */
export const getTimeBand = (recipe) => {
  const total = getTotalTime(recipe);
  if (total < 30) return 'quick';
  if (total <= 60) return 'medium';
  return 'long';
};

export const TIME_BAND_LABELS = {
  any: 'Any time',
  quick: 'Quick (<30 min)',
  medium: 'Medium (30-60 min)',
  long: 'Long (>60 min)'
};
