import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { ChefHat, PackageOpen, Utensils, CalendarCheck } from 'lucide-react';
import api from '../services/api';


const Dashboard = () => {
    const [stats, setStats] = useState({
        totalRecipes: 0,
        pantryItems: 0,
        mealsThisWeek: 0
    });
    const [recentRecipes, setRecentRecipes] = useState([]);
    const [upcomingMeals, setUpcomingMeals] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
    fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
    try {
        const [recipesRes, pantryRes, mealPlanRes, recentRes, upcomingRes] = await Promise.all([
            api.get('/recipes/stats'),
            api.get('/pantry/stats'),
            api.get('/meal-plans/stats'),
            api.get('/recipes/recent?limit=5'),
            api.get('/meal-plans/upcoming?limit=5')
        ]);

        setStats({
            totalRecipes: recipesRes.data.data.stats.total_recipes || 0,
            pantryItems: pantryRes.data.data.stats.total_items || 0,
            mealsThisWeek: mealPlanRes.data.data.stats.this_week_count || 0
        });

        setRecentRecipes(recentRes.data.data.recipes || []);
        setUpcomingMeals(upcomingRes.data.data.meals || []);
    } catch (error) {
        console.error('Error fetching dashboard data:', error);
    } finally {
        setLoading(false);
    }
};

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50">
                <Sidebar />
                <div className="flex items-center justify-center h-96">
                    <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <Sidebar />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
                    <p className="text-gray-600 mt-1">Welcome back to your culinary command center! Here's a comprehensive overview of your recipes, pantry inventory, meal plans, and all your cooking activities. Everything you need to manage your kitchen efficiently is right here at your fingertips.</p>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <StatCard
                        icon={<Utensils className="w-6 h-6" />}
                        label="Total Recipes"
                        value={stats.totalRecipes}
                        color="orange"
                    />
                    <StatCard
                        icon={<PackageOpen className="w-6 h-6" />}
                        label="Pantry Items"
                        value={stats.pantryItems}
                        color="orange"
                    />
                    <StatCard
                        icon={<CalendarCheck className="w-6 h-6" />}
                        label="Meals This Week"
                        value={stats.mealsThisWeek}
                        color="orange"
                    />
                </div>

                {/* Quick Actions */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <Link
                        to="/generate"
                        className="relative overflow-hidden bg-gradient-to-br from-orange-500 via-orange-500 to-orange-600 p-[2px] rounded-2xl shadow-lg hover:shadow-2xl transition-all group"
                    >
                        <div className="bg-white rounded-2xl p-5 sm:p-8 h-full">
                            <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-5">
                                <div className="w-16 h-16 shrink-0 bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shadow-lg">
                                    <ChefHat className="w-8 h-8 text-white" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="font-bold text-xl sm:text-2xl text-gray-900 mb-3">Generate AI Recipe</h3>
                                    <p className="text-gray-600 text-sm leading-relaxed mb-4">Experience a luxurious, AI-powered kitchen assistant that turns your pantry into a five-star menu. Intelligent recipes tailored to your taste.</p>
                                    <div className="inline-flex w-full sm:w-auto items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-gradient-to-r from-orange-500 to-orange-600 text-white text-sm font-bold rounded-xl group-hover:gap-3 transition-all shadow-md text-center whitespace-normal">
                                        INITIATE GENERATION
                                        <span className="text-lg">→</span> 
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Link>

                    <Link
                        to="/pantry"
                        className="relative overflow-hidden bg-gradient-to-br from-orange-500 via-orange-500 to-orange-600 p-[2px] rounded-2xl shadow-lg hover:shadow-2xl transition-all group"
                    >
                        <div className="bg-white rounded-2xl p-5 sm:p-8 h-full">
                            <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-5">
                                <div className="w-16 h-16 shrink-0 bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shadow-lg">
                                    <PackageOpen className="w-8 h-8 text-white" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="font-bold text-xl sm:text-2xl text-gray-900 mb-3">Manage Pantry</h3>
                                    <p className="text-gray-600 text-sm leading-relaxed mb-4">Review your inventory, track shelf life, and receive intelligent alerts for restocking your essential ingredients.</p>
                                    <div className="inline-flex w-full sm:w-auto items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-gradient-to-r from-orange-500 to-orange-600 text-white text-sm font-bold rounded-xl group-hover:gap-3 transition-all shadow-md text-center whitespace-normal">
                                        OPEN INVENTORY
                                        <span className="text-lg">→</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Link>
                </div>

                {/* Recent Recipes & Upcoming Meals */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Recent Recipes */}
                    <div className="bg-white rounded-xl border border-gray-200 p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-semibold text-gray-900">Recent Recipes</h2>
                            <Link to="/recipes" className="text-sm text-orange-600 hover:text-orange-700 font-medium">
                                View all
                            </Link>
                        </div>

                        {recentRecipes.length > 0 ? (
                            <div className="space-y-3">
                                {recentRecipes.map((recipe) => (
                                    <Link
                                        key={recipe.id}
                                        to={`/recipes/${recipe.id}`}
                                        className="block no-underline p-4 rounded-lg border border-gray-100"
                                    >
                                        <div className="min-w-0">
                                            <h3 className="font-semibold text-gray-900 truncate mb-2">{recipe.name}</h3>
                                            <RecipeMeta recipe={recipe} />
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        ) : (
                            <p className="text-gray-500 text-center py-8">No recipes yet. Generate your first one!</p>
                        )}
                    </div>

                    {/* Upcoming Meals */}
                    <div className="bg-white rounded-xl border border-gray-200 p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-semibold text-gray-900">Upcoming Meals</h2>
                            <Link to="/meal-plan" className="text-sm text-orange-600 hover:text-orange-700 font-medium">
                                View calendar
                            </Link>
                        </div>

                        {upcomingMeals.length > 0 ? (
                            <div className="space-y-3">
                                {upcomingMeals.map((meal) => (
                                    <div
                                        key={meal.id}
                                        className="p-4 rounded-lg border border-gray-100"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center justify-between gap-2 mb-2">
                                                <h3 className="font-semibold text-gray-900 truncate">{meal.recipe_name}</h3>
                                                <span className="shrink-0 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700 capitalize">
                                                    {meal.meal_type}
                                                </span>
                                            </div>
                                            <RecipeMeta recipe={meal} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-gray-500 text-center py-8">No meals planned yet</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

const StatCard = ({ icon, label, value, color }) => {
    const colorClasses = {
        emerald: 'bg-emerald-100 text-emerald-600',
        blue: 'bg-blue-100 text-blue-600',
        purple: 'bg-purple-100 text-purple-600',
        orange: 'bg-orange-100 text-orange-600'
    };

    return (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${colorClasses[color]}`}>
                    {icon}
                </div>
                <div>
                    <p className="text-sm text-gray-600">{label}</p>
                    <p className="text-2xl font-bold text-gray-900">{value}</p>
                </div>
            </div>
        </div>
    );
};

const RecipeMeta = ({ recipe }) => {
    const prep = Number(recipe.prep_time) || 0;
    const cook = Number(recipe.cook_time) || 0;
    const total = prep + cook;
    const kcal = recipe.calories != null ? Number(recipe.calories) : null;
    const firstTag = Array.isArray(recipe.dietary_tags) && recipe.dietary_tags.length > 0
        ? recipe.dietary_tags[0]
        : null;

    return (
        <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
                {recipe.cuisine_type && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
                        {recipe.cuisine_type}
                    </span>
                )}
                {recipe.difficulty && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium capitalize bg-amber-100 text-amber-700">
                        {recipe.difficulty}
                    </span>
                )}
                {firstTag && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-violet-100 text-violet-700">
                        {firstTag}
                    </span>
                )}
            </div>

            <div className="text-sm text-gray-700 font-medium leading-6 flex flex-wrap items-center gap-x-4 gap-y-1 no-underline">
                <span className="no-underline">{total > 0 ? `${total} min` : '- min'}</span>
                <span className="no-underline">Prep: {prep} min</span>
                <span className="no-underline">Cook: {cook} min</span>
                <span className="no-underline">{kcal != null ? `${kcal} kcal` : '- kcal'}</span>
            </div>
        </div>
    );
};

export default Dashboard;
