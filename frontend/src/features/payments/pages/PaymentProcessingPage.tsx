import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { paymentService } from '../services';

export const PaymentProcessingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const intentId = searchParams.get('intent_id');
  const amount = searchParams.get('amount');
  const [status, setStatus] = useState('Initializing Payment Gateway...');

  useEffect(() => {
    if (!intentId) {
      navigate('/wallet');
      return;
    }

    const processMockPayment = async () => {
      setStatus('Waiting for Bank/UPI Confirmation...');
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      try {
        setStatus('Verifying Payment...');
        // Simulating the callback from the provider
        await paymentService.verifyAddMoney(intentId, {
          provider_payment_id: `mock_pay_${Date.now()}`
        });
        
        setStatus('Payment Successful! Redirecting...');
        setTimeout(() => {
          navigate('/payments/success');
        }, 1000);
      } catch (err) {
        setStatus('Payment Failed. Redirecting...');
        setTimeout(() => {
          navigate('/payments/failed');
        }, 1000);
      }
    };

    processMockPayment();
  }, [intentId, navigate]);

  return (
    <div className="page-container stack-v" style={{ maxWidth: '400px', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
      <div className="card stack-v" style={{ alignItems: 'center', padding: '48px 32px', width: '100%' }}>
        <div className="spinner" style={{ margin: '0 auto 24px', width: '48px', height: '48px', border: '4px solid rgba(255,255,255,0.1)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        <h2 style={{ color: 'var(--text-primary)', margin: '0 0 16px 0', fontSize: '1.25rem' }}>Processing ₹{amount}</h2>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>{status}</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  );
};
