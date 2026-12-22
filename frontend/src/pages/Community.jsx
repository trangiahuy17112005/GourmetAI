import { createElement, useCallback, useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
    Bell,
    Check,
    ChefHat,
    Clock,
    Compass,
    Plus,
    Search,
    Share2,
    UsersRound
} from 'lucide-react';
import toast from 'react-hot-toast';
import Sidebar from '../components/Sidebar';
import Pagination from '../components/Pagination';
import PostCard from '../components/community/PostCard';
import CookCard from '../components/community/CookCard';
import FeedFilters from '../components/community/FeedFilters';
import ShareRecipeModal from '../components/community/ShareRecipeModal';
import ConnectButton from '../components/community/ConnectButton';
import communityApi from '../services/communityService';

const TABS = [
    { id: 'discover', label: 'Discover', icon: Compass },
    { id: 'connections', label: 'Connections', icon: UsersRound },
    { id: 'saved', label: 'Saved', icon: Share2 },
    { id: 'cooks', label: 'Cooks', icon: ChefHat }
];

const DEFAULT_FILTERS = {
    search: '',
    cuisine_type: '',
    difficulty: '',
    max_total_time: '',
    sort: 'recent'
};

const cleanParams = (params) => Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
);

const EMPTY_STATE_COPY = {
    discover: {
        title: 'No posts yet — share your first recipe!',
        body: 'Be the first to inspire the community with a dish you love.'
    },
    connections: {
        title: 'No posts from your connections yet',
        body: 'Visit the Cooks tab to connect with other home chefs and see their recipes here.'
    },
    saved: {
        title: 'Save posts to cook later',
        body: 'Tap the bookmark on any recipe you want to find again quickly.'
    }
};

