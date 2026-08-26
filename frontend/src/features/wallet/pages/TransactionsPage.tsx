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
    <div style={{ padding: '24px', maxWidth: '800px', margin: '0 auto' }}>
      <button onClick={() => navigate('/wallet')} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        ← Back to Wallet
      </button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 style={{ margin: '0', color: '#f8fafc', fontSize: '1.75rem', fontWeight: 600 }}>Transactions</h1>
        <select 
          value={filter}
          onChange={(e) => setFilter(e.target.value as any)}
          style={{ 
            background: 'rgba(30, 41, 59, 0.8)', color: '#f8fafc', border: '1px solid rgba(255,255,255,0.1)', 
            padding: '8px 16px', borderRadius: '8px', outline: 'none'
          }}
        >
          <option value="ALL">All</option>
          <option value="CREDIT">Credits In</option>
          <option value="DEBIT">Debits Out</option>
        </select>
      </div>

      <div style={{ background: 'rgba(30, 41, 59, 0.5)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
        {filteredTransactions.length === 0 ? (
          <div style={{ padding: '48px', textAlign: 'center', color: '#94a3b8' }}>
            No transactions found.
          </div>
        ) : (
          filteredTransactions.map((tx, idx) => (
            <div key={tx.id} style={{ 
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px',
              borderBottom: idx < filteredTransactions.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none'
            }}>
              <div>
                <div style={{ color: '#f8fafc', fontWeight: 600, marginBottom: '4px' }}>{tx.type.replace('_', ' ')}</div>
                <div style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
                  {new Date(tx.created_at).toLocaleString()} • <span style={{ color: tx.status === 'COMPLETED' ? '#22c55e' : tx.status === 'FAILED' ? '#ef4444' : '#eab308' }}>{tx.status}</span>
                </div>
                {tx.reference && <div style={{ color: '#64748b', fontSize: '0.75rem', marginTop: '4px' }}>Ref: {tx.reference}</div>}
              </div>
              <div style={{ 
                color: tx.entry_type === 'CREDIT' ? '#22c55e' : '#f8fafc', 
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
