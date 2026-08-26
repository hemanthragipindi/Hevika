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
    <div style={{ padding: '24px', maxWidth: '800px', margin: '0 auto' }}>
      <h1 style={{ margin: '0 0 32px 0', color: '#f8fafc', fontSize: '1.75rem', fontWeight: 600 }}>My Wallet</h1>

      <div style={{
        background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
        border: '1px solid rgba(255, 255, 255, 0.05)',
        borderRadius: '16px',
        padding: '32px',
        marginBottom: '32px',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)'
      }}>
        <div style={{ color: '#94a3b8', fontSize: '1rem', marginBottom: '8px' }}>Available Balance</div>
        <div style={{ color: '#f8fafc', fontSize: '3.5rem', fontWeight: 700, marginBottom: '8px', letterSpacing: '-1px' }}>
          ₹{wallet.balance.toLocaleString()}
        </div>
        <div style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '32px' }}>Currency: {wallet.currency} | Status: {wallet.status}</div>
        
        <div style={{ display: 'flex', gap: '16px' }}>
          <button 
            onClick={() => navigate('/wallet/add-money')}
            style={{ flex: 1, background: '#3b82f6', color: 'white', border: 'none', padding: '16px', borderRadius: '8px', fontWeight: 600, fontSize: '1.1rem', cursor: 'pointer' }}
          >
            + Add Money
          </button>
          <button 
            onClick={() => navigate('/wallet/withdraw')}
            style={{ flex: 1, background: 'rgba(255, 255, 255, 0.1)', color: '#f8fafc', border: '1px solid rgba(255,255,255,0.2)', padding: '16px', borderRadius: '8px', fontWeight: 600, fontSize: '1.1rem', cursor: 'pointer' }}
          >
            ↑ Withdraw
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h3 style={{ margin: 0, color: '#f8fafc', fontSize: '1.25rem' }}>Recent Transactions</h3>
        <button 
          onClick={() => navigate('/wallet/transactions')}
          style={{ background: 'transparent', color: '#3b82f6', border: 'none', cursor: 'pointer', fontWeight: 600 }}
        >
          View All →
        </button>
      </div>

      <div style={{ background: 'rgba(30, 41, 59, 0.5)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
        {transactions.length === 0 ? (
          <div style={{ padding: '32px', textAlign: 'center', color: '#94a3b8' }}>No transactions yet.</div>
        ) : (
          transactions.map((tx, idx) => (
            <div key={tx.id} style={{ 
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px',
              borderBottom: idx < transactions.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none'
            }}>
              <div>
                <div style={{ color: '#f8fafc', fontWeight: 600, marginBottom: '4px' }}>{tx.type.replace('_', ' ')}</div>
                <div style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
                  {new Date(tx.created_at).toLocaleDateString()} • {tx.status}
                </div>
              </div>
              <div style={{ 
                color: tx.entry_type === 'CREDIT' ? '#22c55e' : '#f8fafc', 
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
