import { Link } from 'react-router-dom';
import {
    CalendarCheck,
    ChefHat,
    MessageCircle,
    PackageOpen,
    ShoppingBasket,
    UsersRound
} from 'lucide-react';
import { ACCENTS, FOCUS_RING, PANEL } from './dashboardUtils';

const PRIMARY_ACTIONS = [
    {
        to: '/generate',
        title: 'AI Generate',
        description: 'Turn what is in your kitchen into a complete recipe in seconds.',
        icon: ChefHat,
        featured: true
    },
    {
        to: '/community',
        title: 'Community',
        description: 'Share recipes, follow cooks, and discover new ideas.',
        icon: UsersRound,
        accent: 'rose',
        badgeKey: 'community'
    },
    {
        to: '/community/messages',
        title: 'Messages',
        description: 'Chat with your connected cooks.',
        icon: MessageCircle,
        accent: 'orange',
        badgeKey: 'messages'
    }
];

const SECONDARY_ACTIONS = [
    {
        to: '/pantry',
        title: 'Pantry',
        description: 'Add or restock ingredients.',
        icon: PackageOpen,
        accent: 'emerald',
        badgeKey: 'pantry'
    },
    {
        to: '/meal-plan',
        title: 'Meal plan',
        description: 'Schedule your week in a few taps.',
        icon: CalendarCheck,
        accent: 'amber'
    },
    {
        to: '/shopping-list',
        title: 'Shopping list',
        description: 'Tick off what you still need to buy.',
        icon: ShoppingBasket,
        accent: 'sky',
        badgeKey: 'shopping'
    }
];

const PrimaryActionCard = ({
    to,
    title,
    description,
    icon,
    accent = 'orange',
    badgeValue = 0,
    step,
    label,
    featured = false
}) => {
    const Icon = icon;
    const iconStyle = featured
        ? 'bg-orange-600 text-white shadow-sm shadow-orange-600/25'
        : ACCENTS[accent];

    return (
        <Link
            to={to}
            aria-label={label}
            className={`group flex h-full flex-col rounded-2xl border border-orange-100 p-4 transition duration-300 hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-lg hover:shadow-orange-900/5 ${
                featured
                    ? 'bg-gradient-to-br from-orange-50/80 via-white to-white'
                    : 'bg-white'
            } ${FOCUS_RING}`}
        >
            <div className="flex items-start justify-between gap-2">
                <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}
                >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                {badgeValue > 0 ? (
                    <span className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-orange-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {badgeValue > 99 ? '99+' : badgeValue}
                    </span>
                ) : step ? (
                    <span className="text-[11px] font-semibold text-slate-300">{step}</span>
                ) : null}
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900 sm:text-base">{title}</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500 sm:text-xs">
                {description}
            </p>
        </Link>
    );
};

const getActionBadge = (badges, action) =>
    action.badgeKey ? Number(badges[action.badgeKey]) || 0 : 0;

const getActionLabel = (action, badgeValue) =>
    badgeValue > 0 ? `${action.title} (${badgeValue} pending)` : action.title;

export const QuickActions = ({ badges }) => (
    <section
        className={`${PANEL} order-1 xl:order-none`}
        aria-labelledby="quick-actions-heading"
    >
        <div className="mb-4 flex items-center gap-3">
            <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ring-1 ${ACCENTS.orange}`}
            >
                <ChefHat className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
                <h2
                    id="quick-actions-heading"
                    className="text-base font-bold text-slate-900 sm:text-lg"
                >
                    Quick actions
                </h2>
                <p className="text-xs text-slate-500 sm:text-sm">
                    Cook with AI and connect with the community.
                </p>
            </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {PRIMARY_ACTIONS.map((action) => {
                const badgeValue = getActionBadge(badges, action);
                return (
                    <PrimaryActionCard
                        key={action.title}
                        {...action}
                        badgeValue={badgeValue}
                        label={getActionLabel(action, badgeValue)}
                    />
                );
            })}
        </div>

        <div className="mt-5 border-t border-orange-100 pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Kitchen tools
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {SECONDARY_ACTIONS.map((action) => {
                    const badgeValue = getActionBadge(badges, action);
                    return (
                        <PrimaryActionCard
                            key={action.title}
                            {...action}
                            badgeValue={badgeValue}
                            label={getActionLabel(action, badgeValue)}
                        />
                    );
                })}
            </div>
        </div>
    </section>
);

const GETTING_STARTED_PRIMARY = [
    {
        to: '/generate',
        step: '01',
        title: 'Generate your first recipe',
        description: 'Use AI to turn whatever is in your kitchen into a complete meal.',
        icon: ChefHat,
        featured: true
    },
    {
        to: '/community',
        step: '02',
        title: 'Join the community',
        description: 'Share recipes, discover cooks, and get inspired by other kitchens.',
        icon: UsersRound,
        accent: 'rose'
    },
    {
        to: '/community/messages',
        step: '03',
        title: 'Chat with cooks',
        description: 'Connect and swap cooking tips with other home cooks.',
        icon: MessageCircle,
        accent: 'orange'
    }
];

const GETTING_STARTED_SECONDARY = [
    {
        to: '/pantry',
        title: 'Stock your pantry',
        description: 'Track quantities and get reminders before food expires.',
        icon: PackageOpen,
        accent: 'emerald'
    },
    {
        to: '/meal-plan',
        title: 'Plan your week',
        description: 'Drop recipes into breakfast, lunch and dinner slots.',
        icon: CalendarCheck,
        accent: 'amber'
    },
    {
        to: '/shopping-list',
        title: 'Build a shopping list',
        description: 'Turn planned meals into a tidy grocery list.',
        icon: ShoppingBasket,
        accent: 'sky'
    }
];

export const GettingStarted = () => (
    <section
        className={`${PANEL} order-2 border-orange-200 bg-gradient-to-br from-white via-white to-orange-50/70 xl:order-none`}
        aria-labelledby="getting-started-heading"
    >
        <div className="mb-4 flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-orange-600 text-white shadow-md shadow-orange-600/20">
                <ChefHat className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
                <h2
                    id="getting-started-heading"
                    className="text-base font-bold text-slate-900 sm:text-lg"
                >
                    Get started with GourmetAI
                </h2>
                <p className="text-xs text-slate-500 sm:text-sm">
                    Start with AI and connect with cooks, then set up your kitchen.
                </p>
            </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {GETTING_STARTED_PRIMARY.map((step) => (
                <PrimaryActionCard key={step.to} {...step} label={step.title} />
            ))}
        </div>

        <div className="mt-5 border-t border-orange-100 pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Kitchen setup
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {GETTING_STARTED_SECONDARY.map((step) => (
                    <PrimaryActionCard
                        key={step.to}
                        {...step}
                        label={step.title}
                    />
                ))}
            </div>
        </div>
    </section>
);
