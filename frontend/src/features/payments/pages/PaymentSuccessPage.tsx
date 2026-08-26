import React from 'react';
import { useNavigate } from 'react-router-dom';

export const PaymentSuccessPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div style={{ padding: '48px 24px', maxWidth: '400px', margin: '0 auto', textAlign: 'center' }}>
      <div style={{ background: 'rgba(30, 41, 59, 0.5)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '16px', padding: '48px 32px' }}>
        <div style={{ color: '#22c55e', fontSize: '4rem', marginBottom: '24px' }}>✓</div>
        <h2 style={{ color: '#f8fafc', margin: '0 0 16px 0', fontSize: '1.5rem' }}>Payment Successful!</h2>
        <p style={{ color: '#94a3b8', margin: '0 0 32px 0' }}>Your wallet has been credited securely.</p>
        
        <button 
          onClick={() => navigate('/wallet')}
          style={{ width: '100%', background: '#3b82f6', color: 'white', border: 'none', padding: '16px', borderRadius: '8px', fontWeight: 600, fontSize: '1.1rem', cursor: 'pointer' }}
        >
          Return to Wallet
        </button>
      </div>
    </div>
  );
};
