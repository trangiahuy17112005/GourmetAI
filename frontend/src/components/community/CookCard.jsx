import { Link } from 'react-router-dom';
import { ChefHat, Users } from 'lucide-react';
import ConnectButton from './ConnectButton';

const EMPTY_CONNECTION = { status: 'none', connection_id: null, is_requester: false };

const CookCard = ({ cook, onConnectionChange }) => {
    const connection = cook.connection || EMPTY_CONNECTION;
    const initial = (cook.name || 'C').charAt(0).toUpperCase();

    return (
        <div className="bg-white rounded-xl border border-gray-200 p-5 flex flex-col transition-all duration-200 hover:border-orange-200 hover:shadow-md">
            <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center text-lg font-semibold shrink-0">
                    {initial}
                </div>
                <div className="min-w-0 flex-1">
                    <Link
                        to={`/community/cooks/${cook.id}`}
                        className="font-semibold text-gray-900 hover:text-orange-600 transition-colors line-clamp-1"
                    >
                        {cook.name}
                    </Link>
                    <p className="text-sm text-gray-600 mt-1 line-clamp-2 min-h-[2.5rem]">
                        {cook.bio || 'No bio yet.'}
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-4 mt-4 text-xs text-gray-600">
                <span className="inline-flex items-center gap-1.5">
                    <ChefHat className="w-4 h-4 text-orange-500" />
                    {Number(cook.posts_count) || 0} recipes
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-orange-500" />
                    {Number(cook.connections_count) || 0}{' '}
                    {(Number(cook.connections_count) || 0) === 1 ? 'connection' : 'connections'}
                </span>
            </div>

            <div className="flex items-center justify-between gap-3 mt-5 pt-4 border-t border-gray-100">
                <Link
                    to={`/community/cooks/${cook.id}`}
                    className="text-sm font-medium text-orange-600 hover:text-orange-700"
                >
                    View profile
                </Link>
                <ConnectButton
                    userId={cook.id}
                    userName={cook.name}
                    connection={connection}
                    size="sm"
                    onChange={(next) => onConnectionChange?.(cook.id, next)}
                />
            </div>
        </div>
    );
};

export default CookCard;
