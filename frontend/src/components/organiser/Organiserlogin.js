import React, { useEffect, useState } from 'react';

const OrganiserLogin = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(false);

    useEffect(() => {
        // 1. Inject Tailwind CSS CDN if not present
        if (!document.querySelector('script[src*="tailwindcss"]')) {
            const twScript = document.createElement('script');
            twScript.src = 'https://cdn.tailwindcss.com';
            document.head.appendChild(twScript);
        }

        // 2. Inject Lucide Icons CDN if not present
        if (!document.querySelector('script[src*="lucide"]')) {
            const lucideScript = document.createElement('script');
            lucideScript.src = 'https://unpkg.com/lucide@latest';
            document.head.appendChild(lucideScript);
        }

        // 3. Inject Custom CSS Styles for Nav & Inputs
        const styleId = 'custom-login-styles';
        if (!document.getElementById(styleId)) {
            const styleEl = document.createElement('style');
            styleEl.id = styleId;
            styleEl.innerHTML = `
                .glass-nav {
                    background: rgba(255, 255, 255, 0.85);
                    backdrop-filter: blur(12px);
                    -webkit-backdrop-filter: blur(12px);
                }
            `;
            document.head.appendChild(styleEl);
        }

        // 4. Initialize Lucide Icons after mount
        const timer = setTimeout(() => {
            if (window.lucide) {
                window.lucide.createIcons();
            }
        }, 200);

        return () => clearTimeout(timer);
    }, []);

    const handleSubmit = (e) => {
        e.preventDefault();
        // Add your login authentication logic here
        console.log({ email, password, rememberMe });
    };

    const handleGoogleSignIn = () => {
        // Add Google OAuth login logic here
        console.log('Google Sign-In Triggered');
    };

    return (
        <div className="min-h-screen w-full bg-gradient-to-br from-amber-700/40 via-teal-800/60 to-indigo-900 flex flex-col items-center justify-start text-white font-sans relative overflow-x-hidden p-4">

            {/* Main Login Container */}
            <main className="w-full max-w-md my-auto z-10 py-8">
                {/* Solid White Card */}
                <div className="bg-white rounded-3xl p-8 shadow-2xl border border-slate-100">
                    
                    {/* Heading Area */}
                    <div className="text-center mb-8">
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-1">
                            Organizer Portal
                        </h1>
                        <p className="text-sm text-slate-500">
                            Please sign in to your dashboard
                        </p>
                    </div>

                    {/* Login Form */}
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
                                Email Address
                            </label>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="organizer@thees.ai"
                                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:border-blue-500 transition-all"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
                                Password
                            </label>
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:border-blue-500 transition-all"
                            />
                        </div>

                        {/* Remember me & Forgot Password */}
                        <div className="flex items-center justify-between text-xs text-slate-600">
                            <label className="flex items-center space-x-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                    className="rounded border-slate-300 text-blue-600 focus:ring-0 bg-slate-50"
                                />
                                <span>Remember me</span>
                            </label>
                            <a href="#" className="text-slate-500 hover:text-slate-900 transition-colors">
                                Forgot Password?
                            </a>
                        </div>

                        {/* Primary Sign In Button */}
                        <button
                            type="submit"
                            className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl shadow-lg shadow-blue-600/30 transition-all duration-200 text-sm"
                        >
                            Sign In to Dashboard
                        </button>

                        <div className="relative flex py-2 items-center">
                            <div className="flex-grow border-t border-slate-200"></div>
                            <span className="flex-shrink mx-4 text-slate-400 text-[10px] tracking-widest uppercase">
                                Or continue with
                            </span>
                            <div className="flex-grow border-t border-slate-200"></div>
                        </div>

                        {/* Google Sign-In Button */}
                        <button
                            type="button"
                            onClick={handleGoogleSignIn}
                            className="w-full py-3 px-4 bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium rounded-xl border border-slate-200 flex items-center justify-center space-x-2 transition-all text-sm"
                        >
                            <svg className="w-4 h-4" viewBox="0 0 24 24">
                                <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.6 3.6 1.7 7.4l3.7 2.9C6.3 7.3 8.9 5 12 5z"/>
                                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"/>
                                <path fill="#FBBC05" d="M5.4 14.7c-.2-.7-.4-1.5-.4-2.7s.2-2 .4-2.7L1.7 6.4C.6 8.6 0 10.2 0 12s.6 3.4 1.7 5.6l3.7-2.9z"/>
                                <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.7-2.3-6.6-5.3L1.7 15.9C3.6 19.7 7.4 23 12 23z"/>
                            </svg>
                            <span>Google Sign-In</span>
                        </button>
                    </form>

                    {/* Footer link */}
                    <div className="text-center mt-6 text-xs text-slate-500">
                        Don't have an organization account?{' '}
                        <a href="#" className="text-blue-600 font-medium hover:underline">
                            Apply here
                        </a>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default OrganiserLogin;