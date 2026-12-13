import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const AdminLogin = () => {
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
      if (res.user.role === 'superadmin' || res.user.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        setError('Access denied. This portal is for Administrators only.');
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
      background: 'linear-gradient(135deg, #0f0f1a 0%, #1a0a0a 50%, #0f0f1a 100%)',
      fontFamily: "'Inter', sans-serif",
      padding: '1rem'
    }}>
      {/* Glow background */}
      <div style={{
        position: 'fixed', top: '20%', left: '50%', transform: 'translate(-50%,-50%)',
        width: '500px', height: '500px',
        background: 'radial-gradient(circle, rgba(220,38,38,0.12) 0%, transparent 70%)',
        pointerEvents: 'none'
      }} />

      <div style={{
        width: '100%', maxWidth: '420px',
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: '20px',
        padding: '2.5rem',
        backdropFilter: 'blur(20px)',
        boxShadow: '0 25px 60px rgba(0,0,0,0.5)',
        position: 'relative', zIndex: 10
      }}>
        {/* Icon */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: '60px', height: '60px', borderRadius: '50%',
            background: 'rgba(220,38,38,0.15)',
            border: '1px solid rgba(220,38,38,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 1rem',
            fontSize: '1.75rem'
          }}>🔐</div>
          <h1 style={{ color: '#fff', fontSize: '1.6rem', fontWeight: 700, margin: '0 0 0.25rem' }}>
            Admin Portal
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.85rem', margin: 0 }}>
            Restricted Access — Authorized Administrators Only
          </p>
        </div>

        {/* Error banner */}
        {error && (
          <div style={{
            background: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.4)',
            borderRadius: '10px', padding: '0.75rem 1rem', marginBottom: '1.25rem',
            color: '#fca5a5', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem'
          }}>
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Email */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', color: 'rgba(255,255,255,0.6)', fontSize: '0.8rem', marginBottom: '0.5rem', fontWeight: 500 }}>
              Administrator Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={e => { setEmail(e.target.value); setError(''); }}
              placeholder="your-admin-email@gmail.com"
              style={{
                width: '100%', padding: '0.75rem 1rem', boxSizing: 'border-box',
                background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '10px', color: '#fff', fontSize: '0.95rem', outline: 'none',
                transition: 'border-color 0.2s'
              }}
              onFocus={e => e.target.style.borderColor = 'rgba(220,38,38,0.6)'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
            />
          </div>

          {/* Password */}
          <div style={{ marginBottom: '1.75rem' }}>
            <label style={{ display: 'block', color: 'rgba(255,255,255,0.6)', fontSize: '0.8rem', marginBottom: '0.5rem', fontWeight: 500 }}>
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={e => { setPassword(e.target.value); setError(''); }}
              placeholder="••••••••"
              style={{
                width: '100%', padding: '0.75rem 1rem', boxSizing: 'border-box',
                background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '10px', color: '#fff', fontSize: '0.95rem', outline: 'none',
                transition: 'border-color 0.2s'
              }}
              onFocus={e => e.target.style.borderColor = 'rgba(220,38,38,0.6)'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
            />
          </div>

          {/* Submit */}
          <button
            id="admin-login-btn"
            type="submit"
            disabled={loading}
            style={{
              width: '100%', padding: '0.85rem',
              background: loading ? 'rgba(220,38,38,0.4)' : 'linear-gradient(135deg, #dc2626, #b91c1c)',
              border: 'none', borderRadius: '10px',
              color: '#fff', fontSize: '1rem', fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
              boxShadow: loading ? 'none' : '0 4px 20px rgba(220,38,38,0.3)'
            }}
            onMouseOver={e => { if(!loading) e.target.style.transform = 'translateY(-1px)'; }}
            onMouseOut={e => { e.target.style.transform = 'translateY(0)'; }}
          >
            {loading ? '⏳ Authenticating...' : '🔓 Authenticate'}
          </button>
        </form>

        {/* Back links */}
        <div style={{ textAlign: 'center', marginTop: '1.5rem', display: 'flex', justifyContent: 'center', gap: '1.5rem' }}>
          <Link to="/login" style={{
            color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem', textDecoration: 'none',
            transition: 'color 0.2s'
          }}
            onMouseOver={e => e.target.style.color = 'rgba(255,255,255,0.6)'}
            onMouseOut={e => e.target.style.color = 'rgba(255,255,255,0.3)'}
          >
            ← User Login
          </Link>
          <Link to="/super-admin/login" style={{
            color: 'rgba(139,92,246,0.5)', fontSize: '0.8rem', textDecoration: 'none',
            transition: 'color 0.2s'
          }}
            onMouseOver={e => e.target.style.color = 'rgba(139,92,246,0.9)'}
            onMouseOut={e => e.target.style.color = 'rgba(139,92,246,0.5)'}
          >
            👑 Super Admin Portal →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
export { AdminLogin };
