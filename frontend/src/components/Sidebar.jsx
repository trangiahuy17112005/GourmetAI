import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/auth-context';
import { useState, useEffect, useRef } from 'react';
<<<<<<< Updated upstream
=======
import NotificationBell from './community/NotificationBell';
import UnreadMessagesBadge from './community/UnreadMessagesBadge';
>>>>>>> Stashed changes


import {
    LayoutDashboard,
    PackageOpen,
    ChefHat,
    BookOpen,
    CalendarCheck,
    ShoppingBasket,
    MessageCircle,
    Settings,
    LogOut,
    ChevronDown,
    UserCircle2
} from 'lucide-react';

const Sidebar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);
    const displayName =
        user?.name?.trim() ||
        user?.full_name?.trim() ||
        user?.username?.trim() ||
        user?.email?.split('@')?.[0]?.trim() ||
        'Guest';
    const displayEmail = user?.email || 'user@example.com';
    const initial = (displayName.charAt(0) || 'G').toUpperCase();


        const handleLogout = async () => {
            await logout();
      navigate('/login');
      setIsDropdownOpen(false);
    };

    useEffect(() => {
        document.body.classList.add('app-with-sidebar');

        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsDropdownOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.body.classList.remove('app-with-sidebar');
        };
    }, []);



    return (
        <>
            <nav className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur md:hidden">
                <div className="flex h-20 items-center justify-between px-4 sm:px-6">
                    <Link to="/landing" className="flex items-center" aria-label="Go to GourmetAI landing page">
                        <img src="/GourmetAI.png" alt="GourmetAI" className="h-14 w-auto object-contain" />
                    </Link>

                    {user && (
                        <div className="relative" ref={dropdownRef}>
                            <button
                                onClick={() => setIsDropdownOpen((prev) => !prev)}
                                className="flex items-center gap-2 rounded-xl px-2 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                            >
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-sm font-semibold text-white">
                                    {initial}
                                </div>
                                <ChevronDown className={`h-4 w-4 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {isDropdownOpen && (
                                <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl">
                                    <div className="flex items-center gap-3 bg-gray-50/80 px-4 py-4">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500 font-semibold text-white">
                                            {initial}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-gray-900">{displayName}</p>
                                            <p className="truncate text-xs text-gray-500">{displayEmail}</p>
                                        </div>
                                    </div>
                                    <div className="p-2">
                                        <Link
                                            to="/setting"
                                            onClick={() => setIsDropdownOpen(false)}
                                            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                                        >
                                            <UserCircle2 className="h-4 w-4" />
                                            Account settings
                                        </Link>
                                        <button
                                            onClick={handleLogout}
                                            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
                                        >
                                            <LogOut className="h-4 w-4" />
                                            Logout
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </nav>

            <aside className="fixed left-0 top-0 z-40 hidden h-screen w-80 flex-col border-r border-gray-200 bg-white md:flex">
                <div className="flex h-28 items-center px-6 border-b border-gray-100">
                    <Link to="/landing" className="block w-full" aria-label="Go to GourmetAI landing page">
                        <img src="/GourmetAI.png" alt="GourmetAI" className="h-20 w-auto max-w-full object-contain" />
                    </Link>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                    <div className="space-y-1">
                        {user && (
                            <>
                                <SidebarNavLink to="/dashboard" icon={<LayoutDashboard className="h-5 w-5" />} label="Dashboard" />
                                <SidebarNavLink to="/pantry" icon={<PackageOpen className="h-5 w-5" />} label="Pantry" />
                                <SidebarNavLink to="/generate" icon={<ChefHat className="h-5 w-5" />} label="Generate" />
                                <SidebarNavLink to="/recipes" icon={<BookOpen className="h-5 w-5" />} label="Recipes" />
                                <SidebarNavLink to="/meal-plan" icon={<CalendarCheck className="h-5 w-5" />} label="Meal Plan" />
                                <SidebarNavLink to="/shopping-list" icon={<ShoppingBasket className="h-5 w-5" />} label="Shopping" />
<<<<<<< Updated upstream
=======
                                <SidebarNavLink to="/community" end icon={<UsersRound className="h-5 w-5" />} label="Community" />
                                <SidebarNavLink
                                    to="/community/messages"
                                    icon={<MessageCircle className="h-5 w-5" />}
                                    label="Messages"
                                    badge={<UnreadMessagesBadge />}
                                />
>>>>>>> Stashed changes
                            </>
                        )}
                    </div>

<<<<<<< Updated upstream
                    <div className="relative" ref={dropdownRef}>
=======
                    <div className="space-y-3 pb-2">
                        <div className="flex min-h-10 items-center justify-between px-1">
                            <span className="text-xs font-semibold uppercase leading-none tracking-wide text-gray-500">Community</span>
                            <div className="flex h-9 w-9 items-center justify-center">
                                <NotificationBell />
                            </div>
                        </div>
                        <div className="relative" ref={dropdownRef}>
>>>>>>> Stashed changes
                        <button
                            onClick={() => setIsDropdownOpen((prev) => !prev)}
                            className="flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-left hover:bg-gray-100 transition-colors"
                        >
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500 font-semibold text-white">
                                {initial}
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-gray-900">{displayName}</p>
                                <p className="truncate text-xs text-gray-500">{displayEmail}</p>
                            </div>
                            <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>

                        {isDropdownOpen && (
                            <div className="absolute bottom-16 left-0 w-full overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl">
                                <div className="p-2">
                                    <Link
                                        to="/setting"
                                        onClick={() => setIsDropdownOpen(false)}
                                        className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                                    >
                                        <Settings className="h-4 w-4" />
                                        Account settings
                                    </Link>
                                    <button
                                        onClick={handleLogout}
                                        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
                                    >
                                        <LogOut className="h-4 w-4" />
                                        Logout
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </aside>
        </>
    );
};

const SidebarNavLink = ({ to, icon, label, end = false, badge = null }) => {
    return (
        <NavLink
            to={to}
            end={end}
            className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${isActive
                ? 'bg-orange-100 text-orange-700'
                : 'text-gray-700 hover:bg-orange-50 hover:text-orange-700'}`}
        >
            {icon}
            <span>{label}</span>
        {badge}
        </NavLink>
    );
};

export default Sidebar;
