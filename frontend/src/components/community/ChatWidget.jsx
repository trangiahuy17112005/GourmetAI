import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CheckCheck, MessageCircle, Search, Send, X, Users } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { format, formatDistanceToNow, isYesterday } from 'date-fns';
import toast from 'react-hot-toast';
import communityApi, { notifyBellRefresh, notifyMessagesRefresh } from '../../services/communityService';
import { disconnectSocket, getSocket } from '../../services/socket';
import { useAuth } from '../../context/auth-context';

const getInitials = (name = '') => name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'C';

const formatChatTime = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    if (isYesterday(date)) return 'Yesterday';
    return formatDistanceToNow(date, { addSuffix: false })
        .replace(/^about /, '')
        .replace(/^less than a minute$/, '<1m')
        .replace(/(\d+)\s+seconds?/, '$1s')
        .replace(/(\d+)\s+minutes?/, '$1m')
        .replace(/(\d+)\s+hours?/, '$1h')
        .replace(/(\d+)\s+days?/, '$1d')
        .replace(/(\d+)\s+months?/, '$1mo')
        .replace(/(\d+)\s+years?/, '$1y');
};

const ChatWidget = ({ initialUserId = null, initialConversationId = null, fullPage = false }) => {
    const { isAuthenticated, user } = useAuth();
    const location = useLocation();
    const isEnabled = isAuthenticated && (fullPage || location.pathname !== '/community/messages');
    const [open, setOpen] = useState(fullPage || Boolean(initialUserId));
    const [conversations, setConversations] = useState([]);
    const [activeId, setActiveId] = useState(initialConversationId);
    const [activeUserId, setActiveUserId] = useState(initialUserId);
    const [messages, setMessages] = useState([]);
    const [draft, setDraft] = useState('');
    const [typingUser, setTypingUser] = useState(null);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');
    const bottomRef = useRef(null);
    const typingTimer = useRef(null);
    const typingActiveRef = useRef(false);
    const initialSelectionRef = useRef(null);
    const openRef = useRef(open);
    const activeIdRef = useRef(activeId);
    const previousOpenRef = useRef(open);

    openRef.current = open;
    activeIdRef.current = activeId;

    const canMarkAsRead = useCallback((conversationId) => (
        openRef.current === true
        && activeIdRef.current === conversationId
        && document.visibilityState === 'visible'
    ), []);

    const loadConversations = useCallback(async ({ silent = false } = {}) => {
        if (!silent) setLoading(true);
        try {
            const response = await communityApi.getConversations();
            setConversations(response.data?.data?.conversations || []);
        } catch (err) {
            if (!silent) toast.error(err.response?.data?.message || 'Failed to load conversations');
        } finally {
            if (!silent) setLoading(false);
        }
    }, []);

    const markAsRead = useCallback(async (conversationId) => {
        if (!canMarkAsRead(conversationId)) return false;
        await communityApi.markMessagesRead(conversationId);
        notifyBellRefresh();
        notifyMessagesRefresh();
        await loadConversations({ silent: true });
        return true;
    }, [canMarkAsRead, loadConversations]);

    const loadMessages = useCallback(async (conversationId, { silent = false } = {}) => {
        if (!conversationId) return;
        try {
            const response = await communityApi.getMessages(conversationId);
            if (activeIdRef.current !== conversationId) return;
            setMessages(response.data?.data?.messages || []);
            if (canMarkAsRead(conversationId)) {
                await markAsRead(conversationId);
            }
        } catch (err) {
            if (!silent && err.response?.status !== 404) {
                toast.error(err.response?.data?.message || 'Failed to load messages');
            }
        }
    }, [canMarkAsRead, markAsRead]);

    const refreshOpenConversation = useCallback(() => {
        if (!isEnabled || !openRef.current || document.visibilityState !== 'visible') return;

        loadConversations({ silent: true });
        const conversationId = activeIdRef.current;
        if (!conversationId || !canMarkAsRead(conversationId)) return;

        markAsRead(conversationId).catch((err) => {
            toast.error(err.response?.data?.message || 'Failed to mark messages read');
        });
    }, [canMarkAsRead, isEnabled, loadConversations, markAsRead]);

    const stopTyping = useCallback((conversationId) => {
        window.clearTimeout(typingTimer.current);
        if (!conversationId || !typingActiveRef.current) return;
        getSocket().emit('typing:stop', { conversationId });
        typingActiveRef.current = false;
    }, []);

    const activeConversation = conversations.find((item) => item.other_user?.id === activeUserId);
    const unreadMessageCount = useMemo(() => conversations.reduce(
        (total, conversation) => total + (Number(conversation.unread_count) || 0),
        0
    ), [conversations]);
    const filteredConversations = useMemo(() => {
        const query = search.trim().toLocaleLowerCase();
        if (!query) return conversations;
        return conversations.filter((conversation) => (
            conversation.other_user?.name?.toLocaleLowerCase().includes(query)
            || conversation.last_message?.body?.toLocaleLowerCase().includes(query)
        ));
    }, [conversations, search]);

    useEffect(() => {
        if (!isAuthenticated) {
            setConversations([]);
            setMessages([]);
            disconnectSocket();
            return undefined;
        }
        if (!isEnabled) return undefined;

        loadConversations();
        const timer = window.setInterval(() => loadConversations({ silent: true }), 30000);
        return () => window.clearInterval(timer);
    }, [isAuthenticated, isEnabled, loadConversations]);

    useEffect(() => {
        if (isEnabled && activeId) loadMessages(activeId);
    }, [activeId, isEnabled, loadMessages]);

    useEffect(() => {
        const justOpened = open && !previousOpenRef.current;
        previousOpenRef.current = open;
        if (isEnabled && justOpened) refreshOpenConversation();
    }, [isEnabled, open, refreshOpenConversation]);

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') refreshOpenConversation();
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, [refreshOpenConversation]);

    useEffect(() => {
        if (!isEnabled || !activeId) return undefined;
        const socket = getSocket();
        const timer = window.setInterval(() => {
            if (!socket.connected) loadMessages(activeId, { silent: true });
        }, 30000);
        return () => window.clearInterval(timer);
    }, [activeId, isEnabled, loadMessages]);

    useEffect(() => {
        if (!isEnabled || !initialConversationId) return;
        if (initialSelectionRef.current === initialConversationId) return;
        const initialConversation = conversations.find((item) => item.id === initialConversationId);
        if (!initialConversation) return;
        initialSelectionRef.current = initialConversationId;
        setActiveUserId(initialConversation.other_user?.id || null);
        getSocket().emit('conversation:join', { conversationId: initialConversation.id });
    }, [conversations, initialConversationId, isEnabled]);

    useEffect(() => {
        if (!isEnabled) return undefined;

        const socket = getSocket();
        const onConnect = () => {
            loadConversations({ silent: true });
            if (activeId) {
                socket.emit('conversation:join', { conversationId: activeId });
                loadMessages(activeId, { silent: true });
            }
        };
        const onDisconnect = () => {
            window.clearTimeout(typingTimer.current);
            typingActiveRef.current = false;
            setTypingUser(null);
        };
        const onNew = (message) => {
            const peerId = message.sender_id === user?.id
                ? message.recipient_id
                : message.sender_id;
            const belongsToActiveChat = message.conversation_id === activeId
                || (!activeId && peerId === activeUserId);
            if (belongsToActiveChat) {
                if (!activeId) {
                    activeIdRef.current = message.conversation_id;
                    setActiveId(message.conversation_id);
                }
                setMessages((current) => [...current.filter((item) => item.id !== message.id), message]);
                if (message.sender_id !== user?.id && canMarkAsRead(message.conversation_id)) {
                    markAsRead(message.conversation_id)
                        .catch((err) => {
                            toast.error(err.response?.data?.message || 'Failed to mark messages read');
                        });
                }
            }
            loadConversations({ silent: true });
        };
        const onRead = ({ conversationId, messageIds }) => {
            if (conversationId !== activeId) return;
            const readIds = new Set(messageIds || []);
            setMessages((current) => current.map((message) => (
                readIds.has(message.id) ? { ...message, read_at: new Date().toISOString() } : message
            )));
        };
        const onTypingStart = ({ conversationId, userId }) => {
            if (conversationId === activeId) setTypingUser(userId);
        };
        const onTypingStop = ({ conversationId }) => {
            if (conversationId === activeId) setTypingUser(null);
        };
        socket.on('connect', onConnect);
        socket.on('disconnect', onDisconnect);
        socket.on('message:new', onNew);
        socket.on('message:read', onRead);
        socket.on('typing:start', onTypingStart);
        socket.on('typing:stop', onTypingStop);
        return () => {
            socket.off('connect', onConnect);
            socket.off('disconnect', onDisconnect);
            socket.off('message:new', onNew);
            socket.off('message:read', onRead);
            socket.off('typing:start', onTypingStart);
            socket.off('typing:stop', onTypingStop);
        };
    }, [activeId, activeUserId, canMarkAsRead, isEnabled, loadConversations, loadMessages, markAsRead, user?.id]);

    useEffect(() => () => {
        window.clearTimeout(typingTimer.current);
        const conversationId = activeIdRef.current;
        if (conversationId && typingActiveRef.current) {
            getSocket().emit('typing:stop', { conversationId });
        }
    }, []);

    useEffect(() => {
        if (!isEnabled) {
            stopTyping(activeIdRef.current);
            setTypingUser(null);
        }
    }, [isEnabled, stopTyping]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const selectConversation = (conversation) => {
        const nextUserId = conversation.other_user?.id || null;
        const sameConversation = conversation.id === activeId && nextUserId === activeUserId;
        if (!sameConversation) {
            stopTyping(activeId);
            setTypingUser(null);
        }
        activeIdRef.current = conversation.id || null;
        setActiveId(conversation.id);
        setActiveUserId(nextUserId);
        if (sameConversation) {
            if (conversation.id) loadMessages(conversation.id);
            return;
        }
        setMessages([]);
        if (conversation.id) {
            getSocket().emit('conversation:join', { conversationId: conversation.id });
        }
    };

    const backToConversations = () => {
        stopTyping(activeId);
        setTypingUser(null);
        activeIdRef.current = null;
        setActiveId(null);
        setActiveUserId(null);
        setMessages([]);
    };

    const send = async (event) => {
        event?.preventDefault();
        const body = draft.trim();
        if (!body) return;
        const targetUserId = activeUserId || conversations.find((item) => item.id === activeId)?.other_user?.id;
        if (!targetUserId) return;
        stopTyping(activeId);
        setDraft('');
        try {
            const response = await communityApi.sendMessage(targetUserId, body);
            const conversationId = response.data?.data?.conversation?.id;
            const sentMessage = response.data?.data?.message;
            if (conversationId) {
                activeIdRef.current = conversationId;
                setActiveId(conversationId);
                getSocket().emit('conversation:join', { conversationId });
                if (sentMessage) {
                    setMessages((current) => [...current.filter((item) => item.id !== sentMessage.id), sentMessage]);
                } else {
                    await loadMessages(conversationId);
                }
            }
            await loadConversations({ silent: true });
        } catch (err) {
            setDraft(body);
            toast.error(err.response?.data?.message || 'Failed to send message');
        }
    };

    const handleDraft = (value) => {
        setDraft(value);
        if (!activeId) return;
        const socket = getSocket();
        if (!value.trim()) {
            stopTyping(activeId);
            return;
        }
        if (!typingActiveRef.current) {
            socket.emit('typing:start', { conversationId: activeId });
            typingActiveRef.current = true;
        }
        window.clearTimeout(typingTimer.current);
        typingTimer.current = window.setTimeout(() => {
            stopTyping(activeId);
        }, 2000);
    };

    if (!isEnabled) return null;

    if (!open && !fullPage) {
        return (
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-orange-500 text-white shadow-xl transition hover:bg-orange-600"
                aria-label={unreadMessageCount > 0
                    ? `Open messages, ${unreadMessageCount} unread`
                    : 'Open messages'}
            >
                <MessageCircle className="h-6 w-6" />
                {unreadMessageCount > 0 && (
                    <span
                        aria-hidden="true"
                        className="absolute -right-1 -top-1 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white ring-2 ring-white"
                    >
                        {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
                    </span>
                )}
            </button>
        );
    }

    return (
        <div className={fullPage
            ? 'flex h-[calc(100vh-12rem)] min-h-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm'
            : 'fixed bottom-5 right-5 z-50 flex h-[560px] w-[440px] max-h-[calc(100vh-2rem)] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl'}
        >
            <aside className={`${
                activeUserId ? 'hidden md:flex' : 'flex w-full'
            } ${
                fullPage ? 'md:w-72' : 'md:w-44'
            } shrink-0 flex-col md:border-r border-gray-200 bg-gray-50`}>
                <div className="flex h-14 shrink-0 items-center justify-between border-b border-gray-200 px-4">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-gray-900">
                        <Users className="h-4 w-4 text-orange-500" /> Chats
                    </span>
                    {!fullPage && (
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="text-gray-400 hover:text-gray-700 md:hidden"
                            aria-label="Close"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>
                <label className="relative block border-b border-gray-200 p-3">
                    <Search className="pointer-events-none absolute left-6 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search chats"
                        aria-label="Search conversations"
                        className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-3 text-xs text-gray-800 outline-none transition focus:border-orange-300 focus:ring-2 focus:ring-orange-100"
                    />
                </label>
                <div className="min-h-0 flex-1 overflow-y-auto p-2">
                    {loading ? (
                        <div className="mx-2 mt-3 h-12 animate-pulse rounded-xl bg-gray-200" />
                    ) : filteredConversations.length === 0 ? (
                        <div className="px-3 py-8 text-center">
                            <Users className="mx-auto h-6 w-6 text-gray-300" />
                            <p className="mt-2 text-xs font-medium text-gray-600">
                                {search ? 'No matching conversations' : 'No connections yet'}
                            </p>
                            {!search && (
                                <p className="mt-1 text-xs leading-5 text-gray-400">
                                    Connect with a cook to start chatting.
                                </p>
                            )}
                        </div>
                    ) : filteredConversations.map((conversation) => (
                        <button
                            key={conversation.id || conversation.other_user?.id}
                            type="button"
                            onClick={() => selectConversation(conversation)}
                            className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors ${
                                (conversation.id && activeId === conversation.id) || activeUserId === conversation.other_user?.id
                                    ? 'bg-orange-50 text-orange-900 ring-1 ring-orange-100'
                                    : 'text-gray-700 hover:bg-white'
                            }`}
                        >
                            <div className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-visible rounded-full bg-orange-100 text-sm font-semibold text-orange-700 ring-1 ring-orange-200/70">
                                {conversation.other_user?.avatar_url
                                    ? <img src={conversation.other_user.avatar_url} alt="" className="h-full w-full rounded-full object-cover" />
                                    : getInitials(conversation.other_user?.name)}
                                <span
                                    className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-white ${
                                        conversation.other_user?.is_online ? 'bg-emerald-500' : 'bg-gray-300'
                                    }`}
                                    role="img"
                                    aria-label={conversation.other_user?.is_online ? 'Online' : 'Offline'}
                                    title={conversation.other_user?.is_online ? 'Online' : 'Offline'}
                                />
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="truncate text-sm font-semibold">{conversation.other_user?.name || 'Cook'}</span>
                                    <span className="shrink-0 text-[10px] text-gray-400">
                                        {formatChatTime(conversation.last_message?.created_at || conversation.created_at)}
                                    </span>
                                </div>
                                <div className="mt-1 flex min-w-0 items-center justify-between gap-2">
                                    <span className="truncate text-xs text-gray-500">
                                        {conversation.last_message
                                            ? `${conversation.last_message.sender_id === user?.id ? 'You: ' : ''}${conversation.last_message.body}`
                                            : 'Start a conversation'}
                                    </span>
                                    {conversation.unread_count > 0 && (
                                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-orange-500 px-1.5 text-[10px] font-bold text-white">
                                            {conversation.unread_count > 99 ? '99+' : conversation.unread_count}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            </aside>

            <section className={`${!activeUserId ? 'hidden md:flex' : 'flex'} min-h-0 min-w-0 flex-1 flex-col`}>
                <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-gray-200 px-4 sm:px-5">
                    <div className="flex min-w-0 items-center gap-3">
                        {activeUserId && (
                            <button
                                type="button"
                                onClick={backToConversations}
                                aria-label="Back to conversations"
                                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-gray-500 hover:bg-gray-100 md:hidden"
                            >
                                <ArrowLeft className="h-5 w-5" />
                            </button>
                        )}
                        {activeUserId ? (
                            <>
                                <div className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-visible rounded-full bg-orange-100 text-sm font-semibold text-orange-700 ring-1 ring-orange-200/70">
                                    {activeConversation?.other_user?.avatar_url
                                        ? <img src={activeConversation.other_user.avatar_url} alt="" className="h-full w-full rounded-full object-cover" />
                                        : getInitials(activeConversation?.other_user?.name)}
                                    <span
                                        className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-white ${
                                            activeConversation?.other_user?.is_online ? 'bg-emerald-500' : 'bg-gray-300'
                                        }`}
                                        role="img"
                                        aria-label={activeConversation?.other_user?.is_online ? 'Online' : 'Offline'}
                                        title={activeConversation?.other_user?.is_online ? 'Online' : 'Offline'}
                                    />
                                </div>
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-gray-900">
                                        {activeConversation?.other_user?.name || 'Cook'}
                                    </p>
                                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-500">
                                        <span className={`h-1.5 w-1.5 rounded-full ${activeConversation?.other_user?.is_online ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                                        {activeConversation?.other_user?.is_online ? 'Online' : 'Offline'}
                                        <span aria-hidden="true">·</span>
                                        {activeConversation?.is_connected ? 'Connected' : 'Conversation'}
                                    </p>
                                </div>
                            </>
                        ) : (
                            <span className="text-sm font-semibold text-gray-900">Messages</span>
                        )}
                    </div>
                    {!fullPage && (
                        <button type="button" onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-700" aria-label="Close">
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto bg-[linear-gradient(to_bottom,#fff,#fff7ed)] px-4 py-5 sm:px-6">
                    {!activeUserId ? (
                        <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
                                <MessageCircle className="h-8 w-8" />
                            </div>
                            <h2 className="mt-4 text-lg font-semibold text-gray-900">Your cooking conversations</h2>
                            <p className="mt-1 max-w-xs text-sm leading-6 text-gray-500">
                                Choose a connection to view messages or start a new conversation.
                            </p>
                        </div>
                    ) : messages.length === 0 ? (
                        <div className="flex h-full flex-col items-center justify-center text-center">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-orange-500 shadow-sm ring-1 ring-orange-100">
                                <MessageCircle className="h-5 w-5" />
                            </div>
                            <p className="mt-3 text-sm font-medium text-gray-700">Start a conversation</p>
                            <p className="mt-1 text-xs text-gray-500">Say hello to {activeConversation?.other_user?.name || 'this cook'}.</p>
                        </div>
                    ) : (
                        <div className="mx-auto flex max-w-3xl flex-col gap-3">
                            {messages.map((message, index) => {
                                const isMine = message.sender_id === user?.id;
                                const isLastOwnMessage = isMine
                                    && !messages.slice(index + 1).some((nextMessage) => nextMessage.sender_id === user?.id);
                                return (
                                    <div key={message.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`flex max-w-[85%] flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                                            <div className={`min-w-[2.25rem] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-5 shadow-sm ${
                                                isMine
                                                    ? 'rounded-br-md bg-orange-600 text-white'
                                                    : 'rounded-bl-md border border-gray-100 bg-white text-gray-800'
                                            }`}>
                                                {message.deleted_at ? 'Message deleted' : message.body}
                                            </div>
                                            <div className="mt-1 flex items-center gap-1.5 px-1 text-[10px] text-gray-400">
                                                <time dateTime={message.created_at}>
                                                    {message.created_at ? format(new Date(message.created_at), 'h:mm a') : ''}
                                                </time>
                                                {isLastOwnMessage && (
                                                    <span className="inline-flex items-center gap-0.5">
                                                        <CheckCheck className={`h-3 w-3 ${message.read_at ? 'text-orange-500' : ''}`} />
                                                        {message.read_at ? 'Read' : 'Sent'}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                            {typingUser && (
                                <p className="text-xs text-gray-500" aria-live="polite">
                                    {activeConversation?.other_user?.name || 'Cook'} is typing…
                                </p>
                            )}
                            <div ref={bottomRef} />
                        </div>
                    )}
                </div>
                <form onSubmit={send} className="flex shrink-0 items-end gap-2 border-t border-gray-200 bg-white p-3 sm:p-4">
                    <textarea
                        value={draft}
                        onChange={(event) => handleDraft(event.target.value)}
                        placeholder="Write a message..."
                        onKeyDown={(event) => {
                            if (event.key === 'Enter' && !event.shiftKey) {
                                event.preventDefault();
                                send(event);
                            }
                        }}
                        rows={1}
                        disabled={!activeUserId}
                        className="max-h-28 min-w-0 flex-1 resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm leading-5 text-gray-900 outline-none transition focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100 disabled:cursor-not-allowed disabled:bg-gray-100"
                        maxLength={2000}
                    />
                    <button
                        type="submit"
                        disabled={!draft.trim() || !activeUserId}
                        aria-label="Send message"
                        title="Send (Enter)"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white shadow-sm transition-colors hover:bg-orange-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-white"
                    >
                        <Send className="h-4 w-4" />
                    </button>
                </form>
            </section>
        </div>
    );
};

export default ChatWidget;
