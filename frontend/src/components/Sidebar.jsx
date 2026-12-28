import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/auth-context';
import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import UnreadMessagesBadge from './community/UnreadMessagesBadge';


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
    UserCircle2,
    UsersRound
} from 'lucide-react';

const Sidebar = ({ locked = false }) => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const mobileDropdownRef = useRef(null);
    const desktopDropdownRef = useRef(null);
    const guardNavigation = (event) => {
        if (!locked) return;
        event.preventDefault();
        toast('Generating recipe, please wait...');
    };
    const displayName =
        user?.name?.trim() ||
        user?.full_name?.trim() ||
        user?.username?.trim() ||
        user?.email?.split('@')?.[0]?.trim() ||
        'Guest';
    const displayEmail = user?.email || 'user@example.com';
    const initial = (displayName.charAt(0) || 'G').toUpperCase();


        const handleLogout = async () => {
            if (locked) {
                toast('Generating recipe, please wait...');
                return;
            }
            await logout();
      navigate('/login');
      setIsDropdownOpen(false);
    };

    useEffect(() => {
        document.body.classList.add('app-with-sidebar');

        const handleClickOutside = (event) => {
            const insideMobile = mobileDropdownRef.current?.contains(event.target);
            const insideDesktop = desktopDropdownRef.current?.contains(event.target);
            if (!insideMobile && !insideDesktop) {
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
                    <Link to="/landing" onClick={guardNavigation} className="flex items-center" aria-label="Go to GourmetAI landing page">
                        <img src="/GourmetAI.png" alt="GourmetAI" className="h-14 w-auto object-contain" />
                    </Link>

                    {user && (
                        <div className="mr-12 flex items-center gap-1">
                            <div className="relative" ref={mobileDropdownRef}>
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
                                            onClick={(e) => { guardNavigation(e); if (!locked) setIsDropdownOpen(false); }}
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
                        </div>
                    )}
                </div>
            </nav>

            <aside className="fixed left-0 top-0 z-40 hidden h-screen w-80 flex-col border-r border-gray-200 bg-white md:flex">
                <div className="flex h-28 items-center border-b border-gray-100 px-6">
                    <Link to="/landing" onClick={guardNavigation} className="block w-full" aria-label="Go to GourmetAI landing page">
                        <img src="/GourmetAI.png" alt="GourmetAI" className="h-20 w-auto max-w-full object-contain" />
                    </Link>
                </div>

                <div className="flex flex-1 flex-col justify-evenly gap-1 overflow-y-auto p-4">
                    {user && (
                        <>
                            <SidebarNavLink to="/" end disabled={locked} icon={<LayoutDashboard className="h-5 w-5" />} label="Dashboard" />
                            <SidebarNavLink to="/pantry" disabled={locked} icon={<PackageOpen className="h-5 w-5" />} label="Pantry" />
                            <SidebarNavLink to="/generate" disabled={locked} icon={<ChefHat className="h-5 w-5" />} label="Generate" />
                            <SidebarNavLink to="/recipes" disabled={locked} icon={<BookOpen className="h-5 w-5" />} label="Recipes" />
                            <SidebarNavLink to="/meal-plan" disabled={locked} icon={<CalendarCheck className="h-5 w-5" />} label="Meal Plan" />
                            <SidebarNavLink to="/shopping-list" disabled={locked} icon={<ShoppingBasket className="h-5 w-5" />} label="Shopping" />
                            <SidebarNavLink to="/community" end disabled={locked} icon={<UsersRound className="h-5 w-5" />} label="Community" />
                            <SidebarNavLink
                                to="/community/messages"
                                disabled={locked}
                                icon={<MessageCircle className="h-5 w-5" />}
                                label="Messages"
                                badge={<UnreadMessagesBadge />}
                            />
                            <SidebarNavLink to="/setting" disabled={locked} icon={<Settings className="h-5 w-5" />} label="Account settings" />

                            <div className="relative" ref={desktopDropdownRef}>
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
                        </>
                    )}
                </div>
            </aside>
        </>
    );
};

const SidebarNavLink = ({ to, icon, label, end = false, badge = null, disabled = false }) => {
    return (
        <NavLink
            to={to}
            end={end}
            onClick={(e) => {
                if (disabled) {
                    e.preventDefault();
                    toast('Generating recipe, please wait...');
                }
            }}
            aria-disabled={disabled}
            className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${isActive
                ? 'bg-orange-100 text-orange-700'
                : 'text-gray-700 hover:bg-orange-50 hover:text-orange-700'} ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
        >
            {icon}
            <span>{label}</span>
        {badge}
        </NavLink>
    );
};

export default Sidebar;
