import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi, AdminRepaymentResponse } from '../../../services/adminApi';
import { formatCurrency } from '../../../utils/formatters';
import { Search, CheckCircle, XCircle, AlertCircle, Eye, ExternalLink } from 'lucide-react';

export const AdminRepayments: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRepayment, setSelectedRepayment] = useState<AdminRepaymentResponse | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  
  const { data: repayments, isLoading } = useQuery({
    queryKey: ['adminRepayments'],
    queryFn: adminApi.getRepayments,
  });

  const approveMutation = useMutation({
    mutationFn: async (id: string) => await adminApi.approveRepayment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminRepayments'] });
      setSelectedRepayment(null);
    }
  });

  const rejectMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!rejectReason) throw new Error("Reason required");
      return await adminApi.rejectRepayment(id, rejectReason);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminRepayments'] });
      setSelectedRepayment(null);
      setRejectReason('');
    }
  });

  const filteredRepayments = repayments?.filter(r => 
    r.user_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.payment_reference_id?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="page-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            Processing Repayments
          </h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Review and approve user submitted manual repayment proofs.
          </p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem', padding: '1rem', display: 'flex', gap: '1rem' }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input
            type="text"
            className="form-control"
            placeholder="Search by user name, email or reference ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingLeft: '2.5rem' }}
          />
        </div>
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
          <div className="spinner" style={{ width: '32px', height: '32px', border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%' }} />
        </div>
      ) : filteredRepayments?.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '24px', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
            <CheckCircle size={24} color="var(--success)" />
          </div>
          <h3 style={{ margin: '0 0 0.5rem', color: 'var(--text-primary)' }}>All Caught Up</h3>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>There are no manual repayments pending approval.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filteredRepayments?.map(repayment => (
            <div key={repayment.id} className="card card-interactive" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem', gap: '1rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem', alignItems: 'center', flex: 1 }}>
                <div style={{ minWidth: '200px' }}>
                  <p style={{ margin: '0 0 0.25rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>User</p>
                  <p style={{ margin: 0, fontWeight: 600, color: 'var(--text-primary)' }}>{repayment.user_name}</p>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{repayment.email}</p>
                </div>
                <div style={{ minWidth: '120px' }}>
                  <p style={{ margin: '0 0 0.25rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Amount</p>
                  <p style={{ margin: 0, fontWeight: 600, color: 'var(--primary)' }}>{formatCurrency(repayment.total_due)}</p>
                </div>
                <div style={{ minWidth: '180px' }}>
                  <p style={{ margin: '0 0 0.25rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Reference ID</p>
                  <p style={{ margin: 0, fontFamily: 'monospace', background: 'var(--bg-secondary)', padding: '0.2rem 0.5rem', borderRadius: '4px', boxShadow: 'var(--shadow-inset)' }}>
                    {repayment.payment_reference_id}
                  </p>
                </div>
                <div style={{ minWidth: '120px' }}>
                  <p style={{ margin: '0 0 0.25rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Submitted</p>
                  <p style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{new Date(repayment.created_at).toLocaleDateString()}</p>
                </div>
              </div>
              <button 
                className="btn btn-primary" 
                style={{ padding: '0.75rem 1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                onClick={() => setSelectedRepayment(repayment)}
              >
                <Eye size={16} /> Review
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Review Modal */}
      {selectedRepayment && (
        <div className="modal-overlay" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, background: 'rgba(0,0,0,0.5)', position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, padding: '1rem' }}>
          <div className="modal-content card" style={{ width: '100%', maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ margin: '0 0 1.5rem', fontSize: '1.25rem' }}>Review Repayment</h2>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem', background: 'var(--bg-secondary)', padding: '1rem', borderRadius: '8px' }}>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', margin: '0 0 0.25rem' }}>User</p>
                <p style={{ fontWeight: 600, margin: 0 }}>{selectedRepayment.user_name}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', margin: '0 0 0.25rem' }}>Amount</p>
                <p style={{ fontWeight: 600, color: 'var(--primary)', margin: 0 }}>{formatCurrency(selectedRepayment.total_due)}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', margin: '0 0 0.25rem' }}>Reference / UTR ID</p>
                <p style={{ fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <code>{selectedRepayment.payment_reference_id}</code>
                </p>
              </div>
            </div>

            <div style={{ marginBottom: '2rem' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', fontWeight: 600, margin: '0 0 0.75rem' }}>Payment Screenshot</p>
              <div style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '0.5rem', background: 'var(--bg-secondary)' }}>
                <a href={`/api/v1/documents/${selectedRepayment.payment_screenshot_key}/file`} target="_blank" rel="noreferrer" style={{ display: 'block', textAlign: 'center', color: 'var(--primary)', textDecoration: 'none', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                  <ExternalLink size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Open full size in new tab
                </a>
                <img 
                  src={`/api/v1/documents/${selectedRepayment.payment_screenshot_key}/file`}
                  alt="Payment Proof"
                  style={{ width: '100%', maxHeight: '400px', objectFit: 'contain', borderRadius: '4px' }}
                />
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label>Rejection Reason (only if rejecting)</label>
              <input 
                type="text" 
                className="form-control" 
                placeholder="E.g. Invalid UTR, Amount mismatch" 
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button 
                className="btn" 
                onClick={() => setSelectedRepayment(null)}
                style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
              >
                Cancel
              </button>
              <button 
                className="btn" 
                style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--error)' }}
                onClick={() => rejectMutation.mutate(selectedRepayment.id)}
                disabled={rejectMutation.isPending || !rejectReason}
              >
                <XCircle size={18} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                Reject
              </button>
              <button 
                className="btn btn-primary" 
                onClick={() => approveMutation.mutate(selectedRepayment.id)}
                disabled={approveMutation.isPending}
              >
                <CheckCircle size={18} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                Approve Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
