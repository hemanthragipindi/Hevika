import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { walletService } from '../services';
import { paymentService } from '../../payments/services';
import { WalletResponse } from '../types';

export const WithdrawPage: React.FC = () => {
  const navigate = useNavigate();
  const [wallet, setWallet] = useState<WalletResponse | null>(null);
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let mounted = true;
    walletService.getWallet().then(data => {
      if (mounted) {
        setWallet(data);
        setFetching(false);
      }
    }).catch(err => {
      if (mounted) {
        setError('Failed to fetch wallet balance');
        setFetching(false);
      }
    });
    return () => { mounted = false; };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      setError('Please enter a valid amount');
      return;
    }
    
    if (wallet && Number(amount) > wallet.balance) {
      setError('Insufficient funds');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await paymentService.withdraw({
        amount: Number(amount),
        currency: 'INR',
        bank_account_id: 'mock_bank_account'
      });
      setSuccess(true);
      setTimeout(() => {
        navigate('/wallet');
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to initiate withdrawal');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return <div style={{ padding: '24px', textAlign: 'center', color: '#f8fafc' }}>Loading...</div>;
  }

  return (
    <div className="page-container" style={{ maxWidth: '600px' }}>
      <button onClick={() => navigate('/wallet')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px', padding: 0 }}>
        ← Back to Wallet
      </button>

      <div className="card">
        <div className="card-header stack-v" style={{ alignItems: 'flex-start', gap: '0.5rem' }}>
          <h1 className="card-title" style={{ fontSize: '1.5rem', margin: 0 }}>Withdraw Funds</h1>
          <div style={{ color: 'var(--text-secondary)', fontWeight: 400 }}>
            Available Balance: <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>₹{wallet?.balance.toLocaleString()}</span>
          </div>
        </div>

        {success ? (
          <div style={{ textAlign: 'center', padding: '32px 0' }}>
            <div style={{ color: 'var(--success)', fontSize: '3rem', marginBottom: '16px' }}>✓</div>
            <h3 style={{ color: 'var(--text-primary)', margin: '0 0 8px 0' }}>Withdrawal Processing</h3>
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
              <label style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: '8px' }}>Amount to Withdraw (₹)</label>
              <input 
                type="number" 
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter amount"
                min="1"
                max={wallet?.balance}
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
              disabled={loading || !wallet || wallet.balance <= 0}
              className="btn btn-primary btn-full-width"
              style={{ 
                padding: '16px', fontSize: '1.1rem',
                opacity: loading || !wallet || wallet.balance <= 0 ? 0.7 : 1, cursor: loading ? 'not-allowed' : 'pointer'
              }}
            >
              {loading ? 'Processing...' : 'Withdraw to Bank'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
