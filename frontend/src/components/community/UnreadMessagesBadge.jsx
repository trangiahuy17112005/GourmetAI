import { useEffect, useState } from 'react';
import communityApi, { subscribeCommunitySync } from '../../services/communityService';
import { getSocket } from '../../services/socket';
import { useAuth } from '../../context/auth-context';

const UnreadMessagesBadge = () => {
    const { isAuthenticated, user } = useAuth();
    const [count, setCount] = useState(0);

    useEffect(() => {
        if (!isAuthenticated) {
            setCount(0);
            return undefined;
        }

        let isActive = true;
        let latestRequest = 0;
        const refreshCount = async () => {
            const requestId = ++latestRequest;
            try {
                const response = await communityApi.getConversations();
                if (!isActive || requestId !== latestRequest) return;
                const conversations = response.data?.data?.conversations || [];
                setCount(conversations.reduce(
                    (total, conversation) => total + (Number(conversation.unread_count) || 0),
                    0
                ));
            } catch (error) {
                if (isActive && requestId === latestRequest) {
                    console.error('Failed to refresh unread message count:', error);
                }
            }
        };
        const socket = getSocket();
        const handleNewMessage = (message) => {
            if (message.sender_id !== user?.id) refreshCount();
        };
        const unsubscribeSync = subscribeCommunitySync((type) => {
            if (type === 'messages:refresh') refreshCount();
        });
        const timer = window.setInterval(refreshCount, 30000);

        socket.on('message:new', handleNewMessage);
        socket.on('message:read', refreshCount);
        window.addEventListener('messages:refresh', refreshCount);
        window.addEventListener('focus', refreshCount);
        refreshCount();

        return () => {
            isActive = false;
            window.clearInterval(timer);
            socket.off('message:new', handleNewMessage);
            socket.off('message:read', refreshCount);
            window.removeEventListener('messages:refresh', refreshCount);
            window.removeEventListener('focus', refreshCount);
            unsubscribeSync();
        };
    }, [isAuthenticated, user?.id]);

    if (count === 0) return null;

    return (
        <span
            aria-label={`${count} unread messages`}
            className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1.5 text-[10px] font-bold text-white"
        >
            {count > 99 ? '99+' : count}
        </span>
    );
};

export default UnreadMessagesBadge;
