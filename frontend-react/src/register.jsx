
import { useState } from 'react';
import './Auth.css';

const API_URL = 'http://10.232.95.15:3000/api';

function Register({ onRegistered, onLogin, onBack }) {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: ''
  });

  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  function handleChange(e) {
    const { name, value } = e.target;

    setForm(prev => ({
      ...prev,
      [name]: value
    }));
  }

  async function handleRegister(e) {
    e.preventDefault();
    setMessage('');

    if (form.password.length < 8) {
      setMessage('Password must contain at least 8 characters.');
      return;
    }

    if (form.password !== confirmPassword) {
      setMessage('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(form)
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed.');
      }

      setMessage('Account created successfully!');

      if (typeof onRegistered === 'function') {
        onRegistered(data);
      } else if (typeof onLogin === 'function') {
        onLogin();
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

        <h1>Create Account</h1>

        <p className="auth-subtitle">
          Join Haramaya Online Pharmacy
        </p>

        <form onSubmit={handleRegister}>

          <label>Full Name</label>
          <input
            type="text"
            name="full_name"
            placeholder="Enter your full name"
            value={form.full_name}
            onChange={handleChange}
            required
          />

          <label>Email Address</label>
          <input
            type="email"
            name="email"
            placeholder="Enter your email"
            value={form.email}
            onChange={handleChange}
            required
          />

          <label>Phone Number</label>
          <input
            type="tel"
            name="phone"
            placeholder="Enter your phone number"
            value={form.phone}
            onChange={handleChange}
            required
          />

          <label>Password</label>
          <div className="password-field">
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              placeholder="Minimum 8 characters"
              value={form.password}
              onChange={handleChange}
              minLength={8}
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword(prev => !prev)}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          <label>Confirm Password</label>
          <input
            type="password"
            placeholder="Confirm your password"
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            required
          />

          {message && (
            <p className="auth-error">{message}</p>
          )}

          <button
            className="auth-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>

        </form>

        <p className="auth-switch">
          Already have an account?
          <button type="button" onClick={onLogin}>
            Sign In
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

export default Register;
