import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { speakNotification } from '../../lib/notificationVoice';

export const UserLogin = () => {
  const { login, register, loginWithGoogle, resetPassword } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [isReset, setIsReset] = useState(false);
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isReset) {
        await resetPassword(email, password);
        const msg = "Password successfully reset! You can now sign in.";
        toast.success(msg);
        speakNotification(msg, 'English');
        setIsReset(false);
        setPassword('');
        return;
      }

      if (isLogin) {
        const res = await login(email, password, 'user'); // Ensure they are a 'user' or fail
        const user = res?.user;
        if (user && user.onboarding_completed) {
          navigate('/');
        } else {
          navigate('/onboarding');
        }
      } else {
        await register(email, password, 'user');
        navigate('/onboarding');
      }
    } catch (err) {
      toast.error(err.message);
      speakNotification(err.message, 'English');
    }
  };

  const handleGoogleSignIn = async () => {
    if (isGoogleLoading) return;
    setIsGoogleLoading(true);
    console.log("[Authentication] Starting Google Sign-In flow...");
    try {
      const res = await loginWithGoogle();
      console.log("[Authentication] Google Sign-In successful. Routing user...");
      const user = res?.user;
      if (user && user.onboarding_completed) {
        navigate('/');
      } else {
        navigate('/onboarding');
      }
    } catch (err) {
      console.error("[Authentication] Google Sign-In failed with code:", err.code);

      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        console.log("[Authentication] User cancelled the popup or popup was blocked by browser.");
        toast.info("Google Sign-In was cancelled.");
      } else if (err.code === 'auth/network-request-failed') {
        toast.error("Network error. Please check your internet connection and try again.");
      } else {
        toast.error(err.message || "An unexpected error occurred during Google Sign-In.");
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  // Shared Google button, reused on both faces
  const GoogleButton = () => (
    <button
      disabled={isGoogleLoading}
      onClick={handleGoogleSignIn}
      className={`group mt-6 w-full py-3 px-4 flex items-center justify-center border border-white/20 text-white rounded-xl font-medium transition-all duration-300 backdrop-blur-sm ${
        isGoogleLoading ? 'bg-white/10 opacity-70 cursor-not-allowed' : 'bg-white/5 hover:bg-white/10'
      }`}
    >
      {isGoogleLoading ? (
        <div className="flex items-center">
          <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          Authenticating...
        </div>
      ) : (
        <>
          <img
            src="https://www.svgrepo.com/show/475656/google-color.svg"
            alt="Google"
            className="w-5 h-5 mr-3 group-hover:animate-bounce"
          />
          Google Sign-In
        </>
      )}
    </button>
  );

  return (
    <div className="min-h-screen pt-20 flex items-center justify-center bg-gray-900 bg-opacity-95 text-white bg-[url('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop')] bg-cover bg-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-0"></div>

      <div className="relative z-10 w-full max-w-md m-4" style={{ perspective: 1400 }}>
        <motion.div
          style={{ transformStyle: 'preserve-3d', position: 'relative' }}
          animate={{ rotateY: isLogin ? 0 : 180 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >

          {/* ===================== FRONT FACE: SIGN IN / RESET ===================== */}
          <div
            style={{ backfaceVisibility: 'hidden' }}
            className="p-8 rounded-3xl bg-white/10 backdrop-blur-xl border border-white/20 shadow-2xl"
          >
            <div className="text-center mb-8">
              <h2 className="text-3xl font-extrabold tracking-tight text-white mb-2">
                {isReset ? 'Reset Password' : 'Welcome Back'}
              </h2>
              <p className="text-gray-200">
                {isReset ? 'Enter your new password below' : 'Please sign in to your dashboard'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-100 mb-1">Email</label>
                <input
                  type="email"
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-white placeholder-gray-400"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-200 mb-1">
                  {isReset ? 'New Password' : 'Password'}
                </label>
                <input
                  type="password"
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-white placeholder-gray-400"
                  placeholder={isReset ? "Enter new password" : "••••••••"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>

              {!isReset && (
                <div className="flex items-center justify-between text-sm">
                  <label className="flex items-center text-gray-300 cursor-pointer hover:text-white transition">
                    <input type="checkbox" className="mr-2 rounded border-gray-600 bg-gray-800 focus:ring-blue-500" />
                    Remember me
                  </label>
                  <button type="button" onClick={() => setIsReset(true)} className="text-blue-400 hover:text-blue-300 transition">Forgot Password?</button>
                </div>
              )}

              <button
                type="submit"
                className="btn-sheen w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-medium shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-0.5">
                <span className="relative z-10">{isReset ? 'Reset Password' : 'Sign In'}</span>
              </button>
            </form>

            {isReset ? (
              <div className="mt-8 text-center">
                <button
                  onClick={() => setIsReset(false)}
                  className="text-sm text-gray-300 hover:text-white transition-colors"
                >
                  ← Back to Login
                </button>
              </div>
            ) : (
              <>
                <div className="mt-8 flex items-center justify-between">
                  <span className="border-b border-gray-600 w-1/5 lg:w-1/4"></span>
                  <span className="text-xs text-center text-gray-400 uppercase">Or continue with</span>
                  <span className="border-b border-gray-600 w-1/5 lg:w-1/4"></span>
                </div>

                <GoogleButton />

                <p className="mt-8 text-center text-sm text-gray-300">
                  Don't have an account?{' '}
                  <button
                    onClick={() => setIsLogin(false)}
                    className="text-blue-400 hover:text-blue-300 font-medium bg-transparent border-none focus:outline-none cursor-pointer"
                  >
                    Sign up
                  </button>
                </p>

                <div className="mt-6 text-center border-t border-white/10 pt-4">
                  <Link to="/admin/login" className="text-xs text-gray-400 hover:text-white transition-colors flex items-center justify-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    Access Admin Portal
                  </Link>
                </div>
              </>
            )}
          </div>

          {/* ===================== BACK FACE: SIGN UP ===================== */}
          <div
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', position: 'absolute', inset: 0 }}
            className="p-8 rounded-3xl bg-white/10 backdrop-blur-xl border border-white/20 shadow-2xl"
          >
            <div className="text-center mb-8">
              <h2 className="text-3xl font-extrabold tracking-tight text-white mb-2">Create Account</h2>
              <p className="text-gray-200">Sign up to get started</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-100 mb-1">Email</label>
                <input
                  type="email"
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-white placeholder-gray-400"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-200 mb-1">Password</label>
                <input
                  type="password"
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-white placeholder-gray-400"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>

              <button
                type="submit"
                className="btn-sheen w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-medium shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-0.5">
                <span className="relative z-10">Sign Up</span>
              </button>
            </form>
            
            <div className="mt-8 flex items-center justify-between">
              <span className="border-b border-gray-600 w-1/5 lg:w-1/4"></span>
              <span className="text-xs text-center text-gray-400 uppercase">Or continue with</span>
              <span className="border-b border-gray-600 w-1/5 lg:w-1/4"></span>
            </div>

            <GoogleButton />

            <p className="mt-8 text-center text-sm text-gray-300">
              Already have an account?{' '}
              <button
                onClick={() => setIsLogin(true)}
                className="text-blue-400 hover:text-blue-300 font-medium bg-transparent border-none focus:outline-none cursor-pointer"
              >
                Sign in
              </button>
            </p>

            <div className="mt-6 text-center border-t border-white/10 pt-4">
              <Link to="/admin/login" className="text-xs text-gray-400 hover:text-white transition-colors flex items-center justify-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Access Admin Portal
              </Link>
            </div>
          </div>

        </motion.div>
      </div>
    </div>
  );
};

export default UserLogin;