import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ChefHat, Mail, ArrowLeft, Clock } from 'lucide-react';
import api from '../services/api';

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [emailSent, setEmailSent] = useState(false);
    const [countdown, setCountdown] = useState(0);

    useEffect(() => {
        if (countdown > 0) {
            const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [countdown]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            await api.post('/auth/reset-password', { email });
            
            setEmailSent(true);
            setCountdown(60); // Start 60 second countdown
            toast.success('Password reset instructions sent to your email!');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to send reset email. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        if (countdown > 0) return;
        
        setLoading(true);
        try {
            await api.post('/auth/reset-password', { email });
            setCountdown(60); // Restart countdown
            toast.success('Reset email sent again!');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to resend email. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-orange-50 to-white flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                {/* Logo */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-orange-400 rounded-2xl mb-4">
                        <ChefHat className="w-9 h-9 text-white" />
                    </div>
                    <h1 className="text-3xl font-bold text-gray-900">Forgot Password?</h1>
                    <p className="text-gray-600 mt-2">
                        {emailSent 
                            ? "Check your email for reset instructions"
                            : "Enter your email to reset your password"
                        }
                    </p>
                </div>

                {/* Form */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
                    {!emailSent ? (
                        <form onSubmit={handleSubmit} className="space-y-5">
                            {/* Email */}
                            <div>
                                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                                    Email Address
                                </label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                    <input
                                        id="email"
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full pl-11 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none transition-all"
                                        placeholder="you@example.com"
                                        required
                                    />
                                </div>
                            </div>

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-orange-400 hover:bg-orange-500 text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? 'Sending...' : 'Send Reset Link'}
                            </button>
                        </form>
                    ) : (
                        <div className="text-center py-4">
                            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Mail className="w-8 h-8 text-green-600" />
                            </div>
                            <p className="text-gray-700 mb-6">
                                We've sent password reset instructions to <strong>{email}</strong>
                            </p>
                            <p className="text-sm text-gray-600 mb-4">
                                Didn't receive the email? Check your spam folder or resend.
                            </p>
                            
                            {/* Resend Button with Countdown */}
                            <div className="space-y-3">
                                <button
                                    onClick={handleResend}
                                    disabled={countdown > 0 || loading}
                                    className="w-full bg-orange-400 hover:bg-orange-500 text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {countdown > 0 ? (
                                        <>
                                            <Clock className="w-4 h-4" />
                                            Resend in {countdown}s
                                        </>
                                    ) : loading ? (
                                        'Sending...'
                                    ) : (
                                        <>
                                            <Mail className="w-4 h-4" />
                                            Resend Email
                                        </>
                                    )}
                                </button>
                                
                                <button
                                    onClick={() => {
                                        setEmailSent(false);
                                        setCountdown(0);
                                    }}
                                    className="text-orange-500 hover:text-orange-600 font-medium text-sm"
                                >
                                    Try another email
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Back to Login */}
                    <div className="mt-6 pt-6 border-t border-gray-200">
                        <Link 
                            to="/login" 
                            className="flex items-center justify-center gap-2 text-sm text-gray-600 hover:text-gray-900 font-medium transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            Back to Login
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword;
