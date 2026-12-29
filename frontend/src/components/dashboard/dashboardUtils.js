import {
    differenceInCalendarDays,
    formatDistanceToNow,
    startOfDay
} from 'date-fns';
import {
    Bell,
    ChefHat,
    Coffee,
    Heart,
    MessageCircle,
    Moon,
    Reply,
    Sun,
    UserCheck,
    UserPlus
} from 'lucide-react';

export const PANEL =
    'rounded-3xl border border-orange-100 bg-white p-5 shadow-sm shadow-orange-900/5 sm:p-6';

export const FOCUS_RING =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2';

export const ACCENTS = {
    orange: 'bg-orange-50 text-orange-600 ring-orange-100',
    emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    amber: 'bg-amber-50 text-amber-600 ring-amber-100',
    sky: 'bg-sky-50 text-sky-600 ring-sky-100',
    rose: 'bg-rose-50 text-rose-500 ring-rose-100',
    violet: 'bg-violet-50 text-violet-600 ring-violet-100'
};

export const MEAL_TYPE_META = {
    breakfast: {
        label: 'Breakfast',
        icon: Coffee,
        className: 'bg-amber-50 text-amber-700 ring-amber-100'
    },
    lunch: {
        label: 'Lunch',
        icon: Sun,
        className: 'bg-emerald-50 text-emerald-700 ring-emerald-100'
    },
    dinner: {
        label: 'Dinner',
        icon: Moon,
        className: 'bg-orange-50 text-orange-700 ring-orange-100'
    }
};

export const DIFFICULTY_STYLES = {
    easy: 'bg-emerald-100/90 text-emerald-800',
    medium: 'bg-amber-100/90 text-amber-900',
    hard: 'bg-rose-100/90 text-rose-700'
};

export const NOTIFICATION_META = {
    post_like: {
        icon: Heart,
        color: 'bg-rose-50 text-rose-500',
        action: 'liked your post'
    },
    post_comment: {
        icon: MessageCircle,
        color: 'bg-sky-50 text-sky-600',
        action: 'commented on your post'
    },
    comment_reply: {
        icon: Reply,
        color: 'bg-violet-50 text-violet-600',
        action: 'replied to your comment'
    },
    connection_request: {
        icon: UserPlus,
        color: 'bg-orange-50 text-orange-600',
        action: 'sent you a connection request'
    },
    connection_accepted: {
        icon: UserCheck,
        color: 'bg-emerald-50 text-emerald-600',
        action: 'accepted your connection request'
    },
    message: {
        icon: MessageCircle,
        color: 'bg-orange-50 text-orange-600',
        action: 'sent you a message'
    }
};

export const DEFAULT_NOTIFICATION_META = {
    icon: Bell,
    color: 'bg-slate-50 text-slate-600',
    action: 'sent you an update'
};

export const toNumber = (value, fallback = 0) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
};

export const capitalize = (value = '') => {
    const text = String(value);
    return text ? `${text.charAt(0).toUpperCase()}${text.slice(1)}` : '';
};

export const getMealMeta = (mealType) => {
    if (MEAL_TYPE_META[mealType]) return MEAL_TYPE_META[mealType];
    return {
        label: capitalize(mealType) || 'Meal',
        icon: ChefHat,
        className: 'bg-orange-50 text-orange-700 ring-orange-100'
    };
};

export const parseDateOnly = (value) => {
    if (!value) return null;
    if (typeof value === 'string') {
        const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
        if (match) {
            return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
        }
    }
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const getDaysUntil = (value) => {
    const target = parseDateOnly(value);
    if (!target) return null;
    return differenceInCalendarDays(target, startOfDay(new Date()));
};

export const formatRelative = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return formatDistanceToNow(date, { addSuffix: true })
        .replace(/^about /, '')
        .replace(/^less than a minute ago$/, 'just now');
};

export const getInitials = (name = '') => {
    const parts = String(name)
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2);
    if (parts.length === 0) return 'C';
    return parts.map((part) => part.charAt(0).toUpperCase()).join('');
};

export const getConversationTarget = (conversation) => {
    if (conversation?.id) {
        return `/community/messages?conversationId=${encodeURIComponent(conversation.id)}`;
    }
    return '/community/messages';
};

export const getNotificationTarget = (notification) => {
    if (!notification) return '/notifications';
    if (notification.type === 'message') {
        return notification.entity_id
            ? `/community/messages?conversationId=${encodeURIComponent(notification.entity_id)}`
            : '/community/messages';
    }
    if (['post_like', 'post_comment', 'comment_reply'].includes(notification.type)) {
        const postId = notification.post_preview?.id;
        return postId ? `/community/posts/${postId}` : '/community';
    }
    const cookId = notification.actor?.id;
    return cookId ? `/community/cooks/${cookId}` : '/community';
};
