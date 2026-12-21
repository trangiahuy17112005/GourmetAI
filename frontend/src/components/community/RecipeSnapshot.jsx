import { Clock, Flame, Users } from 'lucide-react';

const difficultyClass = (difficulty) => {
    if (difficulty === 'easy') return 'bg-green-100 text-green-700';
    if (difficulty === 'hard') return 'bg-red-100 text-red-700';
    return 'bg-yellow-100 text-yellow-700';
};

const RecipeSnapshot = ({ snapshot, compact = false }) => {
    if (!snapshot) return null;

    const totalTime = (Number(snapshot.prep_time) || 0) + (Number(snapshot.cook_time) || 0);
    const nutrition = snapshot.nutrition;

    if (compact) {
        return (
            <div>
                <h3 className="font-semibold text-gray-900">{snapshot.name}</h3>
                {snapshot.description && (
                    <p className="text-sm text-gray-600 mt-1 line-clamp-2">{snapshot.description}</p>
                )}
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">{snapshot.name}</h1>
                {snapshot.description && (
                    <p className="text-gray-600 text-base mb-4">{snapshot.description}</p>
                )}

                <div className="flex flex-wrap gap-2 mb-5">
                    {snapshot.cuisine_type && (
                        <span className="px-3 py-1.5 bg-orange-100 text-orange-700 rounded-full text-sm font-medium">
                            {snapshot.cuisine_type}
                        </span>
                    )}
                    {snapshot.difficulty && (
                        <span className={`px-3 py-1.5 rounded-full text-sm font-medium capitalize ${difficultyClass(snapshot.difficulty)}`}>
                            {snapshot.difficulty}
                        </span>
                    )}
                    {(snapshot.dietary_tags || []).map((tag) => (
                        <span key={tag} className="px-3 py-1.5 bg-purple-100 text-purple-700 rounded-full text-sm font-medium">
                            {tag}
                        </span>
                    ))}
                </div>

                <div className="flex flex-wrap gap-5 text-sm text-gray-600">
                    <span className="inline-flex items-center gap-2">
                        <Clock className="w-4 h-4" /> {totalTime} minutes
                    </span>
                    {snapshot.prep_time !== undefined && snapshot.prep_time !== null && (
                        <span>Prep: {snapshot.prep_time} min</span>
                    )}
                    {snapshot.cook_time !== undefined && snapshot.cook_time !== null && (
                        <span>Cook: {snapshot.cook_time} min</span>
                    )}
                    {snapshot.servings && (
                        <span className="inline-flex items-center gap-1.5">
                            <Users className="w-4 h-4" /> {snapshot.servings} servings
                        </span>
                    )}
                    {nutrition?.calories ? (
                        <span className="inline-flex items-center gap-1.5">
                            <Flame className="w-4 h-4" /> {nutrition.calories} kcal
                        </span>
                    ) : null}
                </div>
            </div>

            {/* Ingredients + Instructions */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1">
                    <div className="bg-white rounded-xl border border-gray-200 p-6">
                        <h2 className="text-xl font-semibold text-gray-900 mb-4">Ingredients</h2>
                        <ul className="space-y-3">
                            {(snapshot.ingredients || []).map((ingredient, index) => (
                                <li key={`${ingredient.name}-${index}`} className="flex items-baseline gap-2 text-gray-700">
                                    <span className="font-medium text-gray-900">{ingredient.quantity}</span>
                                    <span>{ingredient.unit}</span>
                                    <span>{ingredient.name}</span>
                                </li>
                            ))}
                        </ul>
                        {(!snapshot.ingredients || snapshot.ingredients.length === 0) && (
                            <p className="text-sm text-gray-500">No ingredients listed.</p>
                        )}
                    </div>
                </div>

                <div className="lg:col-span-2">
                    <div className="bg-white rounded-xl border border-gray-200 p-6">
                        <h2 className="text-xl font-semibold text-gray-900 mb-4">Instructions</h2>
                        <ol className="space-y-4">
                            {(snapshot.instructions || []).map((step, index) => (
                                <li key={index} className="flex gap-4">
                                    <span className="shrink-0 w-8 h-8 bg-orange-500 text-white rounded-full flex items-center justify-center text-sm font-semibold">
                                        {index + 1}
                                    </span>
                                    <p className="text-gray-700 pt-1 flex-1">{step}</p>
                                </li>
                            ))}
                        </ol>
                        {(!snapshot.instructions || snapshot.instructions.length === 0) && (
                            <p className="text-sm text-gray-500">No instructions provided.</p>
                        )}
                    </div>
                </div>
            </div>

            {/* Nutrition */}
            {nutrition && (
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">Nutrition (per serving)</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                        <NutritionCard label="Calories" value={nutrition.calories} unit="kcal" />
                        <NutritionCard label="Protein" value={nutrition.protein} unit="g" />
                        <NutritionCard label="Carbs" value={nutrition.carbs} unit="g" />
                        <NutritionCard label="Fats" value={nutrition.fats} unit="g" />
                        <NutritionCard label="Fiber" value={nutrition.fiber} unit="g" />
                    </div>
                </div>
            )}
        </div>
    );
};

const NutritionCard = ({ label, value, unit }) => (
    <div className="text-center p-4 bg-gray-50 rounded-lg">
        <div className="text-xl font-bold text-gray-900">
            {Number(value) || 0}{unit}
        </div>
        <div className="text-sm text-gray-600 mt-1">{label}</div>
    </div>
);

export default RecipeSnapshot;
