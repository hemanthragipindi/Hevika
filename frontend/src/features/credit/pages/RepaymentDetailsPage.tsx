import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../../services/api';
import { creditApi } from '../../../services/creditApi';
import { formatCurrency } from '../../../utils/formatters';
import { ArrowLeft, CheckCircle, AlertCircle, Clock, Upload, Copy, Info, CreditCard } from 'lucide-react';

interface Repayment {
  id: string;
  withdrawal_id: string;
  principal_due: string;
  interest_due: string;
  total_due: string;
  principal_paid: string;
  interest_paid: string;
  total_paid: string;
  remaining_principal: string;
  remaining_interest: string;
  remaining_amount: string;
  due_date: string;
  status: string;
}

export const RepaymentDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isPaying, setIsPaying] = useState(false);
  const [referenceId, setReferenceId] = useState('');
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const { data: repayment, isLoading, error } = useQuery<Repayment>({
    queryKey: ['repayment', id],
    queryFn: async () => {
      const { data } = await api.get(`/credit/repayments/${id}`);
      return data;
    },
    enabled: !!id,
  });

  const { data: platformSettings, isLoading: settingsLoading } = useQuery({
    queryKey: ['platformPaymentSettings'],
    queryFn: creditApi.getPlatformPaymentSettings,
  });

  const payManualMutation = useMutation({
    mutationFn: async () => {
      if (!screenshot || !referenceId) throw new Error('Reference ID and Screenshot are required.');
      return await creditApi.payManual(id as string, referenceId, screenshot);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['repayment', id] });
      queryClient.invalidateQueries({ queryKey: ['repayments'] });
      setIsPaying(false);
    },
    onError: (err: any) => {
      setPaymentError(err?.response?.data?.detail || err.message || 'Payment submission failed.');
    }
  });

  const handleSubmitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError(null);
    payManualMutation.mutate();
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard');
  };

  if (isLoading || settingsLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <div className="spinner" style={{ width: '32px', height: '32px', border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%' }} />
      </div>
    );
  }

  if (error || !repayment) {
    return (
      <div className="page-container">
        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--error)' }}>
          <AlertCircle size={32} style={{ margin: '0 auto 1rem' }} />
          <p>Failed to load repayment details.</p>
          <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('/credit/repayments')}>
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const isPaid = repayment.status === 'PAID';
  const isProcessing = repayment.status === 'PROCESSING';
  const isOverdue = !isPaid && !isProcessing && new Date(repayment.due_date) < new Date();

  return (
    <div className="page-container">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
        <button
          onClick={() => navigate('/credit/repayments')}
          style={{
            background: 'none', border: 'none', boxShadow: 'none',
            cursor: 'pointer', padding: '4px', color: 'var(--text-secondary)',
            display: 'flex', alignItems: 'center', borderRadius: '6px',
            transition: 'color 0.15s'
          }}
          onMouseOver={e => (e.currentTarget.style.color = 'var(--text-primary)')}
          onMouseOut={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
        >
          <ArrowLeft size={22} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>Repayment Details</h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.875rem' }}>View breakdown and pay your outstanding balance</p>
        </div>
      </div>

      <div className="card" style={{ background: 'var(--bg-secondary)', boxShadow: 'var(--shadow-inset)', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem', marginBottom: '2rem' }}>
          <div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: '0 0 4px' }}>
              {isPaid ? 'Total Paid' : 'Total Remaining'}
            </p>
            <p style={{ fontSize: '2.5rem', fontWeight: 700, color: isPaid ? 'var(--success)' : 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
              {isPaid ? formatCurrency(Number(repayment.total_paid)) : formatCurrency(Number(repayment.remaining_amount))}
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: '0 0 4px' }}>Due Date</p>
            <p style={{ fontWeight: 600, color: isOverdue ? 'var(--error)' : 'var(--text-primary)', margin: '0 0 8px' }}>
              {new Date(repayment.due_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: '4px',
              padding: '3px 12px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600,
              background: isPaid ? 'rgba(34,197,94,0.12)' : isProcessing ? 'rgba(234,179,8,0.12)' : isOverdue ? 'rgba(239,68,68,0.12)' : 'rgba(59,130,246,0.12)',
              color: isPaid ? 'var(--success)' : isProcessing ? '#eab308' : isOverdue ? 'var(--error)' : 'var(--primary)',
            }}>
              {isPaid ? <><CheckCircle size={12}/> Paid</> : isProcessing ? <><Clock size={12}/> Processing</> : isOverdue ? <><AlertCircle size={12}/> Overdue</> : <><Clock size={12}/> {repayment.status}</>}
            </span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ padding: '1.25rem', background: 'var(--bg-primary)', borderRadius: '12px', boxShadow: 'var(--shadow-outset)' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 0.75rem' }}>Remaining</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Principal</span>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatCurrency(Number(repayment.remaining_principal))}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Interest</span>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatCurrency(Number(repayment.remaining_interest))}</span>
              </div>
            </div>
          </div>
          <div style={{ padding: '1.25rem', background: 'var(--bg-primary)', borderRadius: '12px', boxShadow: 'var(--shadow-outset)' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 0.75rem' }}>Paid So Far</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Principal</span>
                <span style={{ fontWeight: 600, color: 'var(--success)' }}>{formatCurrency(Number(repayment.principal_paid))}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Interest</span>
                <span style={{ fontWeight: 600, color: 'var(--success)' }}>{formatCurrency(Number(repayment.interest_paid))}</span>
              </div>
            </div>
          </div>
          <div style={{ padding: '1.25rem', background: 'var(--bg-primary)', borderRadius: '12px', boxShadow: 'var(--shadow-outset)' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 0.75rem' }}>Total Due</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Principal</span>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatCurrency(Number(repayment.principal_due))}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Interest</span>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatCurrency(Number(repayment.interest_due))}</span>
              </div>
            </div>
          </div>
        </div>

        {isProcessing && (
           <div style={{ padding: '1rem', background: 'var(--bg-primary)', borderRadius: '12px', boxShadow: 'var(--shadow-outset)', display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#eab308' }}>
             <Clock size={20} />
             <div>
               <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600 }}>Payment Verification in Progress</h4>
               <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Your payment proof has been submitted and is waiting for admin approval.</p>
             </div>
           </div>
        )}

        {!isPaid && !isProcessing && Number(repayment.remaining_amount) > 0 && !isPaying && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
            <button
              className="btn btn-primary"
              style={{ padding: '0.875rem 2.5rem', fontSize: '1rem', minWidth: '180px' }}
              onClick={() => setIsPaying(true)}
            >
              <CreditCard size={18} aria-hidden="true" /> Pay Now
            </button>
          </div>
        )}
      </div>

      {isPaying && (
        <div className="card" style={{ background: 'var(--bg-secondary)', boxShadow: 'var(--shadow-inset)' }}>
          <h3 style={{ margin: '0 0 1.5rem', fontSize: '1.25rem', color: 'var(--text-primary)' }}>Make a Repayment</h3>
          
          {platformSettings && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
              <div style={{ padding: '1.25rem', background: 'var(--bg-primary)', borderRadius: '12px', boxShadow: 'var(--shadow-outset)' }}>
                <h4 style={{ margin: '0 0 1rem', fontSize: '1rem', color: 'var(--text-primary)' }}>Bank Transfer</h4>
                {platformSettings.bank_details ? (
                  <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    {platformSettings.bank_details}
                  </pre>
                ) : (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>Not available</p>
                )}
              </div>
              <div style={{ padding: '1.25rem', background: 'var(--bg-primary)', borderRadius: '12px', boxShadow: 'var(--shadow-outset)' }}>
                <h4 style={{ margin: '0 0 1rem', fontSize: '1rem', color: 'var(--text-primary)' }}>UPI Payment</h4>
                {platformSettings.upi_id ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-secondary)', padding: '0.75rem', borderRadius: '8px' }}>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{platformSettings.upi_id}</span>
                    <button onClick={() => copyToClipboard(platformSettings.upi_id!)} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer' }}>
                      <Copy size={18} />
                    </button>
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>Not available</p>
                )}
                
                {platformSettings.upi_qr_document_id && (
                  <div style={{ marginTop: '1rem', textAlign: 'center' }}>
                     <img 
                       src={`/api/v1/documents/${platformSettings.upi_qr_document_id}/file`} 
                       alt="UPI QR Code" 
                       style={{ maxWidth: '160px', borderRadius: '8px', boxShadow: 'var(--shadow-outset)' }} 
                     />
                  </div>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmitPayment}>
            {paymentError && (
              <div style={{ padding: '0.875rem 1rem', background: 'rgba(239,68,68,0.1)', color: 'var(--error)', borderRadius: '10px', fontSize: '0.875rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertCircle size={16} /> {paymentError}
              </div>
            )}

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label>Transaction UTR / Reference ID</label>
              <input 
                type="text" 
                className="form-control" 
                placeholder="Enter 12-digit UTR or Reference ID" 
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                required
              />
            </div>
            
            <div className="form-group" style={{ marginBottom: '2rem' }}>
              <label>Payment Screenshot</label>
              <input 
                type="file" 
                className="form-control" 
                accept="image/*,.pdf"
                onChange={(e) => setScreenshot(e.target.files ? e.target.files[0] : null)}
                required
              />
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                Please upload a clear screenshot of the successful payment showing the UTR and amount.
              </p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
              <button 
                type="button" 
                className="btn" 
                style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
                onClick={() => setIsPaying(false)}
                disabled={payManualMutation.isPending}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={payManualMutation.isPending}
              >
                {payManualMutation.isPending ? 'Submitting...' : 'Submit Payment Proof'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default RepaymentDetailsPage;
