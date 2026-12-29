import { useCallback, useEffect, useState } from 'react';
import { format } from 'date-fns';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import Sidebar from '../components/Sidebar';
import DashboardHeader from '../components/dashboard/DashboardHeader';
import StatCards from '../components/dashboard/StatCards';
import { QuickActions, GettingStarted } from '../components/dashboard/QuickActions';
import UpcomingMeals from '../components/dashboard/UpcomingMeals';
import RecentRecipes from '../components/dashboard/RecentRecipes';
import PantryWatch from '../components/dashboard/PantryWatch';
import ShoppingPreview from '../components/dashboard/ShoppingPreview';
import api from '../services/api';
import communityApi from '../services/communityService';
import { useAuth } from '../context/auth-context';
import { FOCUS_RING, PANEL, capitalize, toNumber } from '../components/dashboard/dashboardUtils';

const INITIAL_DATA = {
    recipeStats: { totalRecipes: 0, cuisineTypes: 0, avgCookTime: 0 },
    pantryStats: { totalItems: 0, totalCategories: 0, runningLow: 0, expiringSoon: 0 },
    mealStats: { totalPlanned: 0, thisWeek: 0 },
    recentRecipes: [],
    upcomingMeals: [],
    expiringItems: [],
    shoppingItems: [],
    conversations: [],
    incomingTotal: 0
};

const normalizeShoppingItems = (rawItems) => {
    if (!Array.isArray(rawItems)) return [];
    return rawItems
        .flatMap((entry) => {
            if (Array.isArray(entry?.items)) {
                return entry.items.map((child) => ({
                    ...child,
                    category: child.category || entry.category
                }));
            }
            return [entry];
        })
        .filter(Boolean)
        .sort((a, b) => Number(Boolean(a.is_checked)) - Number(Boolean(b.is_checked)));
};

const DashboardSkeleton = () => (
    <div className="min-h-screen bg-[#FFFBF5]">
        <Sidebar />
        <main
            className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8"
            aria-busy="true"
            aria-label="Loading dashboard"
        >
            <div className="animate-pulse space-y-6">
                <div className="h-56 rounded-3xl border border-orange-100 bg-white/80 sm:h-48" />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[0, 1, 2, 3].map((item) => (
                        <div
                            key={item}
                            className="h-40 rounded-3xl border border-orange-100 bg-white/80"
                        />
                    ))}
                </div>
                <div className="grid gap-6 xl:grid-cols-12">
                    <div className="space-y-6 xl:col-span-8">
                        <div className="h-64 rounded-3xl border border-orange-100 bg-white/80" />
                        <div className="h-72 rounded-3xl border border-orange-100 bg-white/80" />
                    </div>
                    <div className="space-y-6 xl:col-span-4">
                        <div className="h-64 rounded-3xl border border-orange-100 bg-white/80" />
                        <div className="h-64 rounded-3xl border border-orange-100 bg-white/80" />
                    </div>
                </div>
            </div>
        </main>
    </div>
);

