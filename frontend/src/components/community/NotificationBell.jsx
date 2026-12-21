import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import communityApi from '../../services/communityService';

const NotificationBell = () => {
    const navigate = useNavigate();
    const [count, setCount] = useState(0);

    const fetchCount = useCallback(async () => {
        try {
            const response = await communityApi.getUnreadCount();
            setCount(Number(response.data?.data?.count) || 0);
        } catch {
            // Badge is non-critical; keep the last known count on failure.
        }
    }, []);

    useEffect(() => {
        const initialTimer = window.setTimeout(fetchCount, 0);

        const handleRefresh = () => fetchCount();
        const handleFocus = () => fetchCount();
        window.addEventListener('notifications:refresh', handleRefresh);
        window.addEventListener('focus', handleFocus);
        const timer = window.setInterval(fetchCount, 60000);

        return () => {
            window.clearTimeout(initialTimer);
            window.removeEventListener('notifications:refresh', handleRefresh);
            window.removeEventListener('focus', handleFocus);
            window.clearInterval(timer);
        };
    }, [fetchCount]);

    return (
        <button
            type="button"
            onClick={() => navigate('/community/notifications')}
            className="relative p-2 rounded-xl text-gray-600 hover:bg-orange-50 hover:text-orange-600 transition-colors"
            aria-label={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}
            title="Notifications"
        >
            <Bell className="w-5 h-5" />
            {count > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {count > 99 ? '99+' : count}
                </span>
            )}
        </button>
    );
};

export default NotificationBell;
