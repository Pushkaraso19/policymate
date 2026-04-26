import React, { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import MarketingHeader from '@/components/Navbar';
import MarketingFooter from '@/components/Footer';
import '@/styles/landing-page.css';
import '@/styles/login-page.css';

const LoginPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const canSubmit = formData.email.trim() !== '' && formData.password.trim() !== '';
  const emailInputRef = useRef(null);
  const passwordInputRef = useRef(null);

  const validateForm = () => {
    const nextErrors = {};
    const email = formData.email.trim();
    const password = formData.password.trim();

    if (!email) {
      nextErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = 'Please enter a valid email address';
    }

    if (!password) {
      nextErrors.password = 'Password is required';
    }

    return nextErrors;
  };

  const focusFirstInvalidField = (fieldErrors) => {
    if (fieldErrors.email && emailInputRef.current) {
      emailInputRef.current.focus();
      return;
    }
    if (fieldErrors.password && passwordInputRef.current) {
      passwordInputRef.current.focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    const fieldErrors = validateForm();
    setErrors(fieldErrors);
    setApiError('');
    setSuccessMessage('');

    if (Object.keys(fieldErrors).length) {
      focusFirstInvalidField(fieldErrors);
      return;
    }

    setLoading(true);
    try {
      await login(formData.email.trim(), formData.password.trim());
      setSuccessMessage('Signed in successfully. Redirecting...');
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (error) {
      const detail = error?.response?.data?.detail || '';
      const normalizedDetail = String(detail).toLowerCase();
      if (normalizedDetail.includes('invalid')) {
        setApiError('Invalid email or password');
      } else if (error?.response) {
        setApiError('Something went wrong. Please try again.');
      } else {
        setApiError('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
    setApiError('');
  };

  return (
    <div className="pm-root pm-login-root">
      <MarketingHeader />

      <main className="pm-login-main">
        <div className="pm-login-grid-bg" />

        <div className="pm-login-shell">
          <div className="pm-login-media" aria-hidden="true">
            <div className="pm-login-side-image-wrap">
              <img src="/Login%20Page.png" alt="Insurance assistant illustration" className="pm-login-side-image" />
            </div>
          </div>

          <div className="pm-login-panel">
            <h1 className="pm-login-title" data-testid="login-heading">Welcome Back</h1>
            <p className="pm-login-subtitle">Sign in to continue comparing policies with AI-backed guidance.</p>

            <div className="pm-auth-live-region" aria-live="polite">
              {successMessage ? <p className="pm-auth-success">{successMessage}</p> : null}
            </div>

            <form onSubmit={handleSubmit} className="pm-login-card" data-testid="login-form">
              <div className="space-y-2">
                <Label htmlFor="email" className="pm-login-label">Email</Label>
                <Input
                  ref={emailInputRef}
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  value={formData.email}
                  onChange={(e) => handleFieldChange('email', e.target.value)}
                  required
                  className="pm-login-input"
                  data-testid="login-email-input"
                />
                {errors.email ? <p className="pm-auth-field-error">{errors.email}</p> : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="pm-login-label">Password</Label>
                <div className="pm-auth-password-wrap">
                  <Input
                    ref={passwordInputRef}
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    value={formData.password}
                    onChange={(e) => handleFieldChange('password', e.target.value)}
                    required
                    className="pm-login-input pm-auth-password-input"
                    data-testid="login-password-input"
                  />
                  <button
                    type="button"
                    className="pm-auth-password-toggle"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password ? <p className="pm-auth-field-error">{errors.password}</p> : null}
              </div>

              {apiError ? <p className="pm-auth-submit-error" aria-live="polite">{apiError}</p> : null}

              <Button
                type="submit"
                className="pm-login-submit"
                disabled={loading || !canSubmit}
                data-testid="login-submit-btn"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4" aria-hidden="true" />
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>

              <div className="pm-login-switch">
                <span>Don't have an account? </span>
                <Link to="/register" className="pm-login-switch-link" data-testid="register-link">
                  Sign up
                </Link>
              </div>
            </form>
          </div>
        </div>
      </main>

      <MarketingFooter showBrandLogo={false} />
    </div>
  );
};

export default LoginPage;