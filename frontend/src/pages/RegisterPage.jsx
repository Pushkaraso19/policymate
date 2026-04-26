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
import '@/styles/register-page.css';

const RegisterPage = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const canSubmit =
    formData.full_name.trim() !== '' &&
    formData.email.trim() !== '' &&
    formData.password.trim() !== '' &&
    formData.confirmPassword.trim() !== '';
  const nameInputRef = useRef(null);
  const emailInputRef = useRef(null);
  const passwordInputRef = useRef(null);
  const confirmPasswordInputRef = useRef(null);

  const getPasswordStrength = (password) => {
    const pwd = password.trim();
    if (pwd.length < 8) return 'weak';

    let score = 0;
    if (/[a-z]/.test(pwd)) score += 1;
    if (/[A-Z]/.test(pwd)) score += 1;
    if (/\d/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

    if (score >= 3 && pwd.length >= 10) return 'strong';
    if (score >= 2) return 'medium';
    return 'weak';
  };

  const passwordStrength = getPasswordStrength(formData.password);
  const confirmPasswordStatus = (() => {
    if (!formData.confirmPassword) return '';
    return formData.password === formData.confirmPassword ? 'match' : 'mismatch';
  })();

  const validateForm = () => {
    const nextErrors = {};
    const name = formData.full_name.trim();
    const email = formData.email.trim();
    const password = formData.password.trim();
    const confirmPassword = formData.confirmPassword.trim();

    if (!name) {
      nextErrors.full_name = 'Full name is required';
    }

    if (!email) {
      nextErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = 'Please enter a valid email address';
    }

    if (!password) {
      nextErrors.password = 'Password is required';
    } else if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters';
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password';
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }

    return nextErrors;
  };

  const focusFirstInvalidField = (fieldErrors) => {
    if (fieldErrors.full_name && nameInputRef.current) {
      nameInputRef.current.focus();
      return;
    }
    if (fieldErrors.email && emailInputRef.current) {
      emailInputRef.current.focus();
      return;
    }
    if (fieldErrors.password && passwordInputRef.current) {
      passwordInputRef.current.focus();
      return;
    }
    if (fieldErrors.confirmPassword && confirmPasswordInputRef.current) {
      confirmPasswordInputRef.current.focus();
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
      await register(formData.email.trim(), formData.password.trim(), formData.full_name.trim());
      setSuccessMessage('Account created successfully. Redirecting...');
      toast.success('Account created successfully!');
      navigate('/dashboard');
    } catch (error) {
      const detail = error?.response?.data?.detail || '';
      const normalizedDetail = String(detail).toLowerCase();
      if (normalizedDetail.includes('already')) {
        setApiError('An account with this email already exists');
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
    <div className="pm-root pm-register-root">
      <MarketingHeader />

      <main className="pm-register-main">
        <div className="pm-register-grid-bg" />

        <div className="pm-register-shell">
          <div className="pm-register-media" aria-hidden="true">
            <div className="pm-register-side-image-wrap">
              <img src="/Login%20Page.png" alt="Insurance assistant illustration" className="pm-register-side-image" />
            </div>
          </div>

          <div className="pm-register-panel">
            <h1 className="pm-register-title" data-testid="register-heading">Create Account</h1>
            <p className="pm-register-subtitle">Set up your profile and get recommendations tailored to your goals and budget.</p>

            <div className="pm-auth-live-region" aria-live="polite">
              {successMessage ? <p className="pm-auth-success">{successMessage}</p> : null}
            </div>

            <form onSubmit={handleSubmit} className="pm-register-card" data-testid="register-form">
              <div className="space-y-2">
                <Label htmlFor="full_name" className="pm-register-label">Full Name</Label>
                <Input
                  ref={nameInputRef}
                  id="full_name"
                  type="text"
                  placeholder="John Doe"
                  autoComplete="name"
                  value={formData.full_name}
                  onChange={(e) => handleFieldChange('full_name', e.target.value)}
                  required
                  className="pm-register-input"
                  data-testid="register-name-input"
                />
                {errors.full_name ? <p className="pm-auth-field-error">{errors.full_name}</p> : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="pm-register-label">Email</Label>
                <Input
                  ref={emailInputRef}
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  value={formData.email}
                  onChange={(e) => handleFieldChange('email', e.target.value)}
                  required
                  className="pm-register-input"
                  data-testid="register-email-input"
                />
                {errors.email ? <p className="pm-auth-field-error">{errors.email}</p> : null}
              </div>

              <div className="pm-register-password-row">
                <div className="space-y-2 pm-register-password-col">
                  <Label htmlFor="password" className="pm-register-label">Password</Label>
                  <div className="pm-auth-password-wrap">
                    <Input
                      ref={passwordInputRef}
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      value={formData.password}
                      onChange={(e) => handleFieldChange('password', e.target.value)}
                      required
                      className="pm-register-input pm-auth-password-input"
                      data-testid="register-password-input"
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
                  {formData.password ? (
                    <p className={`pm-auth-strength pm-auth-strength-${passwordStrength}`}>
                      Password strength: {passwordStrength}
                    </p>
                  ) : null}
                  {errors.password ? <p className="pm-auth-field-error">{errors.password}</p> : null}
                </div>

                <div className="space-y-2 pm-register-password-col">
                  <Label htmlFor="confirmPassword" className="pm-register-label">Confirm Password</Label>
                  <div className="pm-auth-password-wrap">
                    <Input
                      ref={confirmPasswordInputRef}
                      id="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      value={formData.confirmPassword}
                      onChange={(e) => handleFieldChange('confirmPassword', e.target.value)}
                      required
                      className="pm-register-input pm-auth-password-input"
                      data-testid="register-confirm-password-input"
                    />
                    <button
                      type="button"
                      className="pm-auth-password-toggle"
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                    >
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {confirmPasswordStatus ? (
                    <p className={`pm-auth-confirm-${confirmPasswordStatus}`}>
                      {confirmPasswordStatus === 'match' ? 'Passwords match' : 'Passwords do not match'}
                    </p>
                  ) : null}
                  {errors.confirmPassword ? <p className="pm-auth-field-error">{errors.confirmPassword}</p> : null}
                </div>
              </div>

              {apiError ? <p className="pm-auth-submit-error" aria-live="polite">{apiError}</p> : null}

              <Button
                type="submit"
                className="pm-register-submit"
                disabled={loading || !canSubmit}
                data-testid="register-submit-btn"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating account...
                  </>
                ) : (
                  'Create Account'
                )}
              </Button>

              <div className="pm-register-switch">
                <span>Already have an account? </span>
                <Link to="/login" className="pm-register-switch-link" data-testid="login-link">
                  Sign in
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

export default RegisterPage;