import { useState } from 'react';
import { X } from 'lucide-react';

const ConnectNoteModal = ({ isOpen, onClose, userName, onConfirm, loading = false }) => {
    const [note, setNote] = useState('');

    if (!isOpen) return null;

    const handleSubmit = (event) => {
        event.preventDefault();
        onConfirm(note.trim());
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !loading) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="connect-note-title"
                className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl"
            >
                <div className="flex items-start justify-between gap-4 mb-4">
                    <div>
                        <h3 id="connect-note-title" className="text-lg font-semibold text-gray-900">
                            Connect with {userName || 'this cook'}
                        </h3>
                        <p className="text-sm text-gray-600 mt-1">
                            Add a short note (optional) to introduce yourself.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50"
                        aria-label="Close"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <textarea
                        value={note}
                        onChange={(event) => setNote(event.target.value.slice(0, 300))}
                        rows={3}
                        maxLength={300}
                        placeholder="Say hi or share what you'd like to cook together..."
                        className="w-full rounded-xl border border-gray-300 p-3 text-sm text-gray-900 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none resize-none"
                    />
                    <p className="mt-1 text-right text-xs text-gray-500">{note.length}/300</p>

                    <div className="mt-6 flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading}
                            className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
                        >
                            {loading ? 'Sending...' : 'Send Request'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ConnectNoteModal;
