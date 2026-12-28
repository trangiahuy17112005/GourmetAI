import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import {
    Bell,
    CheckCheck,
    Heart,
    MessageCircle,
    Reply,
    UserCheck,
    UserPlus
} from 'lucide-react';
import toast from 'react-hot-toast';
import communityApi, { notifyBellRefresh, subscribeCommunitySync } from '../../services/communityService';
import { getSocket } from '../../services/socket';

const TYPE_META = {
    post_like: { icon: Heart, color: 'text-red-500 bg-red-50', action: 'liked your post' },
    post_comment: { icon: MessageCircle, color: 'text-blue-500 bg-blue-50', action: 'commented on your post' },
    comment_reply: { icon: Reply, color: 'text-purple-500 bg-purple-50', action: 'replied to your comment' },
    connection_request: { icon: UserPlus, color: 'text-orange-500 bg-orange-50', action: 'sent you a connection request' },
    connection_accepted: { icon: UserCheck, color: 'text-green-600 bg-green-50', action: 'accepted your connection request' },
    message: { icon: MessageCircle, color: 'text-orange-600 bg-orange-50', action: 'sent you a message' }
};

const FILTER_TABS = [
    { id: 'all', label: 'All' },
    { id: 'unread', label: 'Unread' }
];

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

const NotificationBell = ({ align = 'right' }) => {
    const navigate = useNavigate();
    const [count, setCount] = useState(0);
    const [open, setOpen] = useState(false);
    const [tab, setTab] = useState('all');
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [markingAll, setMarkingAll] = useState(false);
    const containerRef = useRef(null);

    const fetchCount = useCallback(async () => {
        try {
            const response = await communityApi.getUnreadCount();
            setCount(Number(response.data?.data?.count) || 0);
        } catch {
            // Badge is non-critical; keep the last known count on failure.
        }
    }, []);

    const fetchPreview = useCallback(async (activeTab) => {
        setLoading(true);
        setError('');
        try {
            const params = { page: 1, limit: 8 };
            if (activeTab === 'unread') params.unread = true;
            const response = await communityApi.getNotifications(params);
            const data = response.data?.data || {};
            setNotifications(data.notifications || []);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to load notifications');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const initialTimer = window.setTimeout(fetchCount, 0);

        const handleRefresh = () => fetchCount();
        const handleFocus = () => fetchCount();
        const socket = getSocket();
        const handleNotification = () => {
            fetchCount();
            if (open) fetchPreview(tab);
        };
        const unsubscribeSync = subscribeCommunitySync((type) => {
            if (type === 'notifications:refresh') fetchCount();
        });
        window.addEventListener('notifications:refresh', handleRefresh);
        window.addEventListener('focus', handleFocus);
        socket.on('notification:new', handleNotification);
        const timer = window.setInterval(fetchCount, 60000);

        return () => {
            window.clearTimeout(initialTimer);
            window.removeEventListener('notifications:refresh', handleRefresh);
            window.removeEventListener('focus', handleFocus);
            socket.off('notification:new', handleNotification);
            window.clearInterval(timer);
            unsubscribeSync();
        };
    }, [fetchCount, fetchPreview, open, tab]);

    useEffect(() => {
        if (!open) return undefined;
        let cancelled = false;
        setLoading(true);
        setError('');
        const load = async () => {
            try {
                const params = { page: 1, limit: 8 };
                if (tab === 'unread') params.unread = true;
                const response = await communityApi.getNotifications(params);
                if (cancelled) return;
                const data = response.data?.data || {};
                setNotifications(data.notifications || []);
            } catch (err) {
                if (cancelled) return;
                setError(err.response?.data?.message || 'Failed to load notifications');
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        load();
        return () => {
            cancelled = true;
        };
    }, [open, tab]);

    useEffect(() => {
        if (!open) return undefined;
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setOpen(false);
            }
        };
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open]);

    const handleOpenNotification = async (notification) => {
        if (!notification.is_read) {
            try {
                await communityApi.markNotificationRead(notification.id);
                setNotifications((prev) => prev.map((item) => (
                    item.id === notification.id ? { ...item, is_read: true } : item
                )));
                setCount((prev) => Math.max(0, prev - 1));
                notifyBellRefresh();
            } catch {
                // Still allow navigation if marking read fails.
            }
        }
        setOpen(false);
        navigate(getTarget(notification));
    };

    const handleMarkAllRead = async () => {
        if (markingAll) return;
        setMarkingAll(true);
        try {
            await communityApi.markAllNotificationsRead();
            if (tab === 'unread') {
                setNotifications([]);
            } else {
                setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));
            }
            setCount(0);
            notifyBellRefresh();
            toast.success('All notifications marked as read');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to mark notifications as read');
        } finally {
            setMarkingAll(false);
        }
    };

    const hasUnread = count > 0 || notifications.some((item) => !item.is_read);

    return (
        <div className="relative" ref={containerRef}>
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl text-gray-600 transition-colors hover:bg-orange-50 hover:text-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                aria-label={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}
                aria-haspopup="true"
                aria-expanded={open}
                title="Notifications"
            >
                <Bell className="w-5 h-5" />
                {count > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-bold flex items-center justify-center">
                        {count > 99 ? '99+' : count}
                    </span>
                )}
            </button>

            {open && (
                <div
                    className={`absolute top-full z-50 mt-2 w-[360px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl ${
                        align === 'left' ? 'left-0' : 'right-0'
                    }`}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-3">
                        <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
                        <button
                            type="button"
                            onClick={handleMarkAllRead}
                            disabled={markingAll || !hasUnread}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-orange-600 transition-colors hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <CheckCheck className="h-3.5 w-3.5" />
                            {markingAll ? 'Marking...' : 'Mark all as read'}
                        </button>
                    </div>

                    {/* Filter tabs */}
                    <div className="flex gap-1 border-b border-gray-100 px-3 py-2">
                        {FILTER_TABS.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => setTab(item.id)}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    tab === item.id
                                        ? 'bg-orange-100 text-orange-700'
                                        : 'text-gray-600 hover:bg-gray-100'
                                }`}
                            >
                                {item.label}
                                {item.id === 'unread' && count > 0 && (
                                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-white">
                                        {count > 99 ? '99+' : count}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>

                    {/* List */}
                    <div className="max-h-[360px] overflow-y-auto">
                        {loading ? (
                            <div className="flex items-center justify-center px-4 py-10">
                                <div className="h-6 w-6 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
                            </div>
                        ) : error ? (
                            <div className="px-4 py-8 text-center">
                                <p className="text-sm text-red-600">{error}</p>
                                <button
                                    type="button"
                                    onClick={() => fetchPreview(tab)}
                                    className="mt-3 rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-600"
                                >
                                    Retry
                                </button>
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="px-4 py-10 text-center">
                                <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-orange-50 text-orange-500">
                                    <Bell className="h-5 w-5" />
                                </div>
                                <p className="text-sm font-medium text-gray-900">
                                    {tab === 'unread' ? 'No unread notifications' : 'No notifications yet'}
                                </p>
                                <p className="mt-1 text-xs text-gray-500">
                                    {tab === 'unread'
                                        ? 'You are all caught up!'
                                        : 'New activity will appear here.'}
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-gray-100">
                                {notifications.map((notification) => {
                                    const meta = TYPE_META[notification.type] || {
                                        icon: Bell,
                                        color: 'text-gray-500 bg-gray-100',
                                        action: 'sent you an update'
                                    };
                                    const Icon = meta.icon;
                                    const actor = notification.actor || {};
                                    const initial = (actor.name || 'U').charAt(0).toUpperCase();
                                    const postName = notification.post_preview?.name;

                                    return (
                                        <button
                                            key={notification.id}
                                            type="button"
                                            onClick={() => handleOpenNotification(notification)}
                                            className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-orange-50/60 ${
                                                notification.is_read ? 'bg-white' : 'bg-orange-50/40'
                                            }`}
                                        >
                                            <div className="relative shrink-0">
                                                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-100 text-sm font-semibold text-orange-700">
                                                    {initial}
                                                </div>
                                                <span className={`absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white ${meta.color}`}>
                                                    <Icon className="h-2.5 w-2.5" />
                                                </span>
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm leading-snug text-gray-800">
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
                                                <p className="mt-1 text-xs text-gray-500">
                                                    {notification.created_at
                                                        ? formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })
                                                        : ''}
                                                </p>
                                            </div>

                                            {!notification.is_read && (
                                                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-orange-500" aria-label="Unread" />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <button
                        type="button"
                        onClick={() => {
                            setOpen(false);
                            navigate('/notifications');
                        }}
                        className="w-full border-t border-gray-100 px-4 py-3 text-center text-sm font-semibold text-orange-600 transition-colors hover:bg-orange-50"
                    >
                        View all notifications
                    </button>
                </div>
            )}
        </div>
    );
};

export default NotificationBell;
