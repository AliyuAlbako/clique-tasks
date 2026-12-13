
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login({
        identifier: identifier.trim(),
        password,
      });

      navigate('/dashboard', { replace: true });
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        typeof detail === 'string'
          ? detail
          : 'Unable to sign in. Please check your details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-layout">
      <section className="auth-brand-panel">
        <div className="brand-logo">
          <div className="brand-icon">C</div>
          <span>Clique Tasks</span>
        </div>

        <div className="brand-content">
          <span className="eyebrow">YOUR PRODUCTIVITY SPACE</span>

          <h1>
            Make room for
            <br />
            what <span>matters.</span>
          </h1>

          <p>
            Organise your tasks, stay focused and make
            meaningful progress every day.
          </p>

          <div className="brand-decoration">
            <div className="decoration-card">
              <div className="decoration-check">✓</div>
              <div>
                <strong>Plan your day</strong>
                <small>One task at a time.</small>
              </div>
            </div>

            <div className="decoration-card second-card">
              <div className="decoration-check">✓</div>
              <div>
                <strong>Track your progress</strong>
                <small>Celebrate every win.</small>
              </div>
            </div>
          </div>
        </div>

        <div className="brand-footer">
          © {new Date().getFullYear()} Clique Tasks
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-wrapper">
          <div className="mobile-brand">
            <div className="brand-icon">C</div>
            <span>Clique Tasks</span>
          </div>

          <div className="form-heading">
            <span className="eyebrow">WELCOME BACK</span>
            <h2>Sign in to your account</h2>
            <p>Enter your details to continue where you left off.</p>
          </div>

          <form onSubmit={handleSubmit}>
            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="identifier">Email or username</label>
              <input
                id="identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Enter your email or username"
                autoComplete="username"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>

              <div className="password-wrapper">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="primary-button"
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Sign in'}
              {!submitting && <span>→</span>}
            </button>
          </form>

          <p className="auth-switch">
            Don't have an account?
            <Link to="/register"> Create account</Link>
          </p>

          <p className="form-legal">
            By continuing, you agree to use Clique Tasks responsibly.
          </p>
        </div>
      </section>
    </main>
  );
}

export default Login;
