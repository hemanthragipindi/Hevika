import React, { useEffect, useState } from 'react';
import { adminApi, AdminWithdrawalResponse } from '../../../services/adminApi';

export const AdminWithdrawals: React.FC = () => {
  const [withdrawals, setWithdrawals] = useState<AdminWithdrawalResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    let mounted = true;
    adminApi.listWithdrawals().then(data => {
      if (mounted) {
        setWithdrawals(data);
        setLoading(false);
      }
    }).catch(err => {
      if (mounted) {
        setError('Failed to fetch withdrawals');
        setLoading(false);
      }
    });
    return () => { mounted = false; };
  }, []);

  const filteredWithdrawals = withdrawals.filter(w => 
    w.user_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    w.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    w.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="page-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 className="section-title" style={{ margin: 0 }}>Withdrawals</h1>
          <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>All system withdrawals across all users.</p>
        </div>
      </div>

      <div className="card" style={{ padding: '24px', marginBottom: '24px' }}>
        <input 
          type="text" 
          placeholder="Search by User Name, Email, or ID..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input-field"
          style={{ width: '100%', maxWidth: '400px' }}
        />
      </div>

      {loading ? (
        <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading withdrawals...</div>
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
                  <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.85rem' }}>EMAIL</th>
                  <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.85rem' }}>AMOUNT</th>
                  <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.85rem' }}>STATUS</th>
                  <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.85rem' }}>ID / REF</th>
                </tr>
              </thead>
              <tbody>
                {filteredWithdrawals.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                      No withdrawals found.
                    </td>
                  </tr>
                ) : (
                  filteredWithdrawals.map((w) => (
                    <tr key={w.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '16px 24px', color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                        {new Date(w.created_at).toLocaleString()}
                      </td>
                      <td style={{ padding: '16px 24px', color: 'var(--text-primary)', fontWeight: 500 }}>
                        {w.user_name}
                      </td>
                      <td style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                        {w.email}
                      </td>
                      <td style={{ padding: '16px 24px', color: 'var(--text-primary)', fontWeight: 600 }}>
                        ₹{w.amount.toLocaleString()}
                      </td>
                      <td style={{ padding: '16px 24px' }}>
                        <span style={{ 
                          color: w.status === 'PROCESSED' || w.status === 'COMPLETED' ? 'var(--success)' : 
                                 w.status === 'FAILED' ? 'var(--error)' : 'var(--warning)',
                          fontWeight: 500, fontSize: '0.9rem'
                        }}>
                          {w.status}
                        </span>
                      </td>
                      <td style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontSize: '0.75rem', fontFamily: 'monospace' }}>
                        {w.id.split('-')[0]}... <br/>
                        {w.reference_id && <span style={{ opacity: 0.7 }}>{w.reference_id}</span>}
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
