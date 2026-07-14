import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { login, loading, error } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    await login(email, password);
    navigate('/home');
  }

  return (
    <div className="login-root">
      <div className="login-logo">🚪</div>
      <h2 className="text-center" style={{ margin: '0 0 4px' }}>Smart Door</h2>
      <p className="text-center text-secondary" style={{ marginTop: 0 }}>
        Sign in to monitor your door, anywhere.
      </p>

      <form onSubmit={handleSubmit} style={{ marginTop: 24 }}>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <p className="text-danger text-center" style={{ fontSize: 13 }}>{error}</p>}
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign In'}
        </button>
      </form>

      <p className="text-secondary text-center" style={{ fontSize: 11, marginTop: 16 }}>
        Local/dev login — any credentials work today.<br />JWT-based auth will replace this.
      </p>
    </div>
  );
}
