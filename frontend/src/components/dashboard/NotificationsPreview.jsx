import { Link } from 'react-router-dom';
import {
    BellRing,
    Check,
    CheckCheck,
    Loader2,
    UserPlus,
    X
} from 'lucide-react';
import { SectionHeader } from './DashboardUi';
import {
    DEFAULT_NOTIFICATION_META,
    FOCUS_RING,
    NOTIFICATION_META,
    PANEL,
    formatRelative,
    getInitials
} from './dashboardUtils';

const REQUEST_PREVIEW_LIMIT = 2;
const NOTIFICATION_PREVIEW_LIMIT = 5;

const NotificationsPreview = ({
    notifications,
    unreadCount,
    incomingRequests,
    incomingTotal,
    markingAllRead,
    respondingRequestId,
    onMarkAllRead,
    onNotificationClick,
    onRespondRequest
}) => {
    const hasRequests = incomingRequests.length > 0;
    const hasNotifications = notifications.length > 0;

    return (
        <section
            className={`${PANEL} order-8 xl:order-none`}
            aria-labelledby="notifications-preview-heading"
        >
            <SectionHeader
                headingId="notifications-preview-heading"
                icon={BellRing}
                accent="amber"
                title="Notifications"
                subtitle={
                    unreadCount > 0
                        ? `${unreadCount} unread update${unreadCount === 1 ? '' : 's'}`
                        : 'You are all caught up'
                }
                to="/notifications"
                linkLabel="View all"
            />

            {hasRequests && (
                <div className="mb-3.5 rounded-2xl border border-orange-100 bg-orange-50/60 p-2.5 sm:p-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-orange-700">
                        <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Connection requests
                        {incomingTotal > 0 ? ` (${incomingTotal})` : ''}
                    </p>
                    <ul className="mt-2 space-y-2">
                        {incomingRequests.slice(0, REQUEST_PREVIEW_LIMIT).map((request) => {
                            const requester = request.user || {};
                            const busy = respondingRequestId === request.connection_id;
                            const disabled = Boolean(respondingRequestId);
                            const requesterName = requester.name || 'this cook';

                            return (
                                <li
                                    key={request.connection_id}
                                    className="flex items-center gap-2 rounded-xl bg-white p-2 ring-1 ring-orange-100"
                                >
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-500 text-[11px] font-bold text-white">
                                        {getInitials(requester.name)}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-xs font-semibold text-slate-900">
                                            {requester.name || 'A cook'}
                                        </p>
                                        <p className="truncate text-[11px] text-slate-500">
                                            {request.note || 'wants to connect with you'}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => onRespondRequest(request, 'accepted')}
                                        disabled={disabled}
                                        aria-label={`Accept connection request from ${requesterName}`}
                                        title="Accept"
                                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING}`}
                                    >
                                        {busy ? (
                                            <Loader2
                                                className="h-3.5 w-3.5 animate-spin"
                                                aria-hidden="true"
                                            />
                                        ) : (
                                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onRespondRequest(request, 'rejected')}
                                        disabled={disabled}
                                        aria-label={`Decline connection request from ${requesterName}`}
                                        title="Decline"
                                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-orange-200 bg-white text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING}`}
                                    >
                                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}

            {unreadCount > 0 && (
                <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-orange-700">
                        {unreadCount} unread
                    </span>
                    <button
                        type="button"
                        onClick={onMarkAllRead}
                        disabled={markingAllRead}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-orange-50 hover:text-orange-700 disabled:opacity-50 ${FOCUS_RING}`}
                    >
                        {markingAllRead ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        Mark all read
                    </button>
                </div>
            )}

            {hasNotifications ? (
                <ul className="space-y-0.5">
                    {notifications.slice(0, NOTIFICATION_PREVIEW_LIMIT).map((notification) => {
                        const meta =
                            NOTIFICATION_META[notification.type] || DEFAULT_NOTIFICATION_META;
                        const Icon = meta.icon;

                        return (
                            <li key={notification.id}>
                                <button
                                    type="button"
                                    onClick={() => onNotificationClick(notification)}
                                    className={`flex w-full items-start gap-2.5 rounded-2xl p-2.5 text-left transition hover:bg-orange-50/60 sm:gap-3 ${
                                        !notification.is_read ? 'bg-orange-50/40' : ''
                                    } ${FOCUS_RING}`}
                                >
                                    <span
                                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${meta.color}`}
                                    >
                                        <Icon className="h-4 w-4" aria-hidden="true" />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block text-xs leading-relaxed text-slate-700 sm:text-sm">
                                            <strong className="font-semibold text-slate-900">
                                                {notification.actor?.name || 'Someone'}
                                            </strong>{' '}
                                            {meta.action}
                                        </span>
                                        {notification.post_preview?.name && (
                                            <span className="mt-0.5 block truncate text-[11px] text-slate-500 sm:text-xs">
                                                {notification.post_preview.name}
                                            </span>
                                        )}
                                        <span className="mt-0.5 block text-[10px] text-slate-400 sm:text-[11px]">
                                            {formatRelative(notification.created_at)}
                                        </span>
                                    </span>
                                    {!notification.is_read && (
                                        <span
                                            className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-orange-500"
                                            aria-label="Unread"
                                        />
                                    )}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            ) : !hasRequests ? (
                <div className="rounded-2xl border border-dashed border-orange-200 bg-[#FFFBF5]/70 p-4 text-center">
                    <p className="text-xs leading-relaxed text-slate-500">
                        No notifications yet. Likes, comments and connection updates will show up
                        here.
                    </p>
                    <Link
                        to="/community"
                        className={`mt-3 inline-flex items-center gap-1.5 rounded text-xs font-semibold text-orange-700 transition hover:text-orange-800 ${FOCUS_RING}`}
                    >
                        Explore community
                    </Link>
                </div>
            ) : null}
        </section>
    );
};

export default NotificationsPreview;
