import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { WalletTransactionResponse } from '../types';
import { walletService } from '../services';

export const TransactionsPage: React.FC = () => {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<WalletTransactionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'ALL' | 'CREDIT' | 'DEBIT'>('ALL');

  useEffect(() => {
    let mounted = true;
    walletService.getTransactions().then(data => {
      if (mounted) {
        setTransactions(data);
        setLoading(false);
      }
    }).catch(err => {
      if (mounted) {
        setError('Failed to fetch transactions');
        setLoading(false);
      }
    });
    return () => { mounted = false; };
  }, []);

  const filteredTransactions = transactions.filter(tx => {
    if (filter === 'ALL') return true;
    return tx.entry_type === filter;
  });

  if (loading) {
    return <div style={{ padding: '24px', textAlign: 'center', color: '#f8fafc' }}>Loading transactions...</div>;
  }

  if (error) {
    return <div style={{ padding: '24px', textAlign: 'center', color: '#ef4444' }}>{error}</div>;
  }

  return (
    <div className="page-container" style={{ maxWidth: '800px' }}>
      <button onClick={() => navigate('/wallet')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px', padding: 0 }}>
        ← Back to Wallet
      </button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 className="section-title" style={{ margin: 0 }}>Transactions</h1>
        <select 
          value={filter}
          onChange={(e) => setFilter(e.target.value as any)}
          style={{ 
            background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border)', 
            padding: '8px 16px', borderRadius: 'var(--radius-md)', outline: 'none'
          }}
        >
          <option value="ALL">All</option>
          <option value="CREDIT">Credits In</option>
          <option value="DEBIT">Debits Out</option>
        </select>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {filteredTransactions.length === 0 ? (
          <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            No transactions found.
          </div>
        ) : (
          filteredTransactions.map((tx, idx) => (
            <div key={tx.id} style={{ 
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px',
              borderBottom: idx < filteredTransactions.length - 1 ? '1px solid var(--border)' : 'none'
            }}>
              <div>
                <div style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: '4px' }}>{tx.type.replace('_', ' ')}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  {new Date(tx.created_at).toLocaleString()} • <span style={{ color: tx.status === 'COMPLETED' ? 'var(--success)' : tx.status === 'FAILED' ? 'var(--error)' : 'var(--warning)' }}>{tx.status}</span>
                </div>
                {tx.reference && <div style={{ color: 'var(--text-secondary)', opacity: 0.8, fontSize: '0.75rem', marginTop: '4px' }}>Ref: {tx.reference}</div>}
              </div>
              <div style={{ 
                color: tx.entry_type === 'CREDIT' ? 'var(--success)' : 'var(--text-primary)', 
                fontWeight: 700, fontSize: '1.1rem',
                textAlign: 'right'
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
