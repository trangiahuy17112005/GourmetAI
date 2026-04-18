import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Trash2 } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import Pagination from '../components/Pagination';
import ConfirmDialog from '../components/ConfirmDialog';
import toast from 'react-hot-toast';
import api from '../services/api';

const MyRecipes = () => {
    const [recipes, setRecipes] = useState([]);
    const [filteredRecipes, setFilteredRecipes] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCuisine, setSelectedCuisine] = useState('All');
    const [selectedDifficulty, setSelectedDifficulty] = useState('All');
    const [loading, setLoading] = useState(true);
    const [deleteLoadingId, setDeleteLoadingId] = useState(null);
    const [confirmDialog, setConfirmDialog] = useState({
        isOpen: false,
        variant: 'delete',
        message: '',
        action: null,
        payload: null
    });
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalRecipes, setTotalRecipes] = useState(0);

    const cuisines = ['All', 'Italian', 'Mexican', 'Indian', 'Chinese', 'Japanese', 'Thai', 'French', 'Mediterranean', 'American', 'Vietnamese'];
    const difficulties = ['All', 'easy', 'medium', 'hard'];

    useEffect(() => {
        fetchRecipes();
    }, [page]);

    useEffect(() => {
        filterRecipes();
    }, [recipes, searchQuery, selectedCuisine, selectedDifficulty]);

    const fetchRecipes = async () => {
    try {
        const response = await api.get(`/recipes?page=${page}&limit=9`);
        const data = response.data?.data;
        setRecipes(data?.recipes || []);
        setTotalPages(data?.totalPages || 1);
        setTotalRecipes(data?.total || 0);
    } catch (error) {
        toast.error('Failed to load recipes');
    } finally {
        setLoading(false);
    }
};

    const filterRecipes = () => {
        let filtered = recipes;

        if (searchQuery) {
            filtered = filtered.filter(recipe =>
                recipe.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                recipe.description?.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }

        if (selectedCuisine !== 'All') {
            filtered = filtered.filter(recipe => recipe.cuisine_type === selectedCuisine);
        }

        if (selectedDifficulty !== 'All') {
            filtered = filtered.filter(recipe => recipe.difficulty === selectedDifficulty);
        }

        setFilteredRecipes(filtered);
    };

    const handleDelete = async (id) => {
        setConfirmDialog({
            isOpen: true,
            variant: 'delete',
            message: 'Are you sure you want to delete this recipe?',
            action: 'deleteRecipe',
            payload: { id }
        });
    };

    const deleteRecipeById = async (id) => {
        setDeleteLoadingId(id);
        try {
            await api.delete(`/recipes/${id}`);
            setRecipes(recipes.filter(recipe => recipe.id !== id));
            toast.success('Recipe deleted');
        } catch (error) {
            toast.error('Failed to delete recipe');
        } finally {
            setDeleteLoadingId(null);
        }
    };

    const closeConfirmDialog = () => {
        setConfirmDialog((prev) => ({ ...prev, isOpen: false, action: null, payload: null }));
    };

    const handleConfirmDialog = async () => {
        const { action, payload } = confirmDialog;
        closeConfirmDialog();

        if (action === 'deleteRecipe' && payload?.id) {
            await deleteRecipeById(payload.id);
        }
    };

    const handlePageChange = (newPage) => {
        setPage(newPage);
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
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-gray-900">My Recipes</h1>
                    <p className="text-gray-600 mt-1">Your collection of saved recipes</p>
                </div>

                {/* Search and Filters */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
                    <div className="flex flex-col lg:flex-row gap-4">
                        {/* Search */}
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search recipes..."
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                            />
                        </div>

                        {/* Cuisine Filter */}
                        <select
                            value={selectedCuisine}
                            onChange={(e) => setSelectedCuisine(e.target.value)}
                            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                        >
                            {cuisines.map(cuisine => (
                                <option key={cuisine} value={cuisine}>
                                    {cuisine === 'All' ? 'All Cuisines' : cuisine}
                                </option>
                            ))}
                        </select>

                        {/* Difficulty Filter */}
                        <select
                            value={selectedDifficulty}
                            onChange={(e) => setSelectedDifficulty(e.target.value)}
                            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                        >
                            {difficulties.map(diff => (
                                <option key={diff} value={diff}>
                                    {diff === 'All' ? 'All Difficulties' : diff.charAt(0).toUpperCase() + diff.slice(1)}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Recipe Count */}
                <div className="mb-4">
                    <p className="text-sm text-gray-600">
                        Showing {filteredRecipes.length} of {totalRecipes} recipes
                    </p>
                </div>

                {/* Recipes Grid */}
                {filteredRecipes.length > 0 ? (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredRecipes.map(recipe => (
                                <RecipeCard
                                    key={recipe.id}
                                    recipe={recipe}
                                    onDelete={handleDelete}
                                    deleting={deleteLoadingId === recipe.id}
                                />
                            ))}
                        </div>
                        <Pagination page={page} totalPages={totalPages} onPageChange={handlePageChange} color="orange" />
                    </>
                ) : (
                    <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                        <p className="text-gray-500 mb-4">
                            {totalRecipes === 0 ? 'No recipes yet' : 'No recipes match your filters'}
                        </p>
                        {totalRecipes === 0 && (
                            <Link
                                to="/generate"
                                className="inline-block bg-orange-500 hover:bg-orange-600 text-white px-6 py-2.5 rounded-lg font-medium transition-colors"
                            >
                                Generate Your First Recipe
                            </Link>
                        )}
                    </div>
                )}
            </div>

            <ConfirmDialog
                isOpen={confirmDialog.isOpen}
                title={confirmDialog.title}
                message={confirmDialog.message}
                confirmText="OK"
                cancelText="Cancel"
                variant={confirmDialog.variant}
                loading={Boolean(deleteLoadingId)}
                onConfirm={handleConfirmDialog}
                onClose={closeConfirmDialog}
            />
        </div>
    );
};

const RecipeCard = ({ recipe, onDelete, deleting }) => {
    const totalTime = (recipe.prep_time || 0) + (recipe.cook_time || 0);

    return (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-all group">
            {/* Recipe Content */}
            <div className="p-5">
                <Link to={`/recipes/${recipe.id}`} className="block mb-3">
                    <h3 className="font-semibold text-lg text-gray-900 group-hover:text-orange-600 transition-colors line-clamp-2">
                        {recipe.name}
                    </h3>
                    {recipe.description && (
                        <p className="text-sm text-gray-600 mt-1 line-clamp-2">{recipe.description}</p>
                    )}
                </Link>

                {/* Tags */}
                <div className="flex flex-wrap gap-2 mb-4">
                    {recipe.cuisine_type && (
                        <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded text-xs font-medium">
                            {recipe.cuisine_type}
                        </span>
                    )}
                    {recipe.difficulty && (
                        <span className={`px-2 py-1 rounded text-xs font-medium capitalize ${recipe.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
                            recipe.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                                'bg-red-100 text-red-700'
                            }`}>
                            {recipe.difficulty}
                        </span>
                    )}
                    {recipe.dietary_tags && recipe.dietary_tags.slice(0, 2).map(tag => (
                        <span key={tag} className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs font-medium">
                            {tag}
                        </span>
                    ))}
                </div>

                {/* Meta Info */}
                <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
                    <span>{totalTime} mins</span>
                    {recipe.calories && (
                        <span>{recipe.calories} cal</span>
                    )}
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-4 border-t border-gray-100">
                    <Link
                        to={`/recipes/${recipe.id}`}
                        className="flex-1 bg-orange-500 hover:bg-orange-600 text-white text-center py-2 rounded-lg font-medium transition-colors text-sm"
                    >
                        View Recipe
                    </Link>
                    <button
                        onClick={() => onDelete(recipe.id)}
                        disabled={deleting}
                        className="px-3 py-2 border border-gray-300 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default MyRecipes;
