import { CheckCircle } from 'lucide-react';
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
    <div className="page-container" style={{ maxWidth: '600px' }}>
      <button onClick={() => navigate('/wallet')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px', padding: 0 }}>
        ← Back to Wallet
      </button>

      <div className="card">
        <div className="card-header">
          <h1 className="card-title" style={{ fontSize: '1.5rem', margin: 0 }}>Add Money</h1>
        </div>

        {success ? (
          <div style={{ textAlign: 'center', padding: '32px 0' }}>
            <CheckCircle size={48} color="var(--success)" style={{ marginBottom: '16px' }} aria-hidden="true" />
            <h3 style={{ color: 'var(--text-primary)', margin: '0 0 8px 0' }}>Payment Initiated</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Redirecting you back to wallet...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="stack-v">
            {error && (
              <div style={{ padding: '16px', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--error)', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                {error}
              </div>
            )}
            
            <div>
              <label style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: '8px' }}>Amount (₹)</label>
              <input 
                type="number" 
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter amount"
                min="1"
                required
                style={{ 
                  width: '100%', padding: '16px', borderRadius: 'var(--radius-md)', 
                  background: 'var(--bg-primary)', border: '1px solid var(--border)', 
                  color: 'var(--text-primary)', fontSize: '1.25rem', outline: 'none'
                }}
              />
            </div>
            
            <button 
              type="submit" 
              disabled={loading}
              className="btn btn-primary btn-full-width"
              style={{ 
                padding: '16px', fontSize: '1.1rem',
                opacity: loading ? 0.7 : 1, cursor: loading ? 'not-allowed' : 'pointer'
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
