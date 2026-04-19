import { ChevronLeft, ChevronRight } from 'lucide-react';

const Pagination = ({ page, totalPages, onPageChange, color = 'emerald' }) => {
  if (totalPages <= 1) return null;

  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;
    let start = Math.max(1, page - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);
    
    if (end - start < maxVisible - 1) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  const activeClass = color === 'orange' ? 'bg-orange-500 text-white' : 'bg-emerald-500 text-white';
  const hoverClass = color === 'orange' ? 'hover:bg-orange-50' : 'hover:bg-emerald-50';
  const borderClass = color === 'orange' ? 'border-orange-300 text-orange-600 hover:bg-orange-50' : 'border-gray-300 text-gray-600 hover:bg-gray-50';

  return (
    <div className="flex items-center justify-center gap-2 mt-8">
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page === 1}
        className={`p-2 rounded-lg border ${borderClass} disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      {getPageNumbers().map((p, idx) => (
        <button
          key={idx}
          onClick={() => onPageChange(p)}
          className={`px-4 py-2 rounded-lg font-medium text-sm ${
            p === page
              ? activeClass
              : `border ${borderClass}`
          }`}
        >
          {p}
        </button>
      ))}

      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page === totalPages}
        className={`p-2 rounded-lg border ${borderClass} disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
};

export default Pagination;