import { Link } from 'react-router-dom';
import { Bookmark, ChefHat, Clock, Flame, Heart, MessageCircle, Users } from 'lucide-react';

const difficultyClass = (difficulty) => {
    if (difficulty === 'easy') return 'bg-green-100 text-green-700';
    if (difficulty === 'hard') return 'bg-red-100 text-red-700';
    return 'bg-yellow-100 text-yellow-700';
};

const formatCount = (value) => (Number(value) > 0 ? Number(value) : 0);

const PostCard = ({ post, onLike, onSave }) => {
    const snapshot = post.snapshot || {};
    const author = post.author || {};
    const viewer = post.viewer || {};
    const totalTime = (Number(snapshot.prep_time) || 0) + (Number(snapshot.cook_time) || 0);
    const initial = (author.name || 'C').charAt(0).toUpperCase();

    return (
        <article className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-all flex flex-col">
            <Link to={`/community/posts/${post.id}`} className="block">
                {snapshot.image_url ? (
                    <div className="h-44 w-full overflow-hidden bg-gray-100">
                        <img
                            src={snapshot.image_url}
                            alt={snapshot.name || post.caption}
                            className="h-full w-full object-cover"
                            loading="lazy"
                        />
                    </div>
                ) : (
                    <div className="h-44 w-full bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100 flex items-center justify-center relative">
                        <ChefHat className="w-14 h-14 text-orange-300" />
                        {post.visibility === 'connections' && (
                            <span className="absolute top-3 right-3 px-2 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-medium">
                                Connections
                            </span>
                        )}
                    </div>
                )}
            </Link>

            <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-3">
                    <Link to={`/community/cooks/${author.id}`} className="flex items-center gap-2 min-w-0 group">
                        <span className="w-8 h-8 rounded-full bg-orange-100 text-orange-700 text-sm font-semibold flex items-center justify-center">
                            {initial}
                        </span>
                        <span className="text-sm font-medium text-gray-800 truncate group-hover:text-orange-600 transition-colors">
                            {author.name || 'Unknown cook'}
                        </span>
                    </Link>
                    {snapshot.image_url && post.visibility === 'connections' && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-medium shrink-0">
                            Connections
                        </span>
                    )}
                </div>

                <Link to={`/community/posts/${post.id}`} className="block group">
                    <h3 className="font-semibold text-lg text-gray-900 mb-1 group-hover:text-orange-600 transition-colors line-clamp-2">
                        {snapshot.name || 'Shared recipe'}
                    </h3>
                    <p className="text-sm text-gray-600 line-clamp-2 mb-3">{post.caption}</p>
                </Link>

                <div className="flex flex-wrap gap-2 mb-3">
                    {snapshot.cuisine_type && (
                        <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded text-xs font-medium">
                            {snapshot.cuisine_type}
                        </span>
                    )}
                    {snapshot.difficulty && (
                        <span className={`px-2 py-1 rounded text-xs font-medium capitalize ${difficultyClass(snapshot.difficulty)}`}>
                            {snapshot.difficulty}
                        </span>
                    )}
                    {(snapshot.dietary_tags || []).slice(0, 2).map((tag) => (
                        <span key={tag} className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs font-medium">
                            {tag}
                        </span>
                    ))}
                    {(post.tags || []).slice(0, 3).map((tag) => (
                        <span key={tag} className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">
                            #{tag}
                        </span>
                    ))}
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 mb-4">
                    <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {totalTime} min
                    </span>
                    {snapshot.servings && (
                        <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5" /> {snapshot.servings} servings
                        </span>
                    )}
                    {snapshot.nutrition?.calories ? (
                        <span className="inline-flex items-center gap-1">
                            <Flame className="w-3.5 h-3.5" /> {snapshot.nutrition.calories} kcal
                        </span>
                    ) : null}
                </div>

                <div className="mt-auto flex items-center justify-between gap-3 pt-3 border-t border-gray-100">
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={() => onLike?.(post)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm transition-colors ${
                                viewer.has_liked
                                    ? 'text-red-600 bg-red-50 hover:bg-red-100'
                                    : 'text-gray-600 hover:bg-gray-100'
                            }`}
                            aria-label={viewer.has_liked ? 'Unlike post' : 'Like post'}
                        >
                            <Heart className={`w-4 h-4 ${viewer.has_liked ? 'fill-current' : ''}`} />
                            {formatCount(post.likes_count)}
                        </button>
                        <Link
                            to={`/community/posts/${post.id}`}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100 transition-colors"
                            aria-label="View comments"
                        >
                            <MessageCircle className="w-4 h-4" />
                            {formatCount(post.comments_count)}
                        </Link>
                        <button
                            type="button"
                            onClick={() => onSave?.(post)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm transition-colors ${
                                viewer.has_saved
                                    ? 'text-orange-600 bg-orange-50 hover:bg-orange-100'
                                    : 'text-gray-600 hover:bg-gray-100'
                            }`}
                            aria-label={viewer.has_saved ? 'Remove bookmark' : 'Save post'}
                        >
                            <Bookmark className={`w-4 h-4 ${viewer.has_saved ? 'fill-current' : ''}`} />
                            {formatCount(post.saves_count)}
                        </button>
                    </div>
                    <Link
                        to={`/community/posts/${post.id}`}
                        className="text-sm font-medium text-orange-600 hover:text-orange-700 whitespace-nowrap"
                    >
                        View details
                    </Link>
                </div>
            </div>
        </article>
    );
};

export default PostCard;