const Dashboard = () => {
    const { user } = useAuth();
    const [data, setData] = useState(INITIAL_DATA);
    const [loading, setLoading] = useState(true);
    const [fatalError, setFatalError] = useState(false);
    const [togglingShoppingIds, setTogglingShoppingIds] = useState([]);

    const fetchDashboard = useCallback(async () => {
        setLoading(true);

        try {
            const results = await Promise.allSettled([
                api.get('/recipes/stats'),
                api.get('/pantry/stats'),
                api.get('/meal-plans/stats'),
                api.get('/recipes/recent', { params: { limit: 4 } }),
                api.get('/meal-plans/upcoming', { params: { limit: 5 } }),
                api.get('/pantry/expiring-soon'),
                api.get('/shopping-list'),
                communityApi.getConversations(),
                communityApi.getConnections({ type: 'incoming', page: 1, limit: 3 })
            ]);

            const allFailed = results.every((result) => result.status === 'rejected');
            if (allFailed) {
                setFatalError(true);
                toast.error('Could not load your dashboard data');
                return;
            }
            setFatalError(false);

            const getValue = (index) =>
                results[index].status === 'fulfilled' ? results[index].value : null;

            const recipesRes = getValue(0);
            const pantryRes = getValue(1);
            const mealRes = getValue(2);
            const recentRes = getValue(3);
            const upcomingRes = getValue(4);
            const expiringRes = getValue(5);
            const shoppingRes = getValue(6);
            const conversationsRes = getValue(7);
            const connectionsRes = getValue(8);

            const recipeStats = recipesRes?.data?.data?.stats || {};
            const pantryStats = pantryRes?.data?.data?.stats || {};
            const mealStats = mealRes?.data?.data?.stats || {};
            const connectionsData = connectionsRes?.data?.data || {};
            const shoppingRaw =
                shoppingRes?.data?.data?.items || shoppingRes?.data?.data?.shoppingList || [];

            setData({
                recipeStats: {
                    totalRecipes: toNumber(recipeStats.total_recipes),
                    cuisineTypes: toNumber(recipeStats.cuisine_types_count),
                    avgCookTime: toNumber(recipeStats.avg_cook_time)
                },
                pantryStats: {
                    totalItems: toNumber(pantryStats.total_items),
                    totalCategories: toNumber(pantryStats.total_categories),
                    runningLow: toNumber(pantryStats.running_low_count),
                    expiringSoon: toNumber(pantryStats.expiring_soon_count)
                },
                mealStats: {
                    totalPlanned: toNumber(mealStats.total_planned_meals),
                    thisWeek: toNumber(mealStats.this_week_count)
                },
                recentRecipes: recentRes?.data?.data?.recipes || [],
                upcomingMeals: upcomingRes?.data?.data?.meals || [],
                expiringItems: expiringRes?.data?.data?.items || [],
                shoppingItems: normalizeShoppingItems(shoppingRaw),
                conversations: conversationsRes?.data?.data?.conversations || [],
                incomingTotal: toNumber(connectionsData.total, connectionsData.items?.length || 0)
            });

        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboard();
    }, [fetchDashboard]);

    const handleToggleShopping = async (item) => {
        if (!item?.id || togglingShoppingIds.includes(item.id)) return;
        const nextChecked = !item.is_checked;
        setTogglingShoppingIds((prev) => [...prev, item.id]);
        setData((prev) => ({
            ...prev,
            shoppingItems: prev.shoppingItems.map((entry) =>
                entry.id === item.id ? { ...entry, is_checked: nextChecked } : entry
            )
        }));

        try {
            await api.put(`/shopping-list/${item.id}/toggle`, {});
        } catch {
            setData((prev) => ({
                ...prev,
                shoppingItems: prev.shoppingItems.map((entry) =>
                    entry.id === item.id ? { ...entry, is_checked: item.is_checked } : entry
                )
            }));
            toast.error('Could not update that shopping item');
        } finally {
            setTogglingShoppingIds((prev) => prev.filter((id) => id !== item.id));
        }
    };

    if (loading) {
        return <DashboardSkeleton />;
    }

    const {
        recipeStats,
        pantryStats,
        mealStats,
        recentRecipes,
        upcomingMeals,
        expiringItems,
        shoppingItems,
        conversations,
        incomingTotal
    } = data;

    const shoppingTotal = shoppingItems.length;
    const shoppingChecked = shoppingItems.filter((item) => item.is_checked).length;
    const shoppingPending = Math.max(0, shoppingTotal - shoppingChecked);
    const shoppingProgress =
        shoppingTotal > 0 ? Math.round((shoppingChecked / shoppingTotal) * 100) : 0;
    const shoppingStats = {
        total: shoppingTotal,
        checked: shoppingChecked,
        pending: shoppingPending,
        progress: shoppingProgress
    };
    const unreadMessages = conversations.reduce(
        (total, conversation) => total + toNumber(conversation.unread_count),
        0
    );
    const pantryAlerts = pantryStats.runningLow + pantryStats.expiringSoon;
    const showGettingStarted =
        !fatalError && recipeStats.totalRecipes === 0 && pantryStats.totalItems === 0;

    const now = new Date();
    const hour = now.getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const rawName =
        user?.name?.trim() ||
        user?.full_name?.trim() ||
        user?.username?.trim() ||
        user?.email?.split('@')[0]?.trim() ||
        'chef';
    const firstName = capitalize(rawName.split(/\s+/)[0] || 'chef');
    const formattedDate = format(now, 'EEEE, MMMM d');

    const summaryParts = [];
    if (mealStats.thisWeek > 0) {
        summaryParts.push(
            `${mealStats.thisWeek} meal${mealStats.thisWeek === 1 ? '' : 's'} planned this week`
        );
    }
    if (shoppingPending > 0) {
        summaryParts.push(
            `${shoppingPending} item${shoppingPending === 1 ? '' : 's'} left to buy`
        );
    }
    if (pantryAlerts > 0) {
        summaryParts.push(
            `${pantryAlerts} pantry alert${pantryAlerts === 1 ? '' : 's'} to check`
        );
    }
    if (unreadMessages > 0) {
        summaryParts.push(
            `${unreadMessages} unread message${unreadMessages === 1 ? '' : 's'}`
        );
    }

    const summaryText = fatalError
        ? 'We could not load your kitchen data right now. Please try again in a moment.'
        : summaryParts.length > 0
          ? summaryParts.join(' · ')
          : 'Your kitchen is all set — generate a recipe or add pantry items to get started.';

    const badges = {
        pantry: pantryAlerts,
        shopping: shoppingPending,
        community: incomingTotal,
        messages: unreadMessages
    };

    return (
        <div className="min-h-screen bg-[#FFFBF5]">
            <Sidebar />

            <main className="relative mx-auto max-w-7xl px-4 pb-16 pt-5 sm:px-6 sm:pt-6 lg:px-8">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                >
                    <div className="absolute -right-24 top-10 h-72 w-72 rounded-full bg-orange-200/30 blur-3xl" />
                    <div className="absolute left-1/4 top-1/2 h-72 w-72 rounded-full bg-amber-100/40 blur-3xl" />
                </div>

                <div className="relative space-y-5 sm:space-y-6">
                    <DashboardHeader
                        greeting={greeting}
                        firstName={firstName}
                        formattedDate={formattedDate}
                        summaryText={summaryText}
                    />

                    {fatalError ? (
                        <section
                            className={`${PANEL} flex flex-col items-center px-5 py-12 text-center sm:px-6 sm:py-14`}
                        >
                            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-100">
                                <AlertTriangle className="h-7 w-7" aria-hidden="true" />
                            </span>
                            <h2 className="mt-4 text-lg font-bold text-slate-900">
                                We couldn&apos;t load your dashboard
                            </h2>
                            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
                                Something went wrong while fetching your kitchen data. Check your
                                connection and try again.
                            </p>
                            <button
                                type="button"
                                onClick={() => fetchDashboard()}
                                className={`mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-700/20 transition hover:bg-orange-800 active:scale-[0.98] ${FOCUS_RING}`}
                            >
                                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                                Try again
                            </button>
                        </section>
                    ) : (
                        <>
                            <StatCards
                                recipeStats={recipeStats}
                                pantryStats={pantryStats}
                                mealStats={mealStats}
                                shopping={shoppingStats}
                            />

                            <div className="grid grid-cols-1 gap-5 sm:gap-6 xl:grid-cols-12">
                                <div className="contents xl:col-span-8 xl:flex xl:flex-col xl:gap-6">
                                    {showGettingStarted ? (
                                        <GettingStarted />
                                    ) : (
                                        <QuickActions badges={badges} />
                                    )}
                                    <UpcomingMeals meals={upcomingMeals} />
                                    <RecentRecipes recipes={recentRecipes} />
                                </div>

                                <div className="contents xl:col-span-4 xl:flex xl:flex-col xl:gap-6">
                                    <PantryWatch
                                        stats={pantryStats}
                                        expiringItems={expiringItems}
                                    />
                                    <ShoppingPreview
                                        items={shoppingItems}
                                        total={shoppingTotal}
                                        checked={shoppingChecked}
                                        pending={shoppingPending}
                                        progress={shoppingProgress}
                                        togglingIds={togglingShoppingIds}
                                        onToggle={handleToggleShopping}
                                    />
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </main>
        </div>
    );
};

export default Dashboard;
