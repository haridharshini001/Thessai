import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const SuperAdminLogin = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await login(email, password, 'admin');
      if (res.user.role === 'superadmin') {
        navigate('/super-admin/dashboard');
      } else {
        setError('Access denied. This portal is for Super Administrators only.');
      }
    } catch (err) {
      setError(err.message || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #0a0a1a 0%, #12082a 40%, #0a0a1a 100%)',
      fontFamily: "'Inter', sans-serif",
      padding: '1rem',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Animated background orbs */}
      <div style={{
        position: 'fixed', top: '10%', left: '60%',
        width: '600px', height: '600px',
        background: 'radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 65%)',
        pointerEvents: 'none', animation: 'pulse 6s ease-in-out infinite'
      }} />
      <div style={{
        position: 'fixed', bottom: '10%', left: '10%',
        width: '400px', height: '400px',
        background: 'radial-gradient(circle, rgba(251,191,36,0.08) 0%, transparent 65%)',
        pointerEvents: 'none', animation: 'pulse 8s ease-in-out infinite reverse'
      }} />

      <style>{`
        @keyframes pulse { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.1); opacity: 0.7; } }
        @keyframes shimmer { 0% { background-position: -200% center; } 100% { background-position: 200% center; } }
        #sa-email:focus, #sa-password:focus { border-color: rgba(139,92,246,0.7) !important; box-shadow: 0 0 0 3px rgba(139,92,246,0.15); }
        #sa-login-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 8px 30px rgba(139,92,246,0.5) !important; }
      `}</style>

      <div style={{
        width: '100%', maxWidth: '440px',
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(139,92,246,0.2)',
        borderRadius: '24px',
        padding: '2.5rem',
        backdropFilter: 'blur(24px)',
        boxShadow: '0 30px 70px rgba(0,0,0,0.6), 0 0 0 1px rgba(139,92,246,0.1) inset',
        position: 'relative', zIndex: 10
      }}>
        {/* Crown icon */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: '72px', height: '72px', borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(139,92,246,0.25) 0%, rgba(251,191,36,0.1) 100%)',
            border: '1px solid rgba(139,92,246,0.4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 1.25rem', fontSize: '2rem',
            boxShadow: '0 0 30px rgba(139,92,246,0.3)'
          }}>👑</div>
          <h1 style={{
            color: '#fff', fontSize: '1.7rem', fontWeight: 800, margin: '0 0 0.25rem',
            background: 'linear-gradient(135deg, #a78bfa 0%, #fbbf24 100%)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>
            Super Admin Portal
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.82rem', margin: 0 }}>
            🔒 Ultra-Restricted Access — Root Privileges Only
          </p>
        </div>

        {/* Warning badge */}
        <div style={{
          background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)',
          borderRadius: '10px', padding: '0.6rem 1rem', marginBottom: '1.5rem',
          color: 'rgba(167,139,250,0.8)', fontSize: '0.78rem', textAlign: 'center',
          letterSpacing: '0.03em'
        }}>
          ⚡ Full system control — All actions are logged and audited
        </div>

        {/* Error banner */}
        {error && (
          <div style={{
            background: 'rgba(220,38,38,0.12)', border: '1px solid rgba(220,38,38,0.35)',
            borderRadius: '10px', padding: '0.75rem 1rem', marginBottom: '1.25rem',
            color: '#fca5a5', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem'
          }}>
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Email */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', color: 'rgba(167,139,250,0.8)', fontSize: '0.78rem', marginBottom: '0.5rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Super Administrator Email
            </label>
            <input
              id="sa-email"
              type="email"
              required
              value={email}
              onChange={e => { setEmail(e.target.value); setError(''); }}
              placeholder="superadmin@theesai.com"
              style={{
                width: '100%', padding: '0.8rem 1rem', boxSizing: 'border-box',
                background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '12px', color: '#fff', fontSize: '0.95rem', outline: 'none',
                transition: 'all 0.2s'
              }}
            />
          </div>

          {/* Password */}
          <div style={{ marginBottom: '1.75rem' }}>
            <label style={{ display: 'block', color: 'rgba(167,139,250,0.8)', fontSize: '0.78rem', marginBottom: '0.5rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Master Password
            </label>
            <input
              id="sa-password"
              type="password"
              required
              value={password}
              onChange={e => { setPassword(e.target.value); setError(''); }}
              placeholder="••••••••••••"
              style={{
                width: '100%', padding: '0.8rem 1rem', boxSizing: 'border-box',
                background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '12px', color: '#fff', fontSize: '0.95rem', outline: 'none',
                transition: 'all 0.2s'
              }}
            />
          </div>

          {/* Submit */}
          <button
            id="sa-login-btn"
            type="submit"
            disabled={loading}
            style={{
              width: '100%', padding: '0.9rem',
              background: loading
                ? 'rgba(139,92,246,0.3)'
                : 'linear-gradient(135deg, #7c3aed, #a855f7)',
              border: 'none', borderRadius: '12px',
              color: '#fff', fontSize: '1rem', fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.25s',
              boxShadow: loading ? 'none' : '0 4px 20px rgba(139,92,246,0.4)',
              letterSpacing: '0.02em'
            }}
          >
            {loading ? '⏳ Authenticating Root Access...' : '👑 Authenticate as Super Admin'}
          </button>
        </form>

        {/* Links */}
        <div style={{ textAlign: 'center', marginTop: '1.75rem', display: 'flex', justifyContent: 'center', gap: '1.5rem' }}>
          <Link to="/admin/login" style={{
            color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem', textDecoration: 'none',
            transition: 'color 0.2s'
          }}
            onMouseOver={e => e.target.style.color = 'rgba(255,255,255,0.6)'}
            onMouseOut={e => e.target.style.color = 'rgba(255,255,255,0.3)'}
          >
            → Admin Portal
          </Link>
          <Link to="/login" style={{
            color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem', textDecoration: 'none',
            transition: 'color 0.2s'
          }}
            onMouseOver={e => e.target.style.color = 'rgba(255,255,255,0.6)'}
            onMouseOut={e => e.target.style.color = 'rgba(255,255,255,0.3)'}
          >
            ← User Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminLogin;
export { SuperAdminLogin };
