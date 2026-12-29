import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { SectionHeader } from './DashboardUi';
import {
    FOCUS_RING,
    PANEL,
    formatRelative,
    getConversationTarget,
    getInitials,
    toNumber
} from './dashboardUtils';

const PREVIEW_LIMIT = 3;

const MessagesPreview = ({ conversations, unreadMessages, currentUserId }) => (
    <section
        className={`${PANEL} order-7 xl:order-none`}
        aria-labelledby="messages-preview-heading"
    >
        <SectionHeader
            headingId="messages-preview-heading"
            icon={MessageCircle}
            accent="orange"
            title="Messages"
            subtitle={
                unreadMessages > 0
                    ? `${unreadMessages} unread message${unreadMessages === 1 ? '' : 's'}`
                    : 'You are all caught up'
            }
            to="/community/messages"
            linkLabel="Open messages"
        />

        {conversations.length > 0 ? (
            <ul className="space-y-0.5">
                {conversations.slice(0, PREVIEW_LIMIT).map((conversation) => {
                    const other = conversation.other_user || {};
                    const unread = toNumber(conversation.unread_count);
                    const lastMessage = conversation.last_message;
                    const preview = lastMessage?.body
                        ? `${lastMessage.sender_id === currentUserId ? 'You: ' : ''}${lastMessage.body}`
                        : conversation.is_connected
                          ? 'Connected — say hello'
                          : 'Start a conversation';
                    const timeSource =
                        lastMessage?.created_at ||
                        conversation.last_message_at ||
                        conversation.created_at;

                    return (
                        <li key={other.id || conversation.id}>
                            <Link
                                to={getConversationTarget(conversation)}
                                className={`flex items-center gap-2.5 rounded-2xl p-2.5 transition hover:bg-orange-50/60 sm:gap-3 ${FOCUS_RING}`}
                            >
                                <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-500 text-xs font-bold text-white">
                                    {getInitials(other.name)}
                                    {other.is_online && (
                                        <span
                                            className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500"
                                            aria-label="Online"
                                        />
                                    )}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="flex items-center justify-between gap-2">
                                        <span className="truncate text-sm font-semibold text-slate-900">
                                            {other.name || 'Cook'}
                                        </span>
                                        <span className="shrink-0 text-[10px] text-slate-400">
                                            {formatRelative(timeSource)}
                                        </span>
                                    </span>
                                    <span className="mt-0.5 flex items-center justify-between gap-2">
                                        <span
                                            className={`truncate text-xs ${
                                                unread > 0
                                                    ? 'font-semibold text-slate-800'
                                                    : 'text-slate-500'
                                            }`}
                                        >
                                            {preview}
                                        </span>
                                        {unread > 0 && (
                                            <span className="shrink-0 rounded-full bg-orange-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                                {unread > 99 ? '99+' : unread}
                                            </span>
                                        )}
                                    </span>
                                </span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        ) : (
            <div className="rounded-2xl border border-dashed border-orange-200 bg-[#FFFBF5]/70 p-4 text-center">
                <p className="text-xs leading-relaxed text-slate-500">
                    No conversations yet. Connect with other cooks to start chatting.
                </p>
                <Link
                    to="/community"
                    className={`mt-3 inline-flex items-center gap-1.5 rounded text-xs font-semibold text-orange-700 transition hover:text-orange-800 ${FOCUS_RING}`}
                >
                    Find cooks
                </Link>
            </div>
        )}
    </section>
);

export default MessagesPreview;
