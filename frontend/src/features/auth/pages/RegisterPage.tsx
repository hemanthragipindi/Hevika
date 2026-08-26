import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from './../hooks/useAuth';
import { registerSchema, RegisterFormData } from '../schemas';
import { InputField } from '../../../components/ui/InputField';
import { Button } from '../../../components/ui/Button';
import { Toast } from '../../../components/ui/Toast';

const RegisterPage = () => {
  const { register: registerUser, error, isSubmitLoading } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showToast, setShowToast] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterFormData) => {
    const success = await registerUser({
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      phone: data.phone,
      password: data.password,
    });
    
    if (success) {
      setShowToast(true);
      setTimeout(() => navigate('/login'), 2500);
    }
  };

  return (
    <div className="auth-container">
      {showToast && (
        <Toast
          type="success"
          message="Account created successfully! Redirecting to login..."
          onClose={() => setShowToast(false)}
        />
      )}
      
      <div className="auth-panel-left">
        <div style={{ position: 'relative', zIndex: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '3rem' }}>
            <div style={{ width: 40, height: 40, borderRadius: 8, background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: '1rem', fontWeight: 'bold', fontSize: '1.5rem' }}>
              F
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>FintechPlatform</h1>
          </div>
          <h2 style={{ fontSize: '3rem', fontWeight: 700, lineHeight: 1.1, marginBottom: '1.5rem' }}>
            Start your journey <br/>with us today.
          </h2>
          <p style={{ fontSize: '1.125rem', color: 'var(--text-secondary)', maxWidth: '400px' }}>
            Join thousands of businesses who trust us to power their financial future.
          </p>
        </div>
      </div>

      <div className="auth-panel-right">
        <div className="auth-card glass" style={{ maxWidth: '540px' }}>
          <div className="auth-header">
            <h1 className="auth-title">Create an account</h1>
            <p className="auth-subtitle">Enter your details to get started</p>
          </div>

          {error && (
            <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--error)', color: 'var(--error)', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <InputField
                label="First Name"
                placeholder="John"
                {...register('first_name')}
                error={errors.first_name?.message}
              />
              <InputField
                label="Last Name"
                placeholder="Doe"
                {...register('last_name')}
                error={errors.last_name?.message}
              />
            </div>

            <InputField
              label="Email Address"
              type="email"
              placeholder="name@example.com"
              {...register('email')}
              error={errors.email?.message}
            />
            
            <InputField
              label="Phone Number (Optional)"
              type="tel"
              placeholder="+1 (555) 000-0000"
              {...register('phone')}
              error={errors.phone?.message}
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

            <InputField
              label="Confirm Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              {...register('confirm_password')}
              error={errors.confirm_password?.message}
            />

            <div style={{ marginBottom: '2rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              By creating an account, you agree to our <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a>.
            </div>

            <Button type="submit" fullWidth isLoading={isSubmitLoading}>
              Create Account
            </Button>
          </form>

          <p style={{ textAlign: 'center', marginTop: '2rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ fontWeight: 600, color: 'white' }}>
              Sign in instead
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
