import React from 'react';
import { useNavigate } from 'react-router-dom';

export const PaymentFailedPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="page-container stack-v" style={{ maxWidth: '400px', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
      <div className="card stack-v" style={{ alignItems: 'center', padding: '48px 32px', width: '100%', textAlign: 'center', borderColor: 'rgba(239, 68, 68, 0.2)' }}>
        <div style={{ color: 'var(--error)', fontSize: '4rem', marginBottom: '24px' }}>×</div>
        <h2 style={{ color: 'var(--text-primary)', margin: '0 0 16px 0', fontSize: '1.5rem' }}>Payment Failed</h2>
        <p style={{ color: 'var(--text-secondary)', margin: '0 0 32px 0' }}>We couldn't process your payment. Please try again.</p>
        
        <button 
          onClick={() => navigate('/wallet/add-money')}
          className="btn btn-secondary btn-full-width"
        >
          Try Again
        </button>
      </div>
    </div>
  );
};
