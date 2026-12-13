import React, { createContext, useContext, useState, useEffect } from 'react';
import { BACKEND_URL } from '../lib/api';
import { auth, provider as googleProvider } from '../lib/firebase';
import { signInWithPopup, signOut } from 'firebase/auth';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('currentUser');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (e) {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);

  // ── Fetch the full saved profile from backend and merge into currentUser ──
  const fetchProfile = async (email) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/auth/profile/${encodeURIComponent(email)}`);
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      return data;
    } catch {
      return null;
    }
  };

  const login = async (email, password, expectedRole = null) => {
    try {
      const response = await fetch(BACKEND_URL + '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, expected_role: expectedRole })
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) throw new Error(data.detail || 'Login failed');

      // Merge fresh profile from DB on top of login response
      const profile = await fetchProfile(email);
      const mergedUser = profile ? { ...data.user, ...profile } : data.user;
      setCurrentUser(mergedUser);
      return { ...data, user: mergedUser };
    } catch (error) {
      console.error("Login error:", error);
      throw error;
    }
  };

  const register = async (email, password, role = 'user') => {
    try {
      const response = await fetch(BACKEND_URL + '/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role })
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) throw new Error(data.detail || 'Registration failed');

      setCurrentUser(data.user);
      return data;
    } catch (error) {
      console.error("Registration error:", error);
      throw error;
    }
  };

  const loginWithGoogle = async () => {
    try {
      console.log("[Authentication] Calling signInWithPopup...");
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      console.log("[Authentication] signInWithPopup succeeded. User:", user.email);

      const userData = {
        email: user.email,
        displayName: user.displayName,
        uid: user.uid,
        _id: user.uid,
        role: 'user'
      };
      // Do not prematurely set currentUser here. We wait for the backend fetch to get the full profile, 
      // avoiding race conditions that momentarily wipe 'age' and 'emergencyContact' from local state.

      // Auto-register Google user in MongoDB so they appear in Admin Dashboard
      try {
        // Try to register; if already registered the backend will return 400 (handled silently)
        await fetch(BACKEND_URL + '/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: user.email,
            password: `google_oauth_${user.uid}`,
            role: 'user',
          })
        });
      } catch (syncErr) {
        console.warn('Could not register Google user to backend:', syncErr);
      }

      try {
        // Log them in to fetch their preserved backend profile (phone, age, etc.)
        const loginRes = await fetch(BACKEND_URL + '/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: user.email,
            password: `google_oauth_${user.uid}`
          })
        });
        const data = await loginRes.json();
        if (loginRes.ok && data.user) {
          data.user.uid = user.uid;
          data.user._id = user.uid;
          data.user.displayName = data.user.displayName || user.displayName;

          // Always fetch the freshest profile from GET endpoint
          const profile = await fetchProfile(user.email);
          const mergedUser = profile ? { ...data.user, ...profile } : data.user;
          setCurrentUser(mergedUser);
          return { user: mergedUser };
        }
      } catch (fetchErr) {
        console.warn('Could not fetch existing profile data:', fetchErr);
      }

      // If backend login failed (e.g., user registered with normal password previously),
      // we can still fetch their profile from the GET endpoint directly using their email.
      const fallbackProfile = await fetchProfile(user.email);
      const finalUser = fallbackProfile ? { ...userData, ...fallbackProfile } : userData;
      
      setCurrentUser(finalUser);
      return { user: finalUser };
    } catch (error) {
      console.error("Google sign-in error:", error);
      if (error.code === 'auth/network-request-failed') {
        console.error("Authentication failed: Replace placeholder Firebase API Keys in frontend/src/firebase.js with your real Firebase credentials.");
      }
      throw error;
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Firebase sign-out error:", error);
    }
    setCurrentUser(null);
  };

  const resetPassword = async (email, newPassword) => {
    try {
      const response = await fetch(BACKEND_URL + '/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, new_password: newPassword })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || 'Password reset failed');
      return data;
    } catch (error) {
      console.error("Reset error:", error);
      throw error;
    }
  };

  const updateUser = (data) => {
    setCurrentUser(prev => ({ ...prev, ...data }));
  };

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('currentUser');
    }
    setLoading(false);
  }, [currentUser]);

  const value = {
    currentUser,
    login,
    register,
    loginWithGoogle,
    logout,
    resetPassword,
    updateUser,
    fetchProfile
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
