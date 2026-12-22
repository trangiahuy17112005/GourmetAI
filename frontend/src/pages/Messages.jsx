import Sidebar from '../components/Sidebar';
import ChatWidget from '../components/community/ChatWidget';
import { MessageCircle } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

const Messages = () => {
    const [searchParams] = useSearchParams();
    const conversationId = searchParams.get('conversationId');

    return (
                <div className="min-h-screen bg-gray-50">
                    <Sidebar />
                    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                        <header className="mb-5 flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
                                <MessageCircle className="h-5 w-5" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-gray-900">Messages</h1>
                                <p className="mt-0.5 text-sm text-gray-500">Chat privately with your connections.</p>
                            </div>
                        </header>
                        <ChatWidget fullPage initialConversationId={conversationId} />
                    </main>
                </div>
    );
};

export default Messages;
