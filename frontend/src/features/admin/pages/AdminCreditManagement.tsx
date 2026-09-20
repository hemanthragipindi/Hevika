import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi, CreditAccountSummaryResponse } from '../../../services/adminApi';
import { InputField } from '../../../components/ui/InputField';

export const AdminCreditManagement: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [newLimit, setNewLimit] = useState<string>('');
  const [reason, setReason] = useState<string>('');

  const { data: accounts, isLoading, error } = useQuery({
    queryKey: ['admin_credit_accounts'],
    queryFn: adminApi.getCreditAccounts
  });

  const changeLimitMutation = useMutation({
    mutationFn: (data: { accountId: string, limit: number, reason: string }) => 
      adminApi.changeCreditLimit(data.accountId, data.limit, data.reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_credit_accounts'] });
      setSelectedAccountId(null);
      setNewLimit('');
      setReason('');
      alert('Credit limit updated successfully and logged in audit history.');
    },
    onError: (err: any) => {
      alert(err.message || 'Failed to update credit limit.');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccountId || !newLimit || !reason) {
      alert("All fields are required (including a reason for the audit log).");
      return;
    }
    changeLimitMutation.mutate({
      accountId: selectedAccountId,
      limit: Number(newLimit),
      reason
    });
  };

  if (isLoading) return <div className="page-container"><p>Loading credit accounts...</p></div>;
  if (error) return <div className="page-container"><p className="error">Failed to load credit accounts.</p></div>;

  return (
    <div className="page-container">
      <div className="section stack-v" style={{ gap: '0.5rem' }}>
        <h1 className="section-title" style={{ margin: 0 }}>Credit Management</h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Manage approved limits and review active credit accounts.</p>
      </div>

      <div className="card">
        {accounts && accounts.length > 0 ? (
          <div className="table-responsive">
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '1rem 0' }}>User Name</th>
                  <th style={{ padding: '1rem 0' }}>Email</th>
                  <th style={{ padding: '1rem 0' }}>Status</th>
                  <th style={{ padding: '1rem 0' }}>Limit (₹)</th>
                  <th style={{ padding: '1rem 0' }}>Exposure (₹)</th>
                  <th style={{ padding: '1rem 0' }}>Available (₹)</th>
                  <th style={{ padding: '1rem 0' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((acc) => (
                  <tr key={acc.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '1rem 0', fontWeight: 500 }}>
                      {acc.first_name} {acc.last_name}
                    </td>
                    <td style={{ padding: '1rem 0', color: 'var(--text-secondary)' }}>{acc.email}</td>
                    <td style={{ padding: '1rem 0' }}>
                      <span className="status-badge" style={{ 
                        backgroundColor: acc.status === 'ACTIVE' ? 'var(--success)' : 'var(--error)', 
                        color: 'white' 
                      }}>
                        {acc.status}
                      </span>
                    </td>
                    <td style={{ padding: '1rem 0', fontWeight: 600 }}>₹{acc.approved_limit}</td>
                    <td style={{ padding: '1rem 0', color: 'var(--error)' }}>₹{acc.outstanding_exposure}</td>
                    <td style={{ padding: '1rem 0', color: 'var(--primary)' }}>₹{acc.available_credit}</td>
                    <td style={{ padding: '1rem 0' }}>
                      <button 
                        className="btn btn-secondary"
                        style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                        onClick={() => {
                          setSelectedAccountId(acc.id);
                          setNewLimit(acc.approved_limit.toString());
                          setReason('');
                        }}
                      >
                        Change Limit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
            <p>No credit accounts found.</p>
          </div>
        )}
      </div>

      {selectedAccountId && (
        <div style={{ 
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', 
          alignItems: 'center', justifyContent: 'center', zIndex: 1000 
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '400px', margin: '1rem', backgroundColor: 'var(--bg-primary)' }}>
            <h3 style={{ margin: '0 0 1rem 0' }}>Change Credit Limit</h3>
            <form onSubmit={handleSubmit} className="stack-v" style={{ gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>
                  New Limit (₹)
                </label>
                <InputField 
                  type="number" 
                  value={newLimit}
                  onChange={(e) => setNewLimit(e.target.value)}
                  style={{ width: '100%' }}
                  placeholder="e.g. 75000"
                  required
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>
                  Reason (Audit Trail)
                </label>
                <textarea className="form-control" 
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  style={{ width: '100%', minHeight: '80px', resize: 'vertical' }}
                  placeholder="e.g. Income increased from new job..."
                  required
                />
              </div>
              <div className="stack-h" style={{ gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setSelectedAccountId(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={changeLimitMutation.isPending}>
                  {changeLimitMutation.isPending ? 'Saving...' : 'Save Limit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
