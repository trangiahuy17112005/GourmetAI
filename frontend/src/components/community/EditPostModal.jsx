import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import communityApi from '../../services/communityService';

const parseTags = (raw) => {
    const tags = String(raw || '')
        .split(',')
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean);
    return [...new Set(tags)].slice(0, 5);
};

const EditPostModal = ({ post, isOpen, onClose, onUpdated }) => {
    const [caption, setCaption] = useState('');
    const [body, setBody] = useState('');
    const [tagsInput, setTagsInput] = useState('');
    const [visibility, setVisibility] = useState('public');
    const [refreshSnapshot, setRefreshSnapshot] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!isOpen || !post) return;
        setCaption(post.caption || '');
        setBody(post.body || '');
        setTagsInput((post.tags || []).join(', '));
        setVisibility(post.visibility || 'public');
        setRefreshSnapshot(false);
    }, [isOpen, post]);

    if (!isOpen || !post) return null;

    const handleSubmit = async (event) => {
        event.preventDefault();
        const payload = {
            caption: caption.trim(),
            body: body.trim(),
            tags: parseTags(tagsInput),
            visibility
        };
        if (refreshSnapshot) payload.refresh_snapshot = true;

        setSubmitting(true);
        try {
            const response = await communityApi.updatePost(post.id, payload);
            const updated = response.data?.data?.post;
            toast.success('Post updated');
            onUpdated?.(updated);
            onClose?.();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update post');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 overflow-y-auto"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !submitting) onClose?.();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="edit-post-title"
                className="w-full max-w-lg my-8 rounded-2xl border border-gray-200 bg-white shadow-xl max-h-[90vh] overflow-y-auto"
            >
                <div className="flex items-start justify-between gap-4 p-6 border-b border-gray-100">
                    <div>
                        <h3 id="edit-post-title" className="text-xl font-semibold text-gray-900">Edit Post</h3>
                        <p className="text-sm text-gray-600 mt-1">Update how your recipe appears in the community.</p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50"
                        aria-label="Close"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label htmlFor="edit-caption" className="block text-sm font-medium text-gray-700 mb-1">Caption</label>
                        <input
                            id="edit-caption"
                            type="text"
                            value={caption}
                            onChange={(event) => setCaption(event.target.value.slice(0, 200))}
                            maxLength={200}
                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="edit-body" className="block text-sm font-medium text-gray-700 mb-1">Notes / tips</label>
                        <textarea
                            id="edit-body"
                            value={body}
                            onChange={(event) => setBody(event.target.value.slice(0, 2000))}
                            rows={3}
                            maxLength={2000}
                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none resize-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="edit-tags" className="block text-sm font-medium text-gray-700 mb-1">
                            Tags <span className="text-gray-400 font-normal">(comma separated, max 5)</span>
                        </label>
                        <input
                            id="edit-tags"
                            type="text"
                            value={tagsInput}
                            onChange={(event) => setTagsInput(event.target.value)}
                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="edit-visibility" className="block text-sm font-medium text-gray-700 mb-1">Visibility</label>
                        <select
                            id="edit-visibility"
                            value={visibility}
                            onChange={(event) => setVisibility(event.target.value)}
                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                        >
                            <option value="public">Public</option>
                            <option value="connections">Connections</option>
                        </select>
                    </div>

                    <label className="flex items-start gap-2 text-sm text-gray-700">
                        <input
                            type="checkbox"
                            checked={refreshSnapshot}
                            onChange={(event) => setRefreshSnapshot(event.target.checked)}
                            className="mt-0.5 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                        />
                        <span>
                            Refresh recipe snapshot
                            <span className="block text-xs text-gray-500">Sync the latest version of your recipe into this post.</span>
                        </span>
                    </label>

                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
                        >
                            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                            {submitting ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditPostModal;
