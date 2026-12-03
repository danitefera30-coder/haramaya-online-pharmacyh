
import { useState } from 'react';
import './Auth.css';

const API_URL = 'http://10.232.95.15:3000/api';

function Login({ onLogin, onRegister, onBack }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || 'Login failed.');
      }

      if (!data.token || !data.user) {
        throw new Error('Invalid server response.');
      }

      if (!['customer', 'admin', 'pharmacist'].includes(data.user.role)) {
        throw new Error('Your account does not have access.');
      }

      if (typeof onLogin === 'function') {
        onLogin(data);
      } else {
        throw new Error('Login callback is missing.');
      }

    } catch (error) {
      setMessage(error.message || 'Unable to connect to the server.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">

        <div className="auth-logo">💊</div>

        <h1>Welcome Back!</h1>

        <p className="auth-subtitle">
          Sign in to your Haramaya Pharmacy account
        </p>

        <form onSubmit={handleLogin}>

          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <label>Password</label>

          <div className="password-field">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword(prev => !prev)}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          {message && (
            <p className="auth-error">{message}</p>
          )}

          <button
            className="auth-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>

        </form>

        <p className="auth-switch">
          Don't have an account?
          <button type="button" onClick={onRegister}>
            Create Account
          </button>
        </p>

        <button
          className="auth-back"
          type="button"
          onClick={onBack}
        >
          ← Back to Pharmacy
        </button>

      </div>
    </div>
  );
}

export default Login;
