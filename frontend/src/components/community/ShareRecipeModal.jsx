import { useEffect, useState } from 'react';
import { Clock, Globe, Loader2, Lock, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import communityApi from '../../services/communityService';

const parseTags = (raw) => {
    const tags = String(raw || '')
        .split(',')
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean);
    return [...new Set(tags)].slice(0, 5);
};

const ShareRecipeModal = ({ isOpen, onClose, presetRecipeId, recipes: recipesProp, onShared }) => {
    const [recipes, setRecipes] = useState(recipesProp || []);
    const [loadingRecipes, setLoadingRecipes] = useState(false);
    const [recipeId, setRecipeId] = useState(presetRecipeId || '');
    const [caption, setCaption] = useState('');
    const [body, setBody] = useState('');
    const [tagsInput, setTagsInput] = useState('');
    const [visibility, setVisibility] = useState('public');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!isOpen) return;

        setRecipeId(presetRecipeId || '');
        setCaption('');
        setBody('');
        setTagsInput('');
        setVisibility('public');

        if (recipesProp) {
            setRecipes(recipesProp);
            return;
        }

        let active = true;
        const loadRecipes = async () => {
            setLoadingRecipes(true);
            try {
                const response = await api.get('/recipes?page=1&limit=100');
                if (!active) return;
                const list = response.data?.data?.recipes || [];
                setRecipes(list);
                if (!presetRecipeId && list[0]) {
                    setRecipeId(list[0].id);
                }
            } catch {
                if (active) toast.error('Failed to load your recipes');
            } finally {
                if (active) setLoadingRecipes(false);
            }
        };
        loadRecipes();

        return () => {
            active = false;
        };
    }, [isOpen, presetRecipeId, recipesProp]);

    if (!isOpen) return null;

    const selectedRecipe = recipes.find((recipe) => recipe.id === recipeId);

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!recipeId) {
            toast.error('Please choose a recipe to share');
            return;
        }
        setSubmitting(true);
        try {
            const response = await communityApi.createPost({
                recipe_id: recipeId,
                caption: caption.trim(),
                body: body.trim(),
                tags: parseTags(tagsInput),
                visibility
            });
            const postId = response.data?.data?.post?.id;
            toast.success('Recipe shared to community');
            onShared?.(postId);
            onClose?.();
        } catch (error) {
            const errors = error.response?.data?.errors;
            toast.error(errors?.[0] || error.response?.data?.message || 'Failed to share recipe');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 overflow-y-auto"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !submitting) onClose?.();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="share-recipe-title"
                className="w-full max-w-lg my-8 rounded-2xl border border-gray-200 bg-white shadow-xl max-h-[90vh] overflow-y-auto"
            >
                <div className="flex items-start justify-between gap-4 p-6 border-b border-gray-100">
                    <div>
                        <h3 id="share-recipe-title" className="text-xl font-semibold text-gray-900">Share a Recipe</h3>
                        <p className="text-sm text-gray-600 mt-1">Inspire other cooks with one of your recipes.</p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50"
                        aria-label="Close"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label htmlFor="share-recipe-select" className="block text-sm font-medium text-gray-700 mb-1">
                            Recipe
                        </label>
                        {loadingRecipes ? (
                            <div className="flex items-center gap-2 text-sm text-gray-500 py-2">
                                <Loader2 className="w-4 h-4 animate-spin" /> Loading recipes...
                            </div>
                        ) : recipes.length === 0 ? (
                            <p className="text-sm text-gray-500 bg-gray-50 rounded-lg p-3">
                                You have no recipes yet. Generate or save a recipe first.
                            </p>
                        ) : (
                            <select
                                id="share-recipe-select"
                                value={recipeId}
                                onChange={(event) => setRecipeId(event.target.value)}
                                disabled={Boolean(presetRecipeId)}
                                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none disabled:bg-gray-50"
                            >
                                <option value="">Select a recipe...</option>
                                {recipes.map((recipe) => (
                                    <option key={recipe.id} value={recipe.id}>{recipe.name}</option>
                                ))}
                            </select>
                        )}
                        {selectedRecipe && (
                            <p className="mt-2 text-xs text-gray-500 inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {selectedRecipe.name}
                                {(selectedRecipe.prep_time || selectedRecipe.cook_time) ? (
                                    <> · {(Number(selectedRecipe.prep_time) || 0) + (Number(selectedRecipe.cook_time) || 0)} min</>
                                ) : null}
                            </p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="share-caption" className="block text-sm font-medium text-gray-700 mb-1">
                            Caption
                        </label>
                        <input
                            id="share-caption"
                            type="text"
                            value={caption}
                            onChange={(event) => setCaption(event.target.value.slice(0, 200))}
                            maxLength={200}
                            placeholder="e.g. Quick weeknight pasta 🍝"
                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                        />
                        <p className="mt-1 text-right text-xs text-gray-500">{caption.length}/200</p>
                    </div>

                    <div>
                        <label htmlFor="share-body" className="block text-sm font-medium text-gray-700 mb-1">
                            Notes / tips <span className="text-gray-400 font-normal">(optional)</span>
                        </label>
                        <textarea
                            id="share-body"
                            value={body}
                            onChange={(event) => setBody(event.target.value.slice(0, 2000))}
                            rows={3}
                            maxLength={2000}
                            placeholder="Share a cooking tip, substitution, or story..."
                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none resize-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="share-tags" className="block text-sm font-medium text-gray-700 mb-1">
                            Tags <span className="text-gray-400 font-normal">(optional, comma separated, max 5)</span>
                        </label>
                        <input
                            id="share-tags"
                            type="text"
                            value={tagsInput}
                            onChange={(event) => setTagsInput(event.target.value)}
                            placeholder="quick, comfort-food, family-dinner"
                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                        />
                    </div>

                    <fieldset>
                        <legend className="block text-sm font-medium text-gray-700 mb-2">Visibility</legend>
                        <div className="space-y-2">
                            <label className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-colors ${visibility === 'public' ? 'border-orange-400 bg-orange-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                                <input
                                    type="radio"
                                    name="visibility"
                                    value="public"
                                    checked={visibility === 'public'}
                                    onChange={() => setVisibility('public')}
                                    className="mt-1 text-orange-500 focus:ring-orange-500"
                                />
                                <span>
                                    <span className="flex items-center gap-1.5 text-sm font-medium text-gray-900">
                                        <Globe className="w-4 h-4 text-orange-500" /> Public
                                    </span>
                                    <span className="block text-xs text-gray-600 mt-0.5">
                                        Anyone in the community can discover and view this post.
                                    </span>
                                </span>
                            </label>

                            <label className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-colors ${visibility === 'connections' ? 'border-orange-400 bg-orange-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                                <input
                                    type="radio"
                                    name="visibility"
                                    value="connections"
                                    checked={visibility === 'connections'}
                                    onChange={() => setVisibility('connections')}
                                    className="mt-1 text-orange-500 focus:ring-orange-500"
                                />
                                <span>
                                    <span className="flex items-center gap-1.5 text-sm font-medium text-gray-900">
                                        <Lock className="w-4 h-4 text-amber-600" /> Connections
                                    </span>
                                    <span className="block text-xs text-gray-600 mt-0.5">
                                        Only people you're connected with can see this post.
                                    </span>
                                </span>
                            </label>
                        </div>
                    </fieldset>

                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting || loadingRecipes || recipes.length === 0}
                            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                            {submitting ? 'Sharing...' : 'Share to Community'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ShareRecipeModal;
