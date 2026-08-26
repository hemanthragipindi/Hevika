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
    <div style={{ padding: '24px', maxWidth: '600px', margin: '0 auto' }}>
      <button onClick={() => navigate('/wallet')} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        ← Back to Wallet
      </button>

      <div style={{ background: 'rgba(30, 41, 59, 0.5)', border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '16px', padding: '32px' }}>
        <h1 style={{ margin: '0 0 8px 0', color: '#f8fafc', fontSize: '1.5rem', fontWeight: 600 }}>Withdraw Funds</h1>
        <div style={{ color: '#94a3b8', marginBottom: '24px' }}>
          Available Balance: <span style={{ color: '#f8fafc', fontWeight: 600 }}>₹{wallet?.balance.toLocaleString()}</span>
        </div>

        {success ? (
          <div style={{ textAlign: 'center', padding: '32px 0' }}>
            <div style={{ color: '#22c55e', fontSize: '3rem', marginBottom: '16px' }}>✓</div>
            <h3 style={{ color: '#f8fafc', margin: '0 0 8px 0' }}>Withdrawal Processing</h3>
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
              <label style={{ display: 'block', color: '#94a3b8', marginBottom: '8px' }}>Amount to Withdraw (₹)</label>
              <input 
                type="number" 
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter amount"
                min="1"
                max={wallet?.balance}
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
              disabled={loading || !wallet || wallet.balance <= 0}
              style={{ 
                background: '#3b82f6', color: 'white', border: 'none', padding: '16px', 
                borderRadius: '8px', fontWeight: 600, fontSize: '1.1rem', cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading || !wallet || wallet.balance <= 0 ? 0.7 : 1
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
