import React from 'react';
import { useNavigate } from 'react-router-dom';

export const PaymentSuccessPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="page-container stack-v" style={{ maxWidth: '400px', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
      <div className="card stack-v" style={{ alignItems: 'center', padding: '48px 32px', width: '100%', textAlign: 'center' }}>
        <div style={{ color: 'var(--success)', fontSize: '4rem', marginBottom: '24px' }}>✓</div>
        <h2 style={{ color: 'var(--text-primary)', margin: '0 0 16px 0', fontSize: '1.5rem' }}>Payment Successful!</h2>
        <p style={{ color: 'var(--text-secondary)', margin: '0 0 32px 0' }}>Your wallet has been credited securely.</p>
        
        <button 
          onClick={() => navigate('/wallet')}
          className="btn btn-primary btn-full-width"
        >
          Return to Wallet
        </button>
      </div>
    </div>
  );
};