const Community = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('discover');
    const [filters, setFilters] = useState(DEFAULT_FILTERS);
    const [page, setPage] = useState(1);
    const [posts, setPosts] = useState([]);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [shareModalOpen, setShareModalOpen] = useState(false);

    const isFeedTab = activeTab !== 'cooks';

    const fetchFeed = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const response = await communityApi.getFeed(cleanParams({
                tab: activeTab,
                ...filters,
                page,
                limit: 9
            }));
            const data = response.data?.data || {};
            setPosts(data.posts || []);
            setTotal(data.total || 0);
            setTotalPages(data.totalPages || 1);
        } catch (err) {
            const message = err.response?.data?.message || 'Failed to load the community feed';
            setError(message);
            toast.error(message);
        } finally {
            setLoading(false);
        }
    }, [activeTab, filters, page]);

    useEffect(() => {
        if (!isFeedTab) return undefined;
        const timer = window.setTimeout(fetchFeed, filters.search ? 300 : 0);
        return () => window.clearTimeout(timer);
    }, [isFeedTab, fetchFeed, filters.search]);

    const updatePost = (id, updater) => {
        setPosts((prev) => prev.map((post) => (post.id === id ? updater(post) : post)));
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
            if (activeTab === 'saved' && !result?.saved) {
                setPosts((prev) => prev.filter((item) => item.id !== post.id));
            }
        } catch (err) {
            updatePost(post.id, () => previous);
            toast.error(err.response?.data?.message || 'Failed to update bookmark');
        }
    };

    const switchTab = (tabId) => {
        setActiveTab(tabId);
        setPage(1);
    };

    const handleFiltersChange = (nextFilters) => {
        setFilters(nextFilters);
        setPage(1);
    };

    const emptyCopy = EMPTY_STATE_COPY[activeTab] || EMPTY_STATE_COPY.discover;

    return (
        <div className="min-h-screen bg-gray-50">
            <Sidebar />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Community</h1>
                        <p className="text-gray-600 mt-1">
                            Discover recipes shared by home cooks and connect with people you love cooking with.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => navigate('/community/notifications')}
                            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                        >
                            <Bell className="w-4 h-4" />
                            Notifications
                        </button>
                        <button
                            type="button"
                            onClick={() => setShareModalOpen(true)}
                            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 transition-colors"
                        >
                            <Plus className="w-4 h-4" />
                            Share a Recipe
                        </button>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex flex-wrap gap-2 mb-6" role="tablist" aria-label="Community sections">
                    {TABS.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === tab.id}
                            onClick={() => switchTab(tab.id)}
                            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                                activeTab === tab.id
                                    ? 'bg-orange-500 text-white shadow-sm'
                                    : 'bg-white text-gray-700 border border-gray-200 hover:bg-orange-50 hover:text-orange-700'
                            }`}
                        >
                            {createElement(tab.icon, { className: 'w-4 h-4' })}
                            {tab.label}
                        </button>
                    ))}
                </div>

                {isFeedTab ? (
                    <>
                        <FeedFilters filters={filters} onChange={handleFiltersChange} />

                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-20">
                                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                                <p className="mt-3 text-sm text-gray-500">Loading community recipes...</p>
                            </div>
                        ) : error ? (
                            <div className="bg-white rounded-xl border border-red-200 p-8 text-center">
                                <p className="text-sm text-red-700">{error}</p>
                                <button
                                    type="button"
                                    onClick={fetchFeed}
                                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                                >
                                    Retry
                                </button>
                            </div>
                        ) : posts.length === 0 ? (
                            <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
                                <div className="mx-auto w-14 h-14 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center mb-4">
                                    <ChefHat className="w-7 h-7" />
                                </div>
                                <h2 className="text-lg font-semibold text-gray-900">{emptyCopy.title}</h2>
                                <p className="text-sm text-gray-600 mt-1 max-w-md mx-auto">{emptyCopy.body}</p>
                                {activeTab === 'discover' && (
                                    <button
                                        type="button"
                                        onClick={() => setShareModalOpen(true)}
                                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                                    >
                                        <Plus className="w-4 h-4" />
                                        Share a Recipe
                                    </button>
                                )}
                                {activeTab === 'connections' && (
                                    <button
                                        type="button"
                                        onClick={() => switchTab('cooks')}
                                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                                    >
                                        <UsersRound className="w-4 h-4" />
                                        Find Cooks to Connect With
                                    </button>
                                )}
                            </div>
                        ) : (
                            <>
                                <p className="text-sm text-gray-500 mb-4">
                                    {Number(total) || posts.length} {(Number(total) || posts.length) === 1 ? 'recipe' : 'recipes'}
                                    {activeTab === 'saved' ? ' saved' : activeTab === 'connections' ? ' from your connections' : ' shared'}
                                </p>
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                                    {posts.map((post) => (
                                        <PostCard
                                            key={post.id}
                                            post={post}
                                            onLike={handleLike}
                                            onSave={handleSave}
                                        />
                                    ))}
                                </div>
                                <Pagination
                                    page={page}
                                    totalPages={totalPages}
                                    onPageChange={setPage}
                                    color="orange"
                                />
                            </>
                        )}
                    </>
                ) : (
                    <CooksTab />
                )}
            </div>

            <ShareRecipeModal
                isOpen={shareModalOpen}
                onClose={() => setShareModalOpen(false)}
                onShared={(postId) => {
                    if (postId) navigate(`/community/posts/${postId}`);
                }}
            />
        </div>
    );
};

const CooksTab = () => {
    const [view, setView] = useState('all');
    const [search, setSearch] = useState('');
    const [sort, setSort] = useState('popular');
    const [page, setPage] = useState(1);
    const [cooks, setCooks] = useState([]);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [requests, setRequests] = useState([]);
    const [connected, setConnected] = useState([]);
    const [requestsCount, setRequestsCount] = useState(0);
    const [connectionsLoading, setConnectionsLoading] = useState(false);
    const [connectionsError, setConnectionsError] = useState('');

    const fetchCooks = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const response = await communityApi.getCooks(cleanParams({
                search,
                sort,
                page,
                limit: 12
            }));
            const data = response.data?.data || {};
            setCooks(data.cooks || []);
            setTotalPages(data.totalPages || 1);
        } catch (err) {
            const message = err.response?.data?.message || 'Failed to load cooks';
            setError(message);
        } finally {
            setLoading(false);
        }
    }, [search, sort, page]);

    const refreshRequestCount = useCallback(async () => {
        try {
            const [incoming, outgoing] = await Promise.all([
                communityApi.getConnections({ type: 'incoming', page: 1, limit: 1 }),
                communityApi.getConnections({ type: 'outgoing', page: 1, limit: 1 })
            ]);
            setRequestsCount(
                (Number(incoming.data?.data?.total) || 0) + (Number(outgoing.data?.data?.total) || 0)
            );
        } catch {
            // Count is a light hint; ignore transient errors.
        }
    }, []);

    const fetchRequests = useCallback(async () => {
        setConnectionsLoading(true);
        setConnectionsError('');
        try {
            const [incoming, outgoing] = await Promise.all([
                communityApi.getConnections({ type: 'incoming', page: 1, limit: 30 }),
                communityApi.getConnections({ type: 'outgoing', page: 1, limit: 30 })
            ]);
            const incomingItems = (incoming.data?.data?.items || []).map((item) => ({
                ...item,
                direction: 'incoming'
            }));
            const outgoingItems = (outgoing.data?.data?.items || []).map((item) => ({
                ...item,
                direction: 'outgoing'
            }));
            setRequests([...incomingItems, ...outgoingItems]);
            setRequestsCount(
                (Number(incoming.data?.data?.total) || 0) + (Number(outgoing.data?.data?.total) || 0)
            );
        } catch (err) {
            setConnectionsError(err.response?.data?.message || 'Failed to load connection requests');
        } finally {
            setConnectionsLoading(false);
        }
    }, []);

    const fetchConnected = useCallback(async () => {
        setConnectionsLoading(true);
        setConnectionsError('');
        try {
            const response = await communityApi.getConnections({ type: 'accepted', page: 1, limit: 30 });
            setConnected(response.data?.data?.items || []);
        } catch (err) {
            setConnectionsError(err.response?.data?.message || 'Failed to load connections');
        } finally {
            setConnectionsLoading(false);
        }
    }, []);

    useEffect(() => {
        refreshRequestCount();
    }, [refreshRequestCount]);

    useEffect(() => {
        if (view !== 'all') return undefined;
        const timer = window.setTimeout(fetchCooks, 250);
        return () => window.clearTimeout(timer);
    }, [view, fetchCooks]);

    useEffect(() => {
        if (view === 'requests') fetchRequests();
        if (view === 'connected') fetchConnected();
    }, [view, fetchRequests, fetchConnected]);

    const switchView = (nextView) => {
        setView(nextView);
        setPage(1);
    };

    const removeRequest = (connectionId) => {
        setRequests((prev) => prev.filter((item) => item.connection_id !== connectionId));
        setRequestsCount((prev) => Math.max(0, prev - 1));
    };

    const removeConnected = (connectionId) => {
        setConnected((prev) => prev.filter((item) => item.connection_id !== connectionId));
    };

    const chips = [
        { id: 'all', label: 'All' },
        { id: 'requests', label: `Requests (${requestsCount})` },
        { id: 'connected', label: 'Connected' }
    ];

    return (
        <div>
            <div className="mb-5 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="flex flex-col gap-3 lg:flex-row">
                    <div className="flex-1 relative min-w-0">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="text"
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                            placeholder="Search cooks by name..."
                            aria-label="Search cooks"
                            disabled={view !== 'all'}
                            className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none disabled:bg-gray-50 disabled:text-gray-400"
                        />
                    </div>
                    <select
                        value={sort}
                        onChange={(event) => {
                            setSort(event.target.value);
                            setPage(1);
                        }}
                        aria-label="Sort cooks"
                        disabled={view !== 'all'}
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none disabled:bg-gray-50 disabled:text-gray-400"
                    >
                        <option value="popular">Most connected</option>
                        <option value="new">Newest</option>
                    </select>
                </div>

                <div className="mt-4 flex flex-col gap-2 border-t border-gray-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Browse cooks</span>
                    <div className="inline-flex w-fit max-w-full flex-wrap gap-1 rounded-xl bg-gray-100 p-1" role="tablist" aria-label="Cook filters">
                        {chips.map((chip) => (
                            <button
                                key={chip.id}
                                type="button"
                                role="tab"
                                aria-selected={view === chip.id}
                                onClick={() => switchView(chip.id)}
                                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
                                    view === chip.id
                                        ? 'bg-white text-orange-700 shadow-sm ring-1 ring-gray-200'
                                        : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                {chip.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {view === 'all' && (
                <>
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20">
                            <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                            <p className="mt-3 text-sm text-gray-500">Loading cooks...</p>
                        </div>
                    ) : error ? (
                        <div className="bg-white rounded-xl border border-red-200 p-8 text-center">
                            <p className="text-sm text-red-700">{error}</p>
                            <button
                                type="button"
                                onClick={fetchCooks}
                                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                            >
                                Retry
                            </button>
                        </div>
                    ) : cooks.length === 0 ? (
                        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
                            <div className="mx-auto w-14 h-14 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center mb-4">
                                <ChefHat className="w-7 h-7" />
                            </div>
                            <h2 className="text-lg font-semibold text-gray-900">No cooks found</h2>
                            <p className="text-sm text-gray-600 mt-1">
                                {search ? 'Try a different name or clear the search.' : 'Cooks will appear here once they share a public recipe.'}
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                                {cooks.map((cook) => (
                                    <CookCard
                                        key={cook.id}
                                        cook={cook}
                                        onConnectionChange={(cookId, next) => {
                                            setCooks((prev) => prev.map((item) => (
                                                item.id === cookId ? { ...item, connection: next } : item
                                            )));
                                            refreshRequestCount();
                                        }}
                                    />
                                ))}
                            </div>
                            <Pagination
                                page={page}
                                totalPages={totalPages}
                                onPageChange={setPage}
                                color="orange"
                            />
                        </>
                    )}
                </>
            )}

            {view !== 'all' && (
                <>
                    {connectionsLoading ? (
                        <div className="flex flex-col items-center justify-center py-20">
                            <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                            <p className="mt-3 text-sm text-gray-500">Loading...</p>
                        </div>
                    ) : connectionsError ? (
                        <div className="bg-white rounded-xl border border-red-200 p-8 text-center">
                            <p className="text-sm text-red-700">{connectionsError}</p>
                            <button
                                type="button"
                                onClick={view === 'requests' ? fetchRequests : fetchConnected}
                                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                            >
                                Retry
                            </button>
                        </div>
                    ) : view === 'requests' && requests.length === 0 ? (
                        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
                            <div className="mx-auto w-14 h-14 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center mb-4">
                                <Clock className="w-7 h-7" />
                            </div>
                            <h2 className="text-lg font-semibold text-gray-900">No pending requests</h2>
                            <p className="text-sm text-gray-600 mt-1">
                                Connection requests you send or receive will appear here.
                            </p>
                        </div>
                    ) : view === 'connected' && connected.length === 0 ? (
                        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
                            <div className="mx-auto w-14 h-14 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center mb-4">
                                <UsersRound className="w-7 h-7" />
                            </div>
                            <h2 className="text-lg font-semibold text-gray-900">No connections yet</h2>
                            <p className="text-sm text-gray-600 mt-1">
                                Switch to All and connect with cooks to see their connections-only recipes.
                            </p>
                            <button
                                type="button"
                                onClick={() => switchView('all')}
                                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                            >
                                Find Cooks
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {(view === 'requests' ? requests : connected).map((item) => (
                                <ConnectionListItem
                                    key={`${item.direction || 'connected'}-${item.connection_id}`}
                                    item={item}
                                    view={view}
                                    onRemoved={() => {
                                        if (view === 'requests') removeRequest(item.connection_id);
                                        else removeConnected(item.connection_id);
                                    }}
                                />
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

const ConnectionListItem = ({ item, view, onRemoved }) => {
    const user = item.user || {};
    const initial = (user.name || 'U').charAt(0).toUpperCase();
    const isIncoming = view === 'requests' && item.direction === 'incoming';

    return (
        <div className="bg-white rounded-xl border border-gray-200 p-5 flex flex-col transition-all duration-200 hover:border-orange-200 hover:shadow-md">
            <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center font-semibold shrink-0">
                    {initial}
                </div>
                <div className="min-w-0 flex-1">
                    <Link
                        to={`/community/cooks/${user.id}`}
                        className="block font-semibold text-gray-900 hover:text-orange-600 transition-colors line-clamp-1"
                    >
                        {user.name || 'Cook'}
                    </Link>
                    <p className="text-sm text-gray-600 mt-1 line-clamp-2">{user.bio || 'No bio yet.'}</p>
                    {item.note && (
                        <p className="mt-2 text-xs text-gray-600 bg-orange-50 border border-orange-100 rounded-lg px-2.5 py-1.5">
                            &ldquo;{item.note}&rdquo;
                        </p>
                    )}
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-gray-100">
                {view === 'requests' ? (
                    <span className="text-xs font-medium text-gray-500">
                        {isIncoming ? 'Wants to connect with you' : 'Request sent'}
                    </span>
                ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500">
                        <Check className="w-3.5 h-3.5 text-green-600" /> Connected
                    </span>
                )}
                {user.id && (
                    <ConnectButton
                        userId={user.id}
                        userName={user.name}
                        size="sm"
                        connection={{
                            status: view === 'connected' ? 'accepted' : 'pending',
                            connection_id: item.connection_id,
                            is_requester: !isIncoming
                        }}
                        onChange={onRemoved}
                    />
                )}
            </div>
        </div>
    );
};

export default Community;
