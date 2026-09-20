import React, { useEffect, useState, useRef } from 'react';
import { Search } from 'lucide-react';
import { adminApi, AdminWithdrawalResponse } from '../../../services/adminApi';
import { InputField } from '../../../components/ui/InputField';

export const AdminWithdrawals: React.FC = () => {
  const [withdrawals, setWithdrawals] = useState<AdminWithdrawalResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal State
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<AdminWithdrawalResponse | null>(null);
  const [referenceId, setReferenceId] = useState('');
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processing, setProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchWithdrawals = () => {
    setLoading(true);
    adminApi.listWithdrawals().then(data => {
      setWithdrawals(data);
      setLoading(false);
    }).catch(err => {
      setError('Failed to fetch withdrawals');
      setLoading(false);
    });
  };

  useEffect(() => {
    fetchWithdrawals();
  }, []);

  const handleApprove = async () => {
    if (!selectedWithdrawal || !referenceId || !screenshot) return;
    setProcessing(true);
    const formData = new FormData();
    formData.append('reference_id', referenceId);
    formData.append('screenshot', screenshot);

    try {
      await adminApi.approveWithdrawal(selectedWithdrawal.id, formData);
      closeModal();
      fetchWithdrawals();
    } catch (err) {
      alert('Failed to approve withdrawal.');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedWithdrawal || !rejectReason) {
      alert('Please provide a rejection reason.');
      return;
    }
    setProcessing(true);
    try {
      await adminApi.rejectWithdrawal(selectedWithdrawal.id, rejectReason);
      closeModal();
      fetchWithdrawals();
    } catch (err) {
      alert('Failed to reject withdrawal.');
    } finally {
      setProcessing(false);
    }
  };

  const closeModal = () => {
    setSelectedWithdrawal(null);
    setReferenceId('');
    setScreenshot(null);
    setRejectReason('');
  };

  const filteredWithdrawals = withdrawals.filter(w => 
    w.user_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (w.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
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

      <div className="card" style={{ padding: '16px', marginBottom: '24px' }}>
        <div style={{ position: 'relative', width: '100%', maxWidth: '480px' }}>
          <Search
            size={18}
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: '1rem',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-secondary)',
              pointerEvents: 'none',
            }}
          />
          <InputField
            type="text"
            placeholder="Search by user name, email, or ID..."
            aria-label="Search withdrawals"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingLeft: '2.75rem' }}
          />
        </div>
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
                  <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.85rem' }}>ACTION</th>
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
                      <td style={{ padding: '16px 24px' }}>
                        {w.status === 'INITIATED' ? (
                          <button 
                            className="btn btn-primary" 
                            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                            onClick={() => setSelectedWithdrawal(w)}
                          >
                            Process
                          </button>
                        ) : (
                           <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontFamily: 'monospace' }}>
                             {w.id.split('-')[0]}... <br/>
                             {w.reference_id && <span style={{ opacity: 0.7 }}>Ref: {w.reference_id}</span>}
                           </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedWithdrawal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
          backdropFilter: 'blur(4px)'
        }}>
          <div style={{ 
            width: '100%', maxWidth: '500px', padding: '32px', 
            backgroundColor: '#e0e5ec', 
            borderRadius: '24px',
            border: 'none', 
            boxShadow: '12px 12px 24px #a3b1c6, -12px -12px 24px #ffffff' 
          }}>
            <h2 style={{ marginTop: 0, marginBottom: '24px', color: '#333' }}>Process Manual Withdrawal</h2>
            
            <div style={{ 
              backgroundColor: '#e0e5ec', 
              padding: '20px', 
              borderRadius: '16px', 
              marginBottom: '24px', 
              boxShadow: 'inset 6px 6px 12px #a3b1c6, inset -6px -6px 12px #ffffff' 
            }}>
              <h3 style={{ fontSize: '1rem', marginTop: 0, marginBottom: '16px', color: '#666' }}>Bank Details</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <div style={{ fontSize: '0.8rem', color: '#666' }}>Account Name</div>
                  <div style={{ fontWeight: 500, color: '#333' }}>{selectedWithdrawal.bank_account_name || 'N/A'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: '#666' }}>Bank Name</div>
                  <div style={{ fontWeight: 500, color: '#333' }}>{selectedWithdrawal.bank_name || 'N/A'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: '#666' }}>Account Number</div>
                  <div style={{ fontWeight: 500, fontFamily: 'monospace', color: '#333' }}>{selectedWithdrawal.bank_account_number || 'N/A'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: '#666' }}>IFSC Code</div>
                  <div style={{ fontWeight: 500, fontFamily: 'monospace', color: '#333' }}>{selectedWithdrawal.bank_ifsc || 'N/A'}</div>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <div style={{ fontSize: '0.8rem', color: '#666' }}>Amount to Transfer</div>
                  <div style={{ fontWeight: 600, fontSize: '1.2rem', color: 'var(--success)' }}>
                    ₹{selectedWithdrawal.amount.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#666' }}>
                Transaction Reference ID
              </label>
              <InputField
                type="text"
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                placeholder="e.g. UTR Number or NEFT Ref"
                style={{ 
                  width: '100%', 
                  padding: '14px',
                  backgroundColor: '#e0e5ec', 
                  color: '#333',
                  border: 'none',
                  borderRadius: '12px',
                  boxShadow: 'inset 4px 4px 8px #a3b1c6, inset -4px -4px 8px #ffffff',
                  outline: 'none'
                }}
              />
            </div>

            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#666' }}>
                Payment Screenshot
              </label>
              <InputField
                type="file"
                accept="image/*"
                ref={fileInputRef}
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setScreenshot(e.target.files[0]);
                  }
                }}
                style={{
                   width: '100%',
                   padding: '14px',
                   backgroundColor: '#e0e5ec',
                   color: '#333',
                   border: 'none',
                   borderRadius: '12px',
                   boxShadow: 'inset 4px 4px 8px #a3b1c6, inset -4px -4px 8px #ffffff',
                   outline: 'none'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', paddingTop: '24px' }}>
              <button 
                className="btn btn-secondary" 
                onClick={closeModal}
                disabled={processing}
                style={{
                  backgroundColor: '#e0e5ec',
                  color: '#666',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '12px 24px',
                  boxShadow: '6px 6px 12px #a3b1c6, -6px -6px 12px #ffffff',
                  fontWeight: 600
                }}
              >
                Cancel
              </button>
              
              <div style={{ display: 'flex', gap: '8px' }}>
                <InputField
                  type="text"
                  placeholder="Reason for rejection"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  style={{ 
                    width: '180px', 
                    padding: '10px 14px',
                    backgroundColor: '#e0e5ec', 
                    color: '#333',
                    border: 'none',
                    borderRadius: '12px',
                    boxShadow: 'inset 4px 4px 8px #a3b1c6, inset -4px -4px 8px #ffffff',
                    outline: 'none'
                  }}
                />
                <button 
                  className="btn"
                  onClick={handleReject}
                  disabled={processing || !rejectReason}
                  style={{
                    backgroundColor: '#e0e5ec',
                    color: 'var(--error)',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '10px 16px',
                    boxShadow: '6px 6px 12px #a3b1c6, -6px -6px 12px #ffffff',
                    fontWeight: 600
                  }}
                >
                  Reject
                </button>
              </div>

              <button 
                className="btn" 
                onClick={handleApprove}
                disabled={processing || !referenceId || !screenshot}
                style={{
                  backgroundColor: '#e0e5ec',
                  color: 'var(--primary)',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '12px 24px',
                  boxShadow: '6px 6px 12px #a3b1c6, -6px -6px 12px #ffffff',
                  fontWeight: 600
                }}
              >
                {processing ? 'Processing...' : 'Approve Transfer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
