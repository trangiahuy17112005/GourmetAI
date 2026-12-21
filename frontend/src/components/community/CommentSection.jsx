import { useCallback, useEffect, useState } from 'react';
import { Loader2, MessageCircle, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import communityApi from '../../services/communityService';
import ConfirmDialog from '../ConfirmDialog';
import CommentItem from './CommentItem';

const CommentSection = ({ postId, commentsCount = 0, onCountChange }) => {
    const [comments, setComments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [newBody, setNewBody] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [replyingTo, setReplyingTo] = useState(null);
    const [replyBody, setReplyBody] = useState('');
    const [replySubmitting, setReplySubmitting] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const loadComments = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const response = await communityApi.getComments(postId, { page: 1, limit: 20 });
            const data = response.data?.data;
            setComments(data?.comments || []);
        } catch (err) {
            const message = err.response?.data?.message || 'Failed to load comments';
            setError(message);
        } finally {
            setLoading(false);
        }
    }, [postId]);

    useEffect(() => {
        loadComments();
    }, [loadComments]);

    const handleCreate = async (event) => {
        event.preventDefault();
        const body = newBody.trim();
        if (!body) return;

        setSubmitting(true);
        try {
            const response = await communityApi.addComment(postId, { body });
            const created = response.data?.data?.comment;
            if (created) {
                setComments((prev) => [...prev, { ...created, replies: created.replies || [] }]);
            }
            setNewBody('');
            onCountChange?.(1);
            toast.success('Comment added');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to add comment');
        } finally {
            setSubmitting(false);
        }
    };

    const handleReply = async (event) => {
        event.preventDefault();
        if (!replyingTo) return;
        const body = replyBody.trim();
        if (!body) return;

        setReplySubmitting(true);
        try {
            const response = await communityApi.addComment(postId, {
                body,
                parent_id: replyingTo.id
            });
            const created = response.data?.data?.comment;
            if (created) {
                setComments((prev) => prev.map((comment) => (
                    comment.id === replyingTo.id
                        ? { ...comment, replies: [...(comment.replies || []), created] }
                        : comment
                )));
            }
            setReplyBody('');
            setReplyingTo(null);
            onCountChange?.(1);
            toast.success('Reply added');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to add reply');
        } finally {
            setReplySubmitting(false);
        }
    };

    const handleEdit = async (comment, body) => {
        try {
            const response = await communityApi.updateComment(comment.id, { body });
            const updated = response.data?.data?.comment;
            setComments((prev) => prev.map((item) => {
                if (item.id === comment.id) {
                    return { ...item, body: updated?.body || body, edited_at: updated?.edited_at || item.edited_at };
                }
                return {
                    ...item,
                    replies: (item.replies || []).map((reply) => (
                        reply.id === comment.id
                            ? { ...reply, body: updated?.body || body, edited_at: updated?.edited_at || reply.edited_at }
                            : reply
                    ))
                };
            }));
            toast.success('Comment updated');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to update comment');
            throw err;
        }
    };

    const handleDeleteConfirmed = async () => {
        if (!confirmDelete) return;
        const { comment, isReply } = confirmDelete;
        setDeleting(true);
        try {
            await communityApi.deleteComment(comment.id);
            if (isReply) {
                setComments((prev) => prev.map((item) => ({
                    ...item,
                    replies: (item.replies || []).filter((reply) => reply.id !== comment.id)
                })));
                onCountChange?.(-1);
            } else {
                const removedReplies = (comment.replies || []).length;
                setComments((prev) => prev.filter((item) => item.id !== comment.id));
                onCountChange?.(-(1 + removedReplies));
            }
            setConfirmDelete(null);
            toast.success('Comment deleted');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to delete comment');
        } finally {
            setDeleting(false);
        }
    };

    return (
        <section className="bg-white rounded-xl border border-gray-200 p-6 mt-6">
            <div className="flex items-center gap-2 mb-4">
                <MessageCircle className="w-5 h-5 text-orange-500" />
                <h2 className="text-lg font-semibold text-gray-900">
                    Comments <span className="text-gray-500 font-normal">({Number(commentsCount) || 0})</span>
                </h2>
            </div>

            <form onSubmit={handleCreate} className="flex gap-3">
                <input
                    type="text"
                    value={newBody}
                    onChange={(event) => setNewBody(event.target.value.slice(0, 1000))}
                    maxLength={1000}
                    placeholder="Share a cooking tip or kind words..."
                    aria-label="Write a comment"
                    className="flex-1 px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                />
                <button
                    type="submit"
                    disabled={submitting || !newBody.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    Post
                </button>
            </form>

            {replyingTo && (
                <form onSubmit={handleReply} className="mt-3 ml-10 rounded-xl bg-orange-50 border border-orange-100 p-3">
                    <p className="text-xs text-orange-800 mb-2">
                        Replying to <span className="font-semibold">{replyingTo.author?.name || 'comment'}</span>
                    </p>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={replyBody}
                            onChange={(event) => setReplyBody(event.target.value.slice(0, 1000))}
                            maxLength={1000}
                            autoFocus
                            placeholder="Write a reply..."
                            aria-label="Write a reply"
                            className="flex-1 px-3 py-2 border border-orange-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                        />
                        <button
                            type="submit"
                            disabled={replySubmitting || !replyBody.trim()}
                            className="rounded-lg bg-orange-500 px-3.5 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
                        >
                            {replySubmitting ? 'Sending...' : 'Reply'}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setReplyingTo(null);
                                setReplyBody('');
                            }}
                            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {loading ? (
                <div className="flex items-center justify-center py-8">
                    <div className="w-6 h-6 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                </div>
            ) : error ? (
                <div className="mt-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700 flex items-center justify-between gap-3">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={loadComments}
                        className="font-semibold text-red-700 hover:underline shrink-0"
                    >
                        Retry
                    </button>
                </div>
            ) : comments.length === 0 ? (
                <p className="mt-4 text-sm text-gray-500">No comments yet. Be the first to share a tip!</p>
            ) : (
                <div className="mt-2 divide-y divide-gray-100">
                    {comments.map((comment) => (
                        <div key={comment.id} className="pt-1 pb-3">
                            <CommentItem
                                comment={comment}
                                onReply={(target) => {
                                    setReplyingTo(target);
                                    setReplyBody('');
                                }}
                                onEdit={handleEdit}
                                onDelete={(target, isReply) => setConfirmDelete({ comment: target, isReply })}
                            />
                        </div>
                    ))}
                </div>
            )}

            <ConfirmDialog
                isOpen={Boolean(confirmDelete)}
                title="Delete Comment"
                message="Are you sure you want to delete this comment? Any replies to it will also be hidden."
                confirmText="Delete"
                cancelText="Cancel"
                variant="delete"
                loading={deleting}
                onConfirm={handleDeleteConfirmed}
                onClose={() => {
                    if (!deleting) setConfirmDelete(null);
                }}
            />
        </section>
    );
};

export default CommentSection;
