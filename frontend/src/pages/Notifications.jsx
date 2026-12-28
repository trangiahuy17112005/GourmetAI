import { useCallback, useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import {
    ArrowLeft,
    Bell,
    CheckCheck,
    Heart,
    MessageCircle,
    Reply,
    UserCheck,
    UserPlus
} from 'lucide-react';
import toast from 'react-hot-toast';
import Sidebar from '../components/Sidebar';
import Pagination from '../components/Pagination';
import communityApi, { notifyBellRefresh } from '../services/communityService';

const TYPE_META = {
    post_like: { icon: Heart, color: 'text-red-500 bg-red-50', action: 'liked your post' },
    post_comment: { icon: MessageCircle, color: 'text-blue-500 bg-blue-50', action: 'commented on your post' },
    comment_reply: { icon: Reply, color: 'text-purple-500 bg-purple-50', action: 'replied to your comment' },
    connection_request: { icon: UserPlus, color: 'text-orange-500 bg-orange-50', action: 'sent you a connection request' },
    connection_accepted: { icon: UserCheck, color: 'text-green-600 bg-green-50', action: 'accepted your connection request' },
    message: { icon: MessageCircle, color: 'text-orange-600 bg-orange-50', action: 'sent you a message' }
};

const Notifications = () => {
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [unreadOnly, setUnreadOnly] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [markingAll, setMarkingAll] = useState(false);

    const fetchNotifications = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const params = { page, limit: 12 };
            if (unreadOnly) params.unread = true;
            const response = await communityApi.getNotifications(params);
            const data = response.data?.data || {};
            setNotifications(data.notifications || []);
            setTotalPages(data.totalPages || 1);
        } catch (err) {
            const message = err.response?.data?.message || 'Failed to load notifications';
            setError(message);
        } finally {
            setLoading(false);
        }
    }, [page, unreadOnly]);

    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);

    const getTarget = (notification) => {
        if (notification.type === 'message') {
            return notification.entity_id
                ? `/community/messages?conversationId=${encodeURIComponent(notification.entity_id)}`
                : '/community/messages';
        }
        if (notification.type === 'post_like' || notification.type === 'post_comment' || notification.type === 'comment_reply') {
            const postId = notification.post_preview?.id;
            return postId ? `/community/posts/${postId}` : '/community';
        }
        const cookId = notification.actor?.id;
        return cookId ? `/community/cooks/${cookId}` : '/community';
    };

    const handleOpen = async (notification) => {
        if (!notification.is_read) {
            try {
                await communityApi.markNotificationRead(notification.id);
                setNotifications((prev) => prev.map((item) => (
                    item.id === notification.id ? { ...item, is_read: true } : item
                )));
                notifyBellRefresh();
            } catch {
                // Still allow navigation if marking read fails.
            }
        }
        navigate(getTarget(notification));
    };

    const handleMarkAllRead = async () => {
        if (markingAll) return;
        setMarkingAll(true);
        try {
            await communityApi.markAllNotificationsRead();
            if (unreadOnly) {
                setNotifications([]);
            } else {
                setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));
            }
            notifyBellRefresh();
            toast.success('All notifications marked as read');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to mark notifications as read');
        } finally {
            setMarkingAll(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <Sidebar />

            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <Link
                    to="/community"
                    className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5" />
                    Back to Community
                </Link>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Notifications</h1>
                        <p className="text-gray-600 mt-1">Likes, comments and connection updates from the community.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                setUnreadOnly((prev) => !prev);
                                setPage(1);
                            }}
                            className={`inline-flex items-center justify-center whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium border transition-colors ${
                                unreadOnly
                                    ? 'bg-orange-100 text-orange-700 border-orange-200'
                                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                            }`}
                        >
                            {unreadOnly ? 'Showing unread' : 'All notifications'}
                        </button>
                        <button
                            type="button"
                            onClick={handleMarkAllRead}
                            disabled={markingAll}
                            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <CheckCheck className="w-4 h-4" />
                            {markingAll ? 'Marking...' : 'Mark all as read'}
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20">
                        <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                        <p className="mt-3 text-sm text-gray-500">Loading notifications...</p>
                    </div>
                ) : error ? (
                    <div className="bg-white rounded-xl border border-red-200 p-8 text-center">
                        <p className="text-sm text-red-700">{error}</p>
                        <button
                            type="button"
                            onClick={fetchNotifications}
                            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                        >
                            Retry
                        </button>
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
                        <div className="mx-auto w-14 h-14 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center mb-4">
                            <Bell className="w-7 h-7" />
                        </div>
                        <h2 className="text-lg font-semibold text-gray-900">
                            {unreadOnly ? 'You are all caught up' : 'No notifications yet'}
                        </h2>
                        <p className="text-sm text-gray-600 mt-1">
                            {unreadOnly
                                ? 'There are no unread notifications right now.'
                                : 'When someone likes, comments on or connects with you, you will see it here.'}
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100 overflow-hidden">
                            {notifications.map((notification) => {
                                const meta = TYPE_META[notification.type] || {
                                    icon: Bell,
                                    color: 'text-gray-500 bg-gray-100',
                                    action: 'sent you an update'
                                };
                                const Icon = meta.icon;
                                const actor = notification.actor || {};
                                const initial = (actor.name || 'U').charAt(0).toUpperCase();
                                const postImage = notification.post_preview?.image_url;
                                const postName = notification.post_preview?.name;

                                return (
                                    <button
                                        key={notification.id}
                                        type="button"
                                        onClick={() => handleOpen(notification)}
                                        className={`w-full text-left flex items-start gap-3 px-4 sm:px-5 py-4 transition-colors hover:bg-orange-50/60 ${
                                            notification.is_read ? 'bg-white' : 'bg-orange-50/40'
                                        }`}
                                    >
                                        <div className="relative shrink-0">
                                            <div className="w-11 h-11 rounded-full bg-orange-100 text-orange-700 font-semibold flex items-center justify-center">
                                                {initial}
                                            </div>
                                            <span className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center border-2 border-white ${meta.color}`}>
                                                <Icon className="w-3 h-3" />
                                            </span>
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm text-gray-800">
                                                <span className="font-semibold text-gray-900">
                                                    {actor.name || 'Someone'}
                                                </span>{' '}
                                                {meta.action}
                                                {postName ? (
                                                    <>
                                                        {' '}— <span className="font-medium text-orange-700">{postName}</span>
                                                    </>
                                                ) : null}
                                            </p>
                                            <p className="text-xs text-gray-500 mt-1">
                                                {notification.created_at
                                                    ? formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })
                                                    : ''}
                                            </p>
                                        </div>

                                        {postImage && (
                                            <img
                                                src={postImage}
                                                alt=""
                                                className="w-12 h-12 rounded-lg object-cover shrink-0 hidden sm:block"
                                            />
                                        )}

                                        {!notification.is_read && (
                                            <span className="mt-1.5 w-2.5 h-2.5 rounded-full bg-orange-500 shrink-0" aria-label="Unread" />
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        <Pagination
                            page={page}
                            totalPages={totalPages}
                            onPageChange={setPage}
                            color="orange"
                        />
                    </>
                )}
            </div>
        </div>
    );
};

export default Notifications;
