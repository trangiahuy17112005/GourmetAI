import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { ChefHat, Calendar, Clock, Sparkles, PackageOpen, Utensils, CalendarCheck } from 'lucide-react';
import { dummyMealPlans, dummyPantryItems, dummyRecipes, getRecentRecipes, getUpcomingMeals } from '../data/dummyData';
import api from '../services/api';


const Dashboard = () => {
    const [stats, setStats] = useState({
        totalRecipes: dummyRecipes.length,
        pantryItems: dummyPantryItems.length,
        mealsThisWeek: dummyMealPlans.length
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
                <Navbar />
                <div className="flex items-center justify-center h-96">
                    <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <Navbar />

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
                        <div className="bg-white rounded-2xl p-8 h-full">
                            <div className="flex items-start gap-5">
                                <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shadow-lg">
                                    <Sparkles className="w-8 h-8 text-white" />
                                </div>
                                <div className="flex-1">
                                    <h3 className="font-bold text-2xl text-gray-900 mb-3">Generate AI Recipe</h3>
                                    <p className="text-gray-600 text-sm leading-relaxed mb-4">Experience a luxurious, AI-powered kitchen assistant that turns your pantry into a five-star menu. Intelligent recipes tailored to your taste.</p>
                                    <div className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-orange-500 to-orange-600 text-white text-sm font-bold rounded-xl group-hover:gap-3 transition-all shadow-md">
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
                        <div className="bg-white rounded-2xl p-8 h-full">
                            <div className="flex items-start gap-5">
                                <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shadow-lg">
                                    <PackageOpen className="w-8 h-8 text-white" />
                                </div>
                                <div className="flex-1">
                                    <h3 className="font-bold text-2xl text-gray-900 mb-3">Manage Pantry</h3>
                                    <p className="text-gray-600 text-sm leading-relaxed mb-4">Review your inventory, track shelf life, and receive intelligent alerts for restocking your essential ingredients.</p>
                                    <div className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-orange-500 to-orange-600 text-white text-sm font-bold rounded-xl group-hover:gap-3 transition-all shadow-md">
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
                                        className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors"
                                    >
                                        <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                                            <ChefHat className="w-6 h-6 text-orange-600" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-medium text-gray-900 truncate">{recipe.name}</h3>
                                            <p className="text-sm text-gray-500 flex items-center gap-1">
                                                <Clock className="w-3 h-3" />
                                                {recipe.cook_time} mins
                                            </p>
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
                                        className="flex items-center gap-3 p-3 rounded-lg border border-gray-100"
                                    >
                                        <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                                            <Calendar className="w-6 h-6 text-orange-600" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-medium text-gray-900 truncate">{meal.recipe_name}</h3>
                                            <p className="text-sm text-gray-500 capitalize">{meal.meal_type}</p>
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

export default Dashboard;