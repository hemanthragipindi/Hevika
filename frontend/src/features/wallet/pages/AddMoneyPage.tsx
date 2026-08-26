import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { walletService } from '../services';
import { paymentService } from '../../payments/services';

export const AddMoneyPage: React.FC = () => {
  const navigate = useNavigate();
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const intent = await paymentService.addMoney({
        amount: Number(amount),
        currency: 'INR'
      });
      setSuccess(true);
      setTimeout(() => {
        if (intent.redirect_url) {
          window.location.href = intent.redirect_url + `&intent_id=${intent.id}&amount=${intent.amount}`;
        } else {
          navigate(`/payments/processing?intent_id=${intent.id}&amount=${intent.amount}`);
        }
      }, 1000);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to initiate payment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '24px', maxWidth: '600px', margin: '0 auto' }}>
      <button onClick={() => navigate('/wallet')} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        ← Back to Wallet
      </button>

      <div style={{ background: 'rgba(30, 41, 59, 0.5)', border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '16px', padding: '32px' }}>
        <h1 style={{ margin: '0 0 24px 0', color: '#f8fafc', fontSize: '1.5rem', fontWeight: 600 }}>Add Money</h1>

        {success ? (
          <div style={{ textAlign: 'center', padding: '32px 0' }}>
            <div style={{ color: '#22c55e', fontSize: '3rem', marginBottom: '16px' }}>✓</div>
            <h3 style={{ color: '#f8fafc', margin: '0 0 8px 0' }}>Payment Initiated</h3>
            <p style={{ color: '#94a3b8' }}>Redirecting you back to wallet...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {error && (
              <div style={{ padding: '16px', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                {error}
              </div>
            )}
            
            <div>
              <label style={{ display: 'block', color: '#94a3b8', marginBottom: '8px' }}>Amount (₹)</label>
              <input 
                type="number" 
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter amount"
                min="1"
                required
                style={{ 
                  width: '100%', padding: '16px', borderRadius: '8px', 
                  background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255,255,255,0.1)', 
                  color: '#f8fafc', fontSize: '1.25rem', outline: 'none'
                }}
              />
            </div>
            
            <button 
              type="submit" 
              disabled={loading}
              style={{ 
                background: '#3b82f6', color: 'white', border: 'none', padding: '16px', 
                borderRadius: '8px', fontWeight: 600, fontSize: '1.1rem', cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1
              }}
            >
              {loading ? 'Processing...' : `Proceed to Pay ₹${amount || '0'}`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
