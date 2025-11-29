import React, { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import api, { apiCall } from '../../utils/api';
import './LoginForm.css';

interface LoginResponse {
  token: string;
  user: {
    id: string;
    username: string;
  };
}

const LoginForm: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const validateForm = (): boolean => {
    if (!username.trim()) {
      setError('Username is required');
      return false;
    }
    if (!password) {
      setError('Password is required');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    const { data, error: apiError } = await apiCall<LoginResponse>(
      () => api.post('/api/auth/login', { username, password })
    );

    setLoading(false);

    if (apiError) {
      setError(apiError);
      return;
    }

    if (data) {
      login(data.token, data.user);
      navigate('/dashboard');
    }
  };

  return (
    <div className="login-form-container">
      <form onSubmit={handleSubmit} className="login-form">
        <div className="login-header">
          <div className="login-logo">📊</div>
          <h1>QR Tracking System</h1>
          <p>Sign in to your account</p>
        </div>
        
        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}

        <div className="form-group">
          <label htmlFor="username">Username</label>
          <input
            type="text"
            id="username"
            placeholder="Enter your username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={loading}
            className={error && !username ? 'error' : ''}
            autoComplete="username"
            autoFocus
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            type="password"
            id="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            className={error && !password ? 'error' : ''}
            autoComplete="current-password"
          />
        </div>

        <button 
          type="submit" 
          className="login-button"
          disabled={loading}
        >
          {loading ? '🔄 Logging in...' : '🔐 Login'}
        </button>

        <div className="login-footer">
          Default credentials: admin / admin123
        </div>
      </form>
    </div>
  );
};

export default LoginForm;
