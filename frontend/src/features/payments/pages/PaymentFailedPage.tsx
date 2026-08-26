import React from 'react';
import { useNavigate } from 'react-router-dom';

export const PaymentFailedPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div style={{ padding: '48px 24px', maxWidth: '400px', margin: '0 auto', textAlign: 'center' }}>
      <div style={{ background: 'rgba(30, 41, 59, 0.5)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '16px', padding: '48px 32px' }}>
        <div style={{ color: '#ef4444', fontSize: '4rem', marginBottom: '24px' }}>×</div>
        <h2 style={{ color: '#f8fafc', margin: '0 0 16px 0', fontSize: '1.5rem' }}>Payment Failed</h2>
        <p style={{ color: '#94a3b8', margin: '0 0 32px 0' }}>We couldn't process your payment. Please try again.</p>
        
        <button 
          onClick={() => navigate('/wallet/add-money')}
          style={{ width: '100%', background: 'rgba(255, 255, 255, 0.1)', color: '#f8fafc', border: '1px solid rgba(255,255,255,0.2)', padding: '16px', borderRadius: '8px', fontWeight: 600, fontSize: '1.1rem', cursor: 'pointer' }}
        >
          Try Again
        </button>
      </div>
    </div>
  );
};
