import React, { useEffect, useState } from 'react';
import { adminApi } from '../../../services/adminApi';
import { InputField } from '../../../components/ui/InputField';

interface AdminTransaction {
  id: string;
  user_id: string;
  user_name: string;
  type: string;
  amount: number;
  status: string;
  created_at: string;
  reference?: string;
}

export const AdminTransactions: React.FC = () => {
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    let mounted = true;
    adminApi.listTransactions().then(data => {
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

  const filteredTransactions = transactions.filter(tx => 
    tx.user_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    tx.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="page-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 className="section-title" style={{ margin: 0 }}>Master Ledger</h1>
          <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>All system withdrawals and repayments.</p>
        </div>
      </div>

      <div className="card" style={{ padding: '24px', marginBottom: '24px' }}>
        <InputField 
          type="text" 
          placeholder="Search by User Name or Transaction ID..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ width: '100%', maxWidth: '400px' }}
        />
      </div>

      {loading ? (
        <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading transactions...</div>
      ) : error ? (
        <div style={{ padding: '24px', textAlign: 'center', color: 'var(--error)' }}>{error}</div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-responsive">
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)' }}>
                <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.85rem' }}>DATE</th>
                <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.85rem' }}>USER</th>
                <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.85rem' }}>TYPE</th>
                <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.85rem' }}>AMOUNT</th>
                <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.85rem' }}>STATUS</th>
                <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.85rem' }}>ID / REF</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                    No transactions found.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => (
                  <tr key={tx.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '16px 24px', color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                      {new Date(tx.created_at).toLocaleString()}
                    </td>
                    <td style={{ padding: '16px 24px', color: 'var(--text-primary)', fontWeight: 500 }}>
                      {tx.user_name}
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      <span style={{ 
                        padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600,
                        background: tx.type === 'WITHDRAWAL' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(34, 197, 94, 0.1)',
                        color: tx.type === 'WITHDRAWAL' ? '#3b82f6' : 'var(--success)'
                      }}>
                        {tx.type}
                      </span>
                    </td>
                    <td style={{ padding: '16px 24px', color: 'var(--text-primary)', fontWeight: 600 }}>
                      ₹{tx.amount.toLocaleString()}
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      <span style={{ 
                        color: tx.status === 'PROCESSED' || tx.status === 'COMPLETED' ? 'var(--success)' : 
                               tx.status === 'FAILED' ? 'var(--error)' : 'var(--warning)',
                        fontWeight: 500, fontSize: '0.9rem'
                      }}>
                        {tx.status}
                      </span>
                    </td>
                    <td style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontSize: '0.75rem', fontFamily: 'monospace' }}>
                      {tx.id.split('-')[0]}... <br/>
                      {tx.reference && <span style={{ opacity: 0.7 }}>{tx.reference}</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  );
};
