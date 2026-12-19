import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/auth-context';

const OAuthCallback = () => {
    const [searchParams] = useSearchParams();
    const { completeOAuth } = useAuth();
    const navigate = useNavigate();
    const handledRef = useRef(false);

    useEffect(() => {
        // Guard against React StrictMode double-invoking effects in development.
        if (handledRef.current) return;
        handledRef.current = true;

        const code = searchParams.get('code');
        if (!code) {
            navigate('/login?oauth=error', { replace: true });
            return;
        }

        const finishLogin = async () => {
            const result = await completeOAuth(code);
            if (result.success) {
                toast.success('Welcome back!');
                navigate('/', { replace: true });
            } else {
                navigate('/login?oauth=error', { replace: true });
            }
        };

        finishLogin();
    }, [completeOAuth, navigate, searchParams]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-white">
            <div className="text-center">
                <div className="w-10 h-10 mx-auto border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="mt-4 text-gray-600">Signing you in...</p>
            </div>
        </div>
    );
};

export default OAuthCallback;
