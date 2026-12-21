import { Search, SlidersHorizontal } from 'lucide-react';

const CUISINES = ['', 'Italian', 'Mexican', 'Indian', 'Chinese', 'Japanese', 'Thai', 'French', 'Mediterranean', 'American', 'Vietnamese'];
const DIFFICULTIES = ['', 'easy', 'medium', 'hard'];

const FeedFilters = ({ filters, onChange }) => {
    const update = (key, value) => {
        onChange?.({ ...filters, [key]: value });
    };

    return (
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
            <div className="flex flex-col lg:flex-row gap-3">
                <div className="flex-1 relative min-w-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                        type="text"
                        value={filters.search || ''}
                        onChange={(event) => update('search', event.target.value)}
                        placeholder="Search recipes, captions, tags..."
                        aria-label="Search community posts"
                        className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                    />
                </div>

                <select
                    value={filters.cuisine_type || ''}
                    onChange={(event) => update('cuisine_type', event.target.value)}
                    aria-label="Filter by cuisine"
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                >
                    <option value="">All Cuisines</option>
                    {CUISINES.filter(Boolean).map((cuisine) => (
                        <option key={cuisine} value={cuisine}>{cuisine}</option>
                    ))}
                </select>

                <select
                    value={filters.difficulty || ''}
                    onChange={(event) => update('difficulty', event.target.value)}
                    aria-label="Filter by difficulty"
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                >
                    <option value="">All Difficulties</option>
                    {DIFFICULTIES.filter(Boolean).map((difficulty) => (
                        <option key={difficulty} value={difficulty} className="capitalize">
                            {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
                        </option>
                    ))}
                </select>

                <select
                    value={filters.sort || 'recent'}
                    onChange={(event) => update('sort', event.target.value)}
                    aria-label="Sort posts"
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                >
                    <option value="recent">Newest</option>
                    <option value="popular">Popular</option>
                </select>
            </div>

            <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-3 text-sm text-gray-600">
                <div className="inline-flex items-center gap-1.5">
                    <SlidersHorizontal className="w-4 h-4 text-gray-400" />
                    <span>Max total time (minutes)</span>
                </div>
                <input
                    type="number"
                    min={0}
                    max={1000}
                    value={filters.max_total_time || ''}
                    onChange={(event) => update('max_total_time', event.target.value)}
                    placeholder="Any"
                    aria-label="Maximum total time in minutes"
                    className="w-28 px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                />
            </div>
        </div>
    );
};

export default FeedFilters;
