import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from './../hooks/useAuth';
import { loginSchema, LoginFormData } from '../schemas';
import { InputField } from '../../../components/ui/InputField';
import { Button } from '../../../components/ui/Button';

const LoginPage = () => {
  const { login, error, isSubmitLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    const success = await login(data);
    if (success) {
      const from = location.state?.from?.pathname || '/dashboard';
      navigate(from, { replace: true });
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
            The new standard in <br/><span style={{ color: 'var(--primary)' }}>digital lending</span>.
          </h2>
          <p style={{ fontSize: '1.125rem', color: 'var(--text-secondary)', maxWidth: '400px' }}>
            Secure, fast, and transparent access to the capital you need to grow your future.
          </p>
        </div>
      </div>

      <div className="auth-panel-right">
        <div className="auth-card glass">
          <div className="auth-header">
            <h1 className="auth-title">Welcome back</h1>
            <p className="auth-subtitle">Sign in to your account to continue</p>
          </div>

          {error && (
            <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--error)', color: 'var(--error)', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)}>
            <InputField
              label="Email Address"
              type="email"
              placeholder="name@example.com"
              {...register('email')}
              error={errors.email?.message}
            />

            <InputField
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              {...register('password')}
              error={errors.password?.message}
              icon={
                <span onClick={() => setShowPassword(!showPassword)} style={{ fontSize: '0.75rem', fontWeight: 600 }}>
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
              Sign In
            </Button>
          </form>

          <p style={{ textAlign: 'center', marginTop: '2rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            Don't have an account?{' '}
            <Link to="/register" style={{ fontWeight: 600, color: 'white' }}>
              Create one now
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
