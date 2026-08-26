import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { WalletResponse, WalletTransactionResponse } from '../types';
import { walletService } from '../services';

export const WalletPage: React.FC = () => {
  const navigate = useNavigate();
  const [wallet, setWallet] = useState<WalletResponse | null>(null);
  const [transactions, setTransactions] = useState<WalletTransactionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const fetchWalletData = async () => {
      try {
        const [walletData, txData] = await Promise.all([
          walletService.getWallet(),
          walletService.getTransactions()
        ]);
        if (mounted) {
          setWallet(walletData);
          setTransactions(txData.slice(0, 5)); // Show only recent 5
        }
      } catch (err: any) {
        if (mounted) setError(err.message || 'Failed to load wallet');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchWalletData();
    return () => { mounted = false; };
  }, []);

  if (loading) {
    return (
      <div style={{ padding: '24px', color: '#f8fafc', textAlign: 'center' }}>
        <div className="spinner" style={{ margin: '0 auto 16px', width: '32px', height: '32px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        Loading wallet...
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error || !wallet) {
    return (
      <div style={{ padding: '24px', color: '#ef4444', textAlign: 'center' }}>
        <p>Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="section">
        <h1 className="section-title">My Wallet</h1>
      </div>

      <div className="card section">
        <div style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginBottom: '8px' }}>Available Balance</div>
        <div style={{ color: 'var(--text-primary)', fontSize: '3.5rem', fontWeight: 700, marginBottom: '8px', letterSpacing: '-1px' }}>
          ₹{wallet.balance.toLocaleString()}
        </div>
        <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '32px' }}>Currency: {wallet.currency} | Status: {wallet.status}</div>
        
        <div className="stack-h stack-responsive">
          <button 
            onClick={() => navigate('/wallet/add-money')}
            className="btn btn-primary btn-full-width"
            style={{ padding: '1rem', fontSize: '1.1rem' }}
          >
            + Add Money
          </button>
          <button 
            onClick={() => navigate('/wallet/withdraw')}
            className="btn btn-secondary btn-full-width"
            style={{ padding: '1rem', fontSize: '1.1rem' }}
          >
            ↑ Withdraw
          </button>
        </div>
      </div>

      <div className="card-header" style={{ marginBottom: '16px' }}>
        <h3 className="card-title">Recent Transactions</h3>
        <button 
          onClick={() => navigate('/wallet/transactions')}
          style={{ background: 'transparent', color: 'var(--primary)', border: 'none', cursor: 'pointer', fontWeight: 600 }}
        >
          View All →
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {transactions.length === 0 ? (
          <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary)' }}>No transactions yet.</div>
        ) : (
          transactions.map((tx, idx) => (
            <div key={tx.id} style={{ 
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px',
              borderBottom: idx < transactions.length - 1 ? '1px solid var(--border)' : 'none'
            }}>
              <div>
                <div style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: '4px' }}>{tx.type.replace('_', ' ')}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  {new Date(tx.created_at).toLocaleDateString()} • {tx.status}
                </div>
              </div>
              <div style={{ 
                color: tx.entry_type === 'CREDIT' ? 'var(--success)' : 'var(--text-primary)', 
                fontWeight: 700, fontSize: '1.1rem' 
              }}>
                {tx.entry_type === 'CREDIT' ? '+' : '-'}₹{tx.amount.toLocaleString()}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
