import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Check, Pencil, Reply, Trash2, X } from 'lucide-react';

const CommentItem = ({
    comment,
    isReply = false,
    onReply,
    onEdit,
    onDelete
}) => {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(comment.body || '');
    const [saving, setSaving] = useState(false);

    const author = comment.author || {};
    const initial = (author.name || 'U').charAt(0).toUpperCase();
    const edited = Boolean(comment.edited_at);

    const startEdit = () => {
        setDraft(comment.body || '');
        setEditing(true);
    };

    const submitEdit = async (event) => {
        event.preventDefault();
        const value = draft.trim();
        if (!value) return;
        setSaving(true);
        try {
            await onEdit?.(comment, value);
            setEditing(false);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className={isReply ? 'ml-10 mt-3' : 'mt-4'}>
            <div className="flex gap-3">
                <div className={`${isReply ? 'w-7 h-7 text-xs' : 'w-9 h-9 text-sm'} rounded-full bg-orange-100 text-orange-700 font-semibold flex items-center justify-center shrink-0`}>
                    {initial}
                </div>

                <div className="flex-1 min-w-0">
                    <div className="rounded-xl bg-gray-50 border border-gray-100 px-3.5 py-2.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="text-sm font-semibold text-gray-900 truncate">
                                {author.name || 'User'}
                            </span>
                            <span className="text-xs text-gray-500">
                                {comment.created_at ? formatDistanceToNow(new Date(comment.created_at), { addSuffix: true }) : ''}
                            </span>
                            {edited && <span className="text-xs text-gray-400">· edited</span>}
                        </div>

                        {editing ? (
                            <form onSubmit={submitEdit} className="mt-2">
                                <textarea
                                    value={draft}
                                    onChange={(event) => setDraft(event.target.value.slice(0, 1000))}
                                    rows={2}
                                    maxLength={1000}
                                    aria-label="Edit comment"
                                    className="w-full rounded-lg border border-gray-300 px-2.5 py-2 text-sm text-gray-800 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none resize-none bg-white"
                                />
                                <div className="flex justify-end gap-2 mt-2">
                                    <button
                                        type="button"
                                        onClick={() => setEditing(false)}
                                        disabled={saving}
                                        className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                    >
                                        <X className="w-3.5 h-3.5" /> Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={saving || !draft.trim()}
                                        className="inline-flex items-center gap-1 rounded-lg bg-orange-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
                                    >
                                        <Check className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save'}
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <p className="mt-1 text-sm text-gray-700 break-words whitespace-pre-wrap">{comment.body}</p>
                        )}
                    </div>

                    {!editing && (
                        <div className="flex items-center gap-3 mt-1.5 px-1">
                            {!isReply && onReply && (
                                <button
                                    type="button"
                                    onClick={() => onReply(comment)}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-orange-600 transition-colors"
                                >
                                    <Reply className="w-3.5 h-3.5" /> Reply
                                </button>
                            )}
                            {comment.is_owner && onEdit && (
                                <button
                                    type="button"
                                    onClick={startEdit}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-orange-600 transition-colors"
                                >
                                    <Pencil className="w-3.5 h-3.5" /> Edit
                                </button>
                            )}
                            {comment.is_owner && onDelete && (
                                <button
                                    type="button"
                                    onClick={() => onDelete(comment, isReply)}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-red-600 transition-colors"
                                >
                                    <Trash2 className="w-3.5 h-3.5" /> Delete
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {!isReply && (comment.replies || []).length > 0 && (
                <div>
                    {(comment.replies || []).map((reply) => (
                        <CommentItem
                            key={reply.id}
                            comment={reply}
                            isReply
                            onEdit={onEdit}
                            onDelete={onDelete}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default CommentItem;
