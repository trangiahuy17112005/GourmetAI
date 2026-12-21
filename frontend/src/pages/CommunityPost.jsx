import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    Bookmark,
    Clock,
    Download,
    Heart,
    Lock,
    Pencil,
    Trash2,
    Users,
    UsersRound
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import Sidebar from '../components/Sidebar';
import ConfirmDialog from '../components/ConfirmDialog';
import RecipeSnapshot from '../components/community/RecipeSnapshot';
import CommentSection from '../components/community/CommentSection';
import ConnectButton from '../components/community/ConnectButton';
import EditPostModal from '../components/community/EditPostModal';
import communityApi from '../services/communityService';

const CommunityPost = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [post, setPost] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notFound, setNotFound] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [importing, setImporting] = useState(false);

    const fetchPost = useCallback(async () => {
        setLoading(true);
        setError('');
        setNotFound(false);
        try {
            const response = await communityApi.getPost(id);
            setPost(response.data?.data?.post || null);
        } catch (err) {
            const status = err.response?.status;
            if (status === 404) {
                setNotFound(true);
            } else {
                const message = err.response?.data?.message || 'Failed to load post';
                setError(message);
                toast.error(message);
            }
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchPost();
    }, [fetchPost]);

    const handleLike = async () => {
        if (!post) return;
        const previous = post;
        const optimisticLiked = !post.viewer?.has_liked;
        setPost({
            ...post,
            likes_count: Math.max(0, (Number(post.likes_count) || 0) + (optimisticLiked ? 1 : -1)),
            viewer: { ...post.viewer, has_liked: optimisticLiked }
        });

        try {
            const response = await communityApi.toggleLike(post.id);
            const result = response.data?.data;
            setPost((current) => (current ? {
                ...current,
                likes_count: result?.likes_count ?? current.likes_count,
                viewer: { ...current.viewer, has_liked: Boolean(result?.liked) }
            } : current));
        } catch (err) {
            setPost(previous);
            toast.error(err.response?.data?.message || 'Failed to update like');
        }
    };

    const handleSave = async () => {
        if (!post) return;
        const previous = post;
        const optimisticSaved = !post.viewer?.has_saved;
        setPost({
            ...post,
            saves_count: Math.max(0, (Number(post.saves_count) || 0) + (optimisticSaved ? 1 : -1)),
            viewer: { ...post.viewer, has_saved: optimisticSaved }
        });

        try {
            const response = await communityApi.toggleSave(post.id);
            const result = response.data?.data;
            setPost((current) => (current ? {
                ...current,
                saves_count: result?.saves_count ?? current.saves_count,
                viewer: { ...current.viewer, has_saved: Boolean(result?.saved) }
            } : current));
            toast.success(result?.saved ? 'Post saved' : 'Bookmark removed');
        } catch (err) {
            setPost(previous);
            toast.error(err.response?.data?.message || 'Failed to update bookmark');
        }
    };

    const handleImport = async () => {
        if (!post || importing) return;
        setImporting(true);
        try {
            const response = await communityApi.importPost(post.id);
            const recipe = response.data?.data?.recipe;
            toast.success('Recipe saved to your collection');
            if (recipe?.id) {
                navigate(`/recipes/${recipe.id}`);
            } else {
                navigate('/recipes');
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to save recipe');
        } finally {
            setImporting(false);
        }
    };

    const handleDelete = async () => {
        if (!post) return;
        setDeleting(true);
        try {
            await communityApi.deletePost(post.id);
            toast.success('Post deleted');
            navigate('/community');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to delete post');
        } finally {
            setDeleting(false);
            setDeleteOpen(false);
        }
    };

    const handleCommentCountChange = (delta) => {
        setPost((current) => (current ? {
            ...current,
            comments_count: Math.max(0, (Number(current.comments_count) || 0) + delta)
        } : current));
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50">
                <Sidebar />
                <div className="flex flex-col items-center justify-center h-96">
                    <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                    <p className="mt-3 text-sm text-gray-500">Loading recipe post...</p>
                </div>
            </div>
        );
    }

    if (notFound) {
        return (
            <div className="min-h-screen bg-gray-50">
                <Sidebar />
                <div className="max-w-2xl mx-auto px-4 py-16 text-center">
                    <div className="mx-auto w-14 h-14 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center mb-4">
                        <Lock className="w-7 h-7" />
                    </div>
                    <h1 className="text-xl font-bold text-gray-900">Post not available</h1>
                    <p className="text-sm text-gray-600 mt-2">
                        This post may have been removed, or it is only visible to the author&apos;s connections.
                    </p>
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

    if (error || !post) {
        return (
            <div className="min-h-screen bg-gray-50">
                <Sidebar />
                <div className="max-w-2xl mx-auto px-4 py-16 text-center">
                    <p className="text-sm text-red-700">{error || 'Post not found'}</p>
                    <button
                        type="button"
                        onClick={fetchPost}
                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                    >
                        Retry
                    </button>
                    <Link to="/community" className="block mt-4 text-sm font-medium text-orange-600 hover:text-orange-700">
                        Back to Community
                    </Link>
                </div>
            </div>
        );
    }

    const author = post.author || {};
    const viewer = post.viewer || {};
    const initial = (author.name || 'C').charAt(0).toUpperCase();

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

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                    {/* Left: recipe snapshot */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white rounded-xl border border-gray-200 p-6">
                            <div className="flex items-start justify-between gap-4 mb-3">
                                <div className="flex flex-wrap items-center gap-2">
                                    {post.visibility === 'connections' ? (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-medium">
                                            <Lock className="w-3.5 h-3.5" /> Connections only
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-green-100 text-green-700 text-xs font-medium">
                                            <UsersRound className="w-3.5 h-3.5" /> Public
                                        </span>
                                    )}
                                    {post.created_at && (
                                        <span className="text-xs text-gray-500">
                                            Shared {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                                        </span>
                                    )}
                                    {post.edited_at && <span className="text-xs text-gray-400">· edited</span>}
                                </div>

                                {viewer.is_author && (
                                    <div className="flex items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => setEditOpen(true)}
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                                        >
                                            <Pencil className="w-3.5 h-3.5" /> Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setDeleteOpen(true)}
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" /> Delete
                                        </button>
                                    </div>
                                )}
                            </div>

                            <p className="text-lg font-medium text-gray-900 whitespace-pre-wrap break-words">
                                {post.caption}
                            </p>
                            {post.body && (
                                <p className="mt-3 text-sm text-gray-600 whitespace-pre-wrap break-words">
                                    {post.body}
                                </p>
                            )}
                            {(post.tags || []).length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-4">
                                    {(post.tags || []).map((tag) => (
                                        <span key={tag} className="px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 text-xs">
                                            #{tag}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        <RecipeSnapshot snapshot={post.snapshot} />

                        <CommentSection
                            postId={post.id}
                            commentsCount={post.comments_count}
                            onCountChange={handleCommentCountChange}
                        />
                    </div>

                    {/* Right: author & actions */}
                    <aside className="lg:sticky lg:top-24 space-y-4">
                        <div className="bg-white rounded-xl border border-gray-200 p-5">
                            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Shared by</h2>
                            <Link to={`/community/cooks/${author.id}`} className="flex items-center gap-3 group">
                                <div className="w-12 h-12 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center font-semibold text-lg">
                                    {initial}
                                </div>
                                <div className="min-w-0">
                                    <p className="font-semibold text-gray-900 truncate group-hover:text-orange-600 transition-colors">
                                        {author.name || 'Unknown cook'}
                                    </p>
                                    {author.bio && <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">{author.bio}</p>}
                                </div>
                            </Link>

                            {!viewer.is_author && (
                                <div className="mt-4">
                                    <ConnectButton
                                        userId={author.id}
                                        userName={author.name}
                                        connection={viewer.connection}
                                        onChange={(next) => {
                                            setPost((current) => (current ? {
                                                ...current,
                                                viewer: { ...current.viewer, connection: next }
                                            } : current));
                                            if (post.visibility === 'connections' && next.status !== 'accepted') {
                                                fetchPost();
                                            }
                                        }}
                                    />
                                </div>
                            )}
                        </div>

                        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={handleLike}
                                    className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold border transition-colors ${
                                        viewer.has_liked
                                            ? 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100'
                                            : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                                    }`}
                                >
                                    <Heart className={`w-4 h-4 ${viewer.has_liked ? 'fill-current' : ''}`} />
                                    {Number(post.likes_count) || 0} Like
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSave}
                                    className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold border transition-colors ${
                                        viewer.has_saved
                                            ? 'bg-orange-50 text-orange-600 border-orange-200 hover:bg-orange-100'
                                            : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                                    }`}
                                >
                                    <Bookmark className={`w-4 h-4 ${viewer.has_saved ? 'fill-current' : ''}`} />
                                    {Number(post.saves_count) || 0} Save
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={handleImport}
                                disabled={importing}
                                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                <Download className="w-4 h-4" />
                                {importing ? 'Saving...' : 'Save to My Recipes'}
                            </button>
                            <p className="text-xs text-gray-500 text-center">
                                Copies this recipe into your own recipe collection.
                            </p>
                        </div>

                        <div className="bg-white rounded-xl border border-gray-200 p-5 text-sm text-gray-600 space-y-2">
                            <div className="flex items-center gap-2">
                                <Heart className="w-4 h-4 text-red-500" />
                                {Number(post.likes_count) || 0} likes
                            </div>
                            <div className="flex items-center gap-2">
                                <Users className="w-4 h-4 text-orange-500" />
                                {Number(post.comments_count) || 0} comments
                            </div>
                            <div className="flex items-center gap-2">
                                <Clock className="w-4 h-4 text-gray-400" />
                                {((Number(post.snapshot?.prep_time) || 0) + (Number(post.snapshot?.cook_time) || 0))} min total time
                            </div>
                        </div>
                    </aside>
                </div>
            </div>

            <EditPostModal
                post={post}
                isOpen={editOpen}
                onClose={() => setEditOpen(false)}
                onUpdated={(updated) => {
                    if (updated) setPost(updated);
                }}
            />

            <ConfirmDialog
                isOpen={deleteOpen}
                title="Delete Post"
                message="Are you sure you want to delete this post from the community? This cannot be undone."
                confirmText="Delete"
                cancelText="Cancel"
                variant="delete"
                loading={deleting}
                onConfirm={handleDelete}
                onClose={() => {
                    if (!deleting) setDeleteOpen(false);
                }}
            />
        </div>
    );
};

export default CommunityPost;
