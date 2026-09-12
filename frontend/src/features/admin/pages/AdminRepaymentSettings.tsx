import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../../../services/adminApi';
import { Save, AlertCircle, CheckCircle } from 'lucide-react';

export const AdminRepaymentSettings: React.FC = () => {
  const queryClient = useQueryClient();
  const [bankDetails, setBankDetails] = useState('');
  const [upiId, setUpiId] = useState('');
  const [qrFile, setQrFile] = useState<File | null>(null);
  
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { data: settings, isLoading } = useQuery({
    queryKey: ['adminPaymentSettings'],
    queryFn: adminApi.getPaymentSettings,
  });

  // Pre-fill form when settings load
  React.useEffect(() => {
    if (settings) {
      setBankDetails(settings.bank_details || '');
      setUpiId(settings.upi_id || '');
    }
  }, [settings]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      return await adminApi.updatePaymentSettings(bankDetails, upiId, qrFile || undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminPaymentSettings'] });
      setSuccessMsg('Payment settings updated successfully.');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: any) => {
      setErrorMsg(err?.response?.data?.detail || 'Failed to update settings');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    updateMutation.mutate();
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <div className="spinner" style={{ width: '32px', height: '32px', border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%' }} />
      </div>
    );
  }

  return (
    <div className="page-container">
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>
          Platform Payment Settings
        </h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
          Configure the bank details and UPI information shown to users for manual repayments.
        </p>
      </div>

      <div className="card" style={{ maxWidth: '600px' }}>
        <form onSubmit={handleSubmit}>
          {successMsg && (
            <div style={{ padding: '0.875rem 1rem', background: 'rgba(34,197,94,0.1)', color: 'var(--success)', borderRadius: '10px', fontSize: '0.875rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle size={16} /> {successMsg}
            </div>
          )}
          
          {errorMsg && (
            <div style={{ padding: '0.875rem 1rem', background: 'rgba(239,68,68,0.1)', color: 'var(--error)', borderRadius: '10px', fontSize: '0.875rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={16} /> {errorMsg}
            </div>
          )}

          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label>Bank Account Details (Formatted)</label>
            <textarea
              className="form-control"
              style={{ minHeight: '120px', fontFamily: 'inherit' }}
              placeholder="e.g.&#10;Bank Name: State Bank of India&#10;Account Name: Hevika Finance&#10;Account No: 1234567890&#10;IFSC: SBIN0001234"
              value={bankDetails}
              onChange={(e) => setBankDetails(e.target.value)}
            />
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
              These details will be shown to users exactly as formatted above.
            </p>
          </div>

          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label>UPI ID</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. hevika@sbi"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: '2rem' }}>
            <label>Update UPI QR Code (Optional)</label>
            <input
              type="file"
              className="form-control"
              accept="image/*"
              onChange={(e) => setQrFile(e.target.files ? e.target.files[0] : null)}
            />
            
            {settings?.upi_qr_document_id && !qrFile && (
              <div style={{ marginTop: '1rem' }}>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Current QR Code:</p>
                <img 
                  src={`/api/v1/documents/${settings.upi_qr_document_id}/file`} 
                  alt="UPI QR Code" 
                  style={{ maxWidth: '160px', borderRadius: '8px', boxShadow: 'var(--shadow-outset)' }} 
                />
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={updateMutation.isPending}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <Save size={18} />
              {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
