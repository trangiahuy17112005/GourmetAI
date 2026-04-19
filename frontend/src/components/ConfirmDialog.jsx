import { useEffect, useRef } from 'react';
import { AlertTriangle, Info, ShoppingCart, Trash2, X } from 'lucide-react';

const ConfirmDialog = ({
    isOpen,
    title,
    message,
    confirmText = 'OK',
    cancelText = 'Cancel',
    variant = 'delete',
    loading = false,
    onConfirm,
    onClose
}) => {
    const panelRef = useRef(null);
    const cancelButtonRef = useRef(null);

    useEffect(() => {
        if (!isOpen) return;

        cancelButtonRef.current?.focus();

        const handleEsc = (event) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        document.addEventListener('keydown', handleEsc);
        return () => document.removeEventListener('keydown', handleEsc);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const isDelete = variant === 'delete';
    const isAdd = variant === 'add';
    const isInfo = variant === 'info';
    const resolvedTitle = !title || String(title).toLowerCase().includes('localhost:5173')
        ? (isDelete ? 'Confirm Delete' : isAdd ? 'Confirm Action' : 'Notice')
        : title;

    const iconWrapClass = isDelete
        ? 'bg-red-100 text-red-600'
        : isAdd
            ? 'bg-orange-100 text-orange-600'
            : 'bg-blue-100 text-blue-600';

    const confirmButtonClass = isDelete
        ? 'bg-red-600 hover:bg-red-700 focus-visible:ring-red-500'
        : isAdd
            ? 'bg-orange-500 hover:bg-orange-600 focus-visible:ring-orange-500'
            : 'bg-blue-600 hover:bg-blue-700 focus-visible:ring-blue-500';

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onMouseDown={(event) => {
                if (panelRef.current && !panelRef.current.contains(event.target)) {
                    onClose();
                }
            }}
        >
            <div className="absolute inset-0 bg-black/26 animate-in fade-in duration-200" />

            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="confirm-dialog-title"
                aria-describedby="confirm-dialog-message"
                className="relative w-full max-w-md rounded-2xl border border-gray-200/80 bg-white p-6 shadow-[0_18px_44px_-18px_rgba(2,6,23,0.35)] animate-in fade-in zoom-in-95 duration-200"
            >
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute right-4 top-4 rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                    aria-label="Close dialog"
                >
                    <X className="h-5 w-5" />
                </button>

                <div className="mb-4 flex items-start gap-3">
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconWrapClass}`}>
                        {isDelete && <AlertTriangle className="h-5 w-5" />}
                        {isAdd && <ShoppingCart className="h-5 w-5" />}
                        {isInfo && <Info className="h-5 w-5" />}
                    </div>

                    <div className="pr-8">
                        <h3 id="confirm-dialog-title" className="text-base font-semibold text-gray-900">
                            {resolvedTitle}
                        </h3>
                        <p id="confirm-dialog-message" className="mt-1 text-sm text-gray-600">
                            {message}
                        </p>
                    </div>
                </div>

                <div className="mt-6 flex items-center justify-end gap-3">
                    <button
                        ref={cancelButtonRef}
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition-all hover:bg-gray-50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
                    >
                        {cancelText}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading}
                        className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 disabled:opacity-60 disabled:cursor-not-allowed ${confirmButtonClass}`}
                    >
                        {isDelete && <Trash2 className="h-4 w-4" />}
                        {isAdd && <ShoppingCart className="h-4 w-4" />}
                        {isInfo && <Info className="h-4 w-4" />}
                        {loading ? 'Loading...' : confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ConfirmDialog;
