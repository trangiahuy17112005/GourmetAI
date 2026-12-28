import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/auth-context';
import NotificationBell from './community/NotificationBell';

const PUBLIC_PATHS = [
    '/landing',
    '/login',
    '/signup',
    '/forgot-password',
    '/reset-password',
    '/auth/callback'
];

const isPublicPath = (pathname) =>
    PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

const AppTopbar = () => {
    const { user } = useAuth();
    const { pathname } = useLocation();

    if (!user || isPublicPath(pathname)) return null;

    return (
        <div className="fixed right-4 top-4 z-50 md:sticky md:right-auto md:top-0 md:flex md:h-16 md:w-full md:items-center md:justify-end md:border-b md:border-gray-200 md:bg-white/95 md:px-6 md:backdrop-blur">
            <div className="rounded-xl border border-gray-200 bg-white/95 shadow-sm backdrop-blur md:shadow-none">
                <NotificationBell align="right" />
            </div>
        </div>
    );
};

export default AppTopbar;
