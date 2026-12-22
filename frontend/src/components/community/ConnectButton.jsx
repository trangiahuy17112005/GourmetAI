import { useState } from 'react';
import { Check, Clock, Loader2, UserPlus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import communityApi, { notifyBellRefresh } from '../../services/communityService';
import ConnectNoteModal from './ConnectNoteModal';

const EMPTY_CONNECTION = { status: 'none', connection_id: null, is_requester: false };

const ConnectButton = ({ userId, userName, connection, onChange, size = 'md' }) => {
    const [prevConnection, setPrevConnection] = useState(connection);
    const [current, setCurrent] = useState(connection || EMPTY_CONNECTION);
    const [loadingAction, setLoadingAction] = useState(null);
    const [noteModalOpen, setNoteModalOpen] = useState(false);

    if (connection !== prevConnection) {
        setPrevConnection(connection);
        setCurrent(connection || EMPTY_CONNECTION);
    }

    const update = (next) => {
        setCurrent(next);
        onChange?.(next);
    };

    const handleConnect = async (note) => {
        setLoadingAction('connect');
        try {
            const response = await communityApi.connect(userId, { note });
            const created = response.data?.data?.connection;
            const next = {
                status: 'pending',
                connection_id: created?.id || null,
                is_requester: true
            };
            update(next);
            setNoteModalOpen(false);
            toast.success('Connection request sent');
            notifyBellRefresh();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to send connection request');
        } finally {
            setLoadingAction(null);
        }
    };

    const handleRespond = async (action) => {
        setLoadingAction(action);
        try {
            const response = await communityApi.respondConnection(current.connection_id, action);
            const result = response.data?.data?.connection;
            if (action === 'accepted') {
                update({
                    status: 'accepted',
                    connection_id: result?.id || current.connection_id,
                    is_requester: current.is_requester
                });
                toast.success('Connection accepted');
            } else {
                update({ ...EMPTY_CONNECTION });
                toast.success('Connection request declined');
            }
            notifyBellRefresh();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update connection');
        } finally {
            setLoadingAction(null);
        }
    };

    const handleRemove = async (wasAccepted) => {
        setLoadingAction('remove');
        try {
            await communityApi.removeConnection(current.connection_id);
            update({ ...EMPTY_CONNECTION });
            toast.success(wasAccepted ? 'Connection removed' : 'Request cancelled');
            notifyBellRefresh();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update connection');
        } finally {
            setLoadingAction(null);
        }
    };

    const stop = (event) => event.stopPropagation();

    const base = size === 'sm'
        ? 'px-3 py-1.5 text-xs rounded-lg'
        : 'px-4 py-2 text-sm rounded-lg';
    const focus = 'transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed';
    const primary = `${base} inline-flex items-center justify-center gap-1.5 font-medium bg-orange-500 text-white hover:bg-orange-600 ${focus}`;
    const secondary = `${base} inline-flex items-center justify-center gap-1.5 font-medium border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 ${focus}`;
    const connectedStyle = `${base} inline-flex items-center justify-center gap-1.5 font-medium border border-gray-200 bg-white text-gray-700 hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700 ${focus}`;
    const softDanger = `${base} inline-flex items-center justify-center gap-1.5 font-medium border border-gray-300 bg-white text-gray-700 hover:border-red-200 hover:bg-red-50 hover:text-red-600 ${focus}`;
    const muted = `${base} inline-flex items-center justify-center gap-1.5 font-medium border border-gray-200 bg-gray-50 text-gray-500`;

    if (!userId) return null;

    if (current.status === 'accepted') {
        return (
            <button
                type="button"
                onClick={(event) => {
                    stop(event);
                    handleRemove(true);
                }}
                disabled={Boolean(loadingAction)}
                title="Click to disconnect"
                className={connectedStyle}
            >
                {loadingAction === 'remove' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5 text-emerald-600" />}
                Connected
            </button>
        );
    }

    if (current.status === 'pending') {
        if (current.is_requester) {
            return (
                <div className="inline-flex items-center gap-1.5" onClick={stop}>
                    <span
                        title="Request pending"
                        className={muted}
                    >
                        <Clock className="w-3.5 h-3.5" />
                        Pending
                    </span>
                    <button
                        type="button"
                        onClick={() => handleRemove(false)}
                        disabled={Boolean(loadingAction)}
                        title="Cancel connection request"
                        className={softDanger}
                    >
                        {loadingAction === 'remove' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                        Cancel
                    </button>
                </div>
            );
        }

        return (
            <div className="inline-flex items-center gap-2" onClick={stop}>
                <button
                    type="button"
                    onClick={() => handleRespond('accepted')}
                    disabled={Boolean(loadingAction)}
                    className={primary}
                >
                    {loadingAction === 'accepted' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    Accept
                </button>
                <button
                    type="button"
                    onClick={() => handleRespond('rejected')}
                    disabled={Boolean(loadingAction)}
                    className={secondary}
                >
                    {loadingAction === 'rejected' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                    Decline
                </button>
            </div>
        );
    }

    return (
        <>
            <button
                type="button"
                onClick={(event) => {
                    stop(event);
                    setNoteModalOpen(true);
                }}
                disabled={Boolean(loadingAction)}
                className={primary}
            >
                <UserPlus className="w-3.5 h-3.5" />
                Connect
            </button>
            {noteModalOpen && (
                <ConnectNoteModal
                    isOpen={noteModalOpen}
                    onClose={() => setNoteModalOpen(false)}
                    userName={userName}
                    loading={loadingAction === 'connect'}
                    onConfirm={handleConnect}
                />
            )}
        </>
    );
};

export default ConnectButton;
