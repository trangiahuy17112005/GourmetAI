import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ChefHat, Lock, Pencil, UsersRound, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import Sidebar from '../components/Sidebar';
import PostCard from '../components/community/PostCard';
import ConnectButton from '../components/community/ConnectButton';
import { useAuth } from '../context/auth-context';
import communityApi from '../services/communityService';

const CookProfile = () => {
    const { id } = useParams();
    const { user } = useAuth();

    const [cook, setCook] = useState(null);
    const [posts, setPosts] = useState([]);
    const [stats, setStats] = useState({ posts_count: 0, connections_count: 0 });
    const [hiddenPosts, setHiddenPosts] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notFound, setNotFound] = useState(false);

    const fetchCook = useCallback(async ({ silent = false } = {}) => {
        if (!silent) setLoading(true);
        setError('');
        setNotFound(false);
        try {
            const response = await communityApi.getCook(id);
            const data = response.data?.data || {};
            setCook(data.cook || null);
            setPosts(data.posts || []);
            setStats(data.stats || { posts_count: 0, connections_count: 0 });
            setHiddenPosts(Boolean(data.has_hidden_connections_posts));
        } catch (err) {
            const status = err.response?.status;
            if (status === 404) {
                setNotFound(true);
            } else {
                const message = err.response?.data?.message || 'Failed to load cook profile';
                setError(message);
                toast.error(message);
            }
        } finally {
            if (!silent) setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchCook();
    }, [fetchCook]);

    const updatePost = (postId, updater) => {
        setPosts((prev) => prev.map((post) => (post.id === postId ? updater(post) : post)));
    };

    const handleLike = async (post) => {
        const previous = post;
        const optimisticLiked = !post.viewer?.has_liked;
        updatePost(post.id, (item) => ({
            ...item,
            likes_count: Math.max(0, (Number(item.likes_count) || 0) + (optimisticLiked ? 1 : -1)),
            viewer: { ...item.viewer, has_liked: optimisticLiked }
        }));

        try {
            const response = await communityApi.toggleLike(post.id);
            const result = response.data?.data;
            updatePost(post.id, (item) => ({
                ...item,
                likes_count: result?.likes_count ?? item.likes_count,
                viewer: { ...item.viewer, has_liked: Boolean(result?.liked) }
            }));
        } catch (err) {
            updatePost(post.id, () => previous);
            toast.error(err.response?.data?.message || 'Failed to update like');
        }
    };

    const handleSave = async (post) => {
        const previous = post;
        const optimisticSaved = !post.viewer?.has_saved;
        updatePost(post.id, (item) => ({
            ...item,
            saves_count: Math.max(0, (Number(item.saves_count) || 0) + (optimisticSaved ? 1 : -1)),
            viewer: { ...item.viewer, has_saved: optimisticSaved }
        }));

        try {
            const response = await communityApi.toggleSave(post.id);
            const result = response.data?.data;
            updatePost(post.id, (item) => ({
                ...item,
                saves_count: result?.saves_count ?? item.saves_count,
                viewer: { ...item.viewer, has_saved: Boolean(result?.saved) }
            }));
        } catch (err) {
            updatePost(post.id, () => previous);
            toast.error(err.response?.data?.message || 'Failed to update bookmark');
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50">
                <Sidebar />
                <div className="flex flex-col items-center justify-center h-96">
                    <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                    <p className="mt-3 text-sm text-gray-500">Loading cook profile...</p>
                </div>
            </div>
        );
    }

    if (notFound || (!cook && !error)) {
        return (
            <div className="min-h-screen bg-gray-50">
                <Sidebar />
                <div className="max-w-2xl mx-auto px-4 py-16 text-center">
                    <div className="mx-auto w-14 h-14 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center mb-4">
                        <ChefHat className="w-7 h-7" />
                    </div>
                    <h1 className="text-xl font-bold text-gray-900">Cook not found</h1>
                    <Link
                        to="/community"
                        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                    >
                        <ArrowLeft className="w-4 h-4" /> Back to Community
                    </Link>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gray-50">
                <Sidebar />
                <div className="max-w-2xl mx-auto px-4 py-16 text-center">
                    <p className="text-sm text-red-700">{error}</p>
                    <button
                        type="button"
                        onClick={fetchCook}
                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    const initial = (cook.name || 'C').charAt(0).toUpperCase();
    const isSelf = user?.id === cook.id;
    const connection = cook.connection || { status: 'none', connection_id: null, is_requester: false };

    return (
        <div className="min-h-screen bg-gray-50">
            <Sidebar />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <Link
                    to="/community"
                    className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5" />
                    Back to Community
                </Link>

                {/* Profile header */}
                <div className="bg-white rounded-xl border border-gray-200 p-6 sm:p-8 mb-6">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-5">
                        <div className="flex items-start gap-4 min-w-0">
                            <div className="w-20 h-20 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center text-2xl font-bold shrink-0">
                                {initial}
                            </div>
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-3">
                                    <h1 className="text-2xl font-bold text-gray-900">{cook.name || 'Home Cook'}</h1>
                                    {isSelf && (
                                        <Link
                                            to="/setting"
                                            className="inline-flex items-center gap-1 text-sm font-medium text-orange-600 hover:text-orange-700"
                                        >
                                            <Pencil className="w-3.5 h-3.5" />
                                            Edit bio
                                        </Link>
                                    )}
                                </div>
                                <p className="text-gray-600 mt-1 max-w-xl">
                                    {cook.bio || 'This cook has not added a bio yet.'}
                                </p>
                                <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-gray-600">
                                    <span className="inline-flex items-center gap-1.5">
                                        <ChefHat className="w-4 h-4 text-orange-500" />
                                        <span className="font-semibold text-gray-900">{Number(stats.posts_count) || 0}</span>{' '}
                                        {(Number(stats.posts_count) || 0) === 1 ? 'recipe' : 'recipes'}
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <UsersRound className="w-4 h-4 text-orange-500" />
                                        <span className="font-semibold text-gray-900">{Number(stats.connections_count) || 0}</span>{' '}
                                        {(Number(stats.connections_count) || 0) === 1 ? 'connection' : 'connections'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {!isSelf && cook.id && (
                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                                {connection.status === 'accepted' && (
                                    <Link
                                        to="/community/messages"
                                        className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
                                    >
                                        <MessageCircle className="h-4 w-4" />
                                        Message
                                    </Link>
                                )}
                                <ConnectButton
                                    userId={cook.id}
                                    userName={cook.name}
                                    connection={connection}
                                    onChange={(next) => {
                                        setCook((current) => (current ? { ...current, connection: next } : current));
                                        if (next.status !== 'accepted') {
                                            setPosts((current) => current.filter((post) => post.visibility !== 'connections'));
                                        }
                                        fetchCook({ silent: true });
                                    }}
                                />
                            </div>
                        )}
                    </div>

                    {hiddenPosts && !isSelf && connection.status !== 'accepted' && (
                        <div className="mt-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                            <Lock className="w-4 h-4 mt-0.5 shrink-0" />
                            <span>This cook has connections-only recipes. Connect to see them.</span>
                        </div>
                    )}
                </div>

                {/* Posts */}
                <div className="flex items-center justify-between gap-3 mb-4">
                    <h2 className="text-lg font-semibold text-gray-900">Shared Recipes</h2>
                </div>

                {posts.length === 0 ? (
                    <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
                        <div className="mx-auto w-14 h-14 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center mb-4">
                            <ChefHat className="w-7 h-7" />
                        </div>
                        <h2 className="text-lg font-semibold text-gray-900">No recipes to show yet</h2>
                        <p className="text-sm text-gray-600 mt-1">
                            {hiddenPosts
                                ? 'This cook only shares recipes with connections right now.'
                                : 'This cook has not shared any public recipes yet.'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {posts.map((post) => (
                            <PostCard
                                key={post.id}
                                post={post}
                                onLike={handleLike}
                                onSave={handleSave}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default CookProfile;
