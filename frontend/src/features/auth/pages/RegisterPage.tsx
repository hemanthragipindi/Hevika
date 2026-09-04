import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from './../hooks/useAuth';
import { registerSchema, RegisterFormData, sendOtpSchema, verifyOtpSchema } from '../schemas';
import { InputField } from '../../../components/ui/InputField';
import { Button } from '../../../components/ui/Button';
import { Toast } from '../../../components/ui/Toast';

const RegisterPage = () => {
  const { register: registerUser, sendOtp, verifyOtp, error, setError, isSubmitLoading } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showToast, setShowToast] = useState(false);
  
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState('');
  const [countryCode, setCountryCode] = useState('+1');
  const [otp, setOtp] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors } } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const handleSendOtp = async () => {
    const fullPhone = `${countryCode}${phone}`;
    const result = sendOtpSchema.safeParse({ phone: fullPhone });
    if (!result.success) {
      setError(result.error.errors[0].message);
      return;
    }
    
    const response = await sendOtp(fullPhone, 'REGISTER');
    if (response) {
      if (typeof response === 'string') {
        setGeneratedOtp(response);
      }
      setStep(2);
    }
  };

  const handleVerifyOtp = async () => {
    const fullPhone = `${countryCode}${phone}`;
    const result = verifyOtpSchema.safeParse({ otp });
    if (!result.success) {
      setError(result.error.errors[0].message);
      return;
    }

    const success = await verifyOtp(fullPhone, otp);
    if (success) {
      setStep(3);
    }
  };

  const onSubmit = async (data: RegisterFormData) => {
    const fullPhone = `${countryCode}${phone}`;
    // The data object might not have the formatted phone if it wasn't connected, we overwrite it.
    const success = await registerUser({
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      phone: fullPhone,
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
        <div className="auth-card" style={{ border: '1px solid var(--border)', maxWidth: '540px' }}>
          <div className="auth-header">
            <h1 className="auth-title">Create an account</h1>
            <p className="auth-subtitle">
              {step === 1 ? 'Step 1: Enter your mobile number' : 
               step === 2 ? 'Step 2: Verify your mobile number' : 
               'Step 3: Tell us about yourself'}
            </p>
          </div>

          {error && (
            <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--error)', color: 'var(--error)', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
              {error}
            </div>
          )}

          {step === 1 && (
            <div>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                <div style={{ width: '100px' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem' }}>Code</label>
                  <select 
                    value={countryCode} 
                    onChange={(e) => setCountryCode(e.target.value)}
                    style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text)' }}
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
                  />
                </div>
              </div>
              <Button fullWidth onClick={handleSendOtp} isLoading={isSubmitLoading} disabled={phone.length !== 10}>
                Send Verification Code
              </Button>
            </div>
          )}

          {step === 2 && (
            <div>
              <InputField
                label={`Enter 6-digit OTP sent to ${countryCode}${phone}`}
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
                <Button variant="outline" fullWidth onClick={() => { setStep(1); setOtp(''); }}>
                  Change Number
                </Button>
                <Button fullWidth onClick={handleVerifyOtp} isLoading={isSubmitLoading} disabled={otp.length !== 6}>
                  Verify OTP
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <form onSubmit={handleSubmit(onSubmit)}>
              {/* Hidden field for phone so react-hook-form doesn't complain, or just pass fullPhone to onSubmit directly */}
              <input type="hidden" value={`${countryCode}${phone}`} {...register('phone')} />
              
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
                label="Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                {...register('password')}
                error={errors.password?.message}
                icon={
                  <span onClick={() => setShowPassword(!showPassword)} style={{ fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>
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
                Complete Registration
              </Button>
            </form>
          )}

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
