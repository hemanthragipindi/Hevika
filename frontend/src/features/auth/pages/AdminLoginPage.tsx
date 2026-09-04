import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from './../hooks/useAuth';
import { loginSchema, LoginFormData } from '../schemas';
import { InputField } from '../../../components/ui/InputField';
import { Button } from '../../../components/ui/Button';
import { useAuthStore } from '../../../store/authStore';

const AdminLoginPage = () => {
  const { login, error, setError, isSubmitLoading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  
  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    const success = await login(data);
    if (success) {
      const user = useAuthStore.getState().user;
      const isAdmin = user?.user_type === 'ADMIN' || user?.user_type === 'PLATFORM_STAFF' || user?.roles?.includes('ADMIN');
      if (!isAdmin) {
        await logout();
        setError('Unauthorized access. This portal is for administrators only.');
        return;
      }
      const from = location.state?.from?.pathname || '/admin/kyc';
      navigate(from, { replace: true });
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-panel-left" style={{ background: 'var(--bg-hover)' }}>
        <div style={{ position: 'relative', zIndex: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '3rem' }}>
            <div style={{ width: 40, height: 40, borderRadius: 8, background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: '1rem', fontWeight: 'bold', fontSize: '1.5rem', color: 'white' }}>
              H
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>Hevika Admin</h1>
          </div>
          <h2 style={{ fontSize: '3rem', fontWeight: 700, lineHeight: 1.1, marginBottom: '1.5rem', color: 'var(--text-primary)' }}>
            Secure <br/><span style={{ color: 'var(--primary)' }}>Administration</span> Portal.
          </h2>
          <p style={{ fontSize: '1.125rem', color: 'var(--text-secondary)', maxWidth: '400px' }}>
            Manage KYC approvals, credit limits, and system configurations securely.
          </p>
        </div>
      </div>

      <div className="auth-panel-right">
        <div className="auth-card" style={{ border: '1px solid var(--border)' }}>
          <div className="auth-header">
            <h1 className="auth-title">Admin Sign In</h1>
            <p className="auth-subtitle">Enter your credentials to access the admin portal</p>
          </div>

          {error && (
            <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--error)', color: 'var(--error)', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)}>
            <InputField
              label="Admin Email"
              type="email"
              placeholder="admin@hevika.com"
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
                <span onClick={() => setShowPassword(!showPassword)} style={{ fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', color: 'var(--text-secondary)' }}>
                  {showPassword ? 'HIDE' : 'SHOW'}
                </span>
              }
            />

            <Button type="submit" fullWidth isLoading={isSubmitLoading} style={{ marginTop: '1rem' }}>
              Sign In to Admin Portal
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
