import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore';
import { useAuth } from './../hooks/useAuth';
import { loginSchema, LoginFormData, sendOtpSchema, mobileLoginSchema } from '../schemas';
import { InputField } from '../../../components/ui/InputField';
import { Button } from '../../../components/ui/Button';

const LoginPage = () => {
  const { login, login2FA, loginMobile, sendOtp, error, setError, isSubmitLoading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);

  const [show2FA, setShow2FA] = useState(false);
  const [tempToken, setTempToken] = useState('');
  const [twoFACode, setTwoFACode] = useState('');

  const [loginMethod, setLoginMethod] = useState<'email' | 'mobile'>('mobile');
  const [otpSent, setOtpSent] = useState(false);
  const [phone, setPhone] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [otp, setOtp] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);

  const { register: registerEmail, handleSubmit: handleEmailSubmit, formState: { errors: emailErrors } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onEmailSubmit = async (data: LoginFormData) => {
    const response = await login(data);
    if (response.success) {
      if (response.require_2fa && response.temp_token) {
        setTempToken(response.temp_token);
        setShow2FA(true);
        return;
      }
      checkAdminAndRedirect();
    }
  };

  const checkAdminAndRedirect = async () => {
    const user = useAuthStore.getState().user;
    const isAdmin = user?.user_type === 'ADMIN' || user?.user_type === 'PLATFORM_STAFF' || user?.roles?.includes('ADMIN');
    if (isAdmin) {
      await logout();
      setError('Administrators must log in through the Admin Portal (/admin/login).');
      return;
    }
    navigate('/dashboard', { replace: true });
  };

  const handleSendOtp = async () => {
    const fullPhone = `${countryCode}${phone}`;
    const result = sendOtpSchema.safeParse({ phone: fullPhone });
    if (!result.success) {
      setError(result.error.errors[0].message);
      return;
    }

    const response = await sendOtp(fullPhone);
    if (response) {
      if (typeof response === 'string') {
        setGeneratedOtp(response);
      }
      setOtpSent(true);
    }
  };

  const handleMobileSubmit = async () => {
    const fullPhone = `${countryCode}${phone}`;
    const result = mobileLoginSchema.safeParse({ phone: fullPhone, otp });
    if (!result.success) {
      setError(result.error.errors[0].message);
      return;
    }

    const response = await loginMobile(fullPhone, otp);
    if (response.success) {
      if (response.require_2fa && response.temp_token) {
        setTempToken(response.temp_token);
        setShow2FA(true);
        return;
      }
      checkAdminAndRedirect();
    }
  };

  const handle2FASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await login2FA(tempToken, twoFACode);
    if (success) {
      checkAdminAndRedirect();
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-panel-left">
        <div style={{ position: 'relative', zIndex: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '3rem' }}>
            <div style={{ width: 40, height: 40, borderRadius: 8, background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: '1rem', fontWeight: 'bold', fontSize: '1.5rem' }}>
              F
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>FintechPlatform</h1>
          </div>
          <h2 style={{ fontSize: '3rem', fontWeight: 700, lineHeight: 1.1, marginBottom: '1.5rem' }}>
            The new standard in <br /><span style={{ color: 'var(--primary)' }}>digital lending</span>.
          </h2>
          <p style={{ fontSize: '1.125rem', color: 'var(--text-secondary)', maxWidth: '400px' }}>
            Secure, fast, and transparent access to the capital you need to grow your future.
          </p>
        </div>
      </div>

      <div className="auth-panel-right">
        <div className="auth-card" style={{ border: 'none', boxShadow: 'var(--shadow-outset)', background: 'var(--bg-secondary)' }}>
          <div className="auth-header">
            <h1 className="auth-title">Welcome back</h1>
            <p className="auth-subtitle">Sign in to your account to continue</p>
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
            <Button
              variant={loginMethod === 'mobile' ? 'primary' : 'outline'}
              fullWidth
              onClick={() => { setLoginMethod('mobile'); setError(null); }}
            >
              Mobile
            </Button>
            <Button
              variant={loginMethod === 'email' ? 'primary' : 'outline'}
              fullWidth
              onClick={() => { setLoginMethod('email'); setError(null); }}
            >
              Email
            </Button>
          </div>

          {error && (
            <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--error)', color: 'var(--error)', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
              {error}
            </div>
          )}

          {show2FA ? (
            <form onSubmit={handle2FASubmit}>
              <div style={{ marginBottom: '1.5rem' }}>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                  Two-factor authentication is enabled for this account. Please enter the 6-digit code from your authenticator app.
                </p>
                <InputField
                  label="Authenticator Code"
                  type="text"
                  placeholder="123456"
                  value={twoFACode}
                  onChange={(e) => setTwoFACode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                />
              </div>
              <Button type="submit" fullWidth isLoading={isSubmitLoading} disabled={twoFACode.length !== 6}>
                Verify Code
              </Button>
              <div style={{ marginTop: '1rem', textAlign: 'center' }}>
                <a href="#" onClick={(e) => { e.preventDefault(); setShow2FA(false); setTempToken(''); logout(); }} style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  Cancel
                </a>
              </div>
            </form>
          ) : loginMethod === 'email' ? (
            <form onSubmit={handleEmailSubmit(onEmailSubmit)}>
              <InputField
                label="Email Address"
                type="email"
                placeholder="name@example.com"
                {...registerEmail('email')}
                error={emailErrors.email?.message}
              />

              <InputField
                label="Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                {...registerEmail('password')}
                error={emailErrors.password?.message}
                icon={
                  <span onClick={() => setShowPassword(!showPassword)} style={{ fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>
                    {showPassword ? 'HIDE' : 'SHOW'}
                  </span>
                }
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  <input type="checkbox" style={{ marginRight: '0.5rem', accentColor: 'var(--primary)' }} />
                  Remember me
                </label>
                <a href="#" style={{ fontSize: '0.875rem', fontWeight: 500 }}>Forgot password?</a>
              </div>

              <Button type="submit" fullWidth isLoading={isSubmitLoading}>
                Sign In with Email
              </Button>
            </form>
          ) : (
            <div>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                <div style={{ width: '100px' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Code</label>
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: 'none', background: 'var(--bg-secondary)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-inset)' }}
                    disabled={otpSent}
                  >
                    <option value="+1">+1 (US)</option>
                    <option value="+44">+44 (UK)</option>
                    <option value="+91">+91 (IN)</option>
                    <option value="+61">+61 (AU)</option>
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <InputField
                    label="Mobile Number"
                    type="tel"
                    placeholder="1234567890"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    disabled={otpSent}
                  />
                </div>
              </div>

              {!otpSent ? (
                <Button fullWidth onClick={handleSendOtp} isLoading={isSubmitLoading} disabled={phone.length !== 10}>
                  Send OTP
                </Button>
              ) : (
                <>
                  <InputField
                    label="6-Digit OTP"
                    type="text"
                    placeholder="123456"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                  {generatedOtp && (
                    <div style={{ marginTop: '-0.5rem', marginBottom: '1rem', fontSize: '0.875rem', color: 'var(--primary)', fontWeight: 500 }}>
                      (Testing / Dev Mode) Your OTP is: {generatedOtp}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                    <Button variant="outline" fullWidth onClick={() => { setOtpSent(false); setOtp(''); }}>
                      Change Number
                    </Button>
                    <Button fullWidth onClick={handleMobileSubmit} isLoading={isSubmitLoading} disabled={otp.length !== 6}>
                      Verify & Login
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}

          <p style={{ textAlign: 'center', marginTop: '2rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            Don't have an account?{' '}
            <Link to="/register" style={{ fontWeight: 600, color: 'var(--primary)' }}>
              Create new account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
