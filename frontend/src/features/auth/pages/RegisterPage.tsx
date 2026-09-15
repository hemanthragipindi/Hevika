import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from './../hooks/useAuth';
import { registerSchema, RegisterFormData, sendOtpSchema, verifyOtpSchema } from '../schemas';
import { InputField } from '../../../components/ui/InputField';
import { Button } from '../../../components/ui/Button';
import { Toast } from '../../../components/ui/Toast';
import { api } from '../../../services/api';
import { Check, Mail, Wrench } from 'lucide-react';

// Steps:
// 1 → Enter phone → send SMS OTP
// 2 → Verify phone OTP
// 3 → Enter name / email / password
// 4 → Verify email OTP
// 5 → Done (redirect)

const STEPS = [
  { label: 'Phone Number' },
  { label: 'Verify Phone' },
  { label: 'Your Details' },
  { label: 'Verify Email' },
];

const RegisterPage = () => {
  const { register: registerUser, sendOtp, verifyOtp, error, setError, isSubmitLoading } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showToast, setShowToast] = useState(false);

  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneOtp, setPhoneOtp] = useState('');
  const [generatedPhoneOtp, setGeneratedPhoneOtp] = useState<string | null>(null);

  // Email OTP state
  const [emailOtp, setEmailOtp] = useState('');
  const [generatedEmailOtp, setGeneratedEmailOtp] = useState<string | null>(null);
  const [emailOtpLoading, setEmailOtpLoading] = useState(false);
  const [emailOtpError, setEmailOtpError] = useState<string | null>(null);

  // Form data captured at step 3, used at step 4 submission
  const [capturedFormData, setCapturedFormData] = useState<RegisterFormData | null>(null);

  const { register, handleSubmit, getValues, formState: { errors } } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  // Step 1: Send phone OTP
  const handleSendPhoneOtp = async () => {
    const fullPhone = `${countryCode}${phone}`;
    const result = sendOtpSchema.safeParse({ phone: fullPhone });
    if (!result.success) {
      setError(result.error.errors[0].message);
      return;
    }
    const response = await sendOtp(fullPhone, 'REGISTER');
    if (response) {
      if (typeof response === 'string') setGeneratedPhoneOtp(response);
      setStep(2);
    }
  };

  // Step 2: Verify phone OTP
  const handleVerifyPhoneOtp = async () => {
    const fullPhone = `${countryCode}${phone}`;
    const result = verifyOtpSchema.safeParse({ otp: phoneOtp });
    if (!result.success) {
      setError(result.error.errors[0].message);
      return;
    }
    const success = await verifyOtp(fullPhone, phoneOtp);
    if (success) setStep(3);
  };

  // Step 3: On form submit → send email OTP
  const onDetailsSubmit = async (data: RegisterFormData) => {
    setCapturedFormData(data);
    setEmailOtpError(null);
    setEmailOtpLoading(true);
    try {
      const resp = await api.post('/auth/send-email-otp', { email: data.email });
      if (resp.data?.otp) setGeneratedEmailOtp(resp.data.otp); // dev mode
      setStep(4);
    } catch (err: any) {
      setEmailOtpError(err?.response?.data?.detail || 'Failed to send email OTP. Please try again.');
    } finally {
      setEmailOtpLoading(false);
    }
  };

  // Step 4: Verify email OTP → complete registration
  const handleVerifyEmailOtp = async () => {
    if (!capturedFormData) return;
    setEmailOtpError(null);
    setEmailOtpLoading(true);
    try {
      // Verify email OTP
      await api.post('/auth/verify-email-otp', { email: capturedFormData.email, otp: emailOtp });
      // Now register
      const fullPhone = `${countryCode}${phone}`;
      const success = await registerUser({
        first_name: capturedFormData.first_name,
        last_name: capturedFormData.last_name,
        email: capturedFormData.email,
        phone: fullPhone,
        password: capturedFormData.password,
      });
      if (success) {
        setShowToast(true);
        setTimeout(() => navigate('/login'), 2500);
      }
    } catch (err: any) {
      setEmailOtpError(err?.response?.data?.detail || 'Invalid OTP. Please try again.');
    } finally {
      setEmailOtpLoading(false);
    }
  };

  const handleResendEmailOtp = async () => {
    if (!capturedFormData) return;
    setEmailOtpError(null);
    setEmailOtpLoading(true);
    try {
      const resp = await api.post('/auth/send-email-otp', { email: capturedFormData.email });
      if (resp.data?.otp) setGeneratedEmailOtp(resp.data.otp);
      setEmailOtp('');
    } catch (err: any) {
      setEmailOtpError(err?.response?.data?.detail || 'Failed to resend OTP.');
    } finally {
      setEmailOtpLoading(false);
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
            <div style={{ width: 40, height: 40, borderRadius: 8, background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: '1rem', fontWeight: 'bold', fontSize: '1.5rem', color: '#fff' }}>
              H
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Hevika</h1>
          </div>
          <h2 style={{ fontSize: '3rem', fontWeight: 700, lineHeight: 1.1, marginBottom: '1.5rem' }}>
            Start your journey <br />with us today.
          </h2>
          <p style={{ fontSize: '1.125rem', color: 'var(--text-secondary)', maxWidth: '400px' }}>
            Join thousands who trust Hevika to power their financial future.
          </p>
        </div>
      </div>

      <div className="auth-panel-right">
        <div className="auth-card" style={{ border: 'none', boxShadow: 'var(--shadow-outset)', background: 'var(--bg-secondary)', maxWidth: '540px' }}>
          <div className="auth-header">
            <h1 className="auth-title">Create an account</h1>
          </div>

          {/* Step Progress */}
          <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1.5rem' }}>
            {STEPS.map((s, i) => (
              <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'center' }}>
                <div style={{
                  height: '4px', width: '100%', borderRadius: '2px',
                  background: step > i + 1 ? 'var(--primary)' : step === i + 1 ? 'var(--primary)' : 'var(--bg-hover)',
                  opacity: step > i + 1 ? 0.5 : 1,
                  transition: 'all 0.3s'
                }} />
                <span style={{ fontSize: '0.65rem', color: step === i + 1 ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: step === i + 1 ? 600 : 400 }}>
                  {s.label}
                </span>
              </div>
            ))}
          </div>

          {/* Error */}
          {(error || emailOtpError) && (
            <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--error)', color: 'var(--error)', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
              {error || emailOtpError}
            </div>
          )}

          {/* Step 1: Phone */}
          {step === 1 && (
            <div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.25rem' }}>Enter your mobile number to get started.</p>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                <div style={{ width: '100px' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Code</label>
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: 'none', background: 'var(--bg-secondary)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-inset)' }}
                  >
                    <option value="+91">+91 🇮🇳</option>
                    <option value="+1">+1 🇺🇸</option>
                    <option value="+44">+44 🇬🇧</option>
                    <option value="+61">+61 🇦🇺</option>
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <InputField
                    label="Mobile Number"
                    type="tel"
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  />
                </div>
              </div>
              <Button fullWidth onClick={handleSendPhoneOtp} isLoading={isSubmitLoading} disabled={phone.length !== 10}>
                Send Verification Code →
              </Button>
            </div>
          )}

          {/* Step 2: Verify Phone OTP */}
          {step === 2 && (
            <div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.25rem' }}>
                We sent a 6-digit code to <strong>{countryCode}{phone}</strong>. Enter it below.
              </p>
              <InputField
                label="Phone OTP"
                type="text"
                placeholder="123456"
                value={phoneOtp}
                onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              />
              {generatedPhoneOtp && (
                <div style={{ marginTop: '-0.5rem', marginBottom: '1rem', fontSize: '0.875rem', color: 'var(--primary)', fontWeight: 500, background: 'rgba(59,130,246,0.08)', padding: '0.5rem 0.75rem', borderRadius: '6px' }}>
                  <Wrench size={15} aria-hidden="true" /> Dev Mode OTP: <strong>{generatedPhoneOtp}</strong>
                </div>
              )}
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <Button variant="outline" fullWidth onClick={() => { setStep(1); setPhoneOtp(''); }}>
                  ← Change Number
                </Button>
                <Button fullWidth onClick={handleVerifyPhoneOtp} isLoading={isSubmitLoading} disabled={phoneOtp.length !== 6}>
                  Verify →
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Details form */}
          {step === 3 && (
            <form onSubmit={handleSubmit(onDetailsSubmit)}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.25rem' }}>
                Almost there! Fill in your details — we'll verify your email next.
              </p>
              <input type="hidden" value={`${countryCode}${phone}`} {...register('phone')} />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <InputField
                  label="First Name"
                  placeholder="Enter first name"
                  {...register('first_name')}
                  error={errors.first_name?.message}
                />
                <InputField
                  label="Last Name"
                  placeholder="Enter last name"
                  {...register('last_name')}
                  error={errors.last_name?.message}
                />
              </div>

              <InputField
                label="Email Address"
                type="email"
                placeholder="you@example.com"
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

              <div style={{ marginBottom: '1.5rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                By creating an account, you agree to our <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a>.
              </div>

              <Button type="submit" fullWidth isLoading={emailOtpLoading}>
                Send Email OTP →
              </Button>
            </form>
          )}

          {/* Step 4: Verify Email OTP */}
          {step === 4 && capturedFormData && (
            <div>
              <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                <Mail size={40} style={{ marginBottom: '0.5rem' }} aria-hidden="true" />
                <p style={{ fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px' }}>
                  Check your inbox
                </p>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: 0 }}>
                  We sent a 6-digit code to <strong>{capturedFormData.email}</strong>
                </p>
              </div>

              <InputField
                label="Email OTP"
                type="text"
                placeholder="123456"
                value={emailOtp}
                onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              />

              {generatedEmailOtp && (
                <div style={{ marginTop: '-0.5rem', marginBottom: '1rem', fontSize: '0.875rem', color: 'var(--primary)', fontWeight: 500, background: 'rgba(59,130,246,0.08)', padding: '0.5rem 0.75rem', borderRadius: '6px' }}>
                  <Wrench size={15} aria-hidden="true" /> Dev Mode OTP: <strong>{generatedEmailOtp}</strong>
                </div>
              )}

              <Button fullWidth onClick={handleVerifyEmailOtp} isLoading={emailOtpLoading} disabled={emailOtp.length !== 6} style={{ marginTop: '0.75rem' }}>
                <Check size={17} aria-hidden="true" /> Verify & Complete Registration
              </Button>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <Button variant="outline" fullWidth onClick={() => setStep(3)} disabled={emailOtpLoading}>
                  ← Edit Details
                </Button>
                <Button variant="outline" fullWidth onClick={handleResendEmailOtp} isLoading={emailOtpLoading}>
                  Resend OTP
                </Button>
              </div>
            </div>
          )}

          <p style={{ textAlign: 'center', marginTop: '2rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ fontWeight: 600, color: 'var(--primary)' }}>
              Sign in instead
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
